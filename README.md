# @blozet/blozet-browser-sdk 1.0.1

The Blozet Browser SDK supports live publishing and viewing, chat, thumbnails, and HLS recording.

- [Browser sample app](consumer-smoke)
- [JWT and reconnect](#start-and-join-with-app-issued-jwts)
- [Troubleshooting and cleanup](#troubleshooting-and-cleanup)

## Install and copy assets

Run these commands from your app root:

```sh
npm install --save-exact @blozet/blozet-browser-sdk@1.0.1
node -e "require('node:fs').cpSync('node_modules/@blozet/blozet-browser-sdk/dist/assets', 'public/blozet-live', { recursive: true })"
```

The package is public on npmjs.com. The copy command works on Windows, macOS,
and Linux. Run it before your app build whenever you update the SDK. Use
`assetsBaseUrl: '/blozet-live/'` and deploy the bundle and assets together
from the same SDK version.

Use desktop Chrome 142 or later. Serve your app over HTTPS or develop on
loopback. Set `Cross-Origin-Opener-Policy: same-origin` and
`Cross-Origin-Embedder-Policy: require-corp`. Serve WASM as `application/wasm`.

## Check capabilities before Start or Join

```ts
import { BlozetLive } from '@blozet/blozet-browser-sdk';

const publisher = BlozetLive.capabilities({ role: 'publisher', video: true, audio: true });
const viewer = BlozetLive.capabilities({ role: 'viewer' });

startButton.disabled = !publisher.supported;
joinButton.disabled = !viewer.supported;
if (!publisher.supported) console.warn(publisher.missing);
if (!viewer.supported) console.warn(viewer.missing);
```

Use your app's Start and Join buttons. Pass the same camera and microphone
options you plan to use at Start. This check can run before SDK creation or
token issuance. Device permission is requested when the app opens the device.

## Start and Join with app-issued JWTs

Your backend checks the user's permissions and issues the appropriate SDK JWT.
Pass it directly in the admission options. The SDK uses
`https://cp.blozet.com` by default and takes the Data Plane URL from admission.

```ts
import { BlozetLive, type DirectAdmissionOptions } from '@blozet/blozet-browser-sdk';

const sdk = await BlozetLive.create({
  assetsBaseUrl: '/blozet-live/',
  runtime: {
    development: false,
    allowLocalHttp: false,
    frontendPort: Number(location.port || 443),
    tls: { mode: 'system' },
  },
});

// Implement this endpoint in your app backend.
async function issueJwt(body: object, signal?: AbortSignal): Promise<string> {
  const response = await fetch('/api/live-token', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
    signal,
  });
  if (!response.ok) throw new Error('Token request failed: ' + response.status);
  const { token } = await response.json();
  if (typeof token !== 'string' || !token) throw new Error('Missing SDK JWT');
  return token;
}

const getReconnectToken: NonNullable<DirectAdmissionOptions['getReconnectToken']> =
  (target, signal) => issueJwt({ flow: 'reconnect', ...target }, signal);

// Call from your Start button. Provide a video element for local preview.
async function startLive(preview: HTMLVideoElement) {
  const token = await issueJwt({ flow: 'publisher', intentId: crypto.randomUUID() });
  await sdk.publisher.start({
    title: 'Live',
    video: true,
    audio: true,
    recordHls: true,
    admission: { token, getReconnectToken },
  });

  preview.muted = true;
  preview.playsInline = true;
  preview.srcObject = sdk.publisher.preview();
  await preview.play();
}

// Call from your Join button on the viewer page.
async function joinLive(sessionId: string, canvas: HTMLCanvasElement) {
  const token = await issueJwt({ flow: 'viewer', sessionId, intentId: crypto.randomUUID() });
  void sdk.viewer.watch(sessionId, canvas, { token, getReconnectToken })
    .catch(console.error);
}
```

For publisher requests, send `flow` and `intentId`. Viewer requests also
include `sessionId`. For reconnect, the callback receives `intentId`,
`sessionId`, `participantId`, and `role`, plus an `AbortSignal` as a
separate argument. Recheck access and return a fresh JWT for that target.
Keep signing keys in your backend.

For the application bearer flow, set `runtime.consumerOrigin` to your
backend origin and call `await sdk.authenticate(applicationBearer)` before
Start or Join. The SDK then calls the backend token endpoints.

## Live state and viewer audio

```ts
const offState = sdk.on('state', ({ publisher, viewer }) => {
  console.log(publisher.phase, publisher.sessionId, viewer.phase);
});

const offFrame = sdk.on('firstVideoFrame', ({ sessionId }) => {
  console.log('Viewer drew the first frame', sessionId);
});

// Call from an Enable audio button if autoplay is blocked.
async function enableAudio() {
  await sdk.viewer.startAudio();
}
```

The phases are `idle`, `preparing`, `ready`, `live`, `reconnecting`,
`ended`, and `error`. Read `sdk.state()` for the current snapshot.
Use `attachmentGeneration` to follow reconnects. Use `firstVideoFrame`
to detect the first rendered frame.

## Camera and microphone

After Start, call `sdk.publisher.camera(false)` or
`sdk.publisher.microphone(false)` to disable the corresponding track.
Pass `true` to enable it again. Use `sdk.devices.list('videoinput')` and
`sdk.devices.list('audioinput')` to list devices, then pass the chosen
`deviceId` to `setCameraDevice()` or `setMicrophoneDevice()` on the publisher.

## Publisher thumbnail

Add `thumbnail` to your Start options. Choose a file from an input or ask the
SDK to capture a frame from the camera preview.

```ts
const offThumbnail = sdk.on('thumbnail', event => {
  if (event.status === 'failed') console.warn(event.code, event.httpStatus);
});

// Pass this object as publisher.start({ ..., thumbnail }).
const thumbnail = {
  source: 'file' as const,
  file: selectedFile,
  uploadUrl: '/api/session-thumbnail',
  applicationBearer,
};
```

For automatic capture, set `source: 'preview'` and omit `file`. The SDK sends
JPEG with `Content-Type: image/jpeg`, the app bearer in `Authorization`, and
the live session ID in `X-Session-Id`. The backend checks publisher access.
The upload runs in the background. Handle a thumbnail failure separately from
live state and call `offThumbnail()` when removing the listener.

## Chat

Get chat admission for the current session and participant from your backend.
Pass the admission, scope, trusted origins and TLS settings to
`sdk.chat.connectChat(options)`. Subscribe to `sdk.chat.on('message', handler)`,
then send messages once the connection reports `canSend`.

```ts
const result = await sdk.chat.sendMessage({
  text: 'Hello!',
  name: 'Mai',
  avatar: 'https://example.com/avatars/mai.png',
  payload: { badge: 'host' },
});

if (result.state === 'unknown') {
  await sdk.chat.retryMessage(result.clientMessageId);
}
```

Only `text` is required in this example. Treat metadata as display data and use
`senderParticipantId` and `senderRole` to identify the sender. Retry with the
same message ID. Disconnect with `sdk.chat.disconnectChat()` when leaving chat.

## Record and play HLS

Set `recordHls: true` at Start and save `sdk.publisher.recording().id`
before Stop. Await `sdk.publisher.stop()` to finalize the local recording.

```ts
const recordingId = sdk.publisher.recording().id;
await sdk.publisher.stop();

if (recordingId) {
  const recording = await sdk.hls.get(recordingId);
  if (recording?.finalized) {
    const playback = await sdk.hls.play(playbackVideo, recordingId);
    await playback.ready;
    // Call playback.destroy() when closing the player.
  }
}
```

Provide an HTML video element as `playbackVideo`. Use `sdk.hls.export(id)`
to read the local playlist and segments or `sdk.hls.delete(id)` to remove a
local recording.

### Upload recordings and clean up OPFS

Use `sdk.hls.uploadCommitted(recordingId, options)` to upload completed
`.ts` segments during the live session. Supply the session ID, an upload
ticket callback (`getTicket`), and a bandwidth callback
(`waitForBandwidth`) so the app can prioritize live media.

After Stop, keep the SDK instance available until the upload returns
`ready: true`. The Control Plane verifies all segments and creates the final
`index.m3u8`. If an upload or finalization fails, retry with the same session
and recording IDs. The SDK keeps the local data needed for retry and clears it
after the server reports `ready`. For cloud playback, obtain playback
authorization and use the playback URL from the Control Plane.

## Troubleshooting and cleanup

- `UNSUPPORTED`: Check `missingCapabilities` and the browser configuration.
- `BUSY`: Wait for the previous SDK instance to finish `destroy()`.
- `OPFS_UNAVAILABLE` or `SQLITE_WASM_UNAVAILABLE`: Check browser storage,
  isolation headers and the deployed SQLite WASM asset.
- `FFMPEG_WASM_UNAVAILABLE`: Check the FFmpeg assets or retry Start with
  `recordHls: false` when recording is optional.
- Admission errors: Check the JWT role, scope and expiration. For network
  errors, inspect the HTTPS request and CORS preflight in DevTools.

Call `sdk.viewer.leave()` when leaving a stream or
`sdk.publisher.stop()` when ending publication. Remove event listeners
with their unsubscribe functions, then `await sdk.destroy()` when the
instance is no longer needed. The viewer reuses its audio resources across
Join/Leave and releases them on destroy.

## Run the browser sample

```sh
cd consumer-smoke
npm install
npm run build
npm start
```

Open `http://localhost:4321`. Start with a publisher JWT, then open another
tab and join using a viewer JWT for the same session.
