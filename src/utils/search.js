export function parseQuery(text,categories=[]){
 const q=(text||'').trim().toLowerCase()
 const colors=[['蓝色',['蓝','青','海洋']],['紫色',['紫','薰衣草']],['金色',['金色','暖黄','日出']],['绿色',['绿色','森林']],['红色',['红','粉','樱']]]
 const color=colors.find(([,words])=>words.some(t=>q.includes(t)))?.[0]||''
 const aliases={'自然风光':['自然风光','自然风景'],'城市建筑':['城市','建筑'],'极简主义':['极简'],'科技未来':['科技','未来'],'抽象艺术':['抽象'],'动漫':['动漫'],'节日':['节日'],'动物':['动物']}
 const category=categories.find(c=>(aliases[c.name]||[c.name]).some(t=>q.includes(t)))?.name||''
 const minResolution=q.includes('4k')?3840:q.includes('2k')?2560:0
 const words=['星空','极简','科技','夜景','森林','海洋','日出','几何','编程','动漫','动物','治愈','国风']
 const normalized=q.replace(/程序员|程序开发/g,'编程')
 const keywords=words.filter(k=>normalized.includes(k))
 return {color,category,minResolution,keywords}
}
export function filterWalls(items,filters={}){
 const {q='',category='',color='',tags=[],resolution='',sort='latest',ai=false}=filters
 let list=items.filter(w=>w.status==='approved')
 if(category)list=list.filter(w=>String(w.categoryId)===String(category))
 if(color){const ranges={蓝色:[180,260],紫色:[260,330],金色:[25,65],绿色:[65,180],红色:[330,360]};list=list.filter(w=>w.colors?.some(hex=>{const h=hue(hex),r=ranges[color];return r&&(h>=r[0]&&h<=r[1]||(color==='红色'&&h<25))}))}
 if(tags.length)list=list.filter(w=>tags.every(t=>w.tags.includes(t)))
 if(resolution)list=list.filter(w=>w.width===Number(resolution))
 if(q){
  if(ai){
   const categories=[...new Map(list.map(w=>[w.categoryName,{name:w.categoryName}])).values()]
   const p=parseQuery(q,categories)
   if(p.minResolution)list=list.filter(w=>w.width>=p.minResolution)
   if(p.color)list=filterWalls(list,{color:p.color})
   if(p.category)list=list.filter(w=>w.categoryName===p.category)
   if(p.keywords.length)list=list.filter(w=>p.keywords.every(k=>[w.title,w.categoryName,...w.tags].join(' ').includes(k)))
   if(!p.color&&!p.category&&!p.keywords.length&&!p.minResolution)list=list.filter(w=>[w.title,w.description,w.categoryName,w.authorName,...w.tags].join(' ').toLowerCase().includes(q.toLowerCase()))
  }else list=list.filter(w=>[w.title,w.description,w.categoryName,w.authorName,...w.tags].join(' ').toLowerCase().includes(q.toLowerCase()))
 }
 return [...list].sort((a,b)=>sort==='downloads'?b.downloadCount-a.downloadCount:sort==='favorites'?b.favoriteCount-a.favoriteCount:new Date(b.createdAt)-new Date(a.createdAt))
}
function hue(hex){
 const n=parseInt(hex.replace('#',''),16),r=(n>>16&255)/255,g=(n>>8&255)/255,b=(n&255)/255,max=Math.max(r,g,b),min=Math.min(r,g,b),d=max-min
 if(!d)return 0
 return ((max===r?(g-b)/d+(g<b?6:0):max===g?(b-r)/d+2:(r-g)/d+4)*60)%360
}