// Renders the app icons (a van with a wheelchair-blue door) into public/icons.
// Run: node tools/make-icons.cjs  (needs Playwright with Chromium)
const {chromium}=require('playwright');
const path=require('path');
const out=path.join(__dirname,'..','public','icons');
const svg=(scale)=>`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512">
<rect width="512" height="512" fill="#1257d6"/>
<g transform="translate(256 256) scale(${scale}) translate(-256 -256)">
 <path d="M84 338V188a36 36 0 0 1 36-36h202a40 40 0 0 1 33 17l58 83a80 80 0 0 1 15 46v40a24 24 0 0 1-24 24H108a24 24 0 0 1-24-24z" fill="#fff"/>
 <path d="M118 190h74v68h-74zM216 190h74v68h-74zM314 190h12a12 12 0 0 1 10 5l44 63h-66z" fill="#1257d6"/>
 <circle cx="172" cy="362" r="40" fill="#fff" stroke="#1257d6" stroke-width="20"/><circle cx="348" cy="362" r="40" fill="#fff" stroke="#1257d6" stroke-width="20"/>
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
