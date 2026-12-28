/* Everything saved, only on this phone. No DOM here.

   data = {v:1,
     sheet: {date, at, weekday:[trip], sat:[trip], weekdayOut:[trip], satOut:[trip]} | null     the current 송영표; Out = 하원, only shown
     people:{name:{chair:bool, memo}}                         kept by name, so a new 송영표 keeps them
     fixes: {readAs:name}                                     names corrected once, corrected by itself next time
     absent:{'YYYY-MM-DD':[name]}                             결석, per date; past dates are dropped
     day:   {date, done:[tripId]}}                            today only, cleared the next day
   trip = {id, car, driver, people:[{name, time, days}]}   days '' = every day the table is for */
const KEY='ride.v1', TABLES=['weekday','sat','weekdayOut','satOut'];
const everyTrip=s=>TABLES.flatMap(k=>s[k]||[]);
const emptyData=()=>({v:1,sheet:null,people:{},fixes:{},absent:{},day:{date:'',done:[]}});
let data=emptyData();

function loadData(){try{const d=JSON.parse(localStorage.getItem(KEY));if(d&&d.people)data={...emptyData(),...d}}catch(e){}
  /* first version: 결석 for today only, and 보호자 송영 kept as a car */
  if(data.day.absent){if(data.day.absent.length)data.absent[data.day.date]=data.day.absent;delete data.day.absent}
  if(data.sheet)TABLES.forEach(k=>{data.sheet[k]=(data.sheet[k]||[]).filter(t=>!t.own)});
  newDay();
}
/* false when the phone refused to save */
function persist(){try{localStorage.setItem(KEY,JSON.stringify(data));return true}catch(e){return false}}
function newDay(){const t=ymd(new Date());if(data.day.date===t)return false;data.day={date:t,done:[]};Object.keys(data.absent).forEach(d=>{if(d<t)delete data.absent[d]});return true}

const personOf=name=>data.people[name]||{};
const setPerson=(name,p)=>{data.people[name]={...personOf(name),...p}};
const hasChair=name=>!!personOf(name).chair;
const toggleIn=(list,v)=>{const i=list.indexOf(v);if(i<0)list.push(v);else list.splice(i,1)};

const tableOf=(dow,leg)=>(dow===6?'sat':'weekday')+(leg==='out'?'Out':'');
const todayDow=()=>new Date().getDay();
/* the coming date of a weekday, today included */
const dateOf=dow=>{const d=new Date();d.setDate(d.getDate()+(dow-d.getDay()+7)%7);return ymd(d)};
const absentOn=date=>data.absent[date]||[];
function toggleAbsent(date,name){const l=data.absent[date]=[...absentOn(date)];toggleIn(l,name);if(!l.length)delete data.absent[date];return l.includes(name)}
const allTrips=()=>data.sheet?everyTrip(data.sheet):[];
const allNames=()=>[...new Set(allTrips().flatMap(t=>t.people.map(p=>p.name)))].sort((a,b)=>a.localeCompare(b,'ko'));

/* the trips of a weekday (leg: 'in' 등원, 'out' 하원), ready to show: here = coming, absent = marked 오늘 안 와요, off = not their weekday */
function tripsFor(dow,leg='in'){
  if(!data.sheet)return [];
  const absent=absentOn(dateOf(dow)), done=dow===todayDow()?data.day.done:[];
  return data.sheet[tableOf(dow,leg)].map(t=>{
    const due=t.people.filter(p=>!p.days||p.days.includes(DOW[dow])), here=due.filter(p=>!absent.includes(p.name));
    /* the time that matters: the last pick-up in the morning, the first person in the afternoon */
    const times=here.map(p=>mins(p.time)).filter(m=>m<1e4), last=!times.length?0:leg==='out'?Math.min(...times):Math.max(...times);
    return {...t,here,absent:due.filter(p=>absent.includes(p.name)),off:t.people.filter(p=>!due.includes(p)),
      chairs:here.filter(p=>hasChair(p.name)).length,last,lastTime:last?`${last/60|0}:${p2(last%60)}`:'',done:done.includes(t.id)};
  }).filter(t=>t.people.length&&(t.here.length||t.absent.length)).sort((a,b)=>a.done-b.done||!a.here.length-!b.here.length||a.last-b.last);
}

/* ---------- a newly read 송영표 ---------- */
const cleanTrips=(trips,kind)=>{
  const used={};
  return trips.filter(t=>!t.own).map(t=>{
    const base=`${kind}:${t.car}`;used[base]=(used[base]||0)+1;
    return {id:used[base]>1?`${base}#${used[base]}`:base,car:String(t.car),driver:String(t.driver||''),
      people:t.people.filter(p=>p.name).map(p=>({name:String(p.name),time:String(p.time||''),days:String(p.days||'')}))};
  });
};
/* put it in use. A picture with only some of the tables replaces just those. */
function applyFixes(read){
  everyTrip(read).forEach(t=>t.people.forEach(p=>{const f=data.fixes[p.name];if(f&&!data.people[p.name]){p.name=f;p.check=false}}));
  read.chairs=read.chairs.map(n=>data.fixes[n]||n);
}
function applySheet(read){
  const old=data.sheet||{};
  data.sheet={date:read.date||'',at:Date.now()};
  TABLES.forEach(k=>{data.sheet[k]=read[k].length?cleanTrips(read[k],k):old[k]||[]});
  read.chairs.forEach(n=>{if(personOf(n).chair===undefined)setPerson(n,{chair:true})});
}
/* what changes for one table: who is new, gone, in another car, or at another time */
function diffTable(before,after){
  const map=ts=>{const m=new Map();ts.forEach(t=>t.people.forEach(p=>{if(p.name)m.set(p.name,{car:t.car,time:p.time,days:p.days})}));return m};
  const a=map(before),b=map(after),out=[];
  b.forEach((v,name)=>{const o=a.get(name);
    if(!o)out.push({name,kind:'new',text:`${v.car} ${v.time}`});
    else if(o.car!==v.car)out.push({name,kind:'car',text:`${o.car} → ${v.car}`});
    else if(o.days!==v.days)out.push({name,kind:'days',text:`${o.days||'매일'} → ${v.days||'매일'}`});
    else if(o.time!==v.time)out.push({name,kind:'time',text:`${o.time} → ${v.time}`})});
  a.forEach((o,name)=>{if(!b.has(name))out.push({name,kind:'gone',text:o.car})});
  const order=['new','gone','car','days','time'];
  return out.sort((x,y)=>order.indexOf(x.kind)-order.indexOf(y.kind));
}
/* names worth a look: read differently each time, or one stroke away from a name that is known
   (on this phone, or used more often in this 송영표). → [{name, like, people:[…]}] */
function nameDoubts(read){
  const trips=everyTrip(read),by=new Map(),known=new Set([...Object.keys(data.people),...allNames()]);
  trips.forEach(t=>t.people.forEach(p=>{if(!by.has(p.name))by.set(p.name,[]);by.get(p.name).push(p)}));
  const names=[...by.keys()],out=[];
  /* two names in the same table are two people, however alike */
  const together=(a,b)=>TABLES.some(k=>{const n=new Set(read[k].flatMap(t=>t.people.map(p=>p.name)));return n.has(a)&&n.has(b)});
  by.forEach((people,name)=>{
    if(name&&known.has(name))return;
    const like=name&&([...known].find(k=>similar(k,name)&&!together(k,name))||names.find(k=>similar(k,name)&&!together(k,name)&&(by.get(k).length>people.length||(by.get(k).length===people.length&&names.indexOf(k)<names.indexOf(name)))));
    if(!name||like||people.some(p=>p.check))out.push({name,like:like||'',people});
  });
  return out;
}

/* ---------- edits by hand ---------- */
const findTrip=id=>allTrips().find(t=>t.id===id);
function editPerson(tripId,name,next){
  const from=findTrip(tripId),p=from&&from.people.find(x=>x.name===name),to=findTrip(next.trip)||from;
  const row={name:next.name,time:next.time,days:next.days};
  if(p){
    if(next.name!==name&&!data.people[next.name]&&data.people[name]){data.people[next.name]=data.people[name];delete data.people[name]}
    if(next.name!==name)allTrips().forEach(t=>t.people.forEach(x=>{if(x.name===name)x.name=next.name})); /* the same person in the other tables */
    if(next.name!==name)Object.keys(data.absent).forEach(d=>{data.absent[d]=data.absent[d].map(n=>n===name?next.name:n)});
    if(to===from){Object.assign(p,row);from.people.sort((a,b)=>mins(a.time)-mins(b.time));return}
    from.people.splice(from.people.indexOf(p),1);
  }
  to.people.push(row);to.people.sort((a,b)=>mins(a.time)-mins(b.time));
}
function removePerson(tripId,name){const t=findTrip(tripId);if(t)t.people=t.people.filter(p=>p.name!==name)}

/* ---------- backup file ---------- */
const backupOf=()=>({format:'ride-backup',version:1,exportedAt:new Date().toISOString(),sheet:data.sheet,people:data.people,fixes:data.fixes});
function restoreBackup(o){
  if(!o||o.format!=='ride-backup'||!o.people||typeof o.people!=='object')return false;
  const people={};Object.entries(o.people).forEach(([n,p])=>{if(p)people[n]={...(p.chair===undefined?{}:{chair:!!p.chair}),...(p.memo?{memo:String(p.memo)}:{})}});
  const fixes={};Object.entries(o.fixes||{}).forEach(([a,b])=>{fixes[a]=String(b)});
  const s=o.sheet,ok=s&&Array.isArray(s.weekday)&&Array.isArray(s.sat)&&everyTrip(s).every(t=>t&&Array.isArray(t.people));
  data={...data,people,fixes,sheet:ok?{date:md(s.date)?s.date:'',at:Number(s.at)||Date.now(),...Object.fromEntries(TABLES.map(k=>[k,cleanTrips(s[k]||[],k)]))}:null};
  return true;
}
