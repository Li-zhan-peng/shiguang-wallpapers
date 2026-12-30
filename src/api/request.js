import axios from 'axios'
import { ElMessage } from 'element-plus'
export const useMock = import.meta.env.VITE_USE_MOCK !== 'false'
const client=axios.create({baseURL:import.meta.env.VITE_API_BASE_URL || '/api',timeout:30000})
client.interceptors.request.use(config=>{const token=localStorage.getItem('shiguang-token');if(token) config.headers.Authorization='Bearer '+token;return config})
client.interceptors.response.use(response=>{
 const body=response.data
 if(body?.code===200) return body.data
 const message=body?.message || '请求失败'
 ElMessage.error(message);return Promise.reject(new Error(message))
},error=>{ElMessage.error(error.response?.data?.message || error.message || '网络请求失败');return Promise.reject(error)})
export async function request(method,url,data,params){
 if(useMock){const {dispatch}=await import('../mock');await new Promise(r=>setTimeout(r,300));return dispatch(method,url,data,params)}
 return client({method,url,data,params})
}