import { request } from './request'
export const dashboard = ()=>request('get','/admin/dashboard')
export const reviews = ()=>request('get','/admin/reviews')
export const audit = (id,data)=>request('put','/admin/wallpapers/'+id+'/audit',data)
export const list = resource=>request('get','/admin/'+resource)
export const create = (resource,data)=>request('post','/admin/'+resource,data)
export const update = (resource,id,data)=>request('put','/admin/'+resource+'/'+id,data)
export const remove = (resource,id)=>request('delete','/admin/'+resource+'/'+id)
export const auditLog = ()=>request('get','/admin/audits')