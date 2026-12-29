// Renders the app icons (the sunflower photo from src/flowers.js on green) into public/icons.
// Run: node tools/make-icons.cjs  (needs Playwright with Chromium)
const { chromium } = require('playwright');
const fs = require('fs'), path = require('path'), root = path.join(__dirname, '..');
const flower = fs.readFileSync(path.join(root, 'src/flowers.js'), 'utf8').match(/data:image\/webp;base64,[A-Za-z0-9+/=]+/)[0];
(async () => {
  const b = await chromium.launch(process.env.CHROME ? { executablePath: process.env.CHROME } : {});
  for (const [name, size, scale] of [['apple-touch-icon.png', 180, .86], ['icon-192.png', 192, .86], ['icon-512.png', 512, .86], ['icon-maskable-512.png', 512, .66], ['favicon-32.png', 32, .98]]) {
    const p = await b.newPage({ viewport: { width: size, height: size } });
    await p.setContent(`<style>html,body{margin:0;height:100%;display:grid;place-items:center;background:radial-gradient(#5b9a4c,#2f6b34)}img{width:${scale * 100}%;height:${scale * 100}%;object-fit:contain}</style><img src="${flower}">`);
    await p.waitForFunction(() => document.images[0].complete);
    await p.screenshot({ path: path.join(root, 'public/icons', name) }); await p.close();
  }
  await b.close();
})();
