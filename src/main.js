import { createApp } from 'vue'
import { createPinia } from 'pinia'
import ElementPlus from 'element-plus'
import 'element-plus/dist/index.css'
import './styles/theme.css'
import App from './App.vue'
import router from './router'
import { useStudioStore } from './stores/studio'
async function bootstrap(){
 const app=createApp(App)
 const pinia=createPinia()
 app.use(pinia)
 const store=useStudioStore(pinia)
 await store.initialize()
 app.use(router)
 app.use(ElementPlus)
 app.mount('#app')
}
bootstrap().catch(error=>{
 console.error('lumiwall 启动失败',error)
 document.getElementById('app').textContent='启动失败，请检查接口配置后刷新页面。'
})
