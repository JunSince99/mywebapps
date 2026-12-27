/* One person: wheelchair, not coming today, memo; and fixing the 송영표 by hand. */
let PS=null; /* {trip, name|null, days} */
function openPerson(trip,name){
  const t=findTrip(trip),p=name&&t.people.find(x=>x.name===name);if(!t||(name&&!p))return;
  PS={trip,name,days:p?p.days:''};
  $('#pTitle').textContent=name||'어르신 추가';
  $('#pAbsent').hidden=!name||!isToday();
  $('#pName').value=name||'';$('#pTime').value=p&&p.time?p.time.padStart(5,'0'):'';$('#pMemo').value=name?personOf(name).memo||'':'';
  $('#pTrip').innerHTML=data.sheet[t.id.startsWith('sat')?'sat':'weekday'].map(x=>`<option value="${esc(x.id)}"${x.id===trip?' selected':''}>${esc(x.car)}${x.driver?` (${esc(x.driver)})`:''}</option>`).join('');
  $('#pDaysBox').hidden=t.id.startsWith('sat');
  $('#pMore').open=!name;$('#pDel').hidden=!name;PS.chair=name?hasChair(name):false;
  drawPerson();showSheet($('#person'));
}
function drawPerson(){
  $('#pChair').setAttribute('aria-pressed',String(PS.chair));
  $('#pAbsent').setAttribute('aria-pressed',String(!!PS.name&&data.day.absent.includes(PS.name)));
  $('#pDays').innerHTML=['월','화','수','목','금'].map(d=>`<button data-d="${d}" aria-pressed="${!PS.days||PS.days.includes(d)}">${d}</button>`).join('');
}
$('#pChair').onclick=()=>{PS.chair=!PS.chair;if(PS.name){setPerson(PS.name,{chair:PS.chair});commit()}drawPerson()};
$('#pAbsent').onclick=()=>{toggleIn(data.day.absent,PS.name);commit();drawPerson()};
$('#pDays').onclick=e=>{
  const b=e.target.closest('[data-d]');if(!b)return;
  const cur=PS.days||'월화수목금',next=[...'월화수목금'].filter(d=>(d===b.dataset.d)!==cur.includes(d)).join('');
  if(!next)return;PS.days=next==='월화수목금'?'':next;drawPerson();
};
$('#pSave').onclick=()=>{
  const name=$('#pName').value.replace(/\s/g,''),v=$('#pTime').value,trip=$('#pTrip').value,to=findTrip(trip);
  if(!name){$('#pMore').open=true;$('#pName').focus();return}
  if((name!==PS.name||trip!==PS.trip)&&to.people.some(p=>p.name===name)){toast('그 차에 같은 이름이 이미 있어요');return}
  editPerson(PS.trip,PS.name,{name,trip,time:v?v.replace(/^0/,''):'',days:PS.days});
  setPerson(name,{chair:PS.chair,memo:$('#pMemo').value.trim()});
  hideSheet();commit();
};
$('#pDel').onclick=()=>{
  const {trip,name}=PS,t=findTrip(trip),before=[...t.people];
  removePerson(trip,name);hideSheet();commit();toast(`${name} 님을 ${t.car}에서 뺐어요`,()=>{const x=findTrip(trip);if(x)x.people=before});
};

/* everyone at once: tap to mark who uses a wheelchair */
function openChairs(){hideSheet();renderChairs();showPage($('#chairs'))}
function renderChairs(){
  const names=allNames(),n=names.filter(hasChair).length;
  $('#chairsN').textContent=`휠체어 쓰는 분 ${n}명`;
  $('#chairsList').innerHTML=names.map(x=>`<button data-name="${esc(x)}" aria-pressed="${hasChair(x)}">${CHAIR}${esc(x)}</button>`).join('');
}
$('#chairsList').onclick=e=>{const b=e.target.closest('[data-name]');if(b){setPerson(b.dataset.name,{chair:!hasChair(b.dataset.name)});commit()}};
$('#chairsBack').onclick=()=>hidePage($('#chairs'));
