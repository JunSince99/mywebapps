/* Names typed in records (내용), so the same thing keeps one name: suggestions while typing, and a name that
   differs only by spaces or case is saved with the spelling already in use. */

/* every name used: one entry per name (spaces and case ignored), shown with its most used spelling,
   with its most used category and its latest amount and day */
function nameIndex(filter){
  const g={};
  data.items.forEach(i=>{
    if(i.ex||!i.memo||(filter&&!filter(i)))return;
    const k=norm(i.memo), e=g[k]||(g[k]={k,sp:{},cs:{},n:0,date:'',amt:0,day:1});
    e.n++; e.sp[i.memo]=(e.sp[i.memo]||0)+1; e.cs[i.cat]=(e.cs[i.cat]||0)+1;
    if(i.date>=e.date){e.date=i.date;e.amt=i.amount;e.day=+i.date.slice(8)}
  });
  const top=o=>Object.entries(o).sort((a,b)=>b[1]-a[1])[0][0];
  return Object.values(g).map(e=>({...e,name:top(e.sp),cat:top(e.cs)}));
}
/* matches for what is typed: contained either way, starts-with first, then most used */
function suggest(list,q,max){
  const k=norm(q), t=q.trim();
  return list.filter(e=>e.name!==t&&(!k||e.k.includes(k)||(e.k.length>=2&&k.includes(e.k))))
    .sort((a,b)=>(b.k.startsWith(k)-a.k.startsWith(k))||b.n-a.n||b.date.localeCompare(a.date)).slice(0,max);
}
const sameName=(list,q)=>{const k=norm(q);return k?list.find(e=>e.k===k)||null:null};
