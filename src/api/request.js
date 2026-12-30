import axios from 'axios'
import { ElMessage } from 'element-plus'
export const useMock = import.meta.env.VITE_USE_MOCK !== 'false'
const client=axios.create({baseURL:import.meta.env.VITE_API_BASE_URL || '/api',timeout:30000})
function handleUnauthorized(message){
 const text=message||'登录状态已失效，请重新登录'
 ElMessage.error(text)
 localStorage.removeItem('shiguang-token')
 const path=window.location.pathname
 if(path!=='/login'&&path!=='/register'){
  const redirect=encodeURIComponent(path+window.location.search)
  window.location.assign('/login?redirect='+redirect)
 }
}
client.interceptors.request.use(config=>{const token=localStorage.getItem('shiguang-token');if(token) config.headers.Authorization='Bearer '+token;return config})
client.interceptors.response.use(response=>{
 const body=response.data
 if(body?.code===200) return body.data
 const message=body?.message || '请求失败'
 if(body?.code===401)handleUnauthorized(message)
 else ElMessage.error(message)
 return Promise.reject(new Error(message))
},error=>{
 const message=error.response?.data?.message || error.message || '网络请求失败'
 if(error.response?.status===401)handleUnauthorized(message)
 else ElMessage.error(message)
 return Promise.reject(error)
})
export async function request(method,url,data,params){
 if(useMock){const {dispatch}=await import('../mock');await new Promise(r=>setTimeout(r,300));return dispatch(method,url,data,params)}
 return client({method,url,data,params})
}
