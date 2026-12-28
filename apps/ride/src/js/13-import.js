/* New 송영표 from a picture: read on this phone (nothing is uploaded), check the doubtful cells, see what changed, apply. */
let readers=null, IM=null, reading=0;
const loadScript=src=>new Promise((ok,no)=>{const s=document.createElement('script');s.src=src;s.onload=ok;s.onerror=()=>{s.remove();no(new Error('load'))};document.head.append(s)});
async function getReaders(){
  if(readers)return readers;
  if(!window.Tesseract)await loadScript('ocr/tesseract.min.js');
  const at=f=>new URL('ocr/'+f,location.href).href;
  const make=l=>Tesseract.createWorker(l,1,{workerPath:at('worker.min.js'),corePath:at('tesseract-core-simd-lstm.wasm.js'),langPath:at('').replace(/\/$/,''),workerBlobURL:false,cacheMethod:'none'});
  const [kor,eng]=await Promise.all([make('kor'),make('eng')]);
  return readers={kor,eng,last:{}};
}
async function closeReaders(){const r=readers;readers=null;if(r)await Promise.all([r.kor.terminate(),r.eng.terminate()]).catch(()=>{})}
function canvasOf(r){
  const c=document.createElement('canvas');c.width=r.w;c.height=r.h;const x=c.getContext('2d'),d=x.createImageData(r.w,r.h);
  for(let i=0,j=0;i<r.px.length;i++,j+=4){d.data[j]=d.data[j+1]=d.data[j+2]=r.px[i];d.data[j+3]=255}
  x.putImageData(d,0,0);return c;
}
async function ocr(r,o){
  const w=readers[o.lang],k=o.psm+o.chars;
  if(readers.last[o.lang]!==k){await w.setParameters({tessedit_pageseg_mode:o.psm,tessedit_char_whitelist:o.chars});readers.last[o.lang]=k}
  return (await w.recognize(canvasOf(r))).data.text;
}
/* iPhone canvases stop working above about 16.7 million pixels */
async function pixelsOf(blob){
  const url=URL.createObjectURL(blob);
  try{
    const im=new Image();im.src=url;await im.decode();
    const s=Math.min(1,Math.sqrt(16e6/(im.naturalWidth*im.naturalHeight))),c=document.createElement('canvas');
    c.width=Math.floor(im.naturalWidth*s);c.height=Math.floor(im.naturalHeight*s);
    const x=c.getContext('2d',{willReadFrequently:true});x.fillStyle='#fff';x.fillRect(0,0,c.width,c.height);x.drawImage(im,0,0,c.width,c.height);
    const d=x.getImageData(0,0,c.width,c.height);c.width=c.height=0;return d;
  }finally{URL.revokeObjectURL(url)}
}

function importState(s){['pick','busy','fail','review'].forEach(k=>{$('#im-'+k).hidden=k!==s});$('#imApply').hidden=s!=='review'}
function openImport(){hideSheet();importState('pick');showPage($('#import'))}
$('#updateBtn').onclick=$('#startBtn').onclick=openImport;
$('#imBack').onclick=()=>{reading++;IM=null;hidePage($('#import'));closeReaders()};
$('#imFile').onchange=e=>{const f=e.target.files[0];e.target.value='';if(f)readPicture(f)};
$('#imPaste').onclick=async()=>{
  try{
    for(const it of await navigator.clipboard.read()){const t=it.types.find(t=>t.startsWith('image/'));if(t){readPicture(await it.getType(t));return}}
    toast('복사해 둔 사진이 없어요');
  }catch(e){toast('붙여넣지 못했어요. 사진 고르기를 써 주세요')}
};
$('#imRetry').onclick=()=>importState('pick');

async function readPicture(blob){
  const my=++reading,bar=f=>{$('#imBar').style.width=Math.round(f*100)+'%'};
  importState('busy');bar(.03);$('#imStep').textContent='사진 여는 중';
  let why='사진을 열지 못했어요. 다른 사진으로 해 보세요.';
  try{
    const img=await pixelsOf(blob);
    why='글자 읽는 기능을 불러오지 못했어요. 인터넷이 되는 곳에서 다시 해 주세요.';
    $('#imStep').textContent='글자 읽을 준비 중';await getReaders();if(my!==reading)return;
    why='표를 읽다가 문제가 생겼어요. 다시 해 주세요.';
    $('#imStep').textContent='이름과 시간 읽는 중';bar(.1);
    const read=await parseSheet(img,ocr,{known:new Set([...Object.keys(data.people),...allNames()]),onProgress:f=>{if(my===reading)bar(.1+f*.9)}});
    if(my!==reading)return;
    if(!everyTrip(read).length){why='등원표나 하원표를 찾지 못했어요. 표의 선이 보이도록, 기울어지지 않은 캡처 사진을 골라 주세요.';throw new Error('no table')}
    applyFixes(read);
    IM={read,doubts:nameDoubts(read).map(d=>({...d,was:d.name}))};renderReview();importState('review');$('#import .page-body').scrollTop=0;
  }catch(e){if(my!==reading)return;$('#imWhy').textContent=why;importState('fail')}
  finally{if(my===reading)closeReaders()}
}

const pic=ink=>ink?`<img alt="표에 적힌 글자" src="${canvasOf(raster(ink,30,4)).toDataURL()}">`:'';
function renderReview(){
  const {read,doubts}=IM,count=ts=>`${ts.length}대 ${ts.reduce((n,t)=>n+t.people.length,0)}명`;
  $('#imSum').innerHTML=`<b>${md(read.date)?md(read.date)+' 적용':'송영표'}</b><span>${TABLES.filter(k=>read[k].length).map(k=>`${TNAME[k]} ${count(read[k])}`).join('<br>')}</span>`;
  const heads=everyTrip(read).filter(t=>t.check);IM.heads=heads;
  const times=everyTrip(read).flatMap(t=>t.people.filter(p=>!p.time||p.timeCheck).map(p=>({t,p})));IM.times=times;
  $('#imDoubtBox').hidden=!doubts.length&&!heads.length&&!times.length;
  $('#imDoubts').innerHTML=doubts.map((d,i)=>`<div class="doubt">${pic(d.people[0].ink)}<input data-i="${i}" value="${esc(d.name)}" aria-label="이름" autocomplete="off">`+
      (d.like?`<button data-like="${i}">${esc(d.like)}(으)로 바꾸기</button>`:'')+`</div>`).join('')+
    heads.map((t,i)=>`<div class="doubt"><span>차 이름</span><input data-h="${i}" value="${esc(t.car)}" aria-label="차 이름" autocomplete="off"></div>`).join('')+
    times.map(({p},i)=>`<div class="doubt">${pic(p.timeInk)}<input data-t="${i}" type="time" value="${p.time?p.time.padStart(5,'0'):''}" aria-label="${esc(p.name)} 시간"><span>${esc(p.name)} 님 시간</span></div>`).join('');
  renderDiff();
}
const TNAME={weekday:'평일 등원',sat:'토요일 등원',weekdayOut:'평일 하원',satOut:'토요일 하원'};
const KIND={new:'추가',gone:'빠짐',car:'차 변경',days:'요일',time:'시간'};
function renderDiff(){
  const {read}=IM,old=data.sheet;
  const block=(label,a,b)=>{if(!b.length||!a||!a.length)return '';const d=diffTable(a,b);
    return `<h3>${label} ${d.length?`<span>${d.length}건 바뀜</span>`:'<span>그대로예요</span>'}</h3>`+d.map(x=>`<div class="df ${x.kind}"><i>${KIND[x.kind]}</i><b>${esc(x.name)}</b><span>${esc(x.text)}</span></div>`).join('')};
  $('#imDiff').innerHTML=old?TABLES.map(k=>block(TNAME[k],old[k],read[k])).join(''):'';
  const ch=read.chairs.filter(n=>personOf(n).chair===undefined);
  $('#imChairs').hidden=!ch.length;$('#imChairs').innerHTML=`${CHAIR}<span>특이사항에 휠체어가 적힌 <b>${ch.map(esc).join(', ')}</b> 님은 휠체어로 표시할게요</span>`;
}
$('#imDoubts').oninput=e=>{
  const d=e.target.dataset,v=e.target.value.replace(/\s/g,'');
  if(d.i!==undefined)IM.doubts[+d.i].people.forEach(p=>{p.name=v});
  if(d.h!==undefined)IM.heads[+d.h].car=e.target.value.trim();
  if(d.t!==undefined)IM.times[+d.t].p.time=v.replace(/^0/,'');
  renderDiff();
};
$('#imDoubts').onclick=e=>{const b=e.target.closest('[data-like]');if(!b)return;const inp=b.parentNode.querySelector('input');inp.value=IM.doubts[+b.dataset.like].like;inp.dispatchEvent(new Event('input',{bubbles:true}));b.remove()};
$('#imApply').onclick=()=>{
  const first=!data.sheet,before=JSON.stringify(data);
  IM.doubts.forEach(d=>{const v=d.people[0].name;if(d.was&&v&&v!==d.was)data.fixes[d.was]=v});
  applySheet(IM.read);IM=null;hidePage($('#import'));commit();
  if(first)openChairs();else toast('새 송영표로 바꿨어요',()=>{data=JSON.parse(before)});
};
