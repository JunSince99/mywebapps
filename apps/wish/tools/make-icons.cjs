// Renders the app icons (a star over an hourglass-ish ring on the dark background) into public/icons.
// Run: node tools/make-icons.cjs  (needs Playwright with Chromium)
const {chromium}=require('playwright');
const path=require('path');
const out=path.join(__dirname,'..','public','icons');
const svg=(scale)=>`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512">
<rect width="512" height="512" fill="#0b0c10"/>
<g transform="translate(256 256) scale(${scale}) translate(-256 -256)">
 <circle cx="256" cy="256" r="150" fill="none" stroke="#2a2e38" stroke-width="28"/>
 <path d="M256 106 A150 150 0 1 1 126 331" fill="none" stroke="#f2b442" stroke-width="28" stroke-linecap="round"/>
 <path d="M256 186l20.6 41.8 46.1 6.7-33.4 32.5 7.9 45.9L256 291.2l-41.2 21.7 7.9-45.9-33.4-32.5 46.1-6.7z" fill="#f1f2f5" stroke="#f1f2f5" stroke-width="10" stroke-linejoin="round"/>
</g></svg>`;
(async()=>{
  const b=await chromium.launch();
  for(const [name,size,scale] of [['apple-touch-icon.png',180,1],['icon-192.png',192,1],['icon-512.png',512,1],['icon-maskable-512.png',512,.8],['favicon-32.png',32,1.25]]){
    const p=await b.newPage({viewport:{width:size,height:size}});
    await p.setContent(`<style>html,body{margin:0}svg{display:block;width:${size}px;height:${size}px}</style>${svg(scale)}`);
    await p.screenshot({path:path.join(out,name)});await p.close();
  }
  await b.close();
})();
