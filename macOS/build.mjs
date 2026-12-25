import {execFileSync} from 'node:child_process';
import {cpSync, mkdtempSync, mkdirSync, rmSync} from 'node:fs';
import {fileURLToPath} from 'node:url';

if (process.platform !== 'darwin') throw Error('Build this launcher on macOS.');
process.chdir(fileURLToPath(new URL('..',import.meta.url)));
const app = 'dist/ChatGPT 花间.app';
const resources = `${app}/Contents/Resources`;
execFileSync(process.execPath, ['scripts/theme.mjs','check']);
mkdirSync('dist',{recursive:true});
rmSync(app,{recursive:true,force:true});
execFileSync('/usr/bin/osacompile',['-o',app,'macOS/launcher.applescript']);
const staging = mkdtempSync('dist/icons-');
const icons = `${staging}/app.iconset`;
mkdirSync(icons);
for (const size of [16,32,128,256,512]) for (const scale of [1,2]) {
  const pixels = String(size * scale);
  execFileSync('/usr/bin/sips',['-s','format','png','-z',pixels,pixels,'assets/icon.png','--out',`${icons}/icon_${size}x${size}${scale===2?'@2x':''}.png`]);
}
execFileSync('/usr/bin/iconutil',['-c','icns',icons,'-o',`${resources}/applet.icns`]);
rmSync(staging,{recursive:true});
const plist = `${app}/Contents/Info.plist`;
execFileSync('/usr/bin/plutil',['-replace','CFBundleIdentifier','-string','io.github.kkucer.codex-nature-theme',plist]);
if (execFileSync('/usr/bin/plutil',['-p',plist],{encoding:'utf8'}).includes('CFBundleIconName')) {
  execFileSync('/usr/bin/plutil',['-remove','CFBundleIconName',plist]);
}
cpSync('macOS/launch.mjs',`${resources}/launch.mjs`);
cpSync('LICENSE',`${resources}/LICENSE`);
for (const item of ['scripts','runtime','nature.css','nature.sha256','assets','docs/LICENSE-deep-dive']) {
  cpSync(item,`${resources}/${item}`,{recursive:true});
}
execFileSync(process.execPath,[`${resources}/scripts/theme.mjs`,'check']);
execFileSync('/usr/bin/codesign',['--force','--sign','-',app]);
execFileSync('/usr/bin/codesign',['--verify','--strict',app]);
console.log(app);
