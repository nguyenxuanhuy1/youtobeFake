# `src/api/` — Gọi YouTube Data API

Giao tiếp mạng để lấy dữ liệu video. Hai file:
- `youtube.ts` — **metadata** chính thức qua YouTube Data API v3 (danh sách, chi tiết, bình luận, kênh…).
- `stream.ts` — lấy **link luồng phát trực tiếp** từ server riêng (xem [`../../server/README.md`](../../server/README.md)). Xem mục cuối.

Các màn hình KHÔNG gọi `axios`/`fetch` trực tiếp — luôn gọi qua các hàm export ở đây.

---

## Cấu hình

- **Base URL:** `https://www.googleapis.com/youtube/v3`
- **API key:** đọc từ biến môi trường `EXPO_PUBLIC_YOUTUBE_API_KEY` (gắn tự động vào mọi request).
- **Khu vực:** `EXPO_PUBLIC_REGION_CODE` (mặc định `VN`).
- `assertKey()` ném lỗi rõ ràng (tiếng Việt) nếu chưa cấu hình key → màn hình hiển thị thông báo cho người dùng.

---

## Các hàm export

| Hàm | Endpoint | Trả về | Ghi chú |
|---|---|---|---|
| `getTrending(pageToken?, categoryId?)` | `/videos?chart=mostPopular` | `{ videos, nextPageToken }` | Video thịnh hành; `categoryId` lọc thể loại (10=Nhạc, 20=Game) |
| `searchVideos(query?, pageToken?, channelId?)` | `/search` | `{ videos, nextPageToken }` | Tìm theo từ khoá; truyền `channelId` để lấy video 1 kênh |
| `getShorts(pageToken?)` | `/search` | `{ videos, nextPageToken }` | `videoDuration=short` + từ khoá `#shorts` (API không có cờ Shorts riêng) |
| `getVideoDetails(id)` | `/videos` | `Video \| null` | Chi tiết đầy đủ (view/like/comment count + mô tả) |
| `getChannel(id)` | `/channels` | `Channel \| null` | Thông tin kênh + avatar |
| `getChannelVideos(channelId, pageToken?)` | `/search` | `{ videos, nextPageToken }` | Video của kênh, mới nhất trước (bọc `searchVideos`) |
| `getComments(videoId, pageToken?)` | `/commentThreads` | `{ comments, nextPageToken }` | Trả `[]` nếu video tắt bình luận / lỗi (không ném lỗi) |
| `getSuggestions(query)` | *(endpoint công khai Google)* | `string[]` | Autocomplete; **KHÔNG tốn quota API key** |
| `getRelated(title)` | `/search` | `Video[]` | Gợi ý "Tiếp theo" — search theo tên (vì `relatedToVideoId` đã bị YouTube gỡ) |

---

## Quy ước & lưu ý

- **Phân trang:** các hàm danh sách trả `nextPageToken`; truyền lại làm `pageToken` để tải trang kế (infinite scroll).
- **Chuẩn hoá dữ liệu:** API trả JSON thô → các hàm map về type `Video`/`Channel`/`Comment` (xem `@/types`).
  UI chỉ làm việc với type đã chuẩn hoá, không đụng cấu trúc thô của Google.
- **Thumbnail:** chọn độ phân giải cao nhất có sẵn qua helper `pickThumb` (high → medium → default).
- **Chống lỗi mềm:** `getComments`, `getSuggestions`, `getRelated` nuốt lỗi và trả mảng rỗng để UI không vỡ.
- **Tiết kiệm quota:** `getRelated` tái dùng `searchVideos`; `getSuggestions` né hẳn API key.

---

## `stream.ts` — lấy link luồng phát trực tiếp (không quảng cáo)

Gọi tới **server riêng** (thư mục [`server/`](../../server/README.md), chạy `yt-dlp`) để lấy link luồng,
rồi app phát thẳng bằng `expo-video` → **không quảng cáo, không iframe**.

| Hàm | Trả về | Ghi chú |
|---|---|---|
| `resolveStream(videoId)` | `ResolvedStream \| null` | Gọi `GET {SERVER}/resolve/:id`. `null` nếu chưa cấu hình server / server lỗi / timeout |
| `resetInstances()` | `void` | No-op (giữ để `VideoSurface` gọi khi bấm "Thử lại") |

`ResolvedStream = { url, kind: 'hls' | 'progressive', title? }`.

**Cấu hình:** địa chỉ server đặt ở `.env` → `EXPO_PUBLIC_STREAM_SERVER=http://<IP-LAN>:8080`.

> ⚠️ Vi phạm Điều khoản YouTube; chỉ dùng cá nhân. Nếu `resolveStream` trả `null` (server tắt/sai IP),
> player hiện nút "Thử lại" (không fallback iframe). Cách chạy server: xem [`server/README.md`](../../server/README.md).

---

## Khi thêm endpoint mới
1. Viết 1 hàm `async` export trong `youtube.ts`, gọi `assertKey()` đầu hàm (nếu cần key).
2. Map kết quả về type trong `@/types` (thêm field vào type nếu cần).
3. Đặt JSDoc tiếng Việt mô tả ngắn gọn (đồng bộ với phong cách hiện tại).
