import { request } from './request'
export const report = (id,data)=>request('post','/wallpapers/'+id+'/report',data)