export const dateTime = value => value ? new Date(value).toLocaleString('zh-CN',{year:'numeric',month:'2-digit',day:'2-digit',hour:'2-digit',minute:'2-digit',hour12:false}) : '—'
export const shortDate = value => value ? new Date(value).toLocaleDateString('zh-CN',{month:'2-digit',day:'2-digit'}) : '—'
export const count = n => Number(n||0).toLocaleString('zh-CN')
export const statusText = {pending:'待审核',approved:'已通过',rejected:'已驳回',offline:'已下架',active:'正常',disabled:'禁用',processed:'已处理',ignored:'已忽略'}
export const statusType = {pending:'warning',approved:'success',rejected:'danger',offline:'info',active:'success',disabled:'danger',processed:'success',ignored:'info'}
export const uid = list => Math.max(0,...list.map(x=>Number(x.id)||0))+1
export const now = () => new Date().toISOString()