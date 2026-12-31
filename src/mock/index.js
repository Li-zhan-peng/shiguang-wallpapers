import { useStudioStore } from '../stores/studio'
import { uid, now } from '../utils/format'
import { saveImage } from '../utils/assets'
import { filterWalls, parseQuery } from '../utils/search'
function fail(message){throw new Error(message)}
function safeUser(u){if(!u)return null;const {password,...rest}=u;return {...rest}}
export async function dispatch(method,path,data={},params={}){
 data=data||{};params=params||{}
 const store=useStudioStore(),db=store.db,user=store.currentUser
 const signed=()=>user||fail('请先登录')
 const admin=()=>{signed();if(user.role!=='admin')fail('需要管理员权限')}
 const creator=()=>{signed();if(user.role!=='user')fail('仅普通用户可以投稿')}
 const findWall=id=>db.wallpapers.find(w=>w.id===Number(id))||fail('壁纸不存在')
 const id=Number(path.split('/')[2])
 if(path==='/auth/login'&&method==='post'){
  const u=db.users.find(x=>x.username===data.username&&x.password===data.password)
  if(!u)fail('用户名或密码错误')
  if(u.status!=='active')fail('账号已被禁用')
  return {user:safeUser(u),token:'demo-'+crypto.randomUUID()}
 }
 if(path==='/auth/register'&&method==='post'){
  if(db.users.some(u=>u.username.toLowerCase()===data.username.toLowerCase()))fail('用户名已存在')
  if(!/^[a-zA-Z0-9_]{3,20}$/.test(data.username)||!/^\S+@\S+\.\S+$/.test(data.email)||data.password.length<6)fail('注册信息不符合要求')
  const u={id:uid(db.users),username:data.username,nickname:data.nickname,email:data.email,password:data.password,role:'user',status:'active',bio:'',color:'#258b83',createdAt:now()}
  db.users.push(u);return safeUser(u)
 }
 if(path==='/auth/me')return safeUser(signed())
 if(path==='/wallpapers'&&method==='get')return {items:filterWalls(db.wallpapers,params),categories:db.categories,tags:db.tags}
 if(path==='/ai/search'){return parseQuery(data.query,db.categories)}
 if(path==='/ai/tag-wallpaper'){
  creator()
  const name=(data.name||'').toLowerCase()
  const profiles=[
   [/city|城市|街|楼/,'城市建筑','光影之城',['夜景','蓝色','编程']],
   [/tech|科技|机械|未来/,'科技未来','未来脉冲',['机械','编程','蓝色']],
   [/animal|猫|狗|狐|动物/,'动物','林间旅伴',['治愈','森林','插画']],
   [/anime|动漫|动画/,'动漫','梦境来信',['插画','治愈','紫色']],
   [/festival|节日|花火|灯笼/,'节日','灯火长街',['国风','日出','插画']],
   [/minimal|极简|沙丘/,'极简主义','砂丘与光',['极简','几何','治愈']],
   [/abstract|抽象|几何/,'抽象艺术','折光实验',['几何','紫色','极简']]
  ]
   const [,category,title,tags]=profiles.find(([pattern])=>pattern.test(name))||[null,'自然风光','山海画廊',['治愈','森林','4K']]
  return {title,categoryId:db.categories.find(c=>c.name===category)?.id || db.categories[0]?.id,tags:tags.filter(t=>db.tags.some(x=>x.name===t)),colors:data.colors?.length?data.colors:['#164e70','#49c9bc','#a1e8db'],description:'以柔和的光影与清晰的画面层次，呈现适合桌面欣赏的原创场景。',risk:'低'}
 }
 if(path==='/wallpapers'&&method==='post'){
  creator();return await saveWall(data,user,db)
 }
 const cm=path.match(/^\/wallpapers\/(\d+)\/comments(?:\/(\d+)(?:\/(report))?)?$/)
 if(cm){
  const w=findWall(cm[1])
  if(!Array.isArray(db.comments))db.comments=[]
  if(!Array.isArray(db.notifications))db.notifications=[]
  if(!cm[2]&&method==='get'){
   const all=db.comments.filter(c=>c.wallpaperId===w.id).map(c=>{const u=db.users.find(x=>x.id===c.userId);const ru=c.replyToUserId?db.users.find(x=>x.id===c.replyToUserId):null;return {...c,nickname:u?.nickname||'用户',username:u?.username||'',color:u?.color||'#258b83',role:u?.role||'user',replyToNickname:ru?.nickname||null}})
   const tops=all.filter(c=>!c.parentId).map(t=>({...t,replies:all.filter(r=>r.parentId===t.id).reverse()}))
   const p=Math.max(1,Number(params.page)||1),ps=Math.max(1,Number(params.pageSize)||10)
   return {items:tops.slice((p-1)*ps,p*ps),total:tops.length,totalAll:all.length,page:p,pageSize:ps}
  }
  if(!cm[2]&&method==='post'){
   signed();if(w.status!=='approved')fail('当前作品暂不支持评论')
   const content=String(data.content||'').trim();if(!content)fail('请输入评论内容');if(content.length>300)fail('评论不能超过 300 字')
   if(['赌博','刷单兼职','色情','傻逼'].some(bad=>content.includes(bad)))fail('评论包含不当词汇，请文明发言后重试')
   let parentId=null,replyToUserId=null,replyToNickname=null
   if(data.parentId){const p=db.comments.find(x=>x.id===Number(data.parentId));if(p){parentId=p.parentId||p.id;replyToUserId=p.userId;replyToNickname=db.users.find(x=>x.id===p.userId)?.nickname||null}}
   const row={id:uid(db.comments),wallpaperId:w.id,userId:user.id,parentId,replyToUserId,replyToNickname,content,createdAt:now(),nickname:user.nickname,username:user.username,color:user.color,role:user.role,replies:[]}
   db.comments.unshift(row)
   if(w.authorId!==user.id)db.notifications.unshift({id:uid(db.notifications),userId:w.authorId,wallpaperId:w.id,message:`${user.nickname} 评论了你的作品《${w.title}》：${content.slice(0,30)}`,isRead:false,createdAt:now()})
   return row
  }
  if(cm[2]&&cm[3]==='report'&&method==='post'){
   signed();const c=db.comments.find(x=>x.id===Number(cm[2]));if(!c)fail('评论不存在')
   db.reports.unshift({id:uid(db.reports),wallpaperId:w.id,userId:user.id,reason:data.reason||'评论违规',description:`[评论#${c.id}] ${c.content}`,status:'pending',remark:'',createdAt:now()});return true
  }
  if(cm[2]&&!cm[3]&&method==='delete'){
   signed();const c=db.comments.find(x=>x.id===Number(cm[2])&&x.wallpaperId===w.id);if(!c)fail('评论不存在')
   if(c.userId!==user.id&&user.role!=='admin')fail('仅评论作者或管理员可删除')
   db.comments=db.comments.filter(x=>x.id!==c.id&&x.parentId!==c.id);return true
  }
 }
 const wm=path.match(/^\/wallpapers\/(\d+)(?:\/(favorite|download|report))?$/)
 if(wm){
  const w=findWall(wm[1]),action=wm[2]
  if(!action&&method==='get'){if(w.status!=='approved'&&user?.role!=='admin'&&w.authorId!==user?.id)fail('壁纸不可见');return w}
  if(!action&&method==='put'){creator();if(w.authorId!==user.id||w.status!=='rejected')fail('仅可修改自己的驳回作品');return await saveWall(data,user,db,w)}
  if(!action&&method==='delete'){creator();if(w.authorId!==user.id||!['rejected','offline'].includes(w.status))fail('当前作品不可删除');removeWall(db,w.id);return true}
  signed();if(w.status!=='approved')fail('壁纸当前不可操作')
  if(action==='favorite'){
   const index=db.favorites.findIndex(f=>f.userId===user.id&&f.wallpaperId===w.id)
   if(method==='post'&&index<0){db.favorites.push({userId:user.id,wallpaperId:w.id,createdAt:now()});w.favoriteCount++}
   if(method==='delete'&&index>=0){db.favorites.splice(index,1);w.favoriteCount=Math.max(0,w.favoriteCount-1)}
   return true
  }
  if(action==='download'){w.downloadCount++;db.downloads.unshift({id:uid(db.downloads),userId:user.id,wallpaperId:w.id,createdAt:now()});return {url:w.original,format:w.fileFormat}}
  if(action==='report'){
   if(!data.reason)fail('请选择举报原因')
   if(db.reports.some(r=>r.userId===user.id&&r.wallpaperId===w.id&&r.status==='pending'))fail('你已举报该作品，请等待处理')
   db.reports.unshift({id:uid(db.reports),wallpaperId:w.id,userId:user.id,reason:data.reason,description:data.description||'',status:'pending',remark:'',createdAt:now()});return true
  }
 }
 if(path.startsWith('/user/')){
  signed()
  if(path==='/user/profile'&&method==='put'){
   if(!data.nickname?.trim()||!/^\S+@\S+\.\S+$/.test(data.email))fail('请填写昵称和有效邮箱')
   Object.assign(user,{nickname:data.nickname.trim(),email:data.email,bio:data.bio||'',color:data.color||user.color});db.wallpapers.filter(w=>w.authorId===user.id).forEach(w=>w.authorName=user.nickname);return safeUser(user)
  }
  if(path==='/user/password'&&method==='put'){if(user.password!==data.oldPassword)fail('旧密码错误');if(data.newPassword.length<6)fail('新密码至少 6 位');user.password=data.newPassword;return true}
  if(path==='/user/works')return db.wallpapers.filter(w=>w.authorId===user.id)
  if(path==='/user/favorites')return db.favorites.filter(f=>f.userId===user.id)
  if(path==='/user/downloads')return db.downloads.filter(f=>f.userId===user.id)
  if(path==='/user/notifications'&&method==='get'){const list=(db.notifications||[]).filter(n=>n.userId===user.id);return {items:list,unreadCount:list.filter(n=>!n.isRead).length}}
  if(path==='/user/notifications/read'&&method==='put'){(db.notifications||[]).filter(n=>n.userId===user.id).forEach(n=>n.isRead=true);return true}
 }
 if(path.startsWith('/admin/')){
  admin()
  if(path==='/admin/dashboard')return db
  if(path==='/admin/reviews')return db.wallpapers.filter(w=>w.status==='pending')
  if(path==='/admin/audits')return db.audits
  const audit=path.match(/^\/admin\/wallpapers\/(\d+)\/audit$/)
  if(audit&&method==='put'){
   const w=findWall(audit[1]);if(w.status!=='pending')fail('作品已处理')
   if(!['approved','rejected'].includes(data.status)||data.status==='rejected'&&!data.reason?.trim())fail('驳回必须填写原因')
   Object.assign(w,{status:data.status,rejectReason:data.status==='rejected'?data.reason:'',auditRemark:data.reason||'',auditTime:now(),auditorName:user.nickname})
   db.audits.unshift({id:uid(db.audits),wallpaperId:w.id,status:data.status,reason:data.reason||'',adminName:user.nickname,createdAt:now()});return w
  }
  const match=path.match(/^\/admin\/(wallpapers|categories|tags|users|reports|comments)(?:\/(\d+))?$/)
  if(match){
   const [,resource,key]=match,arr=db[resource],item=arr.find(x=>x.id===Number(key))
   if(method==='get')return arr
   if(method==='post'){
    if(resource==='categories'||resource==='tags'){validateName(arr,data.name);const x={id:uid(arr),name:data.name.trim()};arr.push(x);return x}
    if(resource==='users'){
     if(!/^[a-zA-Z0-9_]{3,20}$/.test(data.username)||arr.some(u=>u.username.toLowerCase()===data.username.toLowerCase()))fail('用户名格式错误或已存在')
     if(!data.nickname?.trim()||!/^\S+@\S+\.\S+$/.test(data.email)||data.password?.length<6||!data.password)fail('请填写完整用户信息')
     const x={...data,id:uid(arr),role:'user',status:'active',color:'#258b83',bio:'',createdAt:now()};arr.push(x);return safeUser(x)
    }
   }
   if(!item)fail('记录不存在')
   if(method==='delete'){
    if(resource==='categories'){const n=db.wallpapers.filter(w=>w.categoryId===item.id).length;if(n)fail('该分类下还有 '+n+' 张壁纸，无法删除')}
    if(resource==='tags'&&db.wallpapers.some(w=>w.tags.includes(item.name)))fail('该标签仍在使用，无法删除')
    if(resource==='users'&&(item.id===1||item.role==='admin'||db.wallpapers.some(w=>w.authorId===item.id)||db.favorites.some(f=>f.userId===item.id)||db.downloads.some(f=>f.userId===item.id)||db.reports.some(f=>f.userId===item.id)))fail('该用户有关联记录或为管理员，无法删除')
    if(resource==='wallpapers'){removeWall(db,item.id);return true}
    arr.splice(arr.indexOf(item),1);return true
   }
   if(method==='put'){
    if(resource==='categories'||resource==='tags'){
     validateName(arr,data.name,item.id);const old=item.name;item.name=data.name.trim()
     if(resource==='categories')db.wallpapers.filter(w=>w.categoryId===item.id).forEach(w=>w.categoryName=item.name)
     else db.wallpapers.forEach(w=>w.tags=w.tags.map(t=>t===old?item.name:t))
    }else if(resource==='users'){
     if(item.role==='admin'&&(data.status==='disabled'||data.role&&data.role!=='admin'))fail('管理员账号受保护')
     if(data.resetPassword){if(data.resetPassword.length<6)fail('密码至少 6 位');item.password=data.resetPassword}
     else {if(!data.nickname?.trim()||!/^\S+@\S+\.\S+$/.test(data.email))fail('请填写有效资料');Object.assign(item,{nickname:data.nickname,email:data.email,status:data.status||item.status})}
    }else if(resource==='wallpapers'){
     if(!['approved','offline'].includes(data.status)||!['approved','offline'].includes(item.status))fail('当前状态无法操作')
     item.status=data.status;item.offlineReason=data.reason||'';item.auditTime=now();item.auditorName=user.nickname
    }else if(resource==='reports'){
     if(!['processed','ignored'].includes(data.status))fail('处理状态无效')
     if(data.offline){const w=findWall(item.wallpaperId);w.status='offline';w.offlineReason=data.remark||'举报处理下架';w.auditTime=now();w.auditorName=user.nickname}
     Object.assign(item,{status:data.status,remark:data.remark||'',handledAt:now()})
    }
    return item
   }
  }
 }
 fail('未支持的操作')
}
function validateName(arr,name,id){if(!name?.trim()||arr.some(x=>x.id!==id&&x.name===name.trim()))fail('名称不能为空或重复')}
function removeWall(db,id){db.wallpapers=db.wallpapers.filter(w=>w.id!==id);db.favorites=db.favorites.filter(f=>f.wallpaperId!==id);db.downloads=db.downloads.filter(f=>f.wallpaperId!==id);db.reports=db.reports.filter(f=>f.wallpaperId!==id);db.audits=db.audits.filter(f=>f.wallpaperId!==id)}
async function saveWall(data,user,db,existing){
 if(!data.title?.trim()||data.title.trim().length<2||data.title.length>40||!data.declared||data.description?.length>300)fail('请检查投稿信息')
 const category=db.categories.find(c=>c.id===Number(data.categoryId));if(!category)fail('请选择分类')
 if(data.width<=data.height||!data.width||data.tags?.length>5)fail('仅支持横屏图片，标签最多 5 个')
 let cover=existing?.cover,format=existing?.fileFormat,size=existing?.fileSize
 if(data.file){
  if(!['image/jpeg','image/png','image/webp'].includes(data.file.type)||data.file.size>20*1024*1024)fail('图片格式或大小不符合要求')
  cover=await saveImage(crypto.randomUUID(),data.file);format=data.file.type.split('/')[1].toUpperCase();size=Number((data.file.size/1024/1024).toFixed(2))
 }
 if(!cover)fail('请选择图片')
 const tags=(data.tags||[]).map(t=>t.trim()).filter(Boolean)
 for(const t of tags)if(!db.tags.some(x=>x.name===t))db.tags.push({id:uid(db.tags),name:t})
 const fields={title:data.title.trim(),description:data.description||'',categoryId:category.id,categoryName:category.name,tags,colors:data.colors?.length?data.colors:['#164e70','#49c9bc','#a1e8db'],width:data.width,height:data.height,resolution:data.width+'×'+data.height,cover,original:cover,fileFormat:format,fileSize:size,status:'pending',rejectReason:'',auditTime:'',auditorName:'',aiSuggestion:data.aiSuggestion||null,createdAt:now()}
 if(existing){Object.assign(existing,fields);return existing}
 const w={...fields,id:uid(db.wallpapers),authorId:user.id,authorName:user.nickname,downloadCount:0,favoriteCount:0};db.wallpapers.unshift(w);return w
}
