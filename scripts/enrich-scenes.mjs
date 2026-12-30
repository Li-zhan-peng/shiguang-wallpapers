import { readFileSync,writeFileSync } from 'node:fs'
const shapes={}
const path=(d,fill,extra='')=>`<path d="${d}" fill="${fill}" ${extra}/>`
const rect=(x,y,w,h,fill)=>`<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="${fill}"/>`
const circle=(x,y,r,fill)=>`<circle cx="${x}" cy="${y}" r="${r}" fill="${fill}"/>`
const line=(d,c,w=2)=>path(d,'none',`stroke="${c}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"`)
let seed=419
function r(){seed=(seed*1664525+1013904223)>>>0;return seed/4294967296}
for(const n of [4,15]){
 let s=''
 for(let layer=0;layer<3;layer++){
  let x=-30
  while(x<1640){
   const h=85+r()*155+layer*35,y=720+layer*85+r()*20,w=h*(.23+r()*.11),c=['#285b55','#17433e','#102e30'][layer]
   s+=path(`M${x} ${y-h} L${x+w*.4} ${y-h*.65} l-${w*.17} -3 ${w*.55} ${h*.32} -${w*.24} -6 ${w*.46} ${h*.3} h-${w*2} l${w*.46} -${h*.3} -${w*.24} 6 ${w*.55} -${h*.32} -${w*.17} 3Z`,c)
   s+=rect(x-3,y-h*.18,6,h*.22,c)
   x+=w*(1.15+r()*1.4)
  }
 }
 shapes[n]=s
}
for(const n of [5,16]){
 let s=path('M0 730 Q460 650 850 713 T1600 685 V900 H0Z','#27304a')
 s+=line('M0 790 Q700 694 1600 738','#d9a8ae',5)+line('M0 824 Q700 725 1600 772','#8b778c',4)
 // A long carriage and its illuminated windows
 s+=path('M430 695 Q443 666 480 663 L1140 657 Q1185 660 1220 700 L1250 722 L435 752Z','#a79cae')
 s+=path('M435 716 L1225 698 L1250 722 L435 752Z','#615675')
 s+=path('M446 686 Q460 664 490 661 L1138 654 Q1178 655 1200 681 L446 702Z','#413d59')
 for(let i=0;i<15;i++){const x=478+i*47,y=687-i*1.1;s+=path(`M${x} ${y}l35 -1 -2 18 -35 2Z`,'#f6c79e')}
 s+=line('M442 735 L1240 711','#e6a08d',4)
 s+=line('M1200 680 Q1220 685 1230 701 L1204 702Z','#e9bdac',3)
 shapes[n]=s
}
for(const n of [6,18]){
 let s=path('M0 520 Q350 485 800 540 T1600 520 V900 H0Z',n===6?'#165278':'#78443c')
 for(let layer=0;layer<7;layer++){
  const y=540+layer*53
  s+=path(`M-40 ${y} Q260 ${y-48} 530 ${y+10} T1080 ${y} T1650 ${y-12} V900 H-40Z`,['#2d8198','#277589','#206279','#19566d','#17475e','#123a52','#102c43'][layer], 'opacity=".86"')
  s+=line(`M-40 ${y} Q260 ${y-48} 530 ${y+10} T1080 ${y} T1650 ${y-12}`,'#a0d9d1',1+layer*.35)
 }
 for(let i=0;i<100;i++){const x=r()*1600,y=560+r()*340;s+=line(`M${x} ${y}h${8+r()*45}`,'#a0d9d1',1)}
 shapes[n]=s
}
for(const n of [8,17]){
 let s=path('M0 730 Q500 650 900 735 T1600 690 V900 H0Z','#342b39')
 const red='#a14e48',dark='#562f36'
 s+=rect(1040,425,35,325,red)+rect(1305,425,35,325,red)
 s+=rect(1020,500,340,24,red)+rect(1010,444,360,23,red)
 s+=path('M980 410 Q1185 445 1390 404 L1370 436 Q1180 463 995 440Z',dark)
 s+=rect(1035,695,46,55,dark)+rect(1300,695,46,55,dark)
 s+=line('M0 150 Q400 350 800 180 T1600 175','#b58670',3)
 for(let i=0;i<18;i++){const x=40+i*89,y=190+Math.sin(i*.4)*55;s+=line(`M${x} ${y-40}v30`,'#bd8a72',2)+`<ellipse cx="${x}" cy="${y+12}" rx="19" ry="26" fill="#db8063"/><ellipse cx="${x}" cy="${y+12}" rx="10" ry="22" fill="#f4bb83" opacity=".7"/>`+rect(x-9,y-14,18,4,dark)+rect(x-9,y+37,18,4,dark)}
 shapes[n]=s
}
for(const n of [9,13]){
 let s=''
 for(let i=0;i<6;i++)s+=`<circle cx="1050" cy="390" r="${105+i*24}" stroke="#62dfcf" stroke-width="${i%2?2:4}" fill="none" opacity=".48" stroke-dasharray="${i%2?'4 10':'64 18'}"/>`
 s+=path('M0 780 L730 625 L1600 735 V900 H0Z','#102537')
 for(let i=0;i<20;i++)s+=line(`M730 625 L${i*100-150} 900`,'#347781',1.5)
 for(let i=0;i<9;i++){const y=660+i*i*3.8;s+=line(`M0 ${y}H1600`,'#347781',1.5)}
 shapes[n]=s
}
for(const n of [11,19]){
 let s=path('M0 610 Q370 445 800 650 T1600 550 V900 H0Z','#827969')
 s+=path('M0 730 Q380 540 820 720 T1600 650 V900 H0Z','#665e55')
 s+=path('M0 820 Q440 670 800 780 T1600 720 V900 H0Z','#494b4a')
 s+=line('M0 730 Q380 540 820 720 T1600 650','#c2b098',3)
 shapes[n]=s
}
for(const n of [12,14,22]){
 let s=''
 for(let i=0;i<9;i++){
  const x=950,y=405,rx=80+i*32,ry=35+i*15
  s+=`<ellipse cx="${x}" cy="${y}" rx="${rx}" ry="${ry}" transform="rotate(${-36+i*3} 950 405)" fill="none" stroke="#f0c3da" stroke-width="2" opacity=".42"/>`
 }
 s+=path('M950 218 1100 410 950 585 800 410Z','#ae80b7','opacity=".7"')+path('M950 218 950 585 800 410Z','#6d609b','opacity=".8"')+path('M950 218 1100 410 950 405Z','#ebbed6','opacity=".75"')
 shapes[n]=s
}
for(const [key,overlay] of Object.entries(shapes)){
 const file='src/assets/wallpapers/'+key.padStart(2,'0')+'.svg'
 const base=readFileSync(file,'utf8').split('<!-- scene details -->')[0].replace(/<\/svg>\s*$/,'')
 writeFileSync(file,base+'<!-- scene details -->'+overlay+'</svg>')
}
