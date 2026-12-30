import { spawn } from 'node:child_process'
import { mkdtempSync,rmSync,writeFileSync,existsSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
const exe=process.env.CHROME_PATH||'C:/Program Files/Google/Chrome/Application/chrome.exe'
if(!existsSync(exe))throw new Error('请通过 CHROME_PATH 指定 Chrome 可执行文件')
const dir=mkdtempSync(join(tmpdir(),'shiguang-test-'))
const proc=spawn(exe,['--headless=new','--disable-gpu','--no-first-run','--no-default-browser-check','--remote-debugging-port=9227','--user-data-dir='+dir,'about:blank'],{windowsHide:true,stdio:'ignore'})
const sleep=ms=>new Promise(r=>setTimeout(r,ms))
let ws
try{
 let targets
 for(let i=0;i<50;i++){try{targets=await (await fetch('http://127.0.0.1:9227/json/list')).json();break}catch{await sleep(200)}}
 if(!targets)throw new Error('Chrome 启动失败')
 ws=new WebSocket(targets.find(t=>t.type==='page').webSocketDebuggerUrl)
 await new Promise((r,j)=>{ws.onopen=r;ws.onerror=j})
 let seq=0
 const pending=new Map(),errors=[]
 ws.onmessage=e=>{const m=JSON.parse(e.data);if(m.id){const p=pending.get(m.id);pending.delete(m.id);m.error?p.reject(m.error):p.resolve(m.result)}else if(m.method==='Runtime.exceptionThrown')errors.push(m.params.exceptionDetails.text+' '+(m.params.exceptionDetails.exception?.description||''));else if(m.method==='Runtime.consoleAPICalled'&&['error','warning'].includes(m.params.type))errors.push(m.params.args.map(a=>a.value||a.description).join(' '))}
 function call(method,params={}){const id=++seq;return new Promise((resolve,reject)=>{pending.set(id,{resolve,reject});ws.send(JSON.stringify({id,method,params}))})}
 async function evaluate(expression){const r=await call('Runtime.evaluate',{expression,returnByValue:true,awaitPromise:true});if(r.exceptionDetails)throw new Error(r.exceptionDetails.text);return r.result.value}
 async function go(path){await call('Page.navigate',{url:(process.env.TEST_URL||'http://localhost:5173')+path});await sleep(1400)}
 async function click(text){return evaluate(`[...document.querySelectorAll('button,a')].find(x=>x.textContent.trim()===${JSON.stringify(text)})?.click()`)}
 async function fill(selector,value){return evaluate(`(()=>{const e=document.querySelector(${JSON.stringify(selector)});if(!e)throw Error('missing input');Object.getOwnPropertyDescriptor(HTMLInputElement.prototype,'value').set.call(e,${JSON.stringify(value)});e.dispatchEvent(new Event('input',{bubbles:true}));e.dispatchEvent(new Event('change',{bubbles:true}))})()`)}
 await call('Runtime.enable');await call('Page.enable')
 await call('Emulation.setDeviceMetricsOverride',{width:1440,height:1000,deviceScaleFactor:1,mobile:false})
 await go('/')
 console.log('HOME',await evaluate('document.body.innerText.slice(0,300)'), 'cards',await evaluate("document.querySelectorAll('.wall-card').length"))
 const shot=await call('Page.captureScreenshot',{format:'png'});writeFileSync(join(tmpdir(),'shiguang-home.png'),Buffer.from(shot.data,'base64'))
 await go('/wallpapers?mode=ai&q='+encodeURIComponent('蓝色星空 4K'))
 console.log('SEARCH',await evaluate('document.body.innerText.slice(0,250)'))
 await go('/login');await click('普通用户 creator');await click('登录画廊');await sleep(1000)
 console.log('LOGIN',await evaluate('location.pathname'))
 await go('/user/works');console.log('WORKS',await evaluate('document.body.innerText.slice(0,180)'))
 await go('/wallpapers/2');await click('收藏');await sleep(600);console.log('FAVORITE',await evaluate('document.body.innerText.includes("已收藏")'))
 await go('/user/upload')
 const png=await evaluate(`(()=>{const c=document.createElement('canvas');c.width=1920;c.height=1080;const x=c.getContext('2d');x.fillStyle='#258b83';x.fillRect(0,0,1920,1080);return c.toDataURL('image/png').split(',')[1]})()`)
 const file=join(dir,'test-landscape.png');writeFileSync(file,Buffer.from(png,'base64'))
 const root=await call('DOM.getDocument');const node=await call('DOM.querySelector',{nodeId:root.root.nodeId,selector:'input[type=file]'})
 await call('DOM.setFileInputFiles',{nodeId:node.nodeId,files:[file]});await sleep(600)
 await click('AI 识别图片');await sleep(600);await click('采用建议');await sleep(300)
 await fill('.el-form input[placeholder="为作品起一个名字"]','浏览器验证作品')
 await evaluate(`document.querySelector('.el-checkbox__original')?.click()`);await click('提交审核');await sleep(1000)
 console.log('UPLOAD',await evaluate('location.pathname'),await evaluate('document.body.innerText.includes("浏览器验证作品")'))
 await go('/login');await click('管理员 admin');await click('登录画廊');await sleep(1000)
 console.log('ADMIN',await evaluate('location.pathname'),await evaluate("document.querySelectorAll('canvas').length"))
 await go('/admin/reviews');console.log('REVIEWS',await evaluate('document.body.innerText.slice(0,180)'))
 await evaluate(`[...document.querySelectorAll('.record-card')].find(x=>x.textContent.includes('浏览器验证作品'))?.querySelector('button')?.click()`);await sleep(500)
 await click('画质不足');await click('驳回');await sleep(500);await click('确认');await sleep(800)
 console.log('REJECT',await evaluate('document.querySelector(".el-drawer")?.textContent.includes("浏览器验证作品")||false'))
 await go('/login');await click('普通用户 creator');await click('登录画廊');await sleep(700)
 await go('/user/works');console.log('FEEDBACK',await evaluate('document.body.innerText.includes("画质不足")'))
 await evaluate(`[...document.querySelectorAll('.record-card')].find(x=>x.textContent.includes('浏览器验证作品'))?.querySelectorAll('button')[1]?.click()`);await sleep(600)
 await evaluate(`document.querySelector('.el-checkbox__original')?.click()`);await click('提交审核');await sleep(900)
 console.log('RESUBMIT',await evaluate('location.pathname'),await evaluate('document.body.innerText.includes("浏览器验证作品")'))
 await go('/login');await click('管理员 admin');await click('登录画廊');await sleep(700)
 await go('/admin/reviews');await evaluate(`[...document.querySelectorAll('.record-card')].find(x=>x.textContent.includes('浏览器验证作品'))?.querySelector('button')?.click()`);await sleep(500)
 await click('通过');await sleep(500);await click('确认');await sleep(800)
 await go('/wallpapers?q='+encodeURIComponent('浏览器验证作品'));console.log('APPROVED',await evaluate('document.querySelectorAll(".wall-card").length'))
 console.log('ERRORS',JSON.stringify(errors))
 if(errors.length)process.exitCode=1
}finally{ws?.close();proc.kill();await sleep(500);try{rmSync(dir,{recursive:true,force:true})}catch{}}
