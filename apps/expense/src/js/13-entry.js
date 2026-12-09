/* The entry sheet (#sheet): amount keypad plus, depending on the mode,
     expense — category, date, 내용 with suggestions (new or edited record)
     refund  — K-패스 refund received for the month being viewed
     budget  — monthly budget
     fixed   — one month of a 고정비 rule: that month's amount, skip it, stop the rule */
const sheet=$('#sheet'), memo=$('#memo'), saveBtn=$('#saveBtn'), delBtn=$('#delBtn'), amountEl=$('#amount');
const S={mode:'expense',id:null,amt:'',cat:null,autoCat:false,date:'',memo:'',rkey:'',fx:null,fxk:'',stopArmed:false,back:null};
let NAMES=[], SUGS=[];

function renderCatBtns(){$('#cats').innerHTML=CATS.map(c=>`<button class="cat" data-cat="${esc(c.id)}" style="--c:${c.c}" aria-pressed="false">${icon(c.id)}${esc(c.name)}</button>`).join('')}
renderCatBtns();
$('#pad').innerHTML=['1','2','3','4','5','6','7','8','9','00','0','del'].map(k=>
  `<button class="key" data-k="${k}"${k==='del'?' aria-label="지우기"':''}>${k==='del'?BACKSPACE:k}</button>`).join('');

const delArm=armable(delBtn,{idle:()=>'삭제',armed:()=>'정말 삭제'});
let stopT=0;
function fxExtraHTML(fr,fit){
  return `<button class="g-row" data-x="edit"><span>매달 금액 · 결제일</span><span>${won(fr.amount)}원 · ${fr.day}일${CHEV}</span></button>`+
    `<button class="g-row" data-x="skip"><span>${fit?'이번 달은 안 냄':'이번 달도 냄'}<small>${fit?'이 달 기록만 빼요':`${won(fr.amount)}원으로 다시 넣어요`}</small></span></button>`+
    (fr.to?`<button class="g-row" data-x="stop"><span>계속 내기<small>${monthNum(fr.to)}월까지만 넣도록 되어 있어요</small></span></button>`
      :`<button class="g-row danger" data-x="stop"><span>${S.stopArmed?'한 번 더 누르면 그만둬요':'고정비 그만두기'}<small>다음 달부터 안 들어가요. 지난 기록은 남아요</small></span></button>`);
}
function saveLabel(n,fit){
  if(!(n>0))return '금액을 입력하세요';
  switch(S.mode){
    case 'fixed':return fit?(n===fit.amount?'확인':'이번 달 금액 바꾸기'):'이번 달 넣기';
    case 'budget':return '정하기';
    case 'refund':return '반영하기';
  }
  return !S.cat?'카테고리를 고르세요':S.id?'수정하기':'기록하기';
}
function renderSheet(){
  const mode=S.mode, fx=mode==='fixed', bud=mode==='budget', exp=mode==='expense';
  const fr=fx?fxRule(S.fx):null, fit=fr?fxItem(fr,S.fxk):null;
  $('#fxExtra').hidden=!fr;
  if(fr)$('#fxExtra').innerHTML=fxExtraHTML(fr,fit);
  $('#sheetTitle').textContent=fx?`${monthNum(S.fxk)}월 ${fr?fr.name:''}`:bud?'한 달 예산':mode==='refund'?'K-패스 환급':S.id?'지출 수정':'새 지출';
  $('#dateBox').hidden=!exp; $('#cats').hidden=!exp; memo.hidden=!exp; $('#sheetNote').hidden=exp||fx;
  if(bud)$('#sheetNote').textContent='매달 이만큼 안에서 쓰는 걸 목표로 해요. 환급을 뺀 지출로 계산해요.';
  else if(mode==='refund')$('#sheetNote').textContent=`환급받은 금액을 ${monthNum(S.rkey)}월 교통비에서 빼고, 총 지출에도 반영해요.`;
  $('#phText').textContent=fx?'이번 달 금액':bud?'한 달 예산':mode==='refund'?'환급받은 금액':'얼마 썼나요?';
  $('#dLabel').textContent=dateLabel(S.date);
  $('#dNext').disabled=S.date>=TODAY;
  amountEl.classList.toggle('empty',!S.amt);
  amountEl.classList.toggle('long',S.amt.length>7);
  $('#amtNum').textContent=S.amt?won(S.amt):'0';
  $('#cats').querySelectorAll('.cat').forEach(b=>{const on=b.dataset.cat===S.cat;b.classList.toggle('on',on);b.setAttribute('aria-pressed',String(on))});
  delBtn.hidden=fx?true:bud?!data.budget:mode==='refund'?!data.refunds[S.rkey]:!S.id;
  renderSugs();
  const n=Number(S.amt||0);
  saveBtn.disabled=!(n>0&&(!exp||S.cat));
  saveBtn.textContent=saveLabel(n,fit);
}
function openEntry(state){
  Object.assign(S,{id:null,cat:null,autoCat:false,date:TODAY,memo:'',stopArmed:false,back:null},state);
  memo.value=S.memo; delArm.disarm(); renderSheet(); showSheet(sheet);
}
function openExpense(item,back,presetCat){
  if(item&&item.fx&&fxRule(item.fx))return openFixed(item.fx,item.fxm,back);
  NAMES=nameIndex(i=>!item||i.id!==item.id);
  openEntry(item
    ?{mode:'expense',back,id:item.id,amt:String(item.amount),cat:item.cat,date:item.date,memo:item.memo||''}
    :{mode:'expense',back,amt:'',cat:presetCat||null});
}
function openRefund(back){
  const k=viewKey();
  openEntry({mode:'refund',back,rkey:k,amt:data.refunds[k]?String(data.refunds[k]):''});
}
function openBudget(){openEntry({mode:'budget',amt:data.budget?String(data.budget):''})}
function openFixed(id,k,back){
  const r=fxRule(id);if(!r)return;
  const it=fxItem(r,k);
  openEntry({mode:'fixed',back,fx:id,fxk:k,amt:String(it?it.amount:r.amount)});
}

function press(k){
  if(k==='del')S.amt=S.amt.slice(0,-1);
  else{
    if(!S.amt&&(k==='0'||k==='00'))return;
    if((S.amt+k).length>9){amountEl.classList.remove('shake');void amountEl.offsetWidth;amountEl.classList.add('shake');return}
    S.amt+=k;
  }
  renderSheet();
}
function shiftDate(k){const d=parse(S.date);d.setDate(d.getDate()+k);const s=ymd(d);if(s>TODAY)return;S.date=s;renderSheet()}

function save(){
  const n=Number(S.amt);
  if(!(n>0))return;
  if(S.mode==='fixed'){
    const r=fxRule(S.fx);if(!r)return;
    const k=S.fxk, m=monthNum(k), it=fxItem(r,k), before=it&&it.amount;
    fxSetMonth(r,k,n); persist(); goBack(S.back);
    if(!it)toast(`${m}월 ${r.name} 넣었어요`);
    else if(before!==n)toast(n===r.amount?`${m}월 ${r.name} 평소 금액으로 되돌렸어요`:`${m}월 ${r.name}만 ${won(n)}원으로 바꿨어요`);
    return;
  }
  if(S.mode==='budget'){data.budget=n;persist();goBack(null);toast(`한 달 예산을 ${won(n)}원으로 정했어요`);return}
  if(S.mode==='refund'){data.refunds[S.rkey]=n;persist();goBack(S.back);toast('K-패스 환급을 반영했어요');return}
  if(!S.cat)return;
  {const same=sameName(NAMES,S.memo);if(same)S.memo=same.name} /* "넷플릭스 " and "넷플릭스" stay one name */
  const memoText=S.memo.trim(), wasEdit=!!S.id;
  let it;
  if(wasEdit){it=data.items.find(i=>i.id===S.id);if(!it)return;Object.assign(it,{amount:n,cat:S.cat,memo:memoText,date:S.date})}
  else{it={id:uid(),amount:n,cat:S.cat,memo:memoText,date:S.date,ts:Date.now()};data.items.push(it)}
  persist();
  const d=parse(it.date); vy=d.getFullYear(); vm=d.getMonth(); statSel=null;
  const grouped=GROUPED.has(it.cat), to=S.back||(grouped?GROUP_OF[it.cat]:null);
  if(to)goBack(to);
  else{hideSheet(); if(tab!=='list')setTab('list');else render()}
  const row=document.querySelector(`.sheet.open .row[data-id="${CSS.escape(it.id)}"], #list .row[data-id="${CSS.escape(it.id)}"]`);
  if(row){row.classList.add('flash');row.scrollIntoView({block:'nearest',behavior:'smooth'})}
  toast((wasEdit?'수정했어요':'기록했어요')+(grouped&&!S.back?` · ${GROUPS[GROUP_OF[it.cat]].name}에 담았어요`:''));
}
function remove(){
  if(S.mode==='budget'){const prev=data.budget;delete data.budget;persist();goBack(null);
    toast('예산을 지웠어요',()=>{data.budget=prev});return}
  if(S.mode==='refund'){const k=S.rkey, prev=data.refunds[k];delete data.refunds[k];persist();goBack(S.back);
    toast('환급을 지웠어요',()=>{data.refunds[k]=prev});return}
  const it=data.items.find(i=>i.id===S.id);if(!it)return;
  const rule=it.fx&&fxRule(it.fx);
  /* a 고정비 month's record: deleting it skips that month so it isn't added again */
  if(rule)fxSkip(rule,it.fxm);else data.items=data.items.filter(i=>i!==it);
  persist(); goBack(S.back);
  toast(rule?`삭제했어요 · ${monthNum(it.fxm)}월 ${rule.name} 자동 기록도 건너뛰어요`:'삭제했어요',
    ()=>{if(rule)fxUnskip(rule,it.fxm,it);else data.items.push(it)});
}
saveBtn.onclick=save;
delBtn.onclick=()=>{if(delArm.tap())remove()};

/* the 고정비 month rows: edit the rule, skip or put back this month, stop or resume the rule */
$('#fxExtra').addEventListener('click',e=>{
  const b=e.target.closest('[data-x]');if(!b)return;
  const r=fxRule(S.fx);if(!r)return;
  const x=b.dataset.x, k=S.fxk, m=monthNum(k);
  if(x==='edit'){openFx(r.id,{back:S.back||'sub'});return}
  if(x==='skip'){
    if(fxItem(r,k)){const it=fxSkip(r,k);persist();goBack(S.back);toast(`${m}월 ${r.name} 뺐어요`,()=>fxUnskip(r,k,it))}
    else{fxUnskip(r,k);persist();goBack(S.back);toast(`${m}월 ${r.name} 다시 넣었어요`)}
    return;
  }
  if(x==='stop'){
    if(r.to){fxResume(r);persist();goBack(S.back);toast(`${r.name} 계속 넣을게요`);return}
    if(!S.stopArmed){
      S.stopArmed=true;renderSheet();clearTimeout(stopT);
      stopT=setTimeout(()=>{S.stopArmed=false;if(S.mode==='fixed'&&openEl===sheet)renderSheet()},2500);return;
    }
    clearTimeout(stopT);S.stopArmed=false;
    fxStop(r);persist();goBack(S.back);
    toast(`${r.name} 이번 달까지만 넣어요`,()=>{delete r.to});
  }
});

$('#pad').addEventListener('click',e=>{const k=e.target.closest('.key');if(k)press(k.dataset.k)});
$('#cats').addEventListener('click',e=>{const c=e.target.closest('.cat');if(c){S.cat=c.dataset.cat;S.autoCat=false;renderSheet()}});
$('#dPrev').onclick=()=>shiftDate(-1);
$('#dNext').onclick=()=>shiftDate(1);

/* 내용 suggestions: names used before; with nothing typed, the chosen category's names */
function renderSugs(){
  const el=$('#memoSugs');
  if(S.mode!=='expense'){el.hidden=true;return}
  const q=memo.value;
  SUGS=suggest(q.trim()||!S.cat?NAMES:NAMES.filter(e=>e.cat===S.cat),q,8);
  el.hidden=!SUGS.length;
  el.innerHTML=SUGS.map((e,k)=>{const c=catOf(e.cat);return `<button class="sug" data-sg="${k}" style="--c:${c.c}">${icon(c.id)}${esc(e.name)}${e.n>1?`<small>${e.n}</small>`:''}</button>`}).join('');
}
$('#memoSugs').addEventListener('pointerdown',e=>e.preventDefault()); /* keep the keyboard up */
$('#memoSugs').addEventListener('click',e=>{
  const b=e.target.closest('[data-sg]');if(!b)return;const s=SUGS[+b.dataset.sg];if(!s)return;
  memo.value=s.name;S.memo=s.name;
  if(!S.cat||S.autoCat){S.cat=s.cat;S.autoCat=true}
  renderSheet();
});
/* typing a known name picks its usual category, unless one was chosen by hand */
memo.addEventListener('input',()=>{
  S.memo=memo.value;
  if(S.cat&&!S.autoCat){renderSugs();return}
  const hit=sameName(NAMES,memo.value);
  if(hit){S.cat=hit.cat;S.autoCat=true}else if(S.autoCat){S.cat=null;S.autoCat=false}
  renderSheet();
});
document.addEventListener('keydown',e=>{
  if(openEl!==sheet||e.key==='Escape')return;
  if(document.activeElement===memo){if(e.key==='Enter'){e.preventDefault();memo.blur();sheet.focus({preventScroll:true})}return}
  if(/^[0-9]$/.test(e.key)){e.preventDefault();press(e.key)}
  else if(e.key==='Backspace'){e.preventDefault();press('del')}
  else if(e.key==='Enter'&&document.activeElement.tagName!=='BUTTON'){e.preventDefault();save()}
});
