# `src/storage/` — Lưu trữ cục bộ (AsyncStorage)

Lớp bao quanh [`@react-native-async-storage/async-storage`](https://react-native-async-storage.github.io/async-storage/).
Mọi dữ liệu lưu trên máy đều đi qua đây — màn hình KHÔNG gọi `AsyncStorage` trực tiếp.

Tất cả key đều có tiền tố **`@mytube/`** để tránh đụng key của app khác.

---

## 3 module

### `library.ts` — Thư viện video
Quản lý 4 danh sách `Video[]`, kiểu `ListKey = 'history' | 'watchLater' | 'liked' | 'saved'`.

| Hàm | Mô tả |
|---|---|
| `getList(key)` | Đọc danh sách |
| `addToList(key, video)` | Thêm lên đầu, loại trùng theo `id` |
| `removeFromList(key, id)` | Xoá theo id |
| `isInList(key, id)` | Kiểm tra có trong danh sách chưa |
| `toggleInList(key, video)` | Bật/tắt; trả `boolean` trạng thái mới |
| `clearList(key)` | Xoá sạch danh sách |

- Giới hạn `CAP = 200` mục/danh sách để không phình bộ nhớ.
- Dùng bởi: `WatchDetails` (ghi history + nút Thích/Xem sau/Lưu) và màn `library.tsx`.

### `music.ts` — Danh sách nhạc cục bộ
Kiểu `Track = { id, uri, name }`. Hai hàm: `getTracks()` và `saveTracks(list)`.
Dùng bởi `MusicContext` (xem [`../music/README.md`](../music/README.md)).

### `searchHistory.ts` — Lịch sử tìm kiếm
Lưu tối đa `CAP = 12` từ khoá gần nhất (mới nhất trước, không trùng, không phân biệt hoa thường).

| Hàm | Mô tả |
|---|---|
| `getSearchHistory()` | Đọc lịch sử |
| `addSearchHistory(query)` | Thêm từ khoá (chuẩn hoá + dedupe + cắt theo CAP) |
| `removeSearchHistory(query)` | Xoá một từ khoá |

Dùng bởi màn `search.tsx`.

---

## Quy ước

- Mọi hàm đều `async` và **không ném lỗi** — bọc `try/catch`, lỗi thì trả giá trị rỗng/bỏ qua (UI không vỡ).
- Dữ liệu lưu dạng JSON string. Type tham chiếu `@/types` (`Video`) hoặc type cục bộ (`Track`).
- Khi thêm loại lưu trữ mới: tạo module riêng, đặt key có tiền tố `@mytube/`, giữ cùng phong cách an toàn-lỗi.
