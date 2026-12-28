loadData();pickLeg();render();
/* back in the app in the afternoon: show 하원. On a new day: clear 도착 완료 and past 결석 and show the new weekday */
const now=()=>ymd(new Date())+(new Date().getHours()>=13?'pm':'am');
let seen=now();
document.addEventListener('visibilitychange',()=>{
  if(document.visibilityState!=='visible')return;
  const t=now();if(t===seen)return;
  seen=t;newDay();dow=todayDow()||1;pickLeg();closeCar();hidePage($('#absent'));commit();
});
/* get the reader's files into the offline cache once, so a new 송영표 can be read without a signal */
if('serviceWorker' in navigator)navigator.serviceWorker.ready.then(()=>setTimeout(()=>
  ['tesseract.min.js','worker.min.js','tesseract-core-simd-lstm.wasm.js','kor.traineddata.gz','eng.traineddata.gz'].reduce((p,f)=>p.then(()=>fetch('ocr/'+f)),Promise.resolve()).catch(()=>{}),4000));
