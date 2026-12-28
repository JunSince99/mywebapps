loadData();render();
/* back in the app on a new day: clear 도착 완료 and past 결석 and show the new weekday */
let seen=ymd(new Date());
document.addEventListener('visibilitychange',()=>{
  if(document.visibilityState!=='visible')return;
  const t=ymd(new Date());if(t===seen)return;
  seen=t;newDay();dow=todayDow()||1;closeCar();hidePage($('#absent'));commit();
});
/* get the reader's files into the offline cache once, so a new 송영표 can be read without a signal */
if('serviceWorker' in navigator)navigator.serviceWorker.ready.then(()=>setTimeout(()=>
  ['tesseract.min.js','worker.min.js','tesseract-core-simd-lstm.wasm.js','kor.traineddata.gz','eng.traineddata.gz'].reduce((p,f)=>p.then(()=>fetch('ocr/'+f)),Promise.resolve()).catch(()=>{}),4000));
