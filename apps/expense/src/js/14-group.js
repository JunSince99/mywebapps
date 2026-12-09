/* Group sheet (#group): every 고정비 or 교통 record of the month being viewed, opened from its home tile. */
const group=$('#group');
let G=null; /* 'sub' | 'transit' */
function openGroup(id){G=id;renderGroup();showSheet(group)}
sheetRefresh.set(group,()=>renderGroup());

function commuteHTML(){
  return `<div class="commute" style="--c:${CAT.transit.c}">`+Object.entries(COMMUTE).map(([k,name])=>{const on=!!commuteToday(k);
    return `<button class="cm${on?' on':''}" data-cm="${k}" aria-pressed="${on}">${on?'오늘 기록됨 ✓':name}<small>${on?name+' · 다시 누르면 취소':won(FARE)+'원'}</small></button>`}).join('')+'</div>';
}
/* 출근/퇴근 buttons on the tile and in the sheet */
function toggleCommute(k){
  const added=toggleCommuteRide(k); commit();
  toast(added?`오늘 ${COMMUTE[k]} ${won(FARE)}원 기록했어요`:`오늘 ${COMMUTE[k]} 기록을 취소했어요`);
}
function transitSummaryHTML(items,gross,refund){
  const e=kpEstimate(items,vy,vm);
  return commuteHTML()+`<div class="g-rows" style="margin-top:14px"><div class="g-row"><span>사용 금액</span><span>${won(gross)}원</span></div>`+
    `<div class="g-row"><span>예상 환급 <small style="display:block;font-size:12px;color:var(--ink-3)">${e.amt?e.how:`${e.rides}회 탐 · ${KP_MIN}회부터 환급`} · ${kpType().name}</small></span>`+
    `<span>${e.amt?`<span class="good">−${won(e.amt)}원</span>`:'0원'}</span></div>`+
    `<button class="g-row" id="gRefund"><span>실제 환급</span><span>${refund?`<span class="good">−${won(refund)}원</span>`:'입력하기'}${CHEV}</span></button></div>`;
}
/* 고정비: one row per rule with this month's amount; anything else recorded as 고정비 goes under 그 외 */
function subListHTML(items){
  const k=viewKey(), rules=fxIn(k), linked=new Set();
  let h=rules.map(r=>{const it=fxItem(r,k);if(it)linked.add(it.id);
    return `<button class="row${it?'':' off'}" data-fx="${esc(r.id)}"><span class="bub" style="--c:${CAT.sub.c}">${icon('sub')}</span>`+
      `<span class="row-main"><span class="row-title">${esc(r.name)}</span><span class="row-sub">매달 ${r.day}일${it?'':' · 이번 달 안 냄'}${r.to===k?' · 이번 달까지':''}</span></span>`+
      `<span class="fx-r"><span class="row-amt">${won(it?it.amount:0)}원</span>${it&&it.amount!==r.amount?`<small>평소 ${won(r.amount)}원</small>`:''}</span></button>`}).join('');
  const others=items.filter(i=>!linked.has(i.id));
  if(others.length)h+=(rules.length?`<div class="fx-h">그 외</div>`:'')+others.map(i=>rowHTML(i,dayLabel(i.date))).join('');
  return h||`<div class="g-empty">이름, 금액, 결제일을 등록해 두면<br>매달 1일에 자동으로 들어가요</div>`;
}
function renderGroup(){
  const c=GROUPS[G], tr=G==='transit';
  const items=monthItems(vy,vm).filter(i=>c.cats.includes(i.cat)).sort((a,b)=>b.date.localeCompare(a.date)||b.ts-a.ts);
  const gross=sum(items), refund=tr?refundOf(vy,vm):0;
  $('#gTitle').textContent=`${vm+1}월 ${c.name}`;
  $('#gSummary').innerHTML=`<div class="g-total">${won(gross-refund)}<small>원</small></div><div class="g-meta">${items.length}건${tr?' · K-패스 환급 반영':''}</div>`+
    (tr?transitSummaryHTML(items,gross,refund):'');
  $('#gList').innerHTML=G==='sub'?subListHTML(items):items.length
    ?items.map(i=>{const r=i.fx&&fxRule(i.fx);return rowHTML(i,(r?`매달 ${r.day}일 결제 · 자동`:dayLabel(i.date))+(c.cats.length>1?` · ${catOf(i.cat).name}`:''))}).join('')
    :`<div class="g-empty">${vm+1}월 ${esc(c.name)} 기록이 없어요</div>`;
}
$('#gAdd').onclick=()=>G==='sub'?openFx(null,{back:'sub'}):openExpense(null,G,G);
group.addEventListener('click',e=>{
  const cm=e.target.closest('[data-cm]');if(cm){toggleCommute(cm.dataset.cm);return}
  if(e.target.closest('#gRefund')){openRefund(G);return}
  const fr=e.target.closest('[data-fx]');if(fr){openFixed(fr.dataset.fx,viewKey(),'sub');return}
  const it=itemOf(e.target);if(it)openExpense(it,G);
});
