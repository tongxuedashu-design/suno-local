const get = id => document.getElementById(id);
const token = location.hash.slice(1) || sessionStorage.getItem('suno-local-token');
if (location.hash) {
  sessionStorage.setItem('suno-local-token', token);
  history.replaceState(null, '', '/');
}

const openButtons = [...document.querySelectorAll('[data-page]')];
const controls = [get('audio'), get('format'), get('browser'), get('convert'), get('quit'), ...openButtons];
let closed = false;

function status(text, error = false) {
  get('status').textContent = text;
  get('status').classList.toggle('error', error);
}

async function request(path, body) {
  const response = await fetch(path, { method: 'POST', body, headers: { Authorization: 'Bearer ' + token } });
  if (!response.ok) {
    const detail = await response.json().catch(() => ({}));
    throw new Error(detail.error || '工作台请求失败。');
  }
  return response;
}

async function action(run) {
  controls.forEach(control => { control.disabled = true; });
  try { await run(); } catch (error) { status(error.message, true); }
  finally { controls.forEach(control => { control.disabled = closed; }); }
}

for (const button of openButtons) {
  button.onclick = () => action(async () => {
    const options = new URLSearchParams({ browser: get('browser').value, page: button.dataset.page });
    await request('/open?' + options);
    status('已请求打开页面。');
  });
}

get('convert').onclick = () => action(async () => {
  const file = get('audio').files[0];
  if (!file) throw new Error('请先选择音频文件。');
  if (file.size > 200 * 1024 * 1024) throw new Error('音频文件须小于或等于 200 MB。');
  const format = get('format').value;
  const options = new URLSearchParams({ name: file.name, format });
  status('正在转换音频。');
  const response = await request('/convert?' + options, file);
  const address = URL.createObjectURL(await response.blob());
  const save = document.createElement('a');
  save.href = address;
  save.download = file.name.replace(/\.[^.]+$/, '') + '-converted.' + format;
  save.click();
  setTimeout(() => URL.revokeObjectURL(address), 10_000);
  status('转换完成，已发起保存。');
});

get('quit').onclick = () => action(async () => {
  await request('/quit');
  closed = true;
  status('工作台已关闭，可以关闭这个标签页。');
});

if (!token) {
  closed = true;
  controls.forEach(control => { control.disabled = true; });
  status('请从开始菜单重新打开工作台。', true);
}
