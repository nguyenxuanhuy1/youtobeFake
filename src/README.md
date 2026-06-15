# `src/` — Code dùng lại (non-route)

Tất cả logic, UI và state **dùng lại nhiều nơi** nằm ở đây. Khác với `app/` (chỉ chứa route),
`src/` không tự sinh ra màn hình nào — nó được các màn trong `app/` import vào.

Import qua alias **`@/`** (trỏ tới thư mục này). Ví dụ: `import { colors } from '@/theme'`.
Alias được khai báo ở `tsconfig.json` (`paths`) và `babel.config.js` (`module-resolver`).

---

## Cấu trúc

```
src/
├── api/          # Gọi YouTube Data API v3              → api/README.md
│   └── youtube.ts
├── components/   # Component UI dùng lại                → components/README.md
│   ├── VideoCard.tsx     ShortsPlayer.tsx   CommentItem.tsx
│   ├── Header.tsx        DonateModal.tsx
├── player/       # Trình phát video (Context + host)    → player/README.md
│   ├── PlayerContext.tsx   PlayerHost.tsx   WatchDetails.tsx
├── music/        # Trình phát nhạc nền (Context)        → music/README.md
│   └── MusicContext.tsx
├── storage/      # Lớp lưu trữ AsyncStorage             → storage/README.md
│   ├── library.ts   music.ts   searchHistory.ts
├── utils/        # Hàm tiện ích                         → utils/README.md
│   └── format.ts
├── theme.ts      # Bảng màu + spacing dùng chung
└── types.ts      # Kiểu dữ liệu dùng chung
```

---

## `theme.ts` — Giao diện dùng chung
Xuất 2 object:
- `colors` — bảng màu mô phỏng dark mode YouTube (`background`, `surface`, `text`, `primary` đỏ…).
- `spacing` — thang khoảng cách chuẩn: `xs:4, sm:8, md:12, lg:16, xl:24`.

**Luôn** dùng `colors`/`spacing` thay vì hardcode màu/số trong StyleSheet để đồng bộ toàn app.

## `types.ts` — Kiểu dữ liệu dùng chung
Định nghĩa 3 type cốt lõi, dùng xuyên suốt API ↔ storage ↔ UI:
- `Video` — id, title, channel, thumbnail, publishedAt + (tuỳ chọn) viewCount/likeCount/duration/description.
- `Channel` — id, title, avatar, subscriberCount, videoCount.
- `Comment` — id, author, avatar, text, likeCount, publishedAt.

> `duration` ở dạng ISO 8601 (vd `PT4M13S`); các count ở dạng `string` (từ API). Dùng `@/utils/format` để hiển thị.

---

## Sơ đồ phụ thuộc (ai dùng ai)

```
app/* ──┬─> components/* ──> player/PlayerContext, utils/format, theme, types
        ├─> api/youtube  ──> types
        ├─> storage/*    ──> types
        ├─> player/*     ──> api/youtube, storage/library, components, utils, theme, types
        └─> music/MusicContext ──> storage/music

theme.ts, types.ts  =  lá (không phụ thuộc gì nội bộ), được mọi nơi import.
```

Đọc README của từng thư mục con để biết chi tiết API và quy ước.
