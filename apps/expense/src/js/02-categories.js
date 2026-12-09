/* Categories. The list the person edits is stored in data.cats; CATS/CAT are rebuilt from it by applyCats(). */
const DEF_CATS=[
  {id:'food',name:'식비',c:'#ef7d3c'},{id:'clothing',name:'의류',c:'#a3774c'},
  {id:'transit',name:'교통',c:'#2a9df4'},{id:'sub',name:'고정비',c:'#f2604f'},
  {id:'telecom',name:'통신',c:'#0ea5b7'},{id:'shop',name:'쇼핑',c:'#e0508a'},
  {id:'game',name:'게임',c:'#22a06b'},{id:'leisure',name:'여가',c:'#d49a06'},
  {id:'edu',name:'교육',c:'#6366f1'},{id:'living',name:'생활',c:'#7f9a3a'},
  {id:'health',name:'의료',c:'#e04848'},{id:'etc',name:'기타',c:'#8a90a0'}];
/* used by the home tiles and as the fallback: can be renamed, not deleted */
const FIXED_CATS=['sub','transit','etc'];
let CATS=DEF_CATS.map(c=>({...c})), CAT=Object.fromEntries(CATS.map(c=>[c.id,c]));

function cleanCats(list){
  if(!Array.isArray(list))return null;
  return list.filter(c=>c&&c.id&&c.name).map(c=>({id:String(c.id),name:String(c.name).slice(0,10),
    c:/^#[0-9a-f]{6}$/i.test(c.c)?c.c:'#8a90a0',...(c.ic?{ic:String(c.ic)}:{})}));
}
function applyCats(){
  const list=cleanCats(data.cats)||DEF_CATS.map(c=>({...c}));
  FIXED_CATS.forEach(id=>{if(!list.some(c=>c.id===id))list.push({...DEF_CATS.find(c=>c.id===id)})});
  CATS=list; CAT=Object.fromEntries(CATS.map(c=>[c.id,c]));
}
/* write CATS back after the editor changed it */
function storeCats(){data.cats=CATS.map(c=>({id:c.id,name:c.name,c:c.c,...(c.ic&&c.ic!==c.id?{ic:c.ic}:{})}));applyCats()}

const catOf=id=>CAT[id]||CAT.etc;
const icon=id=>{const c=CAT[id];return svgOf(c?c.ic||c.id:id)};

/* category names from other apps' backups */
const ALIAS={transport:'transit',transportation:'transit',subscription:'sub',subscriptions:'sub',education:'edu',
  gaming:'game',games:'game',clothes:'clothing',apparel:'clothing',fashion:'clothing',cafe:'food',shopping:'shop',culture:'leisure',entertainment:'leisure',hobby:'leisure',
  coffee:'food',medical:'health',hospital:'health',household:'living',other:'etc',others:'etc',phone:'telecom',
  communication:'telecom',dining:'food',groceries:'food',meal:'food'};
const mapCat=c=>{c=String(c||'').toLowerCase();return CAT[c]?c:ALIAS[c]||'etc'};
