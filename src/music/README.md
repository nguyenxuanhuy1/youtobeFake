# `src/music/` — Trình phát nhạc nền (file cục bộ)

Tính năng phát **file nhạc mp3 trong máy** (tách biệt với video YouTube). Phát được khi tắt màn hình /
chuyển app (background audio). State chia sẻ qua React Context.

- **UI:** màn hình `app/music.tsx`.
- **Lưu danh sách bài:** `src/storage/music.ts` (AsyncStorage).
- **Phát âm thanh:** `expo-audio`.

---

## `MusicContext.tsx` — API

```ts
const {
  tracks, currentId, playing, currentTime, duration,
  playTrack, toggle, next, prev, seekTo, addTracks, removeTrack,
} = useMusic();
```

| Thành phần | Ý nghĩa |
|---|---|
| `tracks: Track[]` | Danh sách bài đã thêm (`{ id, uri, name }`) |
| `currentId` | Id bài đang phát (`null` nếu chưa phát) |
| `playing` | Đang phát hay tạm dừng |
| `currentTime` / `duration` | Vị trí phát / tổng thời lượng (giây) |
| `playTrack(track)` | Phát một bài |
| `toggle()` | Phát / tạm dừng |
| `next()` / `prev()` | Bài kế / bài trước (vòng tròn quanh danh sách) |
| `seekTo(sec)` | Tua tới giây |
| `addTracks(items)` | Thêm bài mới (từ document picker) + lưu storage |
| `removeTrack(id)` | Xoá bài (nếu đang phát thì dừng) + lưu storage |

> `useMusic()` phải gọi trong `<MusicProvider>` (đã bọc ở `app/_layout.tsx`, ngoài `PlayerProvider`).

---

## Cơ chế

- Dùng `useAudioPlayer` + `useAudioPlayerStatus` của `expo-audio`.
- Khi khởi tạo: `setAudioModeAsync({ shouldPlayInBackground: true, ... })` → phát nền + phát cả khi máy ở chế độ im lặng.
- Tự động `next()` khi bài hiện tại kết thúc (`status.didJustFinish`).
- `tracks` được nạp từ storage khi mount; mọi thay đổi (`addTracks`/`removeTrack`) đều ghi lại storage.

> Quyền background audio đã khai báo ở `app.json` (`ios.UIBackgroundModes: ["audio"]` và
> `android.permissions: FOREGROUND_SERVICE*`).

---

## Phân biệt với `src/player/`

| | `src/player/` | `src/music/` |
|---|---|---|
| Phát gì | Video YouTube (luồng mp4 qua server riêng) | File mp3 cục bộ trong máy |
| Thư viện | `expo-video` | `expo-audio` |
| UI | Mini-player nổi (`PlayerHost`) | Màn `app/music.tsx` |
