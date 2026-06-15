# `src/components/` — Component UI dùng lại

Các component React Native dùng lại ở nhiều màn hình. Mỗi file export 1 component mặc định,
nhận props rõ ràng, và style bằng `StyleSheet` dùng `colors`/`spacing` từ `@/theme`.

---

## Danh sách component

| Component | Props | Vai trò |
|---|---|---|
| `VideoCard` | `{ video: Video }` | Thẻ video (thumbnail + thời lượng + tiêu đề + kênh + lượt xem). Chạm → mở trình phát qua `usePlayer().open()`. Chạm avatar → mở trang kênh. |
| `ShortsPlayer` | `{ videoId, width, height }` | Trình phát cho tab Shorts: dùng player gốc `expo-video` (không iframe, không ad), bóc luồng qua `resolveStream`, `contentFit="cover"` lấp đầy màn, lặp liên tục, ẩn điều khiển. |
| `CommentItem` | `{ comment: Comment }` | Một dòng bình luận: avatar + tên + thời gian + nội dung + lượt thích. |
| `Header` | *(không)* | Thanh đầu trang chủ: logo "MyTube" + nút mở tìm kiếm. |
| `DonateModal` | `{ visible, onClose }` | Popup ủng hộ: mascot + mã QR (ảnh trong `assets/images/`). Mở từ tab "Ủng hộ". |

---

## Quy ước

- **Phụ thuộc:** component có thể dùng `@/theme`, `@/utils/format`, `@/types`, và hook `usePlayer()`/`useRouter()`.
  Hạn chế gọi API trực tiếp trong component nhỏ — để màn hình (trong `app/`) lo việc tải dữ liệu.
- **Mở video:** dùng `usePlayer().open(video)` (mini-player), KHÔNG `router.push` sang trang xem riêng —
  app dùng một trình phát nổi duy nhất (xem [`../player/README.md`](../player/README.md)).
- **Style:** luôn lấy màu/khoảng cách từ `@/theme`; mỗi component giữ `StyleSheet` riêng ở cuối file.
- **Ảnh tĩnh** import bằng `require('../../assets/images/...')` (xem [`../../assets/README.md`](../../assets/README.md)).

## Khi thêm component mới
1. 1 file = 1 component, export default, đặt tên `PascalCase.tsx`.
2. Khai báo props bằng type inline hoặc `type Props = {...}`.
3. Tách `StyleSheet.create(...)` xuống cuối file, dùng `colors`/`spacing`.
