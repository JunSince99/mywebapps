/* The saved data and everything that reads or writes it as a whole: loading, upgrading old data, backups.

   data = {
     v: DATA_V,
     items:   [{id, amount, cat, memo, date:'YYYY-MM-DD', ts,
               commute?:'in'|'out',          one-tap 출근/퇴근 ride (transit.js)
               fx?:ruleId, fxm?:'YYYY-MM',   the month's record of a 고정비 rule (fixed.js)
               ex?:true}],                   sample data shown before the first real record
     refunds: {'YYYY-MM': amount},           K-패스 refund actually received
     budget?: amount per month,
     kpass:   key of KP (transit.js),
     cats?:   the edited category list (categories.js),
     fixed:   [고정비 rules] (fixed.js)
   }
   After changing data, call commit() (ui.js): it saves, backs up and redraws. */
const KEY='expense.v1', THEME_KEY='expense.theme', DATA_V=3;
let data={items:[],refunds:{},fixed:[],kpass:'general',v:DATA_V};

function storageGet(k){try{return localStorage.getItem(k)}catch(e){return null}}
function storageSet(k,v){try{v==null?localStorage.removeItem(k):localStorage.setItem(k,v)}catch(e){}}
function persist(){storageSet(KEY,JSON.stringify(data));if(window.Cloud)Cloud.changed()}

/* fill in missing parts and bring older data up to date; true when anything changed */
function upgrade(d){
  const before=JSON.stringify(d);
  if(!Array.isArray(d.items))d.items=[];
  if(!d.refunds||typeof d.refunds!=='object')d.refunds={};
  if(!d.kpass)d.kpass='general';
  if(!Array.isArray(d.fixed))d.fixed=[];
  /* v2: the old app's "clothing" was imported as 쇼핑; it has its own 의류 category now */
  if(!(d.v>=2))d.items.forEach(i=>{if(String(i.id).startsWith('m-')&&i.cat==='shop')i.cat='clothing'});
  /* v3: 고정비 records used to be added on the payment day; they all sit on the 1st now */
  if(!(d.v>=3))d.items.forEach(i=>{if(i.fx&&i.fxm)i.date=i.fxm+'-01'});
  d.v=DATA_V;
  return JSON.stringify(d)!==before;
}
/* make d the app's data: upgrade it, rebuild the categories, add this month's 고정비. True when d changed. */
function useData(d){
  data=d;
  let changed=upgrade(d);
  applyCats();
  d.items.forEach(i=>{const c=mapCat(i.cat);if(c!==i.cat){i.cat=c;changed=true}});
  if(materializeFixed())changed=true;
  return changed;
}
function initData(){
  /* storage keys were hanpun.* before the app was renamed; carry them over once */
  [['hanpun.v1',KEY],['hanpun.theme',THEME_KEY]].forEach(([o,n])=>{const v=storageGet(o);if(v!==null&&storageGet(n)===null)storageSet(n,v)});
  let d=null;
  try{d=JSON.parse(storageGet(KEY))}catch(e){}
  if(!d||!Array.isArray(d.items))d={items:[]};
  if(useData(d))persist();
}
/* the day moved on while the app was open */
function catchUp(){if(materializeFixed())persist()}

/* ---------- backups (file export/import and the GitHub Gist auto backup) ---------- */
function backupPayload(){
  return {format:'expense-backup',version:1,exportedAt:new Date().toISOString(),items:data.items.filter(i=>!i.ex),
    refunds:data.refunds,budget:data.budget||0,kpass:data.kpass,fixed:data.fixed,...(data.cats?{cats:data.cats}:{})};
}
/* a backup file → {items, refunds, budget, kpass, cats, fixed}, or null when it isn't one */
function parseBackup(obj){
  if(obj&&obj.format==='morrow-expense-backup'&&Array.isArray(obj.expenses)){
    return {refunds:{},fixed:[],items:obj.expenses
      .filter(e=>e&&!e.deletedAt&&Number(e.amount)>0&&DATE_RE.test(String(e.spentOn||'')))
      .map(e=>({id:'m-'+e.id,amount:Math.round(Number(e.amount)),cat:mapCat(e.category),
        memo:[e.description,e.memo].filter(Boolean).join(' · ').slice(0,60),date:e.spentOn,
        ts:Date.parse(e.createdAt)||Date.now()}))};
  }
  if(!(obj&&(obj.format==='expense-backup'||obj.format==='hanpun-backup')&&Array.isArray(obj.items)))return null;
  const cats=cleanCats(obj.cats), known=new Set(cats?cats.map(c=>c.id):[]), refunds={};
  Object.entries(obj.refunds||{}).forEach(([k,v])=>{if(MONTH_RE.test(k)&&Number(v)>0)refunds[k]=Math.round(Number(v))});
  return {
    refunds,cats,
    items:obj.items.filter(i=>i&&i.id!=null&&Number(i.amount)>0&&DATE_RE.test(String(i.date||''))).map(i=>({
      id:String(i.id),amount:Math.round(Number(i.amount)),cat:known.has(String(i.cat))?String(i.cat):mapCat(i.cat),
      memo:String(i.memo||'').slice(0,60),date:i.date,ts:Number(i.ts)||Date.now(),
      ...(i.commute==='in'||i.commute==='out'?{commute:i.commute}:{}),
      ...(i.fx&&MONTH_RE.test(i.fxm)?{fx:String(i.fx),fxm:i.fxm}:{})})),
    budget:Number(obj.budget)>0?Math.round(Number(obj.budget)):0,
    kpass:KP_KEYS.includes(obj.kpass)?obj.kpass:null,
    fixed:Array.isArray(obj.fixed)?obj.fixed.map(cleanRule).filter(Boolean):[]};
}
/* the auto backup replaces everything; settings missing from the backup are kept */
function restoreBackup(b){
  /* backups carry no version: treat them as v2 so the v3 step (고정비 on the 1st) still runs */
  useData({v:2,items:b.items,refunds:b.refunds,fixed:b.fixed||[],kpass:b.kpass||data.kpass||'general',
    ...(b.budget?{budget:b.budget}:{}),...(b.cats?{cats:b.cats}:data.cats?{cats:data.cats}:{})});
}
/* a backup file is merged in: records already here (same id) are skipped */
function mergeBackup(b){
  data.items=data.items.filter(i=>!i.ex);
  const have=new Set(data.items.map(i=>i.id));
  let added=0, skipped=0;
  b.items.forEach(i=>{if(have.has(i.id))skipped++;else{data.items.push(i);have.add(i.id);added++}});
  Object.assign(data.refunds,b.refunds);
  (b.fixed||[]).forEach(r=>{if(!fxRule(r.id))data.fixed.push(r)});
  if(b.cats){const add=b.cats.filter(c=>!CAT[c.id]&&b.items.some(i=>i.cat===c.id));if(add.length){CATS.push(...add);storeCats()}}
  materializeFixed();
  return {added,skipped};
}
/* 모든 기록 지우기: records, refunds and 고정비 go; categories, budget and K-패스 type stay */
function clearRecords(){
  const prev=data;
  useData({v:DATA_V,items:[],refunds:{},fixed:[],kpass:prev.kpass,...(prev.budget?{budget:prev.budget}:{}),...(prev.cats?{cats:prev.cats}:{})});
  return prev;
}
