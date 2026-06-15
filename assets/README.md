# `assets/` — Tài nguyên tĩnh

Ảnh và file tĩnh được đóng gói vào app (theo `assetBundlePatterns: ["**/*"]` trong `app.json`).

```
assets/
└── images/
    ├── an-xin.png    # Mascot "ăn xin" — icon tab "Ủng hộ" + ảnh trong DonateModal
    └── qr.jpg        # Mã QR ủng hộ tác giả (hiển thị trong DonateModal)
```

## Cách dùng
Import bằng `require` với đường dẫn tương đối (KHÔNG dùng alias `@/` cho asset):

```tsx
<Image source={require('../../assets/images/qr.jpg')} />
```

Đang được dùng tại: `src/components/DonateModal.tsx` và `app/(tabs)/_layout.tsx` (icon tab Ủng hộ).

## Khi thêm asset mới
- Đặt vào thư mục con hợp lý (vd `images/`, `fonts/`).
- Tham chiếu bằng `require(...)` đường dẫn tương đối từ file dùng nó.
- Asset sẽ tự được bundle nhờ cấu hình `assetBundlePatterns` trong `app.json`.
