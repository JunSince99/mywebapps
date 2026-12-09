/* Start: auto backup, coming back to the app on a new day, first draw. */
if(window.Cloud)Cloud.init({file:'expense.json',
  getData:backupPayload,
  hasLocalData:()=>data.items.some(i=>!i.ex)||data.fixed.length>0,
  applyData:obj=>{
    const b=parseBackup(obj);if(!b)throw new Error('format');
    restoreBackup(b); renderCatBtns(); persist(); statSel=null; render(); renderSettings();
  },
  toast:m=>toast(m),onState:()=>setFoot(),
  vars:{'--cl-bg':'var(--fill)','--cl-bg2':'var(--fill-2)','--cl-on':'var(--bg)','--cl-ok':'var(--good)','--cl-warn':'var(--bad)'}});

/* iOS keeps the app in memory for days: when it comes back on another day, move "today" on,
   add the new month's 고정비, and follow along if the current month was on screen */
document.addEventListener('visibilitychange',()=>{
  if(document.visibilityState!=='visible')return;
  const wasCur=isCur();
  if(!setToday())return;
  catchUp();
  if(wasCur)goToday();
  render(); refreshSheet();
});

render();
