/* Home: the day's cars. A car: who is in it and how many wheelchairs. */
let dow=todayDow()||1; /* the weekday on screen; Sunday has no table, so it opens on Monday */
let leg='in';          /* 'in' 등원, 'out' 하원 (a list to look at, nothing to press) */
/* 하원 from 1 pm, if the 송영표 has it */
const pickLeg=()=>{leg=new Date().getHours()>=13&&data.sheet&&data.sheet[tableOf(dow,'out')].length?'out':'in'};
let car=null;          /* id of the open car */
const isToday=()=>dow===todayDow();
/* '오늘', or the date a chosen weekday stands for */
const dayName=()=>isToday()?'오늘':`${md(dateOf(dow))}(${DOW[dow]})`;

function renderHome(){
  const has=!!data.sheet, home=leg==='out', trips=tripsFor(dow,leg), left=trips.filter(t=>!t.done&&t.here.length), out=trips.reduce((n,t)=>n+t.absent.length,0);
  $('#welcome').hidden=has;$('#main').hidden=!has;$('#days').hidden=!has;$('#legs').hidden=!has;$('#appName').hidden=has;
  if(!has)return;
  document.querySelectorAll('#legs button').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.leg===leg)));
  const word=!home&&isToday()?'남은 ':'';
  $('#days').innerHTML=[1,2,3,4,5,6].map(d=>`<button data-dow="${d}" class="${d===todayDow()?'today':''}" aria-pressed="${d===dow}">${DOW[d]}</button>`).join('');
  const need=left.reduce((n,t)=>n+t.chairs,0), ppl=left.reduce((n,t)=>n+t.here.length,0);
  $('#sum').innerHTML=`<div><span>${word}휠체어</span><b class="blue">${need}</b></div><div><span>${word}차</span><b>${left.length}</b></div><div><span>${word}어르신</span><b>${ppl}</b></div>`;
  $('#absentBtn').hidden=home||!trips.length;$('#absentBtn').innerHTML=`<span>${dayName()} 결석</span><b>${out?out+'명':'없음'}</b><em>체크하기</em>`;
  $('#cars').innerHTML=trips.length?trips.map(t=>`<button class="car${t.done?' done':''}${t.chairs?' hot':''}" data-id="${esc(t.id)}">
    <span class="car-name">${t.done?CHECK:''}${esc(t.car)}</span>
    <span class="car-sub">${esc([t.driver,t.lastTime&&(home?`${t.lastTime}부터`:`마지막 ${t.lastTime}`)].filter(Boolean).join(' · '))||'&nbsp;'}</span>
    <span class="car-foot">${chairBadge(t.chairs)}<span class="car-n">${t.absent.length?`<small>결석 ${t.absent.length}</small>`:''}${t.here.length}명</span></span></button>`).join(''):`<p class="empty">${DOW[dow]}요일 ${home?'하원':'등원'}표가 없어요${home?'<br>송영표를 다시 올리면 하원도 같이 읽어요':''}</p>`;
  const s=data.sheet;$('#foot').textContent=`${md(s.date)?md(s.date)+' 적용 송영표':'송영표'} · ${new Date(s.at).getMonth()+1}월 ${new Date(s.at).getDate()}일에 올림`;
}
$('#days').onclick=e=>{const b=e.target.closest('[data-dow]');if(b){dow=+b.dataset.dow;renderHome()}};
$('#legs').onclick=e=>{const b=e.target.closest('[data-leg]');if(b){leg=b.dataset.leg;renderHome()}};
$('#cars').onclick=e=>{const b=e.target.closest('[data-id]');if(b)openCar(b.dataset.id)};

function openCar(id){car=id;showPage($('#carPage'));renderCar()}
function closeCar(){car=null;hidePage($('#carPage'))}
$('#carBack').onclick=closeCar;

function personRow(p,cls=''){
  const c=hasChair(p.name),memo=personOf(p.name).memo;
  if(leg==='out')return `<div class="pr${c?' chair':''} ${cls}"><div class="pr-go"><span class="pr-ic">${c?CHAIR:''}</span><span class="pr-main"><b>${esc(p.name)}</b>${memo?`<small>${esc(memo)}</small>`:''}</span><span class="pr-time">${esc(p.time)}</span></div></div>`;
  return `<div class="pr${c?' chair':''} ${cls}"><button class="pr-go" data-name="${esc(p.name)}"><span class="pr-ic">${c?CHAIR:''}</span>`+
    `<span class="pr-main"><b>${esc(p.name)}</b>${memo?`<small>${esc(memo)}</small>`:''}</span><span class="pr-time">${esc(p.time)}</span></button>`+
    `<button class="pr-out" data-out="${esc(p.name)}" aria-label="${esc(p.name)} ${cls?'결석 취소':'결석'}">${cls?'취소':'결석'}</button></div>`;
}
function renderCar(){
  const home=leg==='out', trips=tripsFor(dow,leg), t=trips.find(x=>x.id===car);
  if(!t){closeCar();return}
  $('#strip').innerHTML=trips.map(x=>`<button data-id="${esc(x.id)}" aria-pressed="${x.id===car}" class="${x.done?'done':''}">${esc(x.car)}</button>`).join('');
  const on=$('#strip [aria-pressed="true"]');if(on)$('#strip').scrollLeft=on.offsetLeft-($('#strip').clientWidth-on.offsetWidth)/2;
  $('#carTitle').textContent=t.car+(home?' 하원':'');
  $('#carSub').textContent=[t.driver&&t.driver+' 기사님',t.lastTime&&(home?`${t.lastTime}부터`:`마지막 탑승 ${t.lastTime}`)].filter(Boolean).join(' · ');
  $('#carBig').innerHTML=`<div class="big${t.chairs?' hot':''}">${CHAIR}<span>휠체어</span><b>${t.chairs}</b></div><div class="big"><span>어르신</span><b>${t.here.length}</b></div>`;
  /* 하원 stays in the order of the table: the order they are taken home */
  const list=home?t.here:[...t.here].sort((a,b)=>hasChair(b.name)-hasChair(a.name));
  $('#carList').innerHTML=list.map(p=>personRow(p)).join('')+
    (t.absent.length?`<h3>${dayName()} 결석 ${t.absent.length}명</h3>`+t.absent.map(p=>personRow(p,'out')).join(''):'')+
    (t.off.length?`<p class="off">${DOW[dow]}요일엔 안 오는 분: ${t.off.map(p=>home?`${esc(p.name)} (${esc(p.days)})`:`<button data-name="${esc(p.name)}">${esc(p.name)} (${esc(p.days)})</button>`).join(', ')}</p>`:'')+
    (home?'':`<button class="addp" id="addPerson">+ 이 차에 어르신 추가</button>`);
  $('#carDone').hidden=home||!isToday();$('#carDone').textContent=t.done?'도착 완료 취소':'도착 완료';$('#carDone').classList.toggle('undo',t.done);
}
$('#strip').onclick=e=>{const b=e.target.closest('[data-id]');if(b){car=b.dataset.id;renderCar();$('#carPage .page-body').scrollTop=0}};
$('#carList').onclick=e=>{
  if(e.target.closest('#addPerson')){openPerson(car,null);return}
  const o=e.target.closest('[data-out]');
  if(o){const n=o.dataset.out,d=dateOf(dow),on=toggleAbsent(d,n);commit();toast(on?`${n} 님 결석`:`${n} 님 결석 취소`,()=>toggleAbsent(d,n));return}
  const b=e.target.closest('[data-name]');if(b)openPerson(car,b.dataset.name);
};
$('#carDone').onclick=()=>{
  const id=car,t=findTrip(id);toggleIn(data.day.done,id);
  if(data.day.done.includes(id)){closeCar();toast(`${t.car} 도착 완료`,()=>toggleIn(data.day.done,id))}
  commit();
};
