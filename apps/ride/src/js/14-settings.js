/* Menu: wheelchairs, backup file, clear all. */
$('#menuBtn').onclick=()=>{$('#ver').textContent=`버전 ${VER.slice(0,7)}`;wipe(false);showSheet($('#menu'))};
$('#mChairs').onclick=openChairs;
$('#mExport').onclick=async()=>{
  const name=`송영-${ymd(new Date())}.json`,file=new File([JSON.stringify(backupOf())],name,{type:'application/json'});
  try{if(navigator.canShare&&navigator.canShare({files:[file]})){await navigator.share({files:[file]});return}}catch(e){if(e.name==='AbortError')return}
  const a=document.createElement('a');a.href=URL.createObjectURL(file);a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(a.href),5000);
};
$('#mFile').onchange=async e=>{
  const f=e.target.files[0];e.target.value='';if(!f)return;
  const before=JSON.stringify(data);let ok=false;try{ok=restoreBackup(JSON.parse(await f.text()))}catch(err){}
  if(!ok){toast('이 앱의 백업 파일이 아니에요');return}
  hideSheet();commit();toast('백업을 불러왔어요',()=>{data=JSON.parse(before)});
};
let wipeT=0;
function wipe(on){clearTimeout(wipeT);$('#mWipe').classList.toggle('armed',on);$('#mWipe').textContent=on?'한 번 더 누르면 모두 지워져요':'이 폰에서 모두 지우기';if(on)wipeT=setTimeout(()=>wipe(false),3000)}
$('#mWipe').onclick=()=>{
  if(!$('#mWipe').classList.contains('armed')){wipe(true);return}
  const before=JSON.stringify(data);data=emptyData();newDay();hideSheet();commit();toast('모두 지웠어요',()=>{data=JSON.parse(before)});
};
