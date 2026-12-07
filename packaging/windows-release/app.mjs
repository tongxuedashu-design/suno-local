import { execFile, spawn } from 'node:child_process';
import { randomBytes } from 'node:crypto';
import { createReadStream, createWriteStream, existsSync } from 'node:fs';
import { mkdtemp, readFile, rm, stat } from 'node:fs/promises';
import { createServer } from 'node:http';
import { tmpdir } from 'node:os';
import { extname, isAbsolute, join } from 'node:path';
import { Transform } from 'node:stream';
import { pipeline } from 'node:stream/promises';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { promisify } from 'node:util';

const run = promisify(execFile);
const browserPaths = {
  edge: ['Microsoft', 'Edge', 'Application', 'msedge.exe'],
  chrome: ['Google', 'Chrome', 'Application', 'chrome.exe'],
};
const sunoPages = { create: 'https://suno.com/create', studio: 'https://suno.com/studio' };
const maxBytes = 200 * 1024 * 1024;
const extensions = new Set(['.aac', '.aif', '.aiff', '.flac', '.m4a', '.mp3', '.ogg', '.opus', '.wav']);
const formats = {
  mp3: { mime: 'audio/mpeg', codec: ['-c:a', 'libmp3lame', '-b:a', '320k'] },
  wav: { mime: 'audio/wav', codec: ['-c:a', 'pcm_s24le'] },
};

function findBrowser(browser) {
  return [process.env['ProgramFiles(x86)'], process.env.ProgramFiles, process.env.LOCALAPPDATA]
    .filter(directory => directory && isAbsolute(directory))
    .map(directory => join(directory, ...browserPaths[browser]))
    .find(existsSync);
}

async function launchBrowser(browser, url) {
  const executable = findBrowser(browser);
  if (!executable) throw new Error('请先安装所选浏览器，再试一次。');
  await new Promise((resolve, reject) => {
    const child = spawn(executable, [url], { detached: true, stdio: 'ignore' });
    child.once('error', () => reject(new Error('浏览器启动失败。')));
    child.once('spawn', () => { child.unref(); resolve(); });
  });
}

export async function startRelease({ open = true, launch = launchBrowser } = {}) {
  const assets = new Map(await Promise.all([['/', 'index.html', 'text/html'], ['/ui.js', 'ui.js', 'text/javascript']]
    .map(async ([route, name, type]) => [route, { body: await readFile(new URL(name, import.meta.url)), type }])));
  const token = randomBytes(32).toString('hex');
  const ffmpeg = fileURLToPath(new URL('./bin/ffmpeg.exe', import.meta.url));
  let host;
  let workbench;
  let converting = false;

  const server = createServer(async (req, res) => {
    res.setHeader('Cache-Control', 'no-store');
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('Referrer-Policy', 'no-referrer');
    res.setHeader('Content-Security-Policy', "default-src 'none'; script-src 'self'; style-src 'unsafe-inline'; connect-src 'self'; frame-ancestors 'none'; base-uri 'none'");
    function json(status, value) {
      res.writeHead(status, { 'Content-Type': 'application/json; charset=utf-8' });
      res.end(JSON.stringify(value));
    }
    if (req.headers.host !== host || (req.headers.origin && req.headers.origin !== 'http://' + host)) {
      return json(403, { error: '仅接受本机工作台请求。' });
    }
    const request = new URL(req.url, 'http://' + host);
    const asset = assets.get(request.pathname);
    if (req.method === 'GET' && asset) {
      res.writeHead(200, { 'Content-Type': asset.type + '; charset=utf-8' });
      return res.end(asset.body);
    }
    if (req.headers.authorization !== 'Bearer ' + token) return json(403, { error: '请重新启动工作台。' });
    if (req.method !== 'POST') return json(404, { error: '操作不存在。' });

    if (request.pathname === '/open') {
      const browser = request.searchParams.get('browser');
      const page = request.searchParams.get('page');
      if (!Object.hasOwn(browserPaths, browser) || (page !== 'workbench' && !Object.hasOwn(sunoPages, page))) {
        return json(400, { error: '浏览器或页面选项无效。' });
      }
      try {
        await launch(browser, page === 'workbench' ? workbench : sunoPages[page]);
        return json(200, { ok: true });
      } catch (error) {
        return json(400, { error: error.message });
      }
    }

    if (request.pathname === '/quit') {
      if (converting) return json(409, { error: '请等音频转换结束。' });
      json(200, { ok: true });
      return server.close();
    }

    if (request.pathname !== '/convert') return json(404, { error: '操作不存在。' });
    const format = request.searchParams.get('format');
    const extension = extname(request.searchParams.get('name') || '').toLowerCase();
    const length = Number(req.headers['content-length']);
    if (!Object.hasOwn(formats, format) || !extensions.has(extension)) {
      return json(400, { error: '请选择支持的本地音频和输出格式。' });
    }
    if (!Number.isSafeInteger(length) || length < 1 || length > maxBytes) {
      return json(413, { error: '音频文件大小须在 1 字节到 200 MB 之间。' });
    }
    if (converting) return json(409, { error: '已有音频正在转换。' });
    converting = true;
    let directory;
    try {
      directory = await mkdtemp(join(tmpdir(), 'suno-local-'));
      const input = join(directory, 'input' + extension);
      const output = join(directory, 'output.' + format);
      const audio = formats[format];
      let received = 0;
      const limit = new Transform({
        transform(chunk, encoding, callback) {
          received += chunk.length;
          callback(received > maxBytes ? new Error('文件过大。') : null, chunk);
        },
      });
      await pipeline(req, limit, createWriteStream(input, { flags: 'wx' }));
      await run(ffmpeg, [
        '-nostdin', '-v', 'error', '-protocol_whitelist', 'file,pipe', '-format_whitelist',
        'aac,aiff,flac,mov,mp4,m4a,3gp,3g2,mj2,mp3,ogg,wav,matroska,webm',
        '-i', input, '-map', '0:a:0', '-vn', ...audio.codec, output,
      ], { timeout: 300_000, windowsHide: true });
      res.writeHead(200, { 'Content-Type': audio.mime, 'Content-Length': (await stat(output)).size });
      await pipeline(createReadStream(output), res);
    } catch {
      if (!res.headersSent && !res.destroyed) json(400, { error: '转换失败，请检查音频格式或文件是否损坏。' });
    } finally {
      if (directory) await rm(directory, { recursive: true, force: true }).catch(() => {});
      converting = false;
    }
  });

  await new Promise((resolve, reject) => {
    server.once('error', reject);
    server.listen(0, '127.0.0.1', resolve);
  });
  host = '127.0.0.1:' + server.address().port;
  workbench = 'http://' + host + '/#' + token;
  if (open) {
    execFile(process.env.ComSpec || 'cmd.exe', ['/d', '/s', '/c', 'start "" "' + workbench + '"'],
      { windowsHide: true, windowsVerbatimArguments: true },
      error => { if (error) console.error('工作台打开失败。'); });
  }
  return { server, url: workbench };
}

if (process.argv[1] && pathToFileURL(process.argv[1]).href === import.meta.url) {
  const { server } = await startRelease();
  process.on('SIGINT', () => server.close());
  process.on('SIGTERM', () => server.close());
}
