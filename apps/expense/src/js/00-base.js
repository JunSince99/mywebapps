/* Small helpers shared by everything: DOM lookup, formatting, dates. No app state here. */
const VER='__APP_VERSION__';
const $=s=>document.querySelector(s);
const DOW=['일','월','화','수','목','금','토'];
const p2=n=>String(n).padStart(2,'0');
const ymd=d=>`${d.getFullYear()}-${p2(d.getMonth()+1)}-${p2(d.getDate())}`;
const parse=s=>{const [y,m,d]=s.split('-').map(Number);return new Date(y,m-1,d)};
const won=n=>Number(n).toLocaleString('ko-KR');
const sum=a=>a.reduce((t,i)=>t+i.amount,0);
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const norm=s=>String(s||'').toLowerCase().replace(/\s+/g,'');
const uid=()=>Date.now().toString(36)+Math.random().toString(36).slice(2,7);
const short=n=>n>=10000?(Math.round(n/1000)/10).toLocaleString('ko-KR')+'만':(Math.round(n/100)/10)+'천';
const digits=s=>String(s||'').replace(/\D/g,'');

/* months are 'YYYY-MM' keys; (y, m) pairs use a 0-based month like Date */
const MONTH_RE=/^\d{4}-\d{2}$/, DATE_RE=/^\d{4}-\d{2}-\d{2}$/;
const mkey=(y,m)=>`${y}-${p2(m+1)}`;
const nextM=k=>{let [y,m]=k.split('-').map(Number);m++;if(m>12){m=1;y++}return `${y}-${p2(m)}`};
const prevYM=(y,m)=>m===0?[y-1,11]:[y,m-1];
const monthNum=k=>+k.slice(5,7); /* '2026-12' or '2026-12-05' → 12 */

/* Today. iOS keeps a home-screen app in memory for days, so this is refreshed when the app comes back
   (main.js) instead of being read once at start. */
let today, TODAY='', CUR_M='';
function setToday(){
  const d=new Date();d.setHours(0,0,0,0);
  const s=ymd(d);if(s===TODAY)return false;
  today=d;TODAY=s;CUR_M=s.slice(0,7);return true;
}
setToday();
const dayDiff=s=>Math.round((today-parse(s))/864e5);
function dateLabel(s){
  const diff=dayDiff(s), d=parse(s);
  if(diff===0)return '오늘'; if(diff===1)return '어제';
  return `${d.getMonth()+1}월 ${d.getDate()}일 (${DOW[d.getDay()]})`;
}
const dayLabel=s=>{const d=parse(s);return `${d.getDate()}일 ${DOW[d.getDay()]}요일`};
