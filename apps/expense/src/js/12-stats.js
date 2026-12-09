/* 통계 tab: one function per section, put together by renderStats. */
function renderStats(items,refund){
  const net=sum(items)-refund, cmp=compareHTML(items,refund);
  const top=`<div class="st-top"><div><div class="hero-label">${isCur()?'이번 달 쓴 돈':`${vm+1}월에 쓴 돈`}</div>`+
    `<div class="hero-total">${won(net)}<small>원</small></div>${cmp?`<div class="hero-sub">${cmp}</div>`:''}</div>`+
    `<button class="gear" data-act="settings" aria-label="설정">${GEAR}</button></div>`;
  const bud=budgetHTML(net)||`<button class="card nudge" data-act="budget"><span><b>한 달 예산 정하기</b>하루에 얼마까지 써도 되는지 알려드려요</span>${CHEV}</button>`;
  if(!items.length){$('#stats').innerHTML=top+bud+emptyHTML()+monthsHTML();return}
  const n=new Date(vy,vm+1,0).getDate(), last=isCur()?today.getDate():n;
  const days=Array(n+1).fill(0); items.forEach(i=>{days[parse(i.date).getDate()]+=i.amount});
  const ctx={items,refund,net,n,last,days};
  $('#stats').innerHTML=top+bud+cellsHTML(ctx)+catsHTML(ctx)+dailyHTML(ctx)+weekdaysHTML(ctx)+bigHTML(ctx)+transitStatsHTML(ctx)+monthsHTML();
}
/* budget: what is left and the daily amount still allowed for the rest of the month */
function budgetHTML(spent){
  const b=data.budget||0; if(!b)return '';
  const n=new Date(vy,vm+1,0).getDate(), left=b-spent, over=left<0, pct=Math.min(100,spent/b*100), perDay=Math.floor(b/n/10)*10;
  let big,label,rows;
  if(isCur()){
    const days=n-today.getDate()+1, per=over?0:Math.floor(left/days/10)*10;
    label=over?'예산을 넘었어요':`남은 ${days}일 동안 하루에`;
    big=over?`<span class="bad">+${won(-left)}</span><small>원</small>`:`${won(per)}<small>원</small>`;
    rows=[['한 달 예산',`${won(b)}원`],[over?'초과':'남은 돈',`<span class="${over?'bad':''}">${won(Math.abs(left))}원</span>`],['하루 예산',`${won(perDay)}원`]];
  }else{
    label=over?'예산을 넘었어요':'예산 안에서 썼어요';
    big=`${won(Math.abs(left))}<small>원 ${over?'초과':'남음'}</small>`;
    rows=[['한 달 예산',`${won(b)}원`],['하루 평균',`${won(Math.round(spent/n))}원`],['하루 예산',`${won(perDay)}원`]];
  }
  return `<div class="sec bsec"><h3>예산</h3><div class="b-label">${label}</div><div class="g-total">${big}</div>`+
    `<div class="bar${over?' over':''}"><i style="width:${pct}%"></i></div>`+
    `<div class="g-rows" style="margin-top:14px">${rows.map(r=>`<div class="g-row"><span>${r[0]}</span><span>${r[1]}</span></div>`).join('')}</div></div>`;
}
function cellsHTML({items,net,last,days}){
  const spentDays=days.slice(1,last+1).filter(Boolean).length;
  const cells=[
    ['하루 평균',`${won(Math.round(net/last))}원`,`${last}일 기준`],
    ['쓴 날',`${spentDays}일`,`${last-spentDays}일은 0원`],
    ['기록',`${items.length}건`,`건당 ${won(Math.round(sum(items)/items.length))}원`]];
  return `<div class="cells">${cells.map(c=>`<div class="cell"><span class="cell-label">${c[0]}</span><span class="cell-val">${c[1]}</span><span class="cell-sub">${c[2]}</span></div>`).join('')}</div>`;
}
/* categories, with the change from the same point last month */
function catsHTML({items,refund}){
  const [py,pm]=prevYM(vy,vm); let prev=monthItems(py,pm);
  if(isCur())prev=prev.filter(i=>parse(i.date).getDate()<=today.getDate());
  const cats=CATS.map(c=>{const g=sum(items.filter(i=>i.cat===c.id)), pg=sum(prev.filter(i=>i.cat===c.id));
      return {c,g,v:c.id==='transit'?g-refund:g,d:prev.length?g-pg:null}}).filter(x=>x.g).sort((a,b)=>b.v-a.v);
  const pos=cats.reduce((t,x)=>t+Math.max(0,x.v),0)||1;
  const pct=v=>{if(v<=0)return '0%';const p=Math.round(v/pos*100);return p<1?'1% 미만':p+'%'};
  const note=x=>x.c.id==='transit'&&refund?`<span class="crow-note">K-패스 −${won(refund)}원</span>`
    :x.d?`<span class="delta ${x.d>0?'bad':'good'}">${x.d>0?'▲':'▼'} ${won(Math.abs(x.d))}원</span>`:'';
  return `<div class="sec"><div class="sec-head"><h3>카테고리</h3>${prev.length?`<span>${isCur()?'지난달 이맘때':'지난달'} 대비</span>`:''}</div>`+
    `<div class="seg">${cats.filter(x=>x.v>0).map(x=>`<i style="--c:${x.c.c};flex:${x.v} 1 0"></i>`).join('')}</div>`+
    cats.map(x=>`<div class="crow"><span class="bub" style="--c:${x.c.c}">${icon(x.c.id)}</span><span><span class="crow-name">${esc(x.c.name)}</span><span class="crow-pct">${pct(x.v)}</span></span>`+
      `<span class="crow-right"><span class="crow-amt">${won(x.v)}원</span>${note(x)}</span></div>`).join('')+`</div>`;
}
/* a bar per day; tap one to list that day's records */
function dailyHTML({items,n,last,days}){
  let maxD=1; for(let d=2;d<=n;d++)if(days[d]>days[maxD])maxD=d;
  const max=days[maxD]||1;
  if(statSel==null||statSel>last)statSel=isCur()?today.getDate():maxD;
  let cols='';
  for(let d=1;d<=n;d++){
    const v=days[d], fut=d>last, h=fut?'0':v?Math.max(v/max*100,3)+'%':'2px';
    cols+=`<button class="col${v?' has':''}${d===statSel?' sel':''}${fut?' future':''}" data-d="${d}" aria-label="${vm+1}월 ${d}일 ${won(v)}원"${fut?' tabindex="-1"':''}><i style="height:${h}"></i></button>`;
  }
  const sd=new Date(vy,vm,statSel), sel=items.filter(i=>parse(i.date).getDate()===statSel).sort((a,b)=>b.amount-a.amount);
  return `<div class="sec"><h3>날짜별</h3><div class="chart-cap"><span>${vm+1}월 ${statSel}일 ${DOW[sd.getDay()]}요일</span><b>${won(days[statSel])}원</b></div>`+
    `<div class="chart">${cols}</div>`+
    `<div class="axis"><span style="left:0">1일</span><span class="mid" style="left:${14.5/n*100}%">15일</span><span style="right:0">${n}일</span></div>`+
    (sel.length?`<div class="top-rows" style="margin-top:8px">${sel.map(i=>rowHTML(i,catOf(i.cat).name)).join('')}</div>`:'')+`</div>`;
}
/* average per weekday over the days passed */
function weekdaysHTML({last,days}){
  const wk=Array(7).fill(0), wn=Array(7).fill(0);
  for(let d=1;d<=last;d++){const w=new Date(vy,vm,d).getDay();wk[w]+=days[d];wn[w]++}
  const wavg=wk.map((t,w)=>wn[w]?Math.round(t/wn[w]):0), wmax=Math.max(...wavg)||1, wtop=wavg.indexOf(Math.max(...wavg));
  return `<div class="sec"><div class="sec-head"><h3>요일별 하루 평균</h3>${wavg[wtop]?`<span>${DOW[wtop]}요일에 가장 많이 써요</span>`:''}</div>`+
    `<div class="bars" style="grid-template-columns:repeat(7,1fr)">`+[1,2,3,4,5,6,0].map(w=>
    `<div class="${w===wtop&&wavg[w]?'hi':''}"><span class="v">${wavg[w]?short(wavg[w]):''}</span><i style="height:${wavg[w]?Math.max(wavg[w]/wmax*78,3):2}px"></i><span class="l">${DOW[w]}</span></div>`).join('')+`</div></div>`;
}
function bigHTML({items}){
  const big=[...items].sort((a,b)=>b.amount-a.amount).slice(0,5);
  return `<div class="sec"><h3>큰 지출</h3><div class="top-rows">${big.map(i=>{const d=parse(i.date);return rowHTML(i,`${d.getMonth()+1}월 ${d.getDate()}일 · ${catOf(i.cat).name}`)}).join('')}</div></div>`;
}
function transitStatsHTML({items,refund}){
  const tr=items.filter(i=>i.cat==='transit'); if(!tr.length)return '';
  const cin=tr.filter(i=>i.commute==='in').length, cout=tr.filter(i=>i.commute==='out').length, est=kpEstimate(tr,vy,vm);
  return `<div class="sec"><div class="sec-head"><h3>교통</h3><span>${tr.length}회 탐</span></div><button class="g-rows" data-act="transit" style="width:100%;text-align:left">`+
    `<div class="g-row"><span>출근 · 퇴근</span><span>${cin}회 · ${cout}회</span></div>`+
    `<div class="g-row"><span>그 외</span><span>${tr.length-cin-cout}회</span></div>`+
    `<div class="g-row"><span>${refund?'K-패스 환급':'예상 환급'}</span><span class="good">${refund?`−${won(refund)}원`:est.amt?`−${won(est.amt)}원`:`<span style="color:var(--ink-3)">${Math.max(0,KP_MIN-tr.length)}회 더 타면 환급</span>`}</span></div></button></div>`;
}
/* the last six months up to the month being viewed (tap a bar to jump there) */
function monthsHTML(){
  const ms=[];let y=vy,m=vm;for(let k=0;k<6;k++){ms.unshift([y,m]);[y,m]=prevYM(y,m)}
  const vals=ms.map(([y,m])=>netOf(y,m)), mx=Math.max(...vals)||1, has=vals.filter(Boolean);
  const avg=has.length?Math.round(has.reduce((a,b)=>a+b,0)/has.length):0;
  return `<div class="sec"><div class="sec-head"><h3>최근 6개월</h3>${avg?`<span>평균 ${won(avg)}원</span>`:''}</div><div class="bars" style="grid-template-columns:repeat(6,1fr)">`+
    ms.map(([y,m],k)=>`<button class="${k===5?'hi':''}" data-ym="${y}-${m}" aria-label="${m+1}월 ${won(vals[k])}원"><span class="v">${vals[k]?short(vals[k]):''}</span><i style="height:${vals[k]?Math.max(vals[k]/mx*78,3):2}px"></i><span class="l">${m+1}월</span></button>`).join('')+`</div></div>`;
}
$('#stats').addEventListener('click',e=>{
  const c=e.target.closest('.col');if(c){statSel=+c.dataset.d;render();return}
  const a=e.target.closest('[data-act]');
  if(a){({settings:openSettings,budget:openBudget,transit:()=>openGroup('transit')})[a.dataset.act]?.();return}
  const ym=e.target.closest('[data-ym]');
  if(ym){const [y,m]=ym.dataset.ym.split('-').map(Number);if(y!==vy||m!==vm){vy=y;vm=m;statSel=null;render()}return}
  const it=itemOf(e.target);if(it)openExpense(it);
});
