import { request,useMock } from './request'
export const tagWallpaper = data=>{
 if(useMock)return request('post','/ai/tag-wallpaper',data)
 const form=new FormData()
 if(data.file)form.append('file',data.file)
 const {file,...metadata}=data
 form.append('metadata',new Blob([JSON.stringify(metadata)],{type:'application/json'}))
 return request('post','/ai/tag-wallpaper',form)
}
export const search = data=>request('post','/ai/search',data)