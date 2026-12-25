import {execFileSync} from 'node:child_process';
import {existsSync} from 'node:fs';
import {homedir} from 'node:os';
import {fileURLToPath} from 'node:url';
import {setTimeout as delay} from 'node:timers/promises';

const paths = [`${homedir()}/Desktop/ChatGPT.app`, '/Applications/ChatGPT.app'];
const port = 9341;
const bundled = new URL('./scripts/theme.mjs', import.meta.url);
const cli = fileURLToPath(existsSync(bundled) ? bundled : new URL('../scripts/theme.mjs', import.meta.url));
const run = (program, ...args) => execFileSync(program, args, {encoding:'utf8', stdio:['ignore','pipe','pipe'], timeout:18000}).trim();
const theme = action => JSON.parse(run(process.execPath, cli, action, `--port=${port}`));

function connection() {
  const processes = run('/bin/ps', '-axo', 'pid=,ppid=,comm=').split('\n')
    .map(line => line.trim().match(/^(\d+)\s+(\d+)\s+(.+)$/)).filter(Boolean);
  const apps = processes.filter(([, , ,cmd]) => paths.some(p => cmd === `${p}/Contents/MacOS/ChatGPT`));
  if (apps.length > 1) throw Error('有多个 ChatGPT 正在运行，请先退出多余的应用。');
  const pid = apps[0]?.[1];
  const path = apps[0]?.[3].split('/Contents/')[0];
  if (path && !isCompatible(path)) throw Error('正在运行的 ChatGPT 不支持此主题。');
  let sockets;
  try {
    sockets = run('/usr/sbin/lsof','-nP',`-iTCP:${port}`,'-sTCP:LISTEN','-Fpn');
  } catch (e) {
    if (e.status === 1 && !e.stderr) return {path, ready:false};
    throw e;
  }
  const owners = sockets.split('\n').filter(l=>l.startsWith('p')).map(l=>l.slice(1));
  const addresses = sockets.split('\n').filter(l=>l.startsWith('n'));
  // ChatGPT's native helper can inherit the same local listener.
  const trusted = owners.every(id => id === pid || processes.some(([,p,parent,cmd]) =>
    p === id && parent === pid && cmd.endsWith('/Codex Computer Use.app/Contents/MacOS/SkyComputerUseService')));
  if (!pid || !owners.includes(pid) || !trusted || !addresses.length || addresses.some(a => a !== `n127.0.0.1:${port}`)) {
    throw Error(`无法确认 ${port} 端口仅由本机 ChatGPT 使用，请退出 ChatGPT 后重试。`);
  }
  return {path, ready:true};
}

function isCompatible(path) {
  return existsSync(`${path}/Contents/MacOS/ChatGPT`) &&
    run('/usr/bin/plutil','-extract','CFBundleIdentifier','raw',`${path}/Contents/Info.plist`) === 'com.openai.codex';
}

async function main(action) {
  if (Number(process.versions.node.split('.')[0]) < 22) throw Error('请使用 Node.js 22 或更高版本。');
  let {path,ready} = connection();
  const coldStart = !path;
  if (!['start','apply','focus','remove','status'].includes(action)) throw Error('无效操作');
  if (action === 'status') return ready ? JSON.stringify(theme('status')) : 'offline';
  const expected = theme('check').sha;
  if (path && !ready) throw Error('ChatGPT 已从普通入口打开。请保存工作，按 ⌘Q 退出 ChatGPT，再双击「ChatGPT 花间」。');
  if (!path) {
    if (action !== 'start') throw Error('ChatGPT 已退出。');
    path = paths.find(isCompatible);
    if (!path) throw Error('找不到兼容的 ChatGPT，请检查桌面或应用程序文件夹。');
    run('/usr/bin/open','-n',path,'--args','--remote-debugging-address=127.0.0.1',`--remote-debugging-port=${port}`);
  }
  const end = Date.now() + 40000;
  while (true) {
    if (!ready) {
      await delay(650);
      ready = connection().ready;
    }
    if (ready) {
      try {
        const state = theme('status');
        if (action === 'start' && state.installed && state.sha === expected) return 'enabled';
        if (action === 'remove' && state.installed && state.sha !== expected) throw Error('当前主题已切换，请用对应的启动器关闭。');
        if (action === 'remove') theme('remove');
        else if (action !== 'focus') theme('apply');
        const result = theme('status');
        if (result.installed !== (action !== 'remove') || (action !== 'remove' && result.sha !== expected)) throw Error('主题状态验证失败。');
        if (coldStart) {
          // The desktop app may replace its initial renderer while restoring a thread.
          await delay(4500);
          if (!connection().ready || theme('status').sha !== expected) {
            ready = false;
            if (Date.now() > end) throw Error('ChatGPT 正在恢复窗口，请稍后再打开启动器。');
            continue;
          }
        } else run('/usr/bin/open',path);
        return JSON.stringify(result);
      } catch (err) {
        const message = String(err.stderr || err.message);
        if (!/unique Codex main renderer|Native controls not found|fetch failed|CDP closed|context was destroyed/.test(message)) throw err;
        ready = false;
      }
    }
    if (Date.now() > end) throw Error('未找到可用的 ChatGPT 主窗口。请确认只打开一个主窗口，再双击启动器。');
  }
}

try {
  console.log(await main(process.argv[2] ?? 'start'));
} catch (e) {
  console.error(e.stderr ? String(e.stderr).match(/^Error: (.+)$/m)?.[1] ?? '主题操作失败，请检查客户端版本。' : e.message);
  process.exitCode = 1;
}
