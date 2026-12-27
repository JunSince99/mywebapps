// Builds 등원 맞이 (installable web app) from src/app.html, src/styles.css and src/js/*.js (joined in name order).
// Output goes to the folder given as the first argument (the root build passes dist/ride), or to ./dist.
import { readFileSync, readdirSync, writeFileSync, rmSync, mkdirSync, cpSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { fileURLToPath } from 'node:url';
import { resolve, dirname } from 'node:path';

const OUT = resolve(process.argv[2] || 'dist');
process.chdir(dirname(fileURLToPath(import.meta.url)));
const read = f => readFileSync(f, 'utf8');
const sw = read('tools/sw.template.js'), body = read('src/app.html'), css = read('src/styles.css');
const js = readdirSync('src/js').filter(f => f.endsWith('.js')).sort().map(f => read('src/js/' + f)).join('\n');
const version = createHash('sha256').update([sw, body, css, js, read('build.mjs')].join('\0')).digest('hex').slice(0, 10);

const html = `<!doctype html>
<html lang="ko">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1,maximum-scale=1,viewport-fit=cover">
<title>등원 맞이</title>
<meta name="robots" content="noindex">
<meta name="apple-mobile-web-app-capable" content="yes">
<meta name="mobile-web-app-capable" content="yes">
<meta name="apple-mobile-web-app-status-bar-style" content="default">
<meta name="apple-mobile-web-app-title" content="등원 맞이">
<meta name="theme-color" content="#ffffff" media="(prefers-color-scheme: light)">
<meta name="theme-color" content="#0e1014" media="(prefers-color-scheme: dark)">
<meta name="format-detection" content="telephone=no">
<link rel="manifest" href="manifest.webmanifest">
<link rel="apple-touch-icon" href="icons/apple-touch-icon.png?v=1">
<link rel="icon" type="image/png" sizes="32x32" href="icons/favicon-32.png?v=1">
<style>
${css}</style>
</head>
<body>
${body}
<script>
(function(){
'use strict';
${js.replaceAll('__APP_VERSION__', version)}
})();
</script>
<script>
if('serviceWorker' in navigator){
  // A new version reloads the page, but never while a page or sheet is open.
  let had=navigator.serviceWorker.controller, pending=false;
  navigator.serviceWorker.addEventListener('controllerchange',()=>{if(!had){had=true;return}if(document.body.classList.contains('lock'))pending=true;else location.reload()});
  navigator.serviceWorker.register('sw.js',{updateViaCache:'none'}).then(reg=>{
    document.addEventListener('visibilitychange',()=>{
      if(document.visibilityState==='visible')reg.update().catch(()=>{});
      else if(pending&&!document.body.classList.contains('lock'))location.reload();
    });
  }).catch(()=>{});
}
if(navigator.storage&&navigator.storage.persist)navigator.storage.persist().catch(()=>{});
</script>
</body>
</html>
`;
rmSync(OUT, { recursive: true, force: true });
mkdirSync(OUT, { recursive: true });
cpSync('public', OUT, { recursive: true });
writeFileSync(`${OUT}/index.html`, html);
writeFileSync(`${OUT}/sw.js`, sw.replace('__VERSION__', version));
console.log(`built ${OUT} version ${version}`);
