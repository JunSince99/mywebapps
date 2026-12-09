/* The month being looked at, and the numbers for a month. */
let vy=today.getFullYear(), vm=today.getMonth(), tab='list', statSel=null;
const isCur=()=>vy===today.getFullYear()&&vm===today.getMonth();
const viewKey=()=>mkey(vy,vm);
const goToday=()=>{vy=today.getFullYear();vm=today.getMonth();statSel=null};
const monthItems=(y,m)=>{const k=mkey(y,m);return data.items.filter(i=>i.date.slice(0,7)===k)};
const refundOf=(y,m)=>data.refunds[mkey(y,m)]||0;
const netOf=(y,m)=>sum(monthItems(y,m))-refundOf(y,m);

/* 고정비 and 교통 are kept out of the daily list and shown in their own tile and sheet */
const GROUPS={sub:{get name(){return CAT.sub.name},cats:['sub']},transit:{get name(){return CAT.transit.name},cats:['transit']}};
const GROUP_OF={sub:'sub',transit:'transit'};
const GROUPED=new Set(Object.keys(GROUP_OF));
