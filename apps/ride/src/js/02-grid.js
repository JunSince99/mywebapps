/* Finds the table in a picture of the Excel sheet: rows, then the cells of each row, from the grid lines.
   No DOM: works on {data,width,height} (RGBA), so it also runs in Node for the tests. */

const lumOf=img=>{const n=img.width*img.height,d=img.data,L=new Uint8Array(n);for(let i=0,j=0;i<n;i++,j+=4)L[i]=(d[j]*77+d[j+1]*150+d[j+2]*29)>>8;return L};

/* runs of consecutive indexes → their centers */
function centers(hit){const out=[];let s=-1;for(let i=0;i<=hit.length;i++){if(hit[i]){if(s<0)s=i}else if(s>=0){out.push((s+i-1)>>1);s=-1}}return out}

/* A grid line pixel is clearly darker than the pixels a little to both sides of it. */
function findRows(img,L){
  const W=img.width,H=img.height,g=Math.max(2,Math.round(W/650)),hit=new Uint8Array(H);
  for(let y=0;y<H;y++){
    let n=0,t=0;
    for(let x=0;x<W;x+=3){t++;const v=L[y*W+x],a=y>=g?L[(y-g)*W+x]:255,b=y<H-g?L[(y+g)*W+x]:255;if(v+45<a&&v+45<b)n++}
    hit[y]=n/t>.6?1:0;
  }
  const ys=centers(hit), min=W/110;
  if(!ys.length||ys[0]>min)ys.unshift(0);
  if(H-1-ys[ys.length-1]>min)ys.push(H-1);
  const rows=[];for(let i=1;i<ys.length;i++)if(ys[i]-ys[i-1]>min)rows.push([ys[i-1],ys[i]]);
  return rows;
}
function findCells(img,L,[y0,y1]){
  const W=img.width,g=Math.max(2,Math.round(W/650)),hit=new Uint8Array(W),a0=y0+2,a1=y1-2;
  for(let x=0;x<W;x++){
    let n=0;
    for(let y=a0;y<=a1;y++){const o=y*W,v=L[o+x],a=x>=g?L[o+x-g]:255,b=x<W-g?L[o+x+g]:255;if(v+45<a&&v+45<b)n++}
    hit[x]=n/(a1-a0+1)>.85?1:0;
  }
  const xs=centers(hit), min=W/60;
  if(!xs.length||xs[0]>min)xs.unshift(0);
  if(W-1-xs[xs.length-1]>min)xs.push(W-1);
  const cells=[];for(let i=1;i<xs.length;i++)if(xs[i]-xs[i-1]>min)cells.push({x0:xs[i-1],x1:xs[i],y0,y1});
  return cells;
}
/* the cell's fill: the most common color just inside its edges */
function cellFill(img,c){
  const W=img.width,d=img.data,m=Math.max(3,Math.round(W/480)),n={};
  for(const y of [c.y0+m,c.y1-m])for(let x=c.x0+m;x<c.x1-m;x+=2){const j=(y*W+x)*4,k=(d[j]>>4)<<8|(d[j+1]>>4)<<4|d[j+2]>>4;(n[k]=n[k]||[0,d[j],d[j+1],d[j+2]])[0]++}
  const top=Object.values(n).sort((a,b)=>b[0]-a[0])[0]||[0,255,255,255];
  return [top[1],top[2],top[3]];
}
const isColored=([r,g,b])=>Math.max(r,g,b)-Math.min(r,g,b)>24;

/* The ink of a cell, cut to its edges: {w,h,px} with px 0 (ink) … 255 (paper), or null when the cell is empty. */
function cellInk(img,L,c,fill){
  const W=img.width,m=Math.max(2,Math.round(W/650)),bg=(fill[0]*77+fill[1]*150+fill[2]*29)>>8;
  const X0=c.x0+m,X1=c.x1-m,Y0=c.y0+m,Y1=c.y1-m,cut=bg*.55;
  let x0=X1,x1=X0,y0=Y1,y1=Y0,n=0;
  for(let y=Y0;y<=Y1;y++)for(let x=X0;x<=X1;x++)if(L[y*W+x]<cut){n++;if(x<x0)x0=x;if(x>x1)x1=x;if(y<y0)y0=y;if(y>y1)y1=y}
  if(n<6)return null;
  x0=Math.max(X0,x0-1);x1=Math.min(X1,x1+1);y0=Math.max(Y0,y0-1);y1=Math.min(Y1,y1+1);
  const w=x1-x0+1,h=y1-y0+1,px=new Uint8Array(w*h);
  for(let y=0;y<h;y++)for(let x=0;x<w;x++)px[y*w+x]=Math.min(255,Math.round(L[(y+y0)*W+x+x0]/bg*255));
  return {w,h,px};
}
function readGrid(img){
  const L=lumOf(img);
  return findRows(img,L).map(r=>findCells(img,L,r).map(c=>{const fill=cellFill(img,c);return {...c,fill,colored:isColored(fill),ink:cellInk(img,L,c,fill)}}));
}
