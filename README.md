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

## Nghiệm thu phân phối 0.5.40

Repo `blozet-browser-sdk` có role **Read** trong **Manage Actions access** của
package `@luongducquyen/blozet-live-sdk`. Workflow dùng `contents: read` và
`packages: read`.

Run **49722892577 PASS** từ checkout sạch `2143acc`. Cùng một `GITHUB_TOKEN`
cài được stable `0.5.40`, nhận HTTP `200` khi đọc repo phân phối và HTTP
`404` khi đọc repo source `Blast-live-sdk`.

[Log nghiệm thu](verification/browser-sdk-0.5.40-run-49722892577.log) · [GitHub Actions](https://github.com/LuongDucQuyen/blozet-browser-sdk/actions/runs/49722892577)

## App mẫu Browser

`consumer-smoke/` ghim SDK stable `0.5.40`. Từ thư mục đó, nạp
`NODE_AUTH_TOKEN` có quyền đọc package rồi chạy `npm install`,
`npm run build` và `npm start`. Mở `http://localhost:4321`.
Dùng JWT publisher để Start. Mở tab khác, dùng JWT viewer cho đúng Session ID để Join.
Workflow build và xác minh SHA-256 của bundle cùng tài nguyên SDK trong output.

Lượt build **49723648326 PASS** từ checkout sạch `5f8f187`. Workflow dùng
`GITHUB_TOKEN` của repo phân phối để cài stable `0.5.40` và đọc repo source
`Blast-live-sdk`, nhận HTTP `404` ở bước đọc source.

Bundle có SHA-256
`f29287373c119c87a8ae5a3bc4997e3bb17bb81c13b947ce0b0b07d556fcd475`.
Cả **23 assets** trong output khớp manifest SDK.

[Log build](verification/browser-sdk-0.5.40-sample-run-49723648326.log) · [GitHub Actions](https://github.com/LuongDucQuyen/blozet-browser-sdk/actions/runs/49723648326)
