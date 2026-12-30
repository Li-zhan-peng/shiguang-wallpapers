export const categoriesSeed = ['自然风光','城市建筑','极简主义','科技未来','抽象艺术','动漫','节日','动物'].map((name,i)=>({id:i+1,name}))
export const tagsSeed = ['星空','蓝色','紫色','极简','4K','夜景','治愈','几何','编程','国风','日出','海洋','森林','机械','插画'].map((name,i)=>({id:i+1,name}))
const palettes=[
 ['#164e70','#49c9bc','#a1e8db'],['#755a83','#f5a583','#ffdfac'],['#243b65','#597bb9','#c6dbff'],['#31746b','#92b89b','#e2d8aa'],
 ['#564668','#b789a4','#f7cebb'],['#165278','#2b9db0','#a1e8e3'],['#263b65','#6178b3','#e6b687'],['#65486d','#ce858a','#f9c7a5'],
 ['#17485b','#3da4a7','#8ae5cb'],['#496284','#9ab5c5','#f2d7a3'],['#495462','#a0b0b5','#e8d9ba'],['#6a394c','#d78269','#ffd2a0'],
 ['#22426d','#338ca8','#85dcd9'],['#533b79','#9a70b4','#e6b7d7'],['#285344','#62936c','#c9d8a1'],['#3e557d','#98a3d6','#e2c6df'],
 ['#553554','#a55e83','#efadac'],['#23556b','#56a4b2','#c8e3df'],['#78443c','#d58a62','#ffd4a1'],['#254f78','#6aa4ca','#c9e6f1'],
 ['#3e584b','#8da881','#d4d6a8'],['#384367','#7787c0','#c3d0f1'],['#61466e','#b27b9f','#f2c3cc'],['#1c5360','#50a5a2','#b9e2cd']
]
export function makeSeed() {
 const users = [
  {id:1,username:'admin',nickname:'画廊管理员',role:'admin',email:'admin@shiguang.local',bio:'维护 lumiwall 画廊的日常秩序。',color:'#c3944e',status:'active'},
  {id:2,username:'creator',nickname:'林间画师',role:'user',email:'creator@shiguang.local',bio:'收集山海与夜空的创作者。',color:'#258b83',status:'active'},
  {id:3,username:'mori',nickname:'暮色研究所',role:'user',email:'mori@shiguang.local',bio:'用色彩记录每一次日落。',color:'#8067a5',status:'active'},
  {id:4,username:'atlas',nickname:'远山画册',role:'user',email:'atlas@shiguang.local',bio:'喜欢安静的风景。',color:'#426f9c',status:'active'}
 ].map(u=>({...u,password:'123456',createdAt:daysAgo(28)}))
 const names=['极光映雪山','云端日出','星港之城','翡翠森林','樱色山丘','潮汐之蓝','深夜街灯','灯火里的秋日','量子都市','远山晨雾','砂岩与光','暮光切面','电波纪元','紫晶轨道','林间微风','梦境列车','花火长街','琥珀海岸','静谧沙丘','未来港湾','月下旅狐','折光实验','山野守望','雪线之外']
 const cats=[1,1,2,1,6,1,2,7,4,1,3,5,4,5,1,6,7,1,3,2,8,5,8,1]
 const tagSets=[[1,2,5,6],[11,7,5],[2,6,9],[13,7,5],[15,3,7],[12,2,5],[6,2,9],[10,11,15],[14,9,2],[11,7,1],[4,8],[8,3],[14,9,5],[3,8,1],[13,7],[15,2],[10,6],[12,11],[4,7],[2,14],[1,7],[8,3],[7,13],[2,1]]
 const wallpapers=names.map((title,i)=>{
  const status=i<16?'approved':i<20?'pending':i<22?'rejected':'offline'
  const author=i===20?users[1]:users[[2,3,1][i%3]]
  const cover='art:'+String(i+1).padStart(2,'0')
  const width=i===10?3840:[3840,2560,1920][i%3],height=width*9/16
  return {id:i+1,title,description:['层叠的山影与细碎的光线，在安静的画面中留住片刻灵感。','以柔和的色彩和丰富的层次，勾勒适合桌面欣赏的艺术场景。','从光影与色彩出发，描绘一幅富有空间感的桌面画面。'][i%3],cover,original:cover,width,height,resolution:width+'×'+height,colors:palettes[i],categoryId:cats[i],categoryName:categoriesSeed[cats[i]-1].name,tags:tagSets[i].map(t=>tagsSeed[t-1].name),authorId:author.id,authorName:author.nickname,fileSize:3.2+(i%6)*1.1,fileFormat:'SVG',status,rejectReason:status==='rejected'?['画质不足','版权来源需要补充'][i%2]:'',auditRemark:'',auditTime:status==='pending'?'':daysAgo(i%6+1),auditorName:status==='pending'?'':'画廊管理员',downloadCount:3280-i*117,favoriteCount:410-i*13,createdAt:daysAgo(i%27+1),aiSuggestion:{risk:'低',description:'画面色彩协调，适合桌面展示。'},offlineReason:status==='offline'?'作者申请暂停展示':''}
 })
 const db={users,wallpapers,categories:categoriesSeed.map(x=>({...x})),tags:tagsSeed.map(x=>({...x})),favorites:[{userId:2,wallpaperId:1,createdAt:daysAgo(2)},{userId:2,wallpaperId:4,createdAt:daysAgo(4)},{userId:2,wallpaperId:6,createdAt:daysAgo(6)}],downloads:[{id:1,userId:2,wallpaperId:1,createdAt:daysAgo(1)},{id:2,userId:2,wallpaperId:4,createdAt:daysAgo(3)}],reports:[{id:1,wallpaperId:8,userId:4,reason:'版权风险',description:'希望确认画面来源。',status:'pending',createdAt:daysAgo(2),remark:''}],audits:[{id:1,wallpaperId:1,status:'approved',reason:'画面清晰',adminName:'画廊管理员',createdAt:daysAgo(2)}],session:null}
 db.favorites.push({userId:3,wallpaperId:2,createdAt:daysAgo(5)},{userId:4,wallpaperId:7,createdAt:daysAgo(8)})
 db.downloads.push({id:3,userId:3,wallpaperId:2,createdAt:daysAgo(5)},{id:4,userId:4,wallpaperId:7,createdAt:daysAgo(8)})
 db.reports.push({id:2,wallpaperId:3,userId:3,reason:'画质问题',description:'希望检查细节。',status:'processed',remark:'已核查原图。',createdAt:daysAgo(9),handledAt:daysAgo(8)},{id:3,wallpaperId:6,userId:4,reason:'重复投稿',description:'疑似相似画面。',status:'ignored',remark:'已确认是不同作品。',createdAt:daysAgo(14),handledAt:daysAgo(13)})
 db.audits.push({id:2,wallpaperId:21,status:'rejected',reason:'画质不足',adminName:'画廊管理员',createdAt:daysAgo(4)},{id:3,wallpaperId:3,status:'approved',reason:'画面清晰',adminName:'画廊管理员',createdAt:daysAgo(6)})
 return db
}
function daysAgo(n){return new Date(Date.now()-n*86400000).toISOString()}
