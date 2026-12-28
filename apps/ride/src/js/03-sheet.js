/* Reads the 송영시간표: from the grid (02-grid) to
     {date, weekday:[trip], sat:[trip], chairs:[name]}
     trip = {car, driver, people:[{name, time, days, check, ink, timeInk}]}
     check = the readings differed, a person should look; ink = picture of the cell to show then
   Letters come from `ocr(raster, {lang,psm,chars})`, given by the caller (Tesseract in the app and in the tests).
   Only 등원 (morning) tables are read; 하원, phone numbers and addresses are never looked at. */

/* gray picture of one cell for the reader: letters scaled to H px high on white */
function raster(ink,H,pad=16){
  const s=H/ink.h,iw=Math.max(1,Math.round(ink.w*s)),w=iw+pad*2,h=H+pad*2,px=new Uint8Array(w*h).fill(255);
  const cl=(v,m)=>v<0?0:v>m?m:v;
  for(let y=0;y<H;y++){
    const fy=cl((y+.5)/s-.5,ink.h-1),y0=fy|0,y1=Math.min(ink.h-1,y0+1),b=fy-y0;
    for(let x=0;x<iw;x++){
      const fx=cl((x+.5)/s-.5,ink.w-1),x0=fx|0,x1=Math.min(ink.w-1,x0+1),a=fx-x0,p=ink.px,W=ink.w;
      px[(y+pad)*w+x+pad]=(p[y0*W+x0]*(1-a)+p[y0*W+x1]*a)*(1-b)+(p[y1*W+x0]*(1-a)+p[y1*W+x1]*a)*b;
    }
  }
  return {w,h,px};
}

const DAYS='월화수목금토';
/* How each kind of cell is read. Two different ways first; when they agree the cell is settled, when they don't
   the `more` ways vote too. [Tesseract page mode, letter height, padding], measured best on real captures. */
const KINDS={
  title:{lang:'kor',ways:[['7',44,10]],clean:t=>t},
  name:{lang:'kor',ways:[['8',44,10],['7',28,16]],more:[['7',44,10],['8',28,10],['7',28,30]],
    /* only marks at the ends are dropped: an odd sign inside means a letter was not understood */
    clean:t=>t.replace(/^[^가-힣A-Za-z0-9]+|[^가-힣A-Za-z0-9]+$/g,''),ok:t=>/^[가-힣]{2,5}[A-Z0-9]?$/.test(t)},
  head:{lang:'kor',ways:[['7',44,16],['7',28,16]],more:[['7',44,10],['7',32,16]],
    clean:t=>t.replace(/[^가-힣A-Za-z0-9()\/-]/g,''),ok:t=>/[가-힣]/.test(t)},
  /* the first column: 1, 2, 3 … or the weekdays the person comes; '' when it is a number */
  days:{lang:'kor',chars:DAYS+'0123456789',ways:[['7',44,16],['7',32,16]],clean:t=>[...DAYS].filter(d=>t.includes(d)).join('')},
  time:{lang:'eng',chars:'0123456789:',ways:[['7',36,16],['8',36,10]],more:[['7',28,16]],
    clean:t=>{const m=t.match(/^(\d{1,2}):?(\d\d)$/);return m&&+m[1]<24&&+m[2]<60?`${+m[1]}:${m[2]}`:''},ok:t=>!!t},
  date:{lang:'eng',chars:'0123456789-',ways:[['7',36,16]],clean:t=>(t.match(/20\d\d-\d\d-\d\d/)||[''])[0]}
};
/* fills job.text and job.sure. `known`: names already on this phone, preferred when the readings differ */
async function readCells(jobs,ocr,{known,onStep}={}){
  const run=async(js,ways,kind)=>{
    const K=KINDS[kind];
    for(const [psm,H,pad] of ways)for(const j of js)
      j.got.push(K.clean((await ocr(raster(j.ink,H,pad),{lang:K.lang,psm,chars:K.chars||''})).replace(/\s/g,'')));
  };
  const vote=(j,ok)=>{
    const n={};j.got.filter(ok).forEach(t=>{n[t]=(n[t]||0)+1});
    const list=Object.keys(n).sort((a,b)=>n[b]-n[a]), hit=j.kind==='name'&&known&&list.find(t=>known.has(t));
    j.text=hit||list[0]||''; j.sure=!!hit||n[j.text]===j.got.length;
    /* a letter is about as wide as it is high: too wide or narrow for the letters read means one was missed */
    if(j.kind==='name'&&Math.abs(j.ink.w/j.ink.h-j.text.replace(/[A-Z0-9]$/,'').length-(/[A-Z0-9]$/.test(j.text)?.65:0))>.95)j.sure=false;
  };
  const one=async kind=>{
    const K=KINDS[kind],ok=K.ok||(()=>true),js=jobs.filter(j=>j.kind===kind);
    for(let i=0;i<js.length;i+=8){ /* small batches, so the reader's settings change rarely and progress moves */
      const part=js.slice(i,i+8);
      part.forEach(j=>{j.got=[]});
      await run(part,K.ways,kind); part.forEach(j=>vote(j,ok));
      const open=part.filter(j=>!j.sure);
      if(K.more&&open.length){await run(open,K.more,kind);open.forEach(j=>vote(j,ok))}
      onStep&&onStep(part.length);
    }
  };
  const byLang={};Object.keys(KINDS).forEach(k=>(byLang[KINDS[k].lang]=byLang[KINDS[k].lang]||[]).push(k));
  await Promise.all(Object.values(byLang).map(async ks=>{for(const k of ks)await one(k)}));
}

/* cells → blocks. A quarter-wide colored cell starts a car's block; the 3-cell rows under it are its people. */
function findBlocks(rows,W){
  const sections=[{title:null,blocks:[]}]; let open=[];
  rows.forEach(cells=>{
    const wide=cells.find(c=>c.colored&&c.ink&&(c.x1-c.x0)/W>.42);
    if(wide){sections.push({title:wide,blocks:[]});open=[];return}
    const sec=sections[sections.length-1], near=(a,b)=>Math.abs(a-b)<W/80;
    cells.forEach(c=>{
      const w=(c.x1-c.x0)/W;
      if(w<.2||w>.3||!c.colored)return;
      open=open.filter(b=>!near(b.x0,c.x0));
      const b={x0:c.x0,x1:c.x1,head:c,rows:[]}; open.push(b); if(c.ink)sec.blocks.push(b);
    });
    open.forEach(b=>{
      const cs=cells.filter(c=>c.x0>=b.x0-W/80&&c.x1<=b.x1+W/80);
      if(cs.length===3&&cs[1].ink&&cs[2].ink)b.rows.push(cs);
    });
  });
  return sections;
}
const splitHead=t=>{const m=t.match(/^(.*?)\(([^)]*)\)?$/);const d=m?m[2]:'';return {car:(m?m[1]:t)||t,driver:d==='담당자'?'':d}};

async function parseSheet(img,ocr,{known=new Set(),onProgress=()=>{}}={}){
  const rows=readGrid(img), sections=findBlocks(rows,img.width);
  /* what each part of the sheet is */
  const titles=sections.filter(s=>s.title).map(s=>({kind:'title',ink:s.title.ink,s}));
  const dateCells=rows.slice(0,4).flat().filter(c=>c.colored&&c.ink&&(c.x1-c.x0)/img.width<.2).map(c=>({kind:'date',ink:c.ink}));
  await readCells([...titles,...dateCells],ocr);
  titles.forEach(({text,s})=>{s.kind=/하원/.test(text)?'out':/특이/.test(text)?'notes':/등원/.test(text)?(/토|\d월/.test(text)?'sat':'weekday'):'other'});
  if(!sections.some(s=>s.kind==='weekday'||s.kind==='sat'))sections[0].kind='weekday'; /* a cropped picture without the titles */
  const tables=sections.filter(s=>s.kind==='weekday'||s.kind==='sat');
  /* people */
  const jobs=[], add=(kind,ink)=>{const j={kind,ink};jobs.push(j);return j};
  const hs=tables.flatMap(s=>s.blocks.flatMap(b=>b.rows.map(r=>r[1].ink.h))).sort((a,b)=>a-b), nameH=hs[hs.length>>1]||1;
  /* 보호자 송영: the family brings them up to the center, so they are left out before anything else is read */
  const heads=new Map(tables.flatMap(s=>s.blocks).filter(b=>b.rows.length).map(b=>[b,{kind:'head',ink:b.head.ink}]));
  await readCells([...heads.values()],ocr);
  tables.forEach(s=>{s.trips=s.blocks.filter(b=>heads.has(b)&&!/보호자|송영/.test(heads.get(b).text)).map(b=>({head:heads.get(b),
    rows:b.rows.map(r=>({name:add('name',r[1].ink),time:add('time',r[2].ink),
      days:r[0].ink&&r[0].ink.h>nameH*.8?add('days',r[0].ink):null}))}))});
  /* 특이사항: only which names have 휠체어 written next to them */
  const notes=[];
  let on=false;
  rows.forEach(cells=>{
    const w=cells.find(c=>c.colored&&c.ink&&(c.x1-c.x0)/img.width>.42);
    if(w){on=sections.some(s=>s.title===w&&s.kind==='notes');return}
    if(on&&cells.length===4)[0,2].forEach(k=>{if(cells[k].ink&&cells[k+1].ink)notes.push({name:add('name',cells[k].ink),note:add('title',cells[k+1].ink)})});
  });
  let done=0;
  await readCells(jobs,ocr,{known,onStep:n=>{done+=n;onProgress(done/jobs.length)}});
  const out=kind=>tables.filter(s=>s.kind===kind).flatMap(s=>s.trips).map(t=>({...splitHead(t.head.text),check:!t.head.sure,
    people:t.rows.map(r=>({name:r.name.text,time:r.time.text,days:r.days?r.days.text:'',
      check:!r.name.sure||!r.time.sure||!!(r.days&&!r.days.sure),ink:r.name.ink,timeInk:r.time.ink}))}));
  return {date:(dateCells.find(j=>j.text)||{text:''}).text,weekday:out('weekday'),sat:out('sat'),
    chairs:notes.filter(n=>/[휠휄훨]체|체어/.test(n.note.text)&&n.name.text).map(n=>n.name.text)};
}
