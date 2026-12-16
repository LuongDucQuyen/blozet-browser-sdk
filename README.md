# Blozet Browser SDK · Release V1

Browser SDK cho publisher, viewer, chat và ghi HLS. Release V1 dùng package
`@blozet/blozet-browser-sdk` trên npmjs.com.

## Cài đặt

```sh
npm install --save-exact @blozet/blozet-browser-sdk@1.0.0
```

Import `BlozetLive` từ `@blozet/blozet-browser-sdk`. Copy toàn bộ
`dist/assets/` từ package vào `public/blozet-live/` và cấu hình
`assetsBaseUrl: '/blozet-live/'`. Bundle và assets phải cùng version.

Dùng Chrome desktop 142 trở lên. Phục vụ app qua HTTPS hoặc loopback khi
phát triển. Cấu hình COOP `same-origin`, COEP `require-corp` và MIME
`application/wasm` cho file WASM.

Backend cấp SDK JWT. Publisher truyền JWT vào
`publisher.start({ admission: { token } })`. Viewer truyền JWT vào
`viewer.watch(sessionId, canvas, { token })`. App có thể cấp JWT mới qua
`getReconnectToken`. Giữ khóa ký ở backend.

## App mẫu

```sh
cd consumer-smoke
npm install
npm run build
npm start
```

Mở `http://localhost:4321`. Dùng JWT publisher để Start và JWT viewer cho
đúng Session ID để Join trong tab khác. Workflow cài package từ npmjs.com
không dùng token và kiểm tra SHA-256 của bundle cùng assets theo manifest.

**Trạng thái phát hành:** metadata npm đã trỏ `latest` tới `1.0.0`.
Lượt kiểm tra từ checkout sạch `658d4c0` nhận HTTP `404` khi tải tarball
public, nên chưa xác nhận cài và build. [Log CI](verification/browser-sdk-v1-run-49743048307.log)
