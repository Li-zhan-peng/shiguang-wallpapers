import { ElMessage, ElMessageBox } from 'element-plus'
import router from '../router'
import { useStudioStore } from '../stores/studio'
export async function attempt(fn,success){
 try{const result=await fn();if(success)ElMessage.success(success);return result}
 catch(e){if(e!=='cancel'&&e!=='close')ElMessage.error(e?.message||'操作失败');return undefined}
}
export async function requireLogin(){
 if(useStudioStore().currentUser)return true
 try{await ElMessageBox.confirm('登录后即可收藏、下载和投稿。','请先登录',{confirmButtonText:'去登录',cancelButtonText:'继续浏览',type:'info'});router.push({path:'/login',query:{redirect:router.currentRoute.value.fullPath}})}catch{}
 return false
}
export const confirmAction=(text,title='确认操作')=>ElMessageBox.confirm(text,title,{confirmButtonText:'确认',cancelButtonText:'取消',type:'warning'})
export function saveDownload(ref,title,format){
 const raw=(format||'jpg').toLowerCase()
 const ext=raw==='jpeg'?'jpg':raw
 const a=document.createElement('a');a.href=ref;a.download=title+'.'+ext;a.rel='noopener';document.body.appendChild(a);a.click();a.remove()
}