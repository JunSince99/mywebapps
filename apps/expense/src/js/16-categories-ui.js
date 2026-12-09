/* Category editor (#catSheet): the list with reordering, and one category's records (기록) and look (모양). */
const catSheet=$('#catSheet');
const SWATCH=['#ef7d3c','#e04848','#f2604f','#e0508a','#c04fd6','#8b5cf6','#6366f1','#2a9df4','#0ea5b7',
  '#14a3a3','#22a06b','#7f9a3a','#d49a06','#e8b500','#a3774c','#8a6f5a','#5f6b7a','#8a90a0'];
let CE=null; /* the category being edited: {id,name,c,ic,isNew,tab:'rec'|'look'}, or null for the list */
const ceDel=$('#ceDel'), ceArm=armable(ceDel,{idle:()=>'삭제',armed:()=>'정말 삭제'});

/* after CATS changed: store it, redraw the keypad's category buttons and the page */
function saveCats(){storeCats();renderCatBtns();commit()}
function openCats(){CE=null;renderCats();showSheet(catSheet)}

function catListHTML(){
  const counts={};data.items.forEach(i=>{counts[i.cat]=(counts[i.cat]||0)+1});
  return CATS.map((c,k)=>`<div class="ce-row"><span class="bub" style="--c:${c.c}">${icon(c.id)}</span>`+
    `<button class="ce-main" data-ce="${esc(c.id)}"><b>${esc(c.name)}</b><small>${counts[c.id]||0}건${FIXED_CATS.includes(c.id)?' · 기본':''}</small></button>`+
    `<span class="ce-move"><button data-mv="-1" data-k="${k}" aria-label="${esc(c.name)} 위로"${k?'':' disabled'}>${UP}</button>`+
    `<button data-mv="1" data-k="${k}" aria-label="${esc(c.name)} 아래로"${k<CATS.length-1?'':' disabled'}>${DOWN}</button></span></div>`).join('');
}
function catRecordsHTML(){
  const its=data.items.filter(i=>i.cat===CE.id&&!i.ex).sort((a,b)=>b.date.localeCompare(a.date)||b.ts-a.ts);
  let h=`<div class="ce-sum"><span>전체 ${its.length}건</span><b>${won(sum(its))}원</b></div>`;
  if(!its.length)return h+`<div class="g-empty">아직 이 카테고리 기록이 없어요</div>`;
  h+=`<p class="ce-tip">기록을 누르면 금액이나 카테고리를 바꿀 수 있어요</p>`;
  const byMonth={};its.forEach(i=>(byMonth[i.date.slice(0,7)]=byMonth[i.date.slice(0,7)]||[]).push(i));
  Object.entries(byMonth).forEach(([k,ms])=>{
    h+=`<div class="ce-mh"><span>${k.slice(0,4)}년 ${monthNum(k)}월</span><span>${ms.length}건 · ${won(sum(ms))}원</span></div>`+
      ms.map(i=>rowHTML(i,dayLabel(i.date))).join('');
  });
  return h;
}
function renderLook(){
  $('#ceColors').innerHTML=SWATCH.map(x=>`<button style="--c:${x}" data-col="${x}" aria-label="색 ${x}" aria-pressed="${x===CE.c}"></button>`).join('');
  $('#ceIcons').style.setProperty('--c',CE.c);
  $('#ceIcons').innerHTML=ICON_KEYS.map(k=>`<button data-ic="${k}" aria-label="${k}" aria-pressed="${k===CE.ic}">${svgOf(k)}</button>`).join('');
  $('#ceCount').textContent=`${ICON_KEYS.length}개`;
  const fixed=FIXED_CATS.includes(CE.id), used=data.items.filter(i=>i.cat===CE.id).length;
  ceDel.hidden=CE.isNew; ceDel.disabled=fixed;
  $('#ceNote').hidden=!(fixed||used)||CE.isNew;
  $('#ceNote').textContent=fixed?'홈 화면 칸에 쓰이는 기본 카테고리라 지울 수 없어요. 이름과 색, 아이콘은 바꿀 수 있어요.'
    :`지우면 이 카테고리의 기록 ${used}건은 '${CAT.etc.name}'(으)로 옮겨져요.`;
  ceArm.disarm(); ceSaveState();
}
function renderCats(){
  const edit=!!CE;
  $('#catList').hidden=edit; $('#catEdit').hidden=!edit; $('#catBack').hidden=!edit; $('#catNew').hidden=edit;
  $('#catTitle').textContent=edit?(CE.isNew?'새 카테고리':'카테고리 수정'):'카테고리';
  if(!edit){$('#catList').innerHTML=catListHTML();return}
  $('#cePrev').style.setProperty('--c',CE.c); $('#cePrev').innerHTML=svgOf(CE.ic);
  const recTab=CE.tab==='rec';
  $('#ceTabs').hidden=CE.isNew; $('#ceRec').hidden=!recTab; $('#ceLook').hidden=recTab;
  $('#ceTabs').querySelectorAll('button').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.t===CE.tab)));
  if(recTab)$('#ceRec').innerHTML=catRecordsHTML();else renderLook();
}
const ceSaveState=()=>{$('#ceSave').disabled=!$('#ceName').value.trim()};
function editCat(id){
  const c=id?CAT[id]:null;
  CE=c?{id:c.id,name:c.name,c:c.c,ic:c.ic||c.id,isNew:false,tab:'rec'}
    :{id:'u'+uid(),name:'',c:SWATCH[(CATS.length*5)%SWATCH.length],ic:'tag',isNew:true,tab:'look'};
  $('#ceName').value=CE.name; renderCats(); catSheet.scrollTop=0;
  if(CE.isNew)setTimeout(()=>$('#ceName').focus(),80);
}
/* keep what is typed in the name field when the editor redraws */
const ceRedraw=()=>{CE.name=$('#ceName').value;const y=catSheet.scrollTop;renderCats();catSheet.scrollTop=y};

$('#catEditBtn').onclick=openCats;
$('#catNew').onclick=()=>editCat(null);
$('#catBack').onclick=()=>{CE=null;renderCats()};
$('#catList').addEventListener('click',e=>{
  const m=e.target.closest('[data-mv]');
  if(m){const k=+m.dataset.k,j=k+(+m.dataset.mv);if(j<0||j>=CATS.length)return;[CATS[k],CATS[j]]=[CATS[j],CATS[k]];saveCats();renderCats();return}
  const r=e.target.closest('[data-ce]');if(r)editCat(r.dataset.ce);
});
$('#ceName').addEventListener('input',ceSaveState);
$('#ceName').addEventListener('focus',()=>{if(CE&&CE.tab!=='look'){CE.tab='look';ceRedraw()}});
$('#ceTabs').addEventListener('click',e=>{const b=e.target.closest('[data-t]');if(!b||!CE)return;CE.tab=b.dataset.t;ceRedraw()});
$('#ceRec').addEventListener('click',e=>{const it=itemOf(e.target);if(it)openExpense(it,'cat:'+CE.id)});
$('#ceColors').addEventListener('click',e=>{const b=e.target.closest('[data-col]');if(!b)return;CE.c=b.dataset.col;ceRedraw()});
$('#ceIcons').addEventListener('click',e=>{
  const b=e.target.closest('[data-ic]');if(!b)return;CE.ic=b.dataset.ic;
  $('#ceIcons').querySelectorAll('[aria-pressed="true"]').forEach(x=>x.setAttribute('aria-pressed','false'));
  b.setAttribute('aria-pressed','true');$('#cePrev').innerHTML=svgOf(CE.ic);
});
$('#ceSave').onclick=()=>{
  const name=$('#ceName').value.trim().slice(0,10); if(!name)return;
  const wasNew=CE.isNew;
  if(wasNew)CATS.push({id:CE.id,name,c:CE.c,ic:CE.ic});
  else Object.assign(CAT[CE.id],{name,c:CE.c,ic:CE.ic});
  saveCats(); CE=null; renderCats(); toast(wasNew?`'${name}' 카테고리를 만들었어요`:'카테고리를 바꿨어요');
};
ceDel.onclick=()=>{
  if(!CE||FIXED_CATS.includes(CE.id)||!ceArm.tap())return;
  const id=CE.id, name=CAT[id].name, moved=data.items.filter(i=>i.cat===id);
  moved.forEach(i=>{i.cat='etc'}); CATS=CATS.filter(c=>c.id!==id); saveCats(); CE=null; renderCats();
  toast(`'${name}'을(를) 지웠어요${moved.length?` · ${moved.length}건은 ${CAT.etc.name}로`:''}`);
};
