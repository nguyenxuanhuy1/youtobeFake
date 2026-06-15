# `app/` — Màn hình & Điều hướng (expo-router)

Thư mục này chứa **toàn bộ route** của app. Dự án dùng [`expo-router`](https://docs.expo.dev/router/introduction/):
**mỗi file `.tsx` ở đây = một màn hình/route**, dựa theo cấu trúc thư mục (file-based routing).

> Code dùng lại (component, API, state, storage) KHÔNG nằm ở đây — nó ở `src/`. Xem [`../src/README.md`](../src/README.md).

---

## Cấu trúc

```
app/
├── _layout.tsx            # Layout GỐC — chạy đầu tiên, bọc toàn app
├── (tabs)/                # Nhóm route có thanh tab dưới đáy (dấu () = không tạo path)
│   ├── _layout.tsx        #   Định nghĩa 5 tab + thứ tự + icon
│   ├── index.tsx          #   Tab "Trang chủ"  (path: /)
│   ├── shorts.tsx         #   Tab "Shorts"     (path: /shorts)
│   ├── donate.tsx         #   Tab "Ủng hộ"     (path: /donate) — chỉ mở popup
│   ├── search.tsx         #   Tab "Tìm kiếm"   (path: /search)
│   └── library.tsx        #   Tab "Thư viện"   (path: /library)
├── channel/
│   └── [id].tsx           # Trang kênh, route ĐỘNG (path: /channel/:id)
└── music.tsx              # Trình phát nhạc cục bộ (path: /music)
```

---

## Vai trò từng file

### `_layout.tsx` (layout gốc)
Bọc toàn bộ app theo thứ tự: `GestureHandlerRootView` → `SafeAreaProvider` →
`MusicProvider` → `PlayerProvider` → `Stack`. Đồng thời:
- Khoá màn hình **dọc** mặc định (chỉ video fullscreen mới xoay ngang).
- Render `<PlayerHost/>` — trình phát video **nổi trên mọi màn hình** (mini-player).
- Khai báo Stack: `(tabs)`, `channel/[id]`, `music`.

### `(tabs)/_layout.tsx`
Định nghĩa 5 tab dưới đáy bằng `<Tabs>`. Lưu ý: tab **"Ủng hộ"** chặn điều hướng
(`e.preventDefault()`) và mở `DonateModal` thay vì chuyển màn.

### Các màn tab
| File | Màn hình | Điểm chính |
|---|---|---|
| `index.tsx` | Trang chủ | Chip lọc (`Tất cả/Âm nhạc/Trò chơi/...`), `getTrending`/`searchVideos`, infinite scroll, pull-to-refresh |
| `shorts.tsx` | Shorts | `FlatList` dọc paging từng trang, dùng `ShortsPlayer`, chỉ video đang hiện mới phát |
| `search.tsx` | Tìm kiếm | Gợi ý autocomplete (debounce 250ms), lịch sử tìm (`src/storage/searchHistory`) |
| `library.tsx` | Thư viện | 4 mục: Lịch sử / Xem sau / Đã thích / Đã lưu — đọc từ `src/storage/library` |
| `donate.tsx` | Ủng hộ | Màn rỗng (popup QR được xử lý ở `(tabs)/_layout.tsx`) |

### `channel/[id].tsx`
Route động — `[id]` là `channelId`. Lấy qua `useLocalSearchParams()`.
Hiển thị thông tin kênh (`getChannel`) + danh sách video (`getChannelVideos`) có infinite scroll.

### `music.tsx`
Trình phát nhạc **file cục bộ** (mp3 trong máy). Dùng `expo-document-picker` để chọn file,
`expo-file-system` để xử lý, và `useMusic()` (xem `src/music`) cho điều khiển phát/dừng/chuyển bài.

---

## Quy ước khi thêm màn hình mới

1. Tạo file `.tsx` trong `app/` (tên file = path). Dùng `[param].tsx` cho route động.
2. Nếu màn có trong thanh tab → thêm file vào `(tabs)/` và khai báo `<Tabs.Screen>` trong `(tabs)/_layout.tsx`.
3. Nếu là màn full-screen độc lập → khai báo `<Stack.Screen>` trong `_layout.tsx`.
4. Import code dùng lại bằng alias `@/` (vd `import VideoCard from '@/components/VideoCard'`).
5. Điều hướng bằng `useRouter()` + `router.push(...)`; lấy tham số bằng `useLocalSearchParams()`.
6. Mở video bằng `usePlayer().open(video)` thay vì điều hướng sang trang riêng.
