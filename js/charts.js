/* ---------- chart rendering module ----------
   Keeps progress chart markup separate from the main application.
   Uses the shared escaping helper from utils.js.
*/
(function (window) {
  "use strict";
  const { esc } = window.PWUtils;

function lineChart(o){
 const W=640,H=240,l=42,r=24,t=22,b=32,n=o.vals.length;
 const x=i=>n===1?l+(W-l-r)/2:l+i*(W-l-r)/(n-1);
 const y=v=>t+(1-(v-o.min)/(o.max-o.min))*(H-t-b);
 const gl=o.ticks.map(v=>`<line class="gl" x1="${l}" x2="${W-r}" y1="${y(v)}" y2="${y(v)}"/><text class="ax" x="${l-8}" y="${y(v)+4}" text-anchor="end">${v}</text>`).join('');
 const pts=o.vals.map((v,i)=>`${x(i).toFixed(1)},${y(v).toFixed(1)}`).join(' ');
 const hw=n===1?60:(W-l-r)/(n-1);
 const dots=o.vals.map((v,i)=>`<g class="pt"><line class="xh" x1="${x(i)}" x2="${x(i)}" y1="${t}" y2="${H-b}"/><circle cx="${x(i)}" cy="${y(v)}" r="4.5"/><rect class="hit" x="${x(i)-hw/2}" y="${t-8}" width="${hw}" height="${H-t-b+16}" data-tip="${esc(o.labels[i])}|${esc(o.name)} ${v}${esc(o.unit)}"/></g>`).join('');
 const xl=o.labels.map((s,i)=>`<text class="ax" x="${x(i)}" y="${H-10}" text-anchor="middle">${esc(o.short[i])}</text>`).join('');
 const tg=o.target!=null?`<line class="tg" x1="${l}" x2="${W-r}" y1="${y(o.target)}" y2="${y(o.target)}"/><text class="tgl" x="${W-r}" y="${y(o.target)-6}" text-anchor="end">Target ${o.target}${esc(o.unit)}</text>`:'';
 const lv=o.vals[n-1];
 const end=`<text class="val" x="${x(n-1)}" y="${y(lv)-12}" text-anchor="middle">${lv}${esc(o.unit)}</text>`;
 return `<div class="chart"><svg viewBox="0 0 ${W} ${H}" role="img" aria-label="${esc(o.name)} across ${n} sessions, from ${o.vals[0]} to ${lv}${esc(o.unit)}">${gl}${tg}<polyline class="ln" points="${pts}"/>${dots}${end}${xl}</svg></div>`;
}
function barChart(vals,labels){
 const W=560,H=210,l=30,r=10,t=24,b=30,n=vals.length,mx=Math.max(4,...vals);const top=Math.ceil(mx/2)*2;
 const bw=(W-l-r)/n,w=bw*0.56;
 const y=v=>t+(1-v/top)*(H-t-b);
 const gl=[0,top/2,top].map(v=>`<line class="gl" x1="${l}" x2="${W-r}" y1="${y(v)}" y2="${y(v)}"/><text class="ax" x="${l-6}" y="${y(v)+4}" text-anchor="end">${v}</text>`).join('');
 const bars=vals.map((v,i)=>{const bx=l+i*bw+(bw-w)/2,by=y(v),bh=Math.max(0,H-b-by);const cls=i===n-1?'bar':'bar dim';
  return `<g class="bg"><path class="${cls}" d="M${bx},${H-b} V${by+4} Q${bx},${by} ${bx+4},${by} H${bx+w-4} Q${bx+w},${by} ${bx+w},${by+4} V${H-b} Z" ${bh<1?'opacity="0"':''}/><rect class="hit" x="${l+i*bw}" y="${t}" width="${bw}" height="${H-t-b}" data-tip="${esc(labels[i])}|${v} session${v===1?'':'s'}"/>${i===n-1?`<text class="val" x="${bx+w/2}" y="${by-7}" text-anchor="middle">${v}</text>`:''}<text class="ax" x="${bx+w/2}" y="${H-10}" text-anchor="middle">${esc(labels[i].replace('Week of ',''))}</text></g>`}).join('');
 return `<div class="chart"><svg viewBox="0 0 ${W} ${H}" role="img" aria-label="Sessions per week, last ${n} weeks">${gl}${bars}</svg></div>`;
}
function spark(vals,color){const w=84,h=26,n=vals.length;if(n<2)return '';const mn=Math.min(...vals,0),mx=Math.max(...vals,1);
 const pts=vals.map((v,i)=>`${(i*(w-6)/(n-1)+3).toFixed(1)},${(h-4-(v-mn)/(mx-mn||1)*(h-8)).toFixed(1)}`).join(' ');
 const lp=pts.split(' ').pop().split(',');
 return `<svg width="${w}" height="${h}" viewBox="0 0 ${w} ${h}" aria-hidden="true"><polyline points="${pts}" fill="none" stroke="${color}" stroke-width="2" stroke-linejoin="round" stroke-linecap="round"/><circle cx="${lp[0]}" cy="${lp[1]}" r="3" fill="${color}"/></svg>`}

  window.PWCharts = { lineChart, barChart, spark };
})(window);
