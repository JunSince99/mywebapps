/* Shared screen machinery: bottom sheets, the toast, and commit() which every change goes through. */

/* ---------- sheets: one open at a time, over a scrim; drag the top down to close ---------- */
const scrim=$('#scrim');
let openEl=null;
const sheetRefresh=new Map(); /* sheet → function that redraws it after the data changed */
function showSheet(el){
  if(openEl&&openEl!==el){openEl.classList.remove('open');openEl.style.transform=''}
  openEl=el; el.classList.add('open'); scrim.classList.add('open'); document.body.classList.add('lock');
  el.scrollTop=0; setTimeout(()=>el.focus({preventScroll:true}),60);
}
function hideSheet(){
  if(!openEl)return;
  openEl.classList.remove('open'); openEl.style.transform='';
  scrim.classList.remove('open'); document.body.classList.remove('lock');
  const a=document.activeElement; if(a&&a!==document.body&&a.blur)a.blur(); /* drops the keyboard of any field */
  openEl=null;
}
function refreshSheet(){const f=openEl&&sheetRefresh.get(openEl);if(f)f()}
scrim.onclick=hideSheet;
document.querySelectorAll('.sheet-top').forEach(top=>{
  const el=top.closest('.sheet'); let drag=null;
  top.addEventListener('pointerdown',e=>{if(e.target.closest('button'))return;drag={y:e.clientY,dy:0};el.classList.add('dragging');top.setPointerCapture(e.pointerId)});
  top.addEventListener('pointermove',e=>{if(!drag)return;drag.dy=Math.max(0,e.clientY-drag.y);el.style.transform=`translateY(${drag.dy}px)`});
  const end=()=>{if(!drag)return;const dy=drag.dy;drag=null;el.classList.remove('dragging');el.style.transform='';if(dy>90)hideSheet()};
  top.addEventListener('pointerup',end); top.addEventListener('pointercancel',end);
});
document.addEventListener('keydown',e=>{if(openEl&&e.key==='Escape')hideSheet()});

/* After any change to data: save (and back up), redraw the page and the open sheet. */
function commit(){persist();render();refreshSheet()}

/* Where a sheet goes after saving or deleting:
   'sub' | 'transit' → that group sheet, 'cat:<id>' → the category editor, 'fxlist' → the 고정비 list, nothing → close */
function goBack(to){
  render();
  if(!to){hideSheet();return}
  if(to.startsWith('cat:')){const id=to.slice(4);if(CAT[id]){editCat(id);showSheet(catSheet)}else hideSheet();return}
  if(to==='fxlist'){openFxList();return}
  openGroup(to);
}

/* two-tap buttons: the first tap arms (shows the warning), the second within a few seconds acts */
function armable(btn,{idle,armed,ms=2500,onDisarm}){
  let t=0;
  const disarm=()=>{clearTimeout(t);btn.classList.remove('armed');if(idle)btn.textContent=idle();onDisarm&&onDisarm()};
  return {
    disarm,
    /* true when this tap should act */
    tap(){if(btn.classList.contains('armed')){disarm();return true}
      btn.classList.add('armed');if(armed)btn.textContent=armed();clearTimeout(t);t=setTimeout(disarm,ms);return false}
  };
}

/* ---------- toast with an optional undo ---------- */
const toastEl=$('#toast'), undoBtn=$('#undoBtn');
let toastT=0, undoFn=null;
function toast(msg,undo){
  $('#toastText').textContent=msg; undoFn=undo||null; undoBtn.hidden=!undo;
  toastEl.classList.add('show'); clearTimeout(toastT);
  toastT=setTimeout(()=>toastEl.classList.remove('show'),undo?4500:2000);
}
undoBtn.onclick=()=>{const f=undoFn;undoFn=null;toastEl.classList.remove('show');if(f){f();commit()}};

/* a record row: category bubble, name, sub line (plain text), amount */
function rowHTML(i,subText){
  const c=catOf(i.cat), sub=subText??(i.memo?c.name:'');
  return `<button class="row" data-id="${esc(i.id)}"><span class="bub" style="--c:${c.c}">${icon(c.id)}</span>`+
    `<span class="row-main"><span class="row-title">${esc(i.memo||c.name)}</span>${sub?`<span class="row-sub">${esc(sub)}</span>`:''}</span>`+
    `<span class="row-amt">${won(i.amount)}원</span></button>`;
}
const itemOf=el=>{const r=el&&el.closest('.row[data-id]');return r?data.items.find(i=>i.id===r.dataset.id):null};
