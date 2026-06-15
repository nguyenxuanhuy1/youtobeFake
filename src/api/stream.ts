/**
 * Lấy link luồng video để phát trực tiếp (KHÔNG quảng cáo, KHÔNG iframe).
 * App gọi tới SERVER riêng (thư mục server/ — chạy yt-dlp) thay vì server công cộng.
 *
 * Cấu hình địa chỉ server ở .env: EXPO_PUBLIC_STREAM_SERVER=http://<IP-LAN>:8080
 */

const SERVER = process.env.EXPO_PUBLIC_STREAM_SERVER;
const TIMEOUT_MS = 20000; // server cần ~1-3s để bóc, cho rộng rãi

export type ResolvedStream = {
  url: string;
  kind: 'hls' | 'progressive';
  title?: string;
};

async function fetchWithTimeout(url: string): Promise<Response> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), TIMEOUT_MS);
  try {
    return await fetch(url, { signal: controller.signal });
  } finally {
    clearTimeout(timer);
  }
}

/**
 * Lấy link luồng cho 1 video. Trả null nếu chưa cấu hình server hoặc server lỗi.
 * quality: chiều cao tối đa ('720' | '360' ...). Bỏ trống = chất lượng tốt nhất (muxed).
 */
export async function resolveStream(
  videoId: string,
  quality?: string
): Promise<ResolvedStream | null> {
  if (!SERVER) return null; // chưa đặt EXPO_PUBLIC_STREAM_SERVER
  try {
    const qs = quality ? `?q=${encodeURIComponent(quality)}` : '';
    const res = await fetchWithTimeout(`${SERVER}/resolve/${videoId}${qs}`);
    if (!res.ok) return null;
    const data = await res.json();
    if (data?.url) {
      return { url: data.url, kind: data.kind ?? 'hls', title: data.title };
    }
    return null;
  } catch {
    return null; // server tắt / không tới được / timeout
  }
}

/** Giữ để VideoSurface gọi khi bấm "Thử lại". Server không cần reset gì nên là no-op. */
export function resetInstances(): void {}
