/* Shared screen parts: commit, bottom sheets, full pages, toast. */
const CHAIR='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="16" cy="4" r="1"/><path d="m18 19 1-7-6 1M5 8l3-3 5.5 3-2.36 3.5M4.24 14.5a5 5 0 0 0 6.88 6M13.76 17.5a5 5 0 0 0-6.88-6"/></svg>';
const CHECK='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg>';

/* after changing data: save and redraw what is on screen */
function commit(){if(!persist())toast('폰 저장 공간이 부족해서 저장하지 못했어요');render()}
function render(){renderHome();if(car)renderCar();if(!$('#chairs').hidden)renderChairs();if(!$('#absent').hidden)renderAbsent()}

let openEl=null;
function showSheet(el){if(openEl)openEl.classList.remove('open');openEl=el;el.classList.add('open');$('#scrim').classList.add('open');document.body.classList.add('lock');el.scrollTop=0}
function hideSheet(){
  if(!openEl)return;openEl.classList.remove('open');openEl=null;$('#scrim').classList.remove('open');
  if(document.activeElement&&document.activeElement.blur)document.activeElement.blur();
  if(!document.querySelector('.page:not([hidden])'))document.body.classList.remove('lock');
}
$('#scrim').onclick=hideSheet;
function showPage(el){el.hidden=false;document.body.classList.add('lock');el.querySelector('.page-body').scrollTop=0}
function hidePage(el){el.hidden=true;if(!document.querySelector('.page:not([hidden])'))document.body.classList.remove('lock')}
document.addEventListener('keydown',e=>{if(e.key==='Escape')hideSheet()});

let toastT=0,undoFn=null;
function toast(msg,undo){
  $('#toastText').textContent=msg;undoFn=undo||null;$('#undoBtn').hidden=!undo;$('#toast').classList.add('show');
  clearTimeout(toastT);toastT=setTimeout(()=>$('#toast').classList.remove('show'),undo?4500:2200);
}
$('#undoBtn').onclick=()=>{const f=undoFn;undoFn=null;$('#toast').classList.remove('show');if(f){f();commit()}};
const chairBadge=n=>`<span class="cb${n?'':' none'}">${CHAIR}<b>${n}</b></span>`;
