# `src/player/` — Trình phát video (mini-player nổi)

App KHÔNG có "trang xem video" riêng. Thay vào đó dùng **một trình phát nổi duy nhất** trên mọi màn hình,
có thể phóng to (toàn màn hình) hoặc thu nhỏ (mini-player ở góc). State được chia sẻ qua React Context.

---

## 3 file & vai trò

| File | Vai trò |
|---|---|
| `PlayerContext.tsx` | **State + API điều khiển.** Cung cấp `PlayerProvider` và hook `usePlayer()`. |
| `PlayerHost.tsx` | **UI trình phát.** Render `VideoSurface` + animation phóng to/thu nhỏ + cử chỉ vuốt. Gắn 1 lần ở `app/_layout.tsx`. |
| `VideoSurface.tsx` | **Bề mặt phát thật.** Chỉ dùng player gốc (`expo-video`), không iframe, không ad. Xem mục dưới. |
| `WatchDetails.tsx` | **Nội dung dưới trình phát:** tiêu đề, kênh, nút hành động, bình luận, video liên quan. |

---

## `VideoSurface` — phát "không quảng cáo" (chỉ player gốc)

1. Gọi `resolveStream(videoId)` (xem [`../api/README.md`](../api/README.md) → `stream.ts`) để lấy
   **link luồng** từ server riêng (thư mục [`server/`](../../server/README.md), chạy `yt-dlp`).
2. Phát bằng `expo-video` (`useVideoPlayer` + `VideoView`). **Không dùng iframe → không có quảng cáo.**
3. Nếu server tắt/sai IP/lỗi → hiện nút **"Thử lại"**. **Không còn fallback iframe.**

Fullscreen: `VideoView` tự xử lý; sự kiện `onFullscreenEnter/Exit` gọi `onFullScreenChange` để khoá/mở xoay ngang.

> ⚠️ Vi phạm Điều khoản YouTube; chỉ dùng cá nhân. Phải **bật server** (xem [`server/README.md`](../../server/README.md))
> và đặt `EXPO_PUBLIC_STREAM_SERVER` trong `.env` thì video mới phát. Metadata (tiêu đề/bình luận/liên quan)
> vẫn lấy từ **API YouTube chính thức** trong `WatchDetails`, không qua server này.

---

## `PlayerContext` — API

```ts
const { video, expanded, open, minimize, expand, close } = usePlayer();
```

| Thành phần | Ý nghĩa |
|---|---|
| `video: Video \| null` | Video đang phát (null = không phát) |
| `expanded: boolean` | `true` = đang mở to; `false` = mini-player |
| `open(video)` | Mở & phát video toàn màn hình |
| `minimize()` | Thu nhỏ về mini-player (vẫn phát) |
| `expand()` | Phóng to lại từ mini-player |
| `close()` | Đóng hẳn, dừng phát |

> `usePlayer()` phải gọi bên trong `<PlayerProvider>` (đã bọc sẵn ở `app/_layout.tsx`).
> Để phát 1 video từ bất kỳ đâu, chỉ cần `usePlayer().open(video)` — thường gọi từ `VideoCard`.

---

## `PlayerHost` — cơ chế

- Gắn **một lần duy nhất** ở layout gốc (`app/_layout.tsx`), nằm phủ toàn màn (`absoluteFill`, `box-none`).
- Dùng `react-native-reanimated`: một biến `progress` (0→1) nội suy đồng thời vị trí + tỉ lệ
  giữa trạng thái mini (góc dưới-phải) và mở to (đầu màn hình). Animation 240ms.
- Cử chỉ **vuốt xuống** (`react-native-gesture-handler`) trên trình phát đang mở → thu nhỏ.
- **Cùng một instance `VideoSurface`/player** cho cả hai trạng thái → không gián đoạn phát khi phóng to/thu nhỏ.
- Khi video vào fullscreen → khoá xoay ngang; thoát → khoá lại dọc (`expo-screen-orientation`).

---

## `WatchDetails` — nội dung trang xem

Nhận `id` (videoId). Khi đổi `id` sẽ:
1. `getVideoDetails(id)` → hiển thị tiêu đề, lượt xem, mô tả (bấm để mở rộng).
2. Ghi video vào **lịch sử** (`addToList('history', v)` — xem `@/storage/library`).
3. Tải song song: thông tin kênh, video liên quan (`getRelated`), bình luận (`getComments`, phân trang).
4. Nút hành động Thích / Xem sau / Lưu → ghi vào storage qua `toggleInList`; nút Chia sẻ dùng `Share`.
5. Chạm vào kênh → `router.push('/channel/[id]')` (đồng thời thu nhỏ player).

---

## Luồng tổng quát

```
VideoCard.onPress → usePlayer().open(video)
        │
        ▼
PlayerContext (video, expanded=true)
        │
        ▼
PlayerHost  ── render ──> VideoSurface (nổi)  +  WatchDetails(id)
   ▲   │                                              │
 vuốt  └─ minimize()/expand()                  getVideoDetails / getComments / getRelated
xuống                                          + ghi history (storage/library)
```
