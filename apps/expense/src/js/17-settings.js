/* Settings (#settings): theme, categories, 고정비, budget, K-패스 type, backups, clearing everything. */
const settings=$('#settings');

/* ---------- theme: 'system' | 'light' | 'dark', kept outside data so it applies before the app loads ---------- */
function getTheme(){const t=storageGet(THEME_KEY);return t==='light'||t==='dark'?t:'system'}
function applyTheme(t){
  const r=document.documentElement;
  if(t==='system')r.removeAttribute('data-theme');else r.setAttribute('data-theme',t);
  const bg=getComputedStyle(r).getPropertyValue('--bg').trim();
  document.querySelectorAll('meta[name="theme-color"]').forEach(m=>{
    if(!m.dataset.orig)m.dataset.orig=m.content;
    m.content=t==='system'?m.dataset.orig:bg;
  });
  document.querySelectorAll('#themeCtl button').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.opt===t)));
}
if(getTheme()!=='system')applyTheme(getTheme());
$('#themeCtl').addEventListener('click',e=>{
  const b=e.target.closest('button'); if(!b)return;
  const t=b.dataset.opt; storageSet(THEME_KEY,t==='system'?null:t); applyTheme(t);
});

/* ---------- the sheet ---------- */
const clearArm=armable($('#clearAll'),{ms:3000,
  onDisarm:()=>{$('#clearAllSub').textContent='지출, 환급, 고정비를 모두 지워요'}});
function renderSettings(){
  $('#catEditSub').textContent=`${CATS.length}개 · 이름, 색, 아이콘을 바꾸거나 새로 만들어요`;
  document.querySelectorAll('#kpCtl button').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.kp===data.kpass)));
  const next=fxNextMonth();
  $('#fxListVal').textContent=next.length?`${next.length}건 · 매달 ${won(fxTotal(next))}원`:'등록한 고정비 없음';
  $('#budgetVal').textContent=data.budget?`월 ${won(data.budget)}원`:'정하지 않음';
  document.querySelectorAll('#themeCtl button').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.opt===getTheme())));
  setFoot();
  if(window.Cloud)Cloud.mount($('#cloudBox'));
}
function openSettings(){renderSettings();clearArm.disarm();showSheet(settings)}
sheetRefresh.set(settings,renderSettings);
function setFoot(){
  const real=data.items.filter(i=>!i.ex).length, on=window.Cloud&&Cloud.on;
  $('#setFoot').textContent=(on?`기록은 이 기기에 저장되고 GitHub Gist에 자동으로 백업돼요. 지금 ${won(real)}건이 있어요.`
    :`기록은 이 기기에만 저장돼요. 지금 ${won(real)}건이 있어요. 자동 백업을 켜 두면 재설치해도 그대로 돌아와요.`)+(VER.startsWith('__')?'':` 버전 ${VER.slice(0,7)}`);
}
$('#kpCtl').innerHTML=Object.entries(KP).map(([k,v])=>`<button data-kp="${k}" aria-pressed="false">${v.name}</button>`).join('');
$('#kpCtl').addEventListener('click',e=>{const b=e.target.closest('[data-kp]');if(!b)return;data.kpass=b.dataset.kp;commit()});
$('#budgetBtn').onclick=openBudget;

/* ---------- backup files ---------- */
$('#importFile').addEventListener('change',async e=>{
  const f=e.target.files&&e.target.files[0]; e.target.value=''; if(!f)return;
  let obj; try{obj=JSON.parse(await f.text())}catch(err){toast('JSON 파일이 아니라서 읽지 못했어요');return}
  const b=parseBackup(obj);
  if(!b){toast('지원하지 않는 백업 형식이에요');return}
  const {added,skipped}=mergeBackup(b);
  renderCatBtns(); persist(); statSel=null; goBack(null);
  toast(skipped?`${added}건 가져옴, 중복 ${skipped}건 제외`:`${added}건을 가져왔어요`);
});
$('#exportBtn').onclick=async()=>{
  const name=`expense-backup-${TODAY}.json`;
  const blob=new Blob([JSON.stringify(backupPayload(),null,2)],{type:'application/json'});
  try{
    const file=new File([blob],name,{type:'application/json'});
    if(navigator.canShare&&navigator.canShare({files:[file]})){await navigator.share({files:[file],title:name});toast('백업을 내보냈어요');return}
  }catch(err){if(err&&err.name==='AbortError')return}
  const a=document.createElement('a'); a.href=URL.createObjectURL(blob); a.download=name;
  document.body.appendChild(a); a.click(); a.remove(); setTimeout(()=>URL.revokeObjectURL(a.href),5000);
  toast('백업 파일을 만들었어요');
};
$('#clearAll').onclick=()=>{
  if(!clearArm.tap()){$('#clearAllSub').textContent='한 번 더 누르면 모두 지워져요';return}
  const prev=clearRecords(); renderCatBtns(); persist(); statSel=null; goBack(null);
  toast('모든 기록을 지웠어요',()=>{useData(prev);renderCatBtns()});
};
