// Server bóc luồng video YouTube cho app MyTube — KHÔNG quảng cáo, KHÔNG iframe.
// Dùng yt-dlp.exe (công cụ chuẩn, vá liên tục) -> bóc được hầu hết video.
//
// TỐI ƯU (xem 3 cơ chế bên dưới):
//   1) Cache link trong RAM theo videoId  -> mở lại video không phải chạy yt-dlp.
//   2) Gộp request trùng (coalescing)      -> N người mở cùng video = chỉ chạy yt-dlp 1 lần.
//   3) Giới hạn số yt-dlp chạy song song    -> đông người cũng không sập máy.

import express from 'express';
import { Readable } from 'node:stream';
import { execFile } from 'node:child_process';
import { promisify } from 'node:util';
import { fileURLToPath } from 'node:url';
import path from 'node:path';

const execFileP = promisify(execFile);
const __dirname = path.dirname(fileURLToPath(import.meta.url));
const YTDLP = path.join(__dirname, process.platform === 'win32' ? 'yt-dlp.exe' : 'yt-dlp');
const PORT = process.env.PORT || 8080;

// Số yt-dlp tối đa chạy cùng lúc (tránh đẻ quá nhiều tiến trình khi đông người).
const MAX_CONCURRENT = 4;
// TTL dự phòng nếu không đọc được 'expire' trong link (1 giờ).
const FALLBACK_TTL_MS = 60 * 60 * 1000;
// Cận an toàn: hết hạn cache sớm hơn link thật 5 phút.
const EXPIRY_SAFETY_MS = 5 * 60 * 1000;

const app = express();

/* ───────────────────────── 1) CACHE (trong RAM) ───────────────────────── */
// videoId -> { url, expiresAt(ms) }
const cache = new Map();
let hits = 0;
let misses = 0;

/** Đọc thời điểm hết hạn từ tham số ?expire=<unix giây> trong link googlevideo. */
function parseExpiry(url) {
  const m = url.match(/[?&]expire=(\d+)/);
  if (m) {
    const exp = Number(m[1]) * 1000 - EXPIRY_SAFETY_MS;
    if (exp > Date.now()) return exp;
  }
  return Date.now() + FALLBACK_TTL_MS;
}

/* ─────────────────── 3) HÀNG ĐỢI giới hạn đồng thời ────────────────────── */
let running = 0;
const waitQueue = [];

function acquireSlot() {
  if (running < MAX_CONCURRENT) {
    running++;
    return Promise.resolve();
  }
  return new Promise((resolve) => waitQueue.push(resolve));
}
function releaseSlot() {
  running--;
  const next = waitQueue.shift();
  if (next) {
    running++;
    next();
  }
}

/** Bộ chọn định dạng yt-dlp theo chất lượng (chỉ muxed = có sẵn tiếng+hình, không cần ffmpeg). */
function formatSelector(q) {
  // q = chiều cao tối đa (vd '720', '360'). Không có q -> best muxed.
  const h = parseInt(q, 10);
  return Number.isFinite(h) ? `b[height<=${h}]/b` : 'b';
}

/** Chạy yt-dlp lấy link (qua hàng đợi để không vượt MAX_CONCURRENT). */
async function runYtDlp(id, q) {
  await acquireSlot();
  try {
    const { stdout } = await execFileP(
      YTDLP,
      ['-f', formatSelector(q), '-g', '--no-warnings', '--no-playlist', `https://www.youtube.com/watch?v=${id}`],
      { timeout: 30000, maxBuffer: 4 * 1024 * 1024, cwd: __dirname }
    );
    return stdout.split('\n').map((s) => s.trim()).find((s) => s.startsWith('http')) || null;
  } finally {
    releaseSlot();
  }
}

/* ─────────────── 2) COALESCING: gộp request trùng đang chạy ────────────── */
// key (id@q) -> Promise<string|null> (đang bóc dở)
const inflight = new Map();

/** Lấy link cho 1 video ở chất lượng q: cache -> gộp request -> chạy yt-dlp. */
async function getStreamUrl(id, q) {
  const key = `${id}@${q || 'auto'}`; // cache riêng theo từng chất lượng

  // 1) Cache còn hạn -> trả ngay, không chạy yt-dlp.
  const cached = cache.get(key);
  if (cached && cached.expiresAt > Date.now()) {
    hits++;
    return cached.url;
  }

  // 2) Đã có người đang bóc cùng (video+chất lượng) -> dùng chung kết quả.
  if (inflight.has(key)) return inflight.get(key);

  // 3) Chạy yt-dlp (qua hàng đợi) rồi lưu cache.
  misses++;
  const promise = (async () => {
    const url = await runYtDlp(id, q);
    if (url) cache.set(key, { url, expiresAt: parseExpiry(url) });
    return url;
  })().finally(() => inflight.delete(key));

  inflight.set(key, promise);
  return promise;
}

// Dọn các mục cache đã hết hạn mỗi 10 phút (giữ RAM gọn).
setInterval(() => {
  const now = Date.now();
  for (const [id, v] of cache) if (v.expiresAt <= now) cache.delete(id);
}, 10 * 60 * 1000).unref();

/* ────────────────────────────── ENDPOINTS ─────────────────────────────── */
app.get('/health', (_req, res) => res.json({ ok: true }));

// Theo dõi hiệu quả cache (debug): số mục, tỉ lệ trúng, số tiến trình đang chạy.
app.get('/stats', (_req, res) => {
  const total = hits + misses;
  res.json({
    cacheSize: cache.size,
    hits,
    misses,
    hitRate: total ? `${((hits / total) * 100).toFixed(1)}%` : 'n/a',
    running,
    queued: waitQueue.length,
  });
});

/** Trả link để app phát TRỰC TIẾP. Tham số ?q=720|360 để chọn chất lượng (mặc định: tốt nhất muxed). */
app.get('/resolve/:id', async (req, res) => {
  try {
    const url = await getStreamUrl(req.params.id, req.query.q);
    if (!url) return res.status(404).json({ error: 'Không lấy được luồng cho video này.' });
    res.json({ url, kind: 'progressive' });
  } catch (e) {
    console.error('resolve error:', e?.message || e);
    res.status(500).json({ error: String(e?.message || e) });
  }
});

/** (Dự phòng) Server tự tải bytes rồi đẩy cho app — dùng khi server & điện thoại KHÁC mạng. */
app.get('/watch/:id', async (req, res) => {
  try {
    const url = await getStreamUrl(req.params.id, req.query.q);
    if (!url) return res.status(404).json({ error: 'Không lấy được luồng cho video này.' });
    const range = req.headers.range;
    const upstream = await fetch(url, { headers: range ? { Range: range } : {} });
    res.status(upstream.status);
    for (const h of ['content-type', 'content-length', 'content-range', 'accept-ranges']) {
      const v = upstream.headers.get(h);
      if (v) res.setHeader(h, v);
    }
    if (!upstream.headers.get('accept-ranges')) res.setHeader('Accept-Ranges', 'bytes');
    if (upstream.body) Readable.fromWeb(upstream.body).pipe(res);
    else res.end();
  } catch (e) {
    console.error('watch error:', e?.message || e);
    if (!res.headersSent) res.status(500).json({ error: String(e?.message || e) });
  }
});

app.listen(PORT, () => {
  console.log(`\n✅ MyTube stream server (yt-dlp) chạy ở cổng ${PORT}`);
  console.log(`   Tối ưu: cache RAM + gộp request trùng + tối đa ${MAX_CONCURRENT} yt-dlp song song`);
  console.log(`   Kiểm tra:  http://localhost:${PORT}/health   |   Cache: http://localhost:${PORT}/stats\n`);
});
