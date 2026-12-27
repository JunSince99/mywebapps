/* Small helpers. */
const VER='__APP_VERSION__', DOW='일월화수목금토';
const $=s=>document.querySelector(s);
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const p2=n=>String(n).padStart(2,'0');
const ymd=d=>`${d.getFullYear()}-${p2(d.getMonth()+1)}-${p2(d.getDate())}`;
const mins=t=>{const [h,m]=String(t||'').split(':').map(Number);return Number.isFinite(h)&&Number.isFinite(m)?h*60+m:1e4};
const md=s=>/^\d{4}-\d\d-\d\d$/.test(s||'')?`${+s.slice(5,7)}월 ${+s.slice(8)}일`:'';

/* letters → jamo, to spot names that differ by one stroke group (성춘향 / 성춘형) */
const jamo=s=>[...s].flatMap(ch=>{const c=ch.charCodeAt(0)-0xac00;return c<0||c>11171?[ch,'','']:['a'+(c/588|0),'b'+((c%588)/28|0),'c'+c%28]});
const similar=(a,b)=>{if(a===b||a.length!==b.length)return false;const x=jamo(a),y=jamo(b);return x.filter((v,i)=>v!==y[i]).length===1};
