import { mkdirSync, writeFileSync } from 'node:fs'
mkdirSync('src/assets/wallpapers', { recursive: true })
const palettes = [
 ['#071329','#164e70','#49c9bc','#a1e8db'], ['#172343','#755a83','#f5a583','#ffdfac'],
 ['#07101f','#243b65','#597bb9','#c6dbff'], ['#122b32','#31746b','#92b89b','#e2d8aa'],
 ['#191528','#564668','#b789a4','#f7cebb'], ['#071b32','#165278','#2b9db0','#a1e8e3'],
 ['#10172a','#263b65','#6178b3','#e6b687'], ['#201a32','#65486d','#ce858a','#f9c7a5'],
 ['#081d27','#17485b','#3da4a7','#8ae5cb'], ['#172439','#496284','#9ab5c5','#f2d7a3'],
 ['#191d26','#495462','#a0b0b5','#e8d9ba'], ['#241b2c','#6a394c','#d78269','#ffd2a0'],
 ['#071428','#22426d','#338ca8','#85dcd9'], ['#201834','#533b79','#9a70b4','#e6b7d7'],
 ['#102922','#285344','#62936c','#c9d8a1'], ['#172339','#3e557d','#98a3d6','#e2c6df'],
 ['#20152a','#553554','#a55e83','#efadac'], ['#102435','#23556b','#56a4b2','#c8e3df'],
 ['#2c1c1d','#78443c','#d58a62','#ffd4a1'], ['#0d1c30','#254f78','#6aa4ca','#c9e6f1'],
 ['#162321','#3e584b','#8da881','#d4d6a8'], ['#11172a','#384367','#7787c0','#c3d0f1'],
 ['#241a30','#61466e','#b27b9f','#f2c3cc'], ['#0b2430','#1c5360','#50a5a2','#b9e2cd']
]
const kinds = ['aurora','mountain','city','forest','anime','ocean','city','festival','tech','mountain','minimal','abstract','tech','abstract','forest','anime','festival','ocean','minimal','city','animal','abstract','animal','mountain']
for (let n=0;n<palettes.length;n++) {
 let seed=113+n*719
 const rand=()=>{seed=(seed*1664525+1013904223)>>>0;return seed/4294967296}
 const [a,b,c,d]=palettes[n], kind=kinds[n]
 const circle=(x,y,r,fill,op=1)=>`<circle cx="${x}" cy="${y}" r="${r}" fill="${fill}" opacity="${op}"/>`
 const path=(p,f,op=1)=>`<path d="${p}" fill="${f}" opacity="${op}"/>`
 let s=`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1600 900"><defs><linearGradient id="sky" x2=".3" y2="1"><stop stop-color="${a}"/><stop offset=".65" stop-color="${b}"/><stop offset="1" stop-color="${c}"/></linearGradient><linearGradient id="light" x2="0" y2="1"><stop stop-color="${d}" stop-opacity=".65"/><stop offset="1" stop-color="${c}" stop-opacity="0"/></linearGradient><radialGradient id="glow"><stop stop-color="${d}" stop-opacity=".7"/><stop offset="1" stop-color="${c}" stop-opacity="0"/></radialGradient></defs><path fill="url(#sky)" d="M0 0H1600V900H0Z"/> `
 for(let i=0;i<110;i++) s+=circle(Math.round(rand()*1600),Math.round(rand()*490),(.5+rand()*1.9).toFixed(1),d,(.2+rand()*.7).toFixed(2))
 const sunX=850+rand()*520, sunY=170+rand()*160
 s+=circle(sunX,sunY,220,'url(#glow)')+circle(sunX,sunY,49+rand()*32,d,.9)
 if(kind==='aurora'){
  for(let i=0;i<16;i++){let x=i*115-100;s+=path(`M${x} 0 Q${x+80} 140 ${x+200} 230 T${x+390} 350 L${x+310} 360 Q${x+80} 230 ${x} 0`,'url(#light)',.65)}
 }
 if(['aurora','mountain','forest','ocean','anime','festival'].includes(kind)){
  for(let layer=0;layer<5;layer++){
   let base=380+layer*70, points=['0 900','0 '+base]
   for(let x=0;x<=1700;x+=55+rand()*85) points.push(Math.round(x)+' '+Math.round(base- (rand()*110+30)*(1-layer*.12)))
   points.push('1600 900')
   s+=path('M'+points.join(' L')+' Z',[c,b,'#263e50','#172b3b','#101e2c'][layer],.9)
  }
  if(['aurora','mountain','ocean','anime'].includes(kind)){
   s+=path('M0 700 Q400 660 800 700 T1600 690 L1600 900 H0Z',b,.95)
   for(let i=0;i<100;i++){let y=710+rand()*190,x=rand()*1600,w=12+rand()*110;s+=`<path d="M${x} ${y}h${w}" stroke="${rand()>.5?c:d}" stroke-opacity="${(.1+rand()*.35).toFixed(2)}" stroke-width="${1+rand()*2}"/>`}
  }
  if(kind==='forest'||kind==='aurora'||kind==='anime'){
   for(let i=0;i<75;i++){let x=rand()*1600,y=740+rand()*170,h=30+rand()*115;s+=path(`M${x} ${y-h} l${h*.22} ${h*.55} h-${h*.1} l${h*.2} ${h*.45} h-${h*.64} l${h*.2} -${h*.45} h-${h*.1}Z`,'#101f2b',.9)}
  }
  if(kind==='festival')for(let i=0;i<18;i++){let x=80+i*88,y=130+Math.sin(i*.5)*36;s+=`<path d="M${x} 0V${y}" stroke="${d}" opacity=".6"/>`+circle(x,y,13,c,.95)+circle(x,y,6,d)}
 } else if(kind==='city'||kind==='tech'){
  for(let layer=0;layer<3;layer++){
   let x=-25;while(x<1600){let w=34+rand()*95,h=60+rand()*(150+layer*70),y=720+layer*52-h
    s+=`<rect x="${x}" y="${y}" width="${w}" height="${h+120}" fill="${[b,'#1b3048','#101d32'][layer]}"/>`
    if(rand()>.55)s+=`<path d="M${x+w/2} ${y}v-25" stroke="${c}" stroke-width="3"/>`
    for(let yy=y+12;yy<720+layer*52;yy+=15)for(let xx=x+8;xx<x+w-5;xx+=13)if(rand()>.45)s+=`<rect x="${xx}" y="${yy}" width="5" height="6" fill="${rand()>.4?d:c}" opacity=".65"/>`
    x+=w+8+rand()*15
   }
  }
  if(kind==='tech')for(let i=0;i<7;i++)s+=`<circle cx="800" cy="390" r="${100+i*28}" fill="none" stroke="${c}" stroke-opacity=".32" stroke-width="2" stroke-dasharray="12 9"/>`
 } else if(kind==='animal'){
  s+=path('M0 650 Q400 470 800 650 T1600 590 V900 H0Z',b)
  s+=path('M0 750 Q500 590 900 730 T1600 680 V900 H0Z',a)
  s+=path('M650 710 Q620 610 690 540 L660 425 L760 495 L850 475 L930 405 L910 550 Q1000 630 920 715Z',c)
  s+=path('M680 560 L775 605 L865 590 L935 550 Q900 675 800 680Z',d)
  s+=circle(749,553,8,a)+circle(860,550,8,a)+path('M785 605 L820 603 L804 620Z',a)
 } else {
  for(let i=0;i<22;i++){let x=rand()*1600,y=rand()*900,r=35+rand()*150
   if(kind==='minimal')s+=circle(x,y,r,i%2?c:d,.2)
   else s+=path(`M${x} ${y-r} L${x+r} ${y+r*.6} L${x-r} ${y+r*.6}Z`,i%2?c:d,.18+rand()*.38)
  }
  s+=circle(850,420,120,'url(#glow)')
  for(let i=0;i<8;i++)s+=`<ellipse cx="850" cy="420" rx="${160+i*24}" ry="${75+i*16}" transform="rotate(-25 850 420)" fill="none" stroke="${d}" stroke-opacity=".2" stroke-width="2"/>`
 }
 s+='</svg>'
 writeFileSync(`src/assets/wallpapers/${String(n+1).padStart(2,'0')}.svg`,s)
}
await import('./generate-feature.mjs')

await import('./enrich-scenes.mjs')
