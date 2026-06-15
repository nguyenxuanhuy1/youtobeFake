# `src/utils/` — Hàm tiện ích

Hàm thuần (pure functions), không phụ thuộc React, dùng để **định dạng dữ liệu thô từ API** sang
chuỗi hiển thị tiếng Việt.

---

## `format.ts`

| Hàm | Vào | Ra | Ví dụ |
|---|---|---|---|
| `formatViews(count?)` | chuỗi số lượt xem | "… lượt xem" rút gọn | `"1234567"` → `"1.2 Tr lượt xem"` |
| `timeAgo(iso?)` | ngày ISO 8601 | thời gian tương đối | `"2026-06-12..."` → `"3 ngày trước"` |
| `formatDuration(iso?)` | thời lượng ISO 8601 | "h:mm:ss" / "m:ss" | `"PT4M13S"` → `"4:13"` |

- Đơn vị rút gọn tiếng Việt: `N` (nghìn), `Tr` (triệu), `Tỷ`.
- Tất cả nhận tham số **optional** và trả `""` khi thiếu/không hợp lệ → an toàn khi gọi với dữ liệu chưa có.

Dùng bởi: `VideoCard`, `CommentItem`, `WatchDetails`, `channel/[id].tsx`.

> Lưu ý: hàm định dạng thời gian của **trình phát nhạc** (mm:ss) nằm riêng trong `app/music.tsx` (hàm `fmt`),
> không ở đây.
