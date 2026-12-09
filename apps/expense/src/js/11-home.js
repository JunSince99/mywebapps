/* The page: month bar, month total with the 고정비/교통 tiles, and the daily list (내역) or the stats (통계). */
function render(){
  $('#monthLabel').textContent=vy===today.getFullYear()?`${vm+1}월`:`${vy}년 ${vm+1}월`;
  $('#nextM').disabled=isCur();
  const items=monthItems(vy,vm), refund=refundOf(vy,vm);
  $('#heroLabel').textContent=isCur()?'이번 달 쓴 돈':`${vm+1}월에 쓴 돈`;
  $('#heroTotal').innerHTML=`${won(sum(items)-refund)}<small>원</small>`;
  const cmp=compareHTML(items,refund); $('#heroSub').innerHTML=cmp; $('#heroSub').hidden=!cmp;
  renderTiles(items,refund);
  if(tab==='list')renderList(items);else renderStats(items,refund);
}
/* against last month; for the current month, against last month up to the same day */
function compareHTML(items,refund){
  const [py,pm]=prevYM(vy,vm);
  let prev=monthItems(py,pm); if(!prev.length)return '';
  let lbl='지난달보다';
  if(isCur()){prev=prev.filter(i=>parse(i.date).getDate()<=today.getDate());lbl='지난달 이맘때보다'}
  const d=(sum(items)-refund)-(sum(prev)-refundOf(py,pm));
  if(d===0)return `${lbl} 똑같이 썼어요`;
  return `${lbl} <b class="${d<0?'good':'bad'}">${won(Math.abs(d))}원</b> ${d<0?'덜':'더'} 썼어요`;
}
function renderTiles(items,refund){
  const subs=items.filter(i=>GROUPS.sub.cats.includes(i.cat)), tr=items.filter(i=>i.cat==='transit');
  const head=id=>`<span class="tile-ic" style="--c:${CAT[id].c}">${icon(id)}</span>${esc(CAT[id].name)}`;
  $('#tileSub').innerHTML=`<span class="tile-head">${head('sub')}</span>`+
    `<span class="tile-val">${won(sum(subs))}원</span><span class="tile-sub">${subs.length?subs.length+'건 보기':'기록 없음'}${CHEV}</span>`;
  $('#tileSub').setAttribute('aria-label',`${CAT.sub.name} ${won(sum(subs))}원, ${subs.length}건 보기`);
  const minis=isCur()?`<span class="minis">${Object.entries(COMMUTE).map(([k,n])=>{const on=!!commuteToday(k);
    return `<button class="mini${on?' on':''}" data-cm="${k}" aria-pressed="${on}" aria-label="오늘 ${n} ${on?'기록됨, 누르면 취소':won(FARE)+'원 기록'}">${n}</button>`}).join('')}</span>`:'';
  $('#tileTransit').innerHTML=`<span class="tile-head">${head('transit')}${minis}</span>`+
    `<span class="tile-val">${won(sum(tr)-refund)}원</span>`+
    `<span class="tile-sub">${tr.length?tr.length+'건':'기록 없음'}${refund?` · <span class="on">환급 −${won(refund)}</span>`:''}${CHEV}</span>`;
}
function emptyHTML(){
  return `<div class="empty"><div class="empty-title">${isCur()?'이번 달':vm+1+'월에는'} 아직 기록이 없어요</div><div class="empty-sub">아래 + 버튼으로 지출을 기록하거나<br>설정에서 백업을 가져올 수 있어요</div></div>`;
}
function renderList(all){
  $('#sampleBanner').hidden=!data.items.some(i=>i.ex);
  const list=$('#list'), items=all.filter(i=>!GROUPED.has(i.cat));
  if(!all.length){list.innerHTML=emptyHTML();return}
  if(!items.length){list.innerHTML=`<div class="empty"><div class="empty-sub">${esc(CAT.sub.name)}와 ${esc(CAT.transit.name)} 말고는 기록이 없어요</div></div>`;return}
  const g={}; items.forEach(i=>(g[i.date]=g[i.date]||[]).push(i));
  list.innerHTML=Object.keys(g).sort().reverse().map(d=>{
    const arr=g[d].sort((a,b)=>b.ts-a.ts), diff=dayDiff(d), tag=diff===0?'오늘':diff===1?'어제':'';
    return `<section class="day"><div class="day-head"><span>${dayLabel(d)}${tag?`<em>${tag}</em>`:''}</span><span class="num">${won(sum(arr))}원</span></div>${arr.map(i=>rowHTML(i)).join('')}</section>`;
  }).join('');
}
$('#list').addEventListener('click',e=>{const it=itemOf(e.target);if(it)openExpense(it)});
$('#sampleClear').onclick=()=>{
  const removed=data.items.filter(i=>i.ex);
  data.items=data.items.filter(i=>!i.ex);commit();
  toast('예시 데이터를 지웠어요',()=>{data.items.push(...removed)});
};
$('#tileSub').onclick=()=>openGroup('sub');
$('#tileTransit').onclick=e=>{const cm=e.target.closest('[data-cm]');if(cm)toggleCommute(cm.dataset.cm);else openGroup('transit')};
$('#tileTransit').onkeydown=e=>{if((e.key==='Enter'||e.key===' ')&&e.target.id==='tileTransit'){e.preventDefault();openGroup('transit')}};

/* month and tab navigation */
function shiftMonth(k){
  const d=new Date(vy,vm+k,1);
  if(d>new Date(today.getFullYear(),today.getMonth(),1))return;
  vy=d.getFullYear();vm=d.getMonth();statSel=null;render();
}
function setTab(t){
  if(tab===t)return; tab=t;
  document.querySelectorAll('.tab').forEach(b=>b.setAttribute('aria-selected',String(b.dataset.tab===t)));
  ['list','stats'].forEach(v=>{const el=$('#view-'+v);el.hidden=v!==t;el.classList.remove('enter');if(v===t){void el.offsetWidth;el.classList.add('enter')}});
  $('#hero').hidden=t!=='list';
  window.scrollTo(0,0); render();
}
$('#prevM').onclick=()=>shiftMonth(-1);
$('#nextM').onclick=()=>shiftMonth(1);
document.querySelectorAll('.tab').forEach(b=>b.onclick=()=>setTab(b.dataset.tab));
/* done animating: drop the class so redraws (tapping a day bar) don't slide in again */
document.querySelectorAll('.view').forEach(v=>v.addEventListener('animationend',()=>v.classList.remove('enter')));
window.addEventListener('scroll',()=>$('#topbar').classList.toggle('scrolled',scrollY>4),{passive:true});
$('#addBtn').onclick=()=>openExpense(null);
