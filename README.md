# Blozet Browser SDK

Repo private dành cho tích hợp Browser SDK. Gói SDK được phân phối qua GitHub Packages. Consumer cần quyền đọc package và token có `read:packages` để cài đặt.

## Cài bản stable 0.5.40

Thêm cấu hình sau vào `.npmrc` và nạp `GITHUB_PACKAGES_TOKEN` từ môi trường shell hoặc secrets của CI.

```ini
@luongducquyen:registry=https://npm.pkg.github.com/
//npm.pkg.github.com/:_authToken=${GITHUB_PACKAGES_TOKEN}
```

```sh
npm install --save-exact @luongducquyen/blozet-live-sdk@0.5.40
```

Import `BlozetLive` từ `@luongducquyen/blozet-live-sdk`. Copy toàn bộ `dist/assets/` từ package vào `public/blozet-live/` và dùng `/blozet-live/` làm `assetsBaseUrl`. Bundle và assets phải cùng phiên bản.

Dùng Chrome desktop 142 trở lên. Phục vụ app qua HTTPS hoặc loopback khi phát triển. Cấu hình COOP `same-origin`, COEP `require-corp` và MIME `application/wasm` cho file WASM.

BE của app cấp SDK JWT cho publisher và viewer. Publisher truyền JWT qua `publisher.start({ admission: { token } })`. Viewer truyền JWT qua `viewer.watch(sessionId, canvas, { token })`. App có thể cấp JWT mới qua callback `getReconnectToken`. Giữ khóa ký và token registry ở phía server hoặc CI.

## Lịch sử phiên bản

- **0.5.40** · Bản stable đã publish và cài kiểm chứng từ GitHub Packages. Bundle chỉ đổi chuỗi version so với 0.5.39. [Bằng chứng phát hành](https://github.com/LuongDucQuyen/Blast-live-sdk/actions/runs/49702119248)
- **0.5.39** · Giữ playlist HLS trên OPFS để retry bước chốt. SDK dọn dữ liệu local sau khi server xác nhận `ready`. [Bằng chứng phát hành](https://github.com/LuongDucQuyen/Blast-live-sdk/actions/runs/49492788503)
