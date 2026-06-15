# MyTube 📱

Ứng dụng di động **clone giao diện YouTube**, dùng **YouTube Data API v3** chính thức.
Xây bằng **Expo (SDK 54) + React Native 0.81 + TypeScript** với `expo-router` (file-based routing).

> ⚠️ **Về quảng cáo & cách phát video:** App phát video **chỉ bằng player gốc** (`expo-video`), KHÔNG dùng iframe →
> **không có quảng cáo**. Link luồng được lấy từ một **server riêng** chạy `yt-dlp` — xem
> [`server/README.md`](server/README.md). **Phải bật server này thì video mới phát được.**
>
> Cách này **vi phạm Điều khoản YouTube** — chỉ dùng cá nhân. Khi server tắt/chưa cấu hình, app hiện nút
> **"Thử lại"** (không fallback iframe). Metadata (tiêu đề, bình luận, kênh…) vẫn lấy từ API YouTube chính thức.

---

## 🤖 Đọc nhanh cho bot / AI agent

> Phần này giúp một AI agent nắm dự án trong ~30 giây. Mỗi thư mục lớn đều có **README riêng** —
> đọc README của thư mục trước khi sửa code trong đó.

- **Loại dự án:** Expo / React Native (mobile, chạy iOS + Android + Web qua Metro).
- **Ngôn ngữ:** TypeScript. **Điểm vào:** `expo-router/entry` (xem `package.json` → `main`).
- **Routing:** file-based — mọi file trong `app/` là 1 route. Xem [`app/README.md`](app/README.md).
- **Logic & UI dùng lại:** nằm trong `src/`. Xem [`src/README.md`](src/README.md).
- **Alias import:** `@/*` → `src/*` (cấu hình ở `tsconfig.json` + `babel.config.js`).
- **Nguồn dữ liệu:** YouTube Data API v3, gói gọn trong [`src/api/youtube.ts`](src/api/README.md).
- **Lưu trữ cục bộ:** `AsyncStorage`, gói trong [`src/storage/`](src/storage/README.md).
- **State toàn cục:** 2 React Context — trình phát video & trình phát nhạc nền (xem `src/player`, `src/music`).
- **Biến môi trường:** bắt buộc có `EXPO_PUBLIC_YOUTUBE_API_KEY` trong `.env` (xem `.env.example`).

### Bản đồ thư mục

```
E:\App
├── app/                  # Các màn hình + điều hướng (expo-router)  → app/README.md
│   ├── _layout.tsx       #   Stack gốc: bọc Provider, gắn mini-player
│   ├── (tabs)/           #   5 tab dưới đáy: Trang chủ, Shorts, Ủng hộ, Tìm kiếm, Thư viện
│   ├── channel/[id].tsx  #   Trang kênh (route động)
│   └── music.tsx         #   Trình phát nhạc cục bộ (mp3 trong máy)
├── src/                  # Code dùng lại (không phải route)         → src/README.md
│   ├── api/              #   Gọi YouTube Data API                   → src/api/README.md
│   ├── components/       #   Component UI dùng lại                  → src/components/README.md
│   ├── player/           #   Context + host trình phát video        → src/player/README.md
│   ├── music/            #   Context trình phát nhạc nền            → src/music/README.md
│   ├── storage/          #   Lớp lưu trữ AsyncStorage               → src/storage/README.md
│   ├── utils/            #   Hàm tiện ích định dạng                 → src/utils/README.md
│   ├── theme.ts          #   Bảng màu + spacing dùng chung
│   └── types.ts          #   Kiểu dữ liệu dùng chung (Video, Channel, Comment)
├── assets/               # Ảnh tĩnh (mascot, mã QR ủng hộ)          → assets/README.md
├── server/               # Server bóc luồng video (yt-dlp)          → server/README.md
├── app.json              # Cấu hình Expo (tên app, quyền, plugin)
├── .env.example          # Mẫu biến môi trường (sao chép thành .env)
└── package.json          # Script + dependencies
```

---

## ✨ Tính năng

| Tính năng | Mô tả | File chính |
|---|---|---|
| 🏠 Trang chủ | Video thịnh hành theo khu vực + chip lọc thể loại + infinite scroll | `app/(tabs)/index.tsx` |
| 🔍 Tìm kiếm | Tìm theo từ khoá + gợi ý tự động (autocomplete) + lịch sử tìm | `app/(tabs)/search.tsx` |
| 🎬 Shorts | Lướt video dọc toàn màn hình kiểu TikTok/Shorts | `app/(tabs)/shorts.tsx` |
| ▶️ Xem video | Mini-player nổi, vuốt thu nhỏ/phóng to, thông tin + bình luận + video liên quan | `src/player/` |
| 📺 Trang kênh | Avatar, số người đăng ký, danh sách video của kênh | `app/channel/[id].tsx` |
| 📚 Thư viện | Lịch sử, Xem sau, Đã thích, Đã lưu (lưu cục bộ) | `app/(tabs)/library.tsx` |
| 🎵 Nhạc nền | Phát file mp3 trong máy, chạy nền khi tắt màn hình | `app/music.tsx`, `src/music/` |
| ☕ Ủng hộ | Popup mã QR ủng hộ tác giả | `src/components/DonateModal.tsx` |

---

## 🚀 Cài đặt & chạy

```bash
# 1. Cài dependencies
npm install

# 2. Đồng bộ phiên bản native cho đúng SDK (khuyên dùng)
npx expo install --fix

# 3. Tạo file .env từ mẫu rồi điền API key
cp .env.example .env
#    -> mở .env, điền EXPO_PUBLIC_YOUTUBE_API_KEY
#       và EXPO_PUBLIC_STREAM_SERVER=http://<IP-LAN-máy-bạn>:8080

# 4. Bật server bóc luồng video (cửa sổ terminal RIÊNG, để chạy nền)
cd server && npm install && npm start    # xem server/README.md để biết chi tiết
#    -> phải chạy server này thì video mới phát được (không quảng cáo)

# 5. Chạy app (terminal khác, ở thư mục gốc)
npm start          # mở Metro bundler
# hoặc: npm run android | npm run ios | npm run web
```

> 📺 **Quan trọng:** App lấy link video từ server ở bước 4. Nếu không bật server (hoặc sai IP trong `.env`),
> video sẽ báo "Không tải được". Xem hướng dẫn đầy đủ + khắc phục sự cố trong [`server/README.md`](server/README.md).

Sau khi `npm start`: quét QR bằng app **Expo Go** trên điện thoại, hoặc nhấn `a` (Android) / `i` (iOS) / `w` (Web).

---

## 🔑 Lấy YouTube API Key

1. Vào https://console.cloud.google.com/
2. Tạo project mới
3. **APIs & Services → Library** → bật **YouTube Data API v3**
4. **Credentials → Create credentials → API key**
5. Copy key vào `EXPO_PUBLIC_YOUTUBE_API_KEY` trong file `.env`

> Hạn mức miễn phí: **10.000 đơn vị/ngày**. Mỗi lần search tốn ~100 đơn vị; lấy danh sách video ~1–5 đơn vị.
> Gợi ý tìm kiếm (`getSuggestions`) **không tốn quota** vì dùng endpoint công khai của Google.

---

## 🧱 Kiến trúc tổng quan

```
                ┌─────────────────────────────────────────┐
                │              app/_layout.tsx             │
                │  MusicProvider → PlayerProvider → Stack  │
                │            + <PlayerHost/> (nổi)         │
                └────────────────┬────────────────────────┘
                                 │
        ┌────────────────────────┼────────────────────────┐
        │                        │                         │
   app/(tabs)/*            app/channel/[id]            app/music
   (5 màn tab)             (trang kênh)              (nhạc cục bộ)
        │                        │                         │
        └──────────┬─────────────┴───────────┐             │
                   │                          │             │
            src/components/*           src/api/youtube   src/music/
            (VideoCard, …)             (gọi REST API)    MusicContext
                   │                          │
            src/player/PlayerContext    src/storage/*  (AsyncStorage)
            (open/minimize/close)
```

**Luồng xem video:** chạm `VideoCard` → `usePlayer().open(video)` → `PlayerHost` render trình phát nổi →
`VideoSurface` gọi `src/api/stream` → **server `yt-dlp`** trả link luồng → `expo-video` phát (không ad).
`WatchDetails` tải chi tiết/bình luận/liên quan (qua API chính thức) và ghi vào lịch sử.

```
   App (điện thoại)                         server/ (máy tính, cùng Wi-Fi)
   ─────────────────                        ────────────────────────────
   VideoSurface ──GET /resolve/<id>──►  Node + yt-dlp.exe (-f b, 360p muxed)
                                              │
                ◄──── { url } ────────────────┘
   expo-video ──phát mp4 trực tiếp từ──►  googlevideo.com   (KHÔNG quảng cáo)
```

---

## 🎯 Cách xử lý chặn quảng cáo (lịch sử quyết định)

Mục này ghi lại **vì sao** kiến trúc phát video lại như hiện tại, để người sau (hoặc AI agent) không đi lại
vào ngõ cụt. Mục tiêu: **xem video không quảng cáo**.

| # | Cách đã thử | Kết quả | Vì sao bỏ |
|---|---|---|---|
| 1 | **iframe chính thức** (`react-native-youtube-iframe`) | Luôn chạy nhưng **CÓ quảng cáo** | Dùng player của YouTube → bắt buộc có ad, không chặn được |
| 2 | **Server Piped công cộng** | ❌ Hỏng | Test 8 server (Piped + Invidious) → gần như **chết/bị Google chặn hết** (2024–2025) |
| 3 | **`youtubei.js` (server JS thuần)** | ❌ Hỏng | YouTube đổi mã player → **"Failed to extract signature decipher algorithm"**, đa số video không có luồng (chỉ ~1/5 ra HLS) |
| 4 | **`yt-dlp` (server, hiện tại)** ✅ | **Chạy được mọi video** | Công cụ chuẩn, cộng đồng vá liên tục; bản `.exe` không cần Python |

**Kết luận quan trọng:**
- **Không có cách client-only nào còn chạy.** Phát không-ad bắt buộc cần một **server riêng** bóc luồng
  (vì còn 3 bức tường: giải chữ ký, biến đổi tham số `n`, và PoToken chống bot — đều cần chạy JS của YouTube).
- App **không fallback về iframe** nữa: nếu server tắt thì hiện nút "Thử lại" (quyết định của người dùng:
  thà không xem còn hơn xem có quảng cáo).
- **Đánh đổi:** chất lượng hiện **360p** (dùng `yt-dlp -f b` = bản gộp sẵn, không cần ffmpeg) và **phải bật server**.

Chi tiết kỹ thuật server: [`server/README.md`](server/README.md).

---

## 📦 Thư viện chính

| Gói | Vai trò |
|---|---|
| `expo-router` | Điều hướng file-based |
| `expo-video` | Phát luồng video trực tiếp (player gốc, không quảng cáo) |
| `yt-dlp` *(server/)* | Bóc link luồng video YouTube (chạy ở `server/`, không cần Python) |
| `react-native-reanimated` + `react-native-gesture-handler` | Animation mini-player + cử chỉ vuốt |
| `@react-native-async-storage/async-storage` | Lưu trữ cục bộ |
| `expo-audio` | Phát nhạc nền (background audio) |
| `expo-document-picker` + `expo-file-system` | Chọn file mp3 từ máy |
| `axios` | Gọi HTTP tới YouTube API |
| `@expo/vector-icons` | Bộ icon (Ionicons) |

---

## 🗺️ Hướng phát triển tiếp

- Đăng nhập OAuth để lấy subscriptions / playlist thật của người dùng
- Đồng bộ Thư viện lên cloud thay vì chỉ lưu cục bộ
- Tải video nhạc về nghe offline
- Cải thiện gợi ý "Tiếp theo" (hiện đang search theo tên kênh vì YouTube đã gỡ `relatedToVideoId`)
