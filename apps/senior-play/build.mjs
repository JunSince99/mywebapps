// Builds 어르신 놀이 (installable web app): copies src/ and public/, adds the install tags and an offline service worker.
// Output goes to the folder given as the first argument (the root build passes dist/senior-play), or to ./dist on its own.
import { readFileSync, writeFileSync, rmSync, mkdirSync, cpSync, readdirSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { fileURLToPath } from 'node:url';
import { resolve, dirname, join } from 'node:path';

const OUT = resolve(process.argv[2] || 'dist');
process.chdir(dirname(fileURLToPath(import.meta.url)));
const walk = d => readdirSync(d, { withFileTypes: true }).flatMap(e => e.isDirectory() ? walk(join(d, e.name)) : [join(d, e.name)]).sort();

const HEAD = `
<meta name="apple-mobile-web-app-capable" content="yes">
<meta name="mobile-web-app-capable" content="yes">
<meta name="apple-mobile-web-app-status-bar-style" content="black-translucent">
<meta name="apple-mobile-web-app-title" content="어르신 놀이">
<meta name="theme-color" content="#2f6b34">
<meta name="format-detection" content="telephone=no">
<link rel="manifest" href="manifest.webmanifest">
<link rel="apple-touch-icon" href="icons/apple-touch-icon.png?v=1">
<link rel="icon" type="image/png" sizes="32x32" href="icons/favicon-32.png?v=1">`;
// A new version is fetched in the background and shown the next time the tablet is woken, never in the middle of a game.
const REGISTER = `<script>
if('serviceWorker' in navigator){
  const had=!!navigator.serviceWorker.controller; let fresh=false;
  navigator.serviceWorker.addEventListener('controllerchange',()=>{fresh=had});
  navigator.serviceWorker.register('sw.js',{updateViaCache:'none'}).then(reg=>{
    const check=()=>reg.update().catch(()=>{});
    document.addEventListener('visibilitychange',()=>{if(document.visibilityState==='visible')check();else if(fresh)location.reload()});
    setInterval(check,30*60*1000);
  }).catch(()=>{});
}
</script>
</body>`;

rmSync(OUT, { recursive: true, force: true });
mkdirSync(OUT, { recursive: true });
cpSync('public', OUT, { recursive: true });
cpSync('src', OUT, { recursive: true });
const html = readFileSync('src/index.html', 'utf8').replace(/<meta name="claude:[^>]*>\s*/g, '')
  .replace('</title>', () => '</title>' + HEAD).replace(/<\/body>/, () => REGISTER);
if (!html.includes('manifest.webmanifest') || !html.includes('sw.js')) throw new Error('index.html has no </title> or </body>');
writeFileSync(join(OUT, 'index.html'), html);

const files = walk(OUT), sw = readFileSync('tools/sw.template.js', 'utf8');
const hash = createHash('sha256').update(sw); files.forEach(f => hash.update(f.slice(OUT.length)).update(readFileSync(f)));
const version = hash.digest('hex').slice(0, 10);
const assets = files.map(f => './' + f.slice(OUT.length + 1).replaceAll('\\', '/')).filter(f => f !== './index.html' && !f.startsWith('./voice/'));
writeFileSync(join(OUT, 'sw.js'), sw.replace('__VERSION__', version).replace('__ASSETS__', JSON.stringify(['./', ...assets])));
console.log(`built ${OUT} version ${version} (${assets.length + 1} files)`);
