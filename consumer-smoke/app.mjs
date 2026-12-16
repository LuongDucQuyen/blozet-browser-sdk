import { BlozetLive } from './sdk/index.js';

const form = document.querySelector('form');
const tokenField = document.querySelector('#token');
const sessionField = document.querySelector('#session');
const status = document.querySelector('#status');
const preview = document.querySelector('#preview');
const canvas = document.querySelector('#view');
const end = document.querySelector('#end');
let sdk;
let role;
let busy = false;

function setBusy(value) {
  busy = value;
  for (const button of form.querySelectorAll('[type=submit]')) button.disabled = busy || Boolean(role);
  end.disabled = busy || !role;
}

async function dispose() {
  const instance = sdk;
  sdk = undefined;
  role = undefined;
  preview.srcObject = null;
  canvas.hidden = true;
  await instance?.destroy();
}

form.addEventListener('submit', async event => {
  event.preventDefault();
  if (busy || role) return;
  const action = event.submitter.value;
  const token = tokenField.value.trim();
  const sessionId = sessionField.value.trim();
  if (action === 'join' && !sessionId) {
    status.textContent = 'Nhập Session ID để Join.';
    return;
  }
  tokenField.value = '';
  setBusy(true);
  try {
    const capability = BlozetLive.capabilities({ role: action === 'start' ? 'publisher' : 'viewer' });
    if (!capability.supported) throw new Error('Thiếu API: ' + capability.missing.join(', '));
    sdk = await BlozetLive.create({
      assetsBaseUrl: new URL('./sdk/assets/', location.href).pathname,
      runtime: { development: false, allowLocalHttp: false, frontendPort: Number(location.port || 443), tls: { mode: 'system' } },
    });
    const instance = sdk;
    sdk.on('state', state => {
      const current = state[action === 'start' ? 'publisher' : 'viewer'];
      status.textContent = current.error?.code ?? current.phase;
      if (action === 'start' && current.sessionId) sessionField.value = current.sessionId;
    });
    if (action === 'start') {
      role = 'publisher';
      await sdk.publisher.start({ title: 'Browser SDK demo', video: true, audio: true, admission: { token } });
      preview.srcObject = sdk.publisher.preview();
    } else {
      role = 'viewer';
      canvas.hidden = false;
      void instance.viewer.watch(sessionId, canvas, { token }).catch(error => {
        if (sdk === instance) status.textContent = error.code ?? error.message;
      });
    }
  } catch (error) {
    status.textContent = error.code ?? error.message;
    await dispose();
  } finally {
    setBusy(false);
  }
});

end.addEventListener('click', async () => {
  if (busy || !sdk) return;
  setBusy(true);
  try {
    if (role === 'publisher') await sdk.publisher.stop();
    else await sdk.viewer.leave();
    status.textContent = 'Đã kết thúc.';
  } catch (error) {
    status.textContent = error.code ?? error.message;
  } finally {
    try { await dispose(); } finally { setBusy(false); }
  }
});
