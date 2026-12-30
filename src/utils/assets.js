import { reactive } from 'vue'
const art=import.meta.glob('../assets/wallpapers/*.svg',{eager:true,query:'?url',import:'default'})
const urls=reactive({})
function database(){return new Promise((resolve,reject)=>{const r=indexedDB.open('shiguang-images',1);r.onupgradeneeded=()=>r.result.createObjectStore('images');r.onsuccess=()=>resolve(r.result);r.onerror=()=>reject(r.error)})}
export async function saveImage(key,file){
 const db=await database()
 await new Promise((resolve,reject)=>{const tx=db.transaction('images','readwrite');tx.objectStore('images').put(file,key);tx.oncomplete=resolve;tx.onerror=()=>reject(tx.error)})
 db.close(); if(urls[key]) URL.revokeObjectURL(urls[key]);urls[key]=URL.createObjectURL(file)
 return 'asset:'+key
}
export async function loadImages(){
 try{const db=await database();await new Promise((resolve,reject)=>{const tx=db.transaction('images');const r=tx.objectStore('images').openCursor();r.onsuccess=()=>{const c=r.result;if(c){urls[c.key]=URL.createObjectURL(c.value);c.continue()}else resolve()};r.onerror=()=>reject(r.error)});db.close()}catch{ /* Browser storage may be unavailable. */ }
}
export const imageUrl = ref => {
 if(ref?.startsWith('asset:'))return urls[ref.slice(6)]||''
 if(ref?.startsWith('art:'))return art['../assets/wallpapers/'+ref.slice(4)+'.svg']||''
 return ref||''
}
export async function clearImages(){const db=await database();await new Promise((resolve,reject)=>{const tx=db.transaction('images','readwrite');tx.objectStore('images').clear();tx.oncomplete=resolve;tx.onerror=()=>reject(tx.error)});db.close();Object.keys(urls).forEach(k=>{URL.revokeObjectURL(urls[k]);delete urls[k]})}
