import { createApp } from 'vue'
import { createPinia } from 'pinia'
import ElementPlus from 'element-plus'
import 'element-plus/dist/index.css'
import './styles/theme.css'
import App from './App.vue'
import router from './router'
import { useStudioStore } from './stores/studio'

async function bootstrap() {
  const app = createApp(App)
  const pinia = createPinia()
  app.use(pinia)
  const store = useStudioStore(pinia)
  try {
    await store.initialize()
  } catch (error) {
    console.warn('lumiwall 初始化接口暂不可达，已降级挂载界面', error)
    store.offlineError = error?.message || '无法连接后端服务，请确认后端已启动'
    store.ready = true
  }
  app.use(router)
  app.use(ElementPlus)
  app.mount('#app')
}

bootstrap()
