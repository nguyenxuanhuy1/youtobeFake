# `server/` — Server bóc luồng video (không quảng cáo)

Server Node nhỏ dùng **`yt-dlp`** để lấy link luồng video YouTube, cho app **MyTube** phát trực tiếp
bằng player gốc → **không quảng cáo, không iframe**.

## Vì sao dùng yt-dlp

YouTube đổi mã liên tục. Các thư viện thuần JS (như `youtubei.js`) hay hỏng phần "giải chữ ký" → đa số
video không lấy được luồng. **`yt-dlp`** được cộng đồng vá rất nhanh nên bóc được hầu hết video.

## Cách hoạt động

- Server chạy `yt-dlp.exe` với `-f b` (best muxed = 1 file có sẵn **tiếng + hình**, thường **360p**)
  → trả 1 link `.mp4` phát thẳng, không cần ghép (không cần ffmpeg).
- Link Google khoá theo IP máy lấy link (IP server). Điện thoại + máy chủ **chung Wi-Fi = chung IP công
  cộng (NAT)** nên khớp, phát được. (Khác mạng thì dùng `/watch` — xem dưới.)

## Endpoint

| Route | Trả về |
|---|---|
| `GET /health` | `{ ok: true }` |
| `GET /resolve/:id` | `{ url, kind: 'progressive' }` — link để app phát **trực tiếp** (server không tốn băng thông) |
| `GET /watch/:id` | (dự phòng) server **tự tải & đẩy bytes** cho app — dùng khi server khác mạng với điện thoại (vd deploy VPS), hỗ trợ tua |
| `GET /stats` | Theo dõi cache: `{ cacheSize, hits, misses, hitRate, running, queued }` |

## ⚡ Tối ưu hiệu năng

Server có 3 cơ chế để chịu tải tốt hơn (đều nằm trong `index.js`):

1. **Cache trong RAM** (`Map` theo `videoId`). Mở lại 1 video đã bóc → trả link ngay, **không chạy yt-dlp**.
   TTL tính theo đúng `expire` trong link YouTube (trừ 5 phút an toàn), mặc định 1 giờ. Đo thực tế:
   lần đầu ~**4000ms**, lần sau (cache hit) ~**120ms** (nhanh ~30 lần).
2. **Gộp request trùng** (coalescing). Nhiều người mở **cùng video** một lúc → chỉ chạy yt-dlp **1 lần**,
   tất cả dùng chung kết quả.
3. **Giới hạn đồng thời** (`MAX_CONCURRENT = 4`). Tối đa 4 tiến trình yt-dlp chạy cùng lúc, phần dư xếp
   hàng đợi → đông người cũng **không đẻ trăm tiến trình làm sập máy**.

> Không dùng Redis/DB — chỉ cache RAM vì server chỉ 1 tiến trình. Restart server là cache trống lại (bình thường).
> Muốn chỉnh: sửa `MAX_CONCURRENT` và `FALLBACK_TTL_MS` đầu file `index.js`.

## 📊 Sức chịu tải (ước lượng)

- Vì dùng `/resolve` (app stream thẳng từ Google), **server gần như không tốn băng thông** — nút thắt là
  CPU (mỗi yt-dlp ~2–5s) và **YouTube chặn IP**.
- **Cá nhân / gia đình:** thừa sức.
- **Vài chục người dùng nhẹ:** ổn nhờ cache + hàng đợi.
- **Trần cứng thật sự = YouTube khoá IP** (1 IP nhà bóc quá nhiều sẽ bị chặn). Vượt mức này phải dùng
  nhiều IP / proxy dân cư — là bài toán hạ tầng, không phải code.

---

## ▶️ Cách chạy

> File `yt-dlp.exe` đã được tải sẵn trong thư mục này.

```bash
cd server
npm install      # chỉ lần đầu (cài express)
npm start
```

Thấy `✅ MyTube stream server (yt-dlp) chạy ở cổng 8080` là OK. Kiểm tra trên máy:
`http://localhost:8080/health` → `{"ok":true}`.

### Nối với app

1. Tìm **IP LAN** máy chạy server: PowerShell → `ipconfig` → dòng **IPv4 Address** của Wi-Fi (vd `192.168.1.8`).
2. Sửa `.env` ở thư mục gốc dự án:
   ```
   EXPO_PUBLIC_STREAM_SERVER=http://192.168.1.8:8080
   ```
   (thay bằng IP máy bạn; giữ cổng 8080; **KHÔNG** dùng `localhost`).
3. Điện thoại và máy tính **chung một Wi-Fi**.
4. Khởi động lại app (`npm start` ở thư mục gốc).

---

## ⚠️ Khắc phục sự cố

| Hiện tượng | Cách xử lý |
|---|---|
| `EADDRINUSE :::8080` | Đã có server chạy trên 8080. Đóng cửa sổ server cũ, hoặc đổi cổng: `set PORT=8090 && npm start` (rồi sửa `.env` theo) |
| App báo "Không tải được" | Mở **trình duyệt ĐIỆN THOẠI** vào `http://<IP>:8080/health` — phải ra `{"ok":true}`. Không ra → tường lửa chặn cổng 8080 (cho Node qua Windows Firewall) hoặc sai IP/khác Wi-Fi |
| `/resolve` trả lỗi với 1 video | Video đó bị giới hạn tuổi/khu vực/riêng tư — yt-dlp không bóc được. Video thường thì OK |
| Video chỉ 360p | `-f b` lấy bản gộp sẵn (tối đa 360p). Muốn nét hơn cần cài JS runtime (Deno/Node) + `ffmpeg` để ghép video+audio chất lượng cao |
| Dùng lâu bị lỗi/chậm | YouTube đổi cơ chế → **cập nhật yt-dlp**: chạy `yt-dlp.exe -U` trong thư mục `server/`, hoặc tải lại bản mới từ https://github.com/yt-dlp/yt-dlp/releases |

## Tải lại yt-dlp (khi cần)

```powershell
# Trong thư mục server/ (PowerShell)
(New-Object System.Net.WebClient).DownloadFile("https://github.com/yt-dlp/yt-dlp/releases/latest/download/yt-dlp.exe","yt-dlp.exe")
```

## Triển khai lâu dài (tuỳ chọn)

Không muốn bật máy mỗi lần: deploy `server/` lên VPS/host (Linux thì tải bản `yt-dlp` Linux, sửa biến
`YTDLP` trong `index.js` nếu cần), đổi `EXPO_PUBLIC_STREAM_SERVER` thành domain công khai. Vì IP server
khác IP điện thoại, **đổi app sang dùng `/watch/:id`** (proxy bytes) để tránh khoá-IP.
