/* 고정비 screens: the rule editor (#fxSheet) and the list in settings (#fxListSheet). Rules live in fixed.js. */
const fxSheet=$('#fxSheet'), fxListSheet=$('#fxListSheet');
let FX=null, FXS=[], FXC=[]; /* editor state, its suggestions, the list's candidates */
const fxAmtIn=()=>Number(digits($('#fxAmt').value));

$('#fxDay').innerHTML='<option value="" disabled>결제일 고르기</option>'+Array.from({length:31},(_,k)=>`<option value="${k+1}">매달 ${k+1}일</option>`).join('');

/* suggestions: registered rules (tapping opens that rule) and names written by hand as 고정비 */
function fxNames(){
  const rules=data.fixed.filter(r=>r.id!==FX.id).map(r=>({k:norm(r.name),name:r.name,rule:r.id,n:0,date:'',cat:'sub'}));
  const rk=new Set(rules.map(r=>r.k));
  return [...rules,...nameIndex(i=>i.cat==='sub'&&!i.fx).filter(e=>!rk.has(e.k))];
}
function fxState(){
  const q=$('#fxName').value, all=fxNames(), dup=fxNameTaken(q,FX.id);
  FXS=suggest(q.trim()?all:all.filter(e=>!e.rule),q,8);
  $('#fxSugs').hidden=!FXS.length;
  $('#fxSugs').innerHTML=FXS.map((e,k)=>`<button class="sug" data-fs="${k}" style="--c:${CAT.sub.c}">${icon('sub')}${esc(e.name)}<small>${e.rule?'등록됨':won(e.amt)+'원'}</small></button>`).join('');
  $('#fxSave').disabled=!(q.trim()&&fxAmtIn()>0&&FX.day&&!dup);
  $('#fxSave').textContent=dup?'이미 등록된 고정비예요':FX.isNew?'등록':'저장';
  $('#fxDay').value=FX.day?String(FX.day):'';
}
/* id: the rule to edit, or null for a new one. pre: a candidate from past records to fill in.
   back: where to go afterwards (see goBack) */
function openFx(id,{pre=null,back='sub'}={}){
  const r=id?fxRule(id):null;
  FX=r?{id:r.id,day:r.day,isNew:false,back}:{id:'f'+uid(),day:pre?pre.day:0,isNew:true,back};
  $('#fxResume').hidden=!(r&&r.to);
  $('#fxTitle').textContent=r?'고정비 수정':'고정비 등록';
  $('#fxName').value=r?r.name:pre?pre.name:'';
  $('#fxAmt').value=r?won(r.amount):pre?won(pre.amount):'';
  $('#fxNote').textContent=
    pre?`지난 기록에서 가져왔어요 (마지막 ${monthNum(pre.last)}월 ${+pre.last.slice(8)}일). 금액과 결제일을 확인하고 등록해요. 이번 달에 이미 적어 둔 같은 이름 기록이 있으면 그 기록과 이어져요.`
    :r&&r.to?`${monthNum(r.to)}월까지만 넣고 그만둔 고정비예요. 다시 넣기를 누르면 다음 달부터 다시 들어가요.`
    :r?'이번 달 기록도 같이 바뀌어요. 이번 달만 따로 바꾼 금액은 그대로 둬요.'
    :'매달 1일에 그 달 고정비로 미리 기록돼요. 등록하면 이번 달 것도 바로 기록해요.';
  fxState(); showSheet(fxSheet);
  if(!r&&!pre)setTimeout(()=>$('#fxName').focus(),80);
}
$('#fxName').addEventListener('input',fxState);
$('#fxSugs').addEventListener('pointerdown',e=>e.preventDefault());
$('#fxSugs').addEventListener('click',e=>{
  const b=e.target.closest('[data-fs]');if(!b)return;const s=FXS[+b.dataset.fs];if(!s)return;
  if(s.rule){openFx(s.rule,{back:FX.back});return} /* already registered: open that one instead of making a second */
  $('#fxName').value=s.name;
  if(!$('#fxAmt').value)$('#fxAmt').value=won(s.amt);
  if(!FX.day)FX.day=s.day;
  fxState();
});
$('#fxAmt').addEventListener('input',e=>{const v=digits(e.target.value).slice(0,9);e.target.value=v?won(v):'';fxState()});
$('#fxDay').addEventListener('change',e=>{FX.day=+e.target.value||0;fxState()});
$('#fxBack').onclick=()=>goBack(FX.back);
$('#fxResume').onclick=()=>{
  const r=fxRule(FX.id);if(!r)return;
  fxResume(r);persist();goBack(FX.back);toast(`${r.name} 다시 넣을게요`);
};
$('#fxSave').onclick=()=>{
  let name=$('#fxName').value.trim().slice(0,30);
  {const same=sameName(nameIndex(i=>i.cat==='sub'),name);if(same)name=same.name}
  const amount=fxAmtIn(), day=FX.day;
  if(!name||!(amount>0)||!day||fxNameTaken(name,FX.id))return;
  let msg;
  if(FX.isNew){
    const {adopted}=fxCreate({id:FX.id,name,amount,day});
    msg=adopted?'등록했어요 · 이번 달 기록과 연결했어요':`등록했어요 · 이번 달 ${won(amount)}원도 기록했어요`;
  }else{
    const r=fxRule(FX.id);if(!r)return;
    fxUpdate(r,{name,amount,day}); msg='고정비를 바꿨어요';
  }
  persist(); goToday(); goBack(FX.back); toast(msg);
};

/* the list in settings: running rules, stopped ones, and 고정비 found in past records */
function fxRowHTML(r,sub){
  return `<button class="row${sub?' off':''}" data-fxe="${esc(r.id)}"><span class="bub" style="--c:${CAT.sub.c}">${icon('sub')}</span>`+
    `<span class="row-main"><span class="row-title">${esc(r.name)}</span><span class="row-sub">${sub||`매달 ${r.day}일 결제${r.to===CUR_M?' · 이번 달까지':''}`}</span></span>`+
    `<span class="row-amt">${won(r.amount)}원</span></button>`;
}
function renderFxList(){
  const on=fxRunning(), off=fxStopped(), next=fxNextMonth();
  FXC=fxCandidates();
  $('#fxlSum').innerHTML=`<div class="g-total">${won(fxTotal(next))}<small>원</small></div><div class="g-meta">다음 달 1일에 ${next.length}건이 들어가요</div>`;
  $('#fxlList').innerHTML=(on.length?on.map(r=>fxRowHTML(r)).join('')
      :`<div class="g-empty">등록한 고정비가 없어요<br>${FXC.length?'아래 지난 기록에서 골라 등록하거나 + 추가를 눌러요':'+ 추가로 이름, 금액, 결제일을 등록해요'}</div>`)+
    (off.length?`<div class="fx-h">그만둔 고정비</div>`+off.map(r=>fxRowHTML(r,`${monthNum(r.to)}월까지 냄`)).join(''):'')+
    (FXC.length?`<div class="fx-h">지난 기록에서 찾았어요<span>눌러서 등록</span></div>`+FXC.map((c,k)=>
      `<button class="row" data-fxc="${k}"><span class="bub" style="--c:${CAT.sub.c}">${icon('sub')}</span><span class="row-main"><span class="row-title">${esc(c.name)}</span>`+
      `<span class="row-sub">${c.months}개월 기록 · 마지막 ${monthNum(c.last)}월 ${+c.last.slice(8)}일</span></span><span class="row-amt">${won(c.amount)}원</span></button>`).join(''):'');
}
function openFxList(){renderFxList();showSheet(fxListSheet)}
sheetRefresh.set(fxListSheet,renderFxList);
$('#fxListBtn').onclick=openFxList;
$('#fxlAdd').onclick=()=>openFx(null,{back:'fxlist'});
$('#fxlList').addEventListener('click',e=>{
  const b=e.target.closest('[data-fxe]');if(b){openFx(b.dataset.fxe,{back:'fxlist'});return}
  const c=e.target.closest('[data-fxc]');if(c&&FXC[+c.dataset.fxc])openFx(null,{pre:FXC[+c.dataset.fxc],back:'fxlist'});
});
