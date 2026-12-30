import { writeFileSync } from 'node:fs'
let seed=19371
const r=()=>{seed=(seed*1664525+1013904223)>>>0;return seed/4294967296}
const f=n=>Number(n.toFixed(2))
let svg=`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1600 900">
<defs>
 <linearGradient id="sky" x2="0" y2="1"><stop stop-color="#07142d"/><stop offset=".46" stop-color="#123d56"/><stop offset=".76" stop-color="#328b94"/><stop offset="1" stop-color="#142a40"/></linearGradient>
 <linearGradient id="aur" x2="0" y2="1"><stop stop-color="#7cf5d7" stop-opacity="0"/><stop offset=".48" stop-color="#5be8bd" stop-opacity=".55"/><stop offset=".76" stop-color="#6cf6d6" stop-opacity=".8"/><stop offset="1" stop-color="#69d8c4" stop-opacity="0"/></linearGradient>
 <linearGradient id="ice" x2=".8" y2="1"><stop stop-color="#d5efeb"/><stop offset=".35" stop-color="#79b4bd"/><stop offset=".65" stop-color="#3c7589"/><stop offset="1" stop-color="#183d58"/></linearGradient>
 <linearGradient id="lake" x2="0" y2="1"><stop stop-color="#327782"/><stop offset=".5" stop-color="#174458"/><stop offset="1" stop-color="#0b2139"/></linearGradient>
 <radialGradient id="glow"><stop stop-color="#b2f5db" stop-opacity=".6"/><stop offset="1" stop-color="#54e7cf" stop-opacity="0"/></radialGradient>
 <filter id="blur"><feGaussianBlur stdDeviation="13"/></filter>
 <filter id="grain"><feTurbulence type="fractalNoise" baseFrequency=".7" numOctaves="3" stitchTiles="stitch"/></filter>
</defs>
<path fill="url(#sky)" d="M0 0h1600v900H0z"/>
<ellipse cx="1140" cy="290" rx="490" ry="260" fill="url(#glow)" opacity=".38"/> `
for(let i=0;i<420;i++){
 const x=f(r()*1600),y=f(r()*520),sz=f(.35+r()*1.4)
 svg+=`<circle cx="${x}" cy="${y}" r="${sz}" fill="#dcf4f2" opacity="${f(.18+r()*.7)}"/>`
}
for(let i=0;i<38;i++){
 const x=-90+i*48, y=235+82*Math.sin(i*.12)+30*Math.cos(i*.24), top=-80+r()*70
 svg+=`<path d="M${f(x)} ${f(top)} Q${f(x+18)} ${f(y*.56)} ${f(x+80)} ${f(y)} Q${f(x+120)} ${f(y+35)} ${f(x+160)} ${f(y+20)} L${f(x+88)} ${f(top)}Z" fill="url(#aur)" opacity="${f(.24+r()*.4)}"/>`
}
svg+=`<path d="M-50 267 Q260 345 520 235 T1040 254 T1650 230" fill="none" stroke="#63f3ce" stroke-width="17" opacity=".38" filter="url(#blur)"/>
<path d="M-50 267 Q260 345 520 235 T1040 254 T1650 230" fill="none" stroke="#79edcf" stroke-width="3" opacity=".42"/>
<circle cx="1315" cy="148" r="24" fill="#d9eee2" opacity=".92"/>`
const ridge=(pts,fill)=>`<path d="M0 900 L${pts.map(p=>p.join(' ')).join(' L')} L1600 900Z" fill="${fill}"/>`
svg+=ridge([[0,525],[90,502],[180,465],[260,493],[350,440],[435,470],[515,423],[605,462],[700,408],[805,450],[895,392],[990,432],[1080,380],[1170,425],[1260,366],[1370,412],[1480,370],[1600,401]],'#3e7183')
const peaks=[[0,590],[100,555],[185,519],[260,540],[340,500],[410,535],[510,477],[605,515],[700,468],[790,510],[870,463],[957,486],[1040,410],[1107,452],[1190,349],[1260,408],[1340,312],[1410,382],[1480,345],[1540,400],[1600,385]]
svg+=ridge(peaks,'url(#ice)')
for(let i=1;i<peaks.length-1;i++){
 const [x,y]=peaks[i], [lx,ly]=peaks[i-1], [rx,ry]=peaks[i+1]
 if(y<ly&&y<ry){
  const footX=x-35-r()*50,footY=570+r()*65
  svg+=`<path d="M${x} ${y} L${rx} ${ry} L${f(x+10)} ${f(y+35)} L${f(footX)} ${f(footY)} L${f(x-8)} ${f(y+48)} L${lx} ${ly}Z" fill="#b8d9d7" opacity=".74"/>`
  svg+=`<path d="M${x} ${y} L${f(x+13)} ${f(y+55)} L${f(x+95)} ${f(590+r()*45)} L${f(x+25)} ${f(y+110)}Z" fill="#255772" opacity=".9"/>`
  for(let j=0;j<14;j++){let t=r(),xx=x-10-t*70,yy=y+25+t*90+r()*25;svg+=`<path d="M${f(xx)} ${f(yy)}l${f(-12-r()*18)} ${f(18+r()*28)} 17 -13Z" fill="${r()>.5?'#d5e8df':'#427e8d'}" opacity=".43"/>`}
 }
}
svg+=ridge([[0,636],[90,610],[175,624],[265,575],[350,606],[440,568],[530,602],[620,569],[720,611],[810,576],[895,602],[970,560],[1050,591],[1140,535],[1220,572],[1300,529],[1390,567],[1490,522],[1600,554]],'#21475a')
svg+=ridge([[0,676],[110,644],[200,665],[300,630],[420,652],[530,619],[640,654],[760,625],[860,653],[970,617],[1070,640],[1180,603],[1270,631],[1390,599],[1490,628],[1600,593]],'#173449')
svg+=`<path d="M0 689 Q300 673 600 693 T1100 680 T1600 675 V900 H0Z" fill="url(#lake)"/>`
for(let i=0;i<490;i++){
 let y=682+r()*218,x=r()*1600,w=3+r()*58*(.5+(y-680)/220)
 svg+=`<path d="M${f(x)} ${f(y)}h${f(w)}" stroke="${r()>.5?'#68b1ad':'#91c3bb'}" stroke-width="${f(.4+r()*1.5)}" opacity="${f(.06+r()*.35)}"/>`
}
for(let i=0;i<125;i++){
 let x=r()*1600,y=672+r()*24,h=8+r()*27
 svg+=`<path d="M${f(x)} ${f(y-h)}l${f(h*.27)} ${f(h*.62)}h-${f(h*.1)}l${f(h*.2)} ${f(h*.38)}h-${f(h*.74)}l${f(h*.2)} -${f(h*.38)}h-${f(h*.1)}Z" fill="#102b3b"/>`
}
svg+=`<path d="M0 0h1600v900H0z" filter="url(#grain)" opacity=".055" style="mix-blend-mode:soft-light"/></svg>`
writeFileSync('src/assets/wallpapers/01.svg',svg)
