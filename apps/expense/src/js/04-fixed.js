/* 고정비 (the 'sub' category): rules that add a record on the 1st of every month.

   rule = {id, name, amount, day,          day = payment day, shown only
           from:'YYYY-MM',                 first month it goes in
           to?:'YYYY-MM',                  last month (set by 그만두기)
           skip:['YYYY-MM'],               months taken out (이번 달은 안 냄, or the record was deleted)
           over?:{'YYYY-MM':amount}}       old per-month amounts set before the record existed; used once

   The month's record is an ordinary item tagged fx (rule id) and fxm (month), so totals, stats and the
   budget treat it like any other 고정비 and it can be edited on its own. A month that has a record or is in
   skip is never added again. */
const fxRule=id=>data.fixed.find(r=>r.id===id);
const fxItem=(r,k)=>data.items.find(i=>i.fx===r.id&&i.fxm===k);
const fxAmt=(r,k)=>r.over&&r.over[k]>0?r.over[k]:r.amount;
const bySchedule=(a,b)=>a.day-b.day||a.name.localeCompare(b.name);
/* rules that go in for month k */
const fxIn=k=>data.fixed.filter(r=>r.from<=k&&(!r.to||r.to>=k)).sort(bySchedule);
/* rules still running this month / stopped before it */
const fxRunning=()=>data.fixed.filter(r=>!r.to||r.to>=CUR_M).sort(bySchedule);
const fxStopped=()=>data.fixed.filter(r=>r.to&&r.to<CUR_M).sort(bySchedule);
const fxNextMonth=()=>fxIn(nextM(CUR_M));
const fxTotal=rules=>rules.reduce((t,r)=>t+r.amount,0);

function cleanRule(r){
  if(!(r&&r.id&&r.name&&Number(r.amount)>0&&r.day>=1&&r.day<=31&&MONTH_RE.test(r.from)))return null;
  return {id:String(r.id),name:String(r.name).slice(0,30),amount:Math.round(Number(r.amount)),day:Math.round(r.day),from:r.from,
    skip:Array.isArray(r.skip)?r.skip.filter(k=>MONTH_RE.test(k)):[],
    ...(MONTH_RE.test(r.to)?{to:r.to}:{}),...(r.over&&typeof r.over==='object'?{over:r.over}:{})};
}
function fxAddItem(r,k,amount){
  const it={id:uid(),amount,cat:'sub',memo:r.name,date:k+'-01',ts:Date.now(),fx:r.id,fxm:k};
  data.items.push(it);return it;
}
/* add every month's record that is due and missing, up to this month; returns how many were added */
function materializeFixed(){
  let n=0;
  data.fixed.forEach(r=>{
    const end=r.to&&r.to<CUR_M?r.to:CUR_M;
    for(let k=r.from;k<=end;k=nextM(k)){
      if((r.skip||[]).includes(k)||fxItem(r,k))continue;
      fxAddItem(r,k,fxAmt(r,k));n++;
      if(r.over)delete r.over[k];
    }
  });
  return n;
}
/* take month k out; returns the removed record (for undo) */
function fxSkip(r,k){
  const it=fxItem(r,k);
  if(it)data.items=data.items.filter(i=>i!==it);
  r.skip=[...(r.skip||[]).filter(v=>v!==k),k];
  return it;
}
/* put month k back: the given record (undo), or a new one with the amount */
function fxUnskip(r,k,item,amount){
  r.skip=(r.skip||[]).filter(v=>v!==k);
  if(item)data.items.push(item);else if(!fxItem(r,k))fxAddItem(r,k,amount??r.amount);
}
/* this month's amount: change the record, or add it when the month was skipped */
function fxSetMonth(r,k,amount){
  const it=fxItem(r,k);
  if(it){it.amount=amount;return it}
  r.skip=(r.skip||[]).filter(v=>v!==k);
  return fxAddItem(r,k,amount);
}
const fxNameTaken=(name,exceptId)=>data.fixed.some(r=>r.id!==exceptId&&norm(r.name)===norm(name));
/* new rule; a record written by hand this month under the same name becomes its record instead of a second one */
function fxCreate({id,name,amount,day}){
  const r={id:id||'f'+uid(),name,amount,day,from:CUR_M,skip:[]};
  const mine=data.items.find(i=>!i.fx&&i.cat==='sub'&&i.date.slice(0,7)===CUR_M&&norm(i.memo)===norm(name));
  if(mine)Object.assign(mine,{fx:r.id,fxm:CUR_M});
  data.fixed.push(r);
  materializeFixed();
  return {rule:r,adopted:!!mine};
}
/* edit a rule; this month's record follows unless its amount was changed on its own */
function fxUpdate(r,{name,amount,day}){
  const it=fxItem(r,CUR_M), old=r.amount;
  Object.assign(r,{name,amount,day});
  if(it){it.memo=name;if(it.amount===old)it.amount=amount}
  materializeFixed();
}
const fxStop=r=>{r.to=CUR_M};
const fxResume=r=>{delete r.to;materializeFixed()};

/* 고정비 written by hand before rules existed: one suggestion per name not registered yet, from its latest record */
function fxCandidates(){
  const have=new Set(data.fixed.map(r=>norm(r.name))), g={};
  data.items.filter(i=>i.cat==='sub'&&!i.fx&&!i.ex&&i.memo).forEach(i=>{const k=norm(i.memo);if(!have.has(k))(g[k]=g[k]||[]).push(i)});
  return Object.values(g).map(a=>{a.sort((x,y)=>y.date.localeCompare(x.date)||y.ts-x.ts);const l=a[0];
    return {name:l.memo,amount:l.amount,day:parse(l.date).getDate(),last:l.date,months:new Set(a.map(i=>i.date.slice(0,7))).size}})
    .sort((a,b)=>b.months-a.months||b.last.localeCompare(a.last));
}
