// trang khách thật + Firebase giả, thử rest-take / rest-give / khach.js
const {chromium}=require('playwright'),fs=require('fs');const R=require('path').resolve(__dirname,'../../..')+'/',A=R+'android/khach/src/main/assets/';
const take=fs.readFileSync(A+'rest-take.js','utf8'),give=fs.readFileSync(A+'rest-give.js','utf8'),kh=fs.readFileSync(A+'khach.js','utf8');
const share={active:true,clientName:'Lan',mode:1,gender:'F',meas:[],plans:{main:[{id:'1',name:'Ức gà',g:150,p:31,c:0,f:3.6,k:1650}]},workout:[{id:'d1',n:'Ngày 1',name:'Ngày 1',ex:[{id:'e1',c:'A1',n:'Squat',s:3,r:'8',rest:'90s',e:''},{id:'e2',c:'A2',n:'Hip thrust',s:3,r:'10',rest:'60s'}]}]};
const app='export const initializeApp=()=>({})';
const fsj=(ok)=>`const S=${JSON.stringify(share)};export const initializeFirestore=()=>({}),doc=(d,...p)=>p.join('/'),setDoc=async()=>{};export const getDoc=async p=>p.split('/').length===2?{exists:()=>${ok},data:()=>S}:{exists:()=>false,data:()=>null}`;
const T={html:'text/html;charset=utf-8',js:'text/javascript;charset=utf-8',css:'text/css',png:'image/png',json:'application/json',woff2:'font/woff2'};
(async()=>{const b=await chromium.launch();
const mk=async(ok,mini)=>{const c=await b.newContext({viewport:{width:390,height:844},hasTouch:true,isMobile:true}),p=await c.newPage();p.on('pageerror',e=>console.log('ERR',e.message));
await c.route('**/*',r=>{const u=new URL(r.request().url());if(/firebase-app/.test(u.href))return r.fulfill({contentType:T.js,body:app,headers:{'access-control-allow-origin':'*'}});if(/firebase-firestore/.test(u.href))return r.fulfill({contentType:T.js,body:fsj(ok),headers:{'access-control-allow-origin':'*'}});const f=R+u.pathname.slice(1);if(u.host!=='t.test'||!fs.existsSync(f))return r.abort();r.fulfill({contentType:T[f.split('.').pop()],body:fs.readFileSync(f)})});
await c.addInitScript(m=>{window.L=[];window.PTKhach={eaten:s=>L.push(s),changeLink:()=>L.push('link'),logout:e=>L.push('logout '+e),bars:x=>L.push(x)};if(m)localStorage.pt_k_rest='{"r":0,"y":1,"m":1}'},mini);await c.addInitScript(kh);   /* như app: chèn khi trang vừa bắt đầu tải, chưa có <html> */
await p.goto('http://t.test/client.html?tab=wk&tk=1&k=DEMOlanXk9pQ2rT7vW4y');await p.evaluate(kh);await p.waitForTimeout(1200);
await p.evaluate(()=>{document.querySelectorAll('#grOv,#consentOv').forEach(e=>e.remove())});return p};
const st=p=>p.evaluate(()=>{const e=document.querySelector('.wt-tm:not(.bye)');return e?e.className+' '+e.querySelector('b').textContent:'none'});
const start=async p=>{await p.locator('[data-wk=w]').first().fill('50');await p.locator('[data-wk=w]').first().press('Enter');await p.waitForTimeout(900)};
await Promise.all([false,true].map(async mini=>{const p=await mk(true,mini),N='mini='+mini;
if(!await p.locator('[data-wk=w]').count()){console.log((await p.locator('#root').innerText()).slice(0,400));return}
await start(p);console.log(N,'start',await st(p));
let t=await p.evaluate(take);console.log(N,'take',t,'|',await st(p),'| lần 2:',JSON.stringify(await p.evaluate(take)));await p.waitForTimeout(3000);
console.log(N,'giữ 3s',await st(p));console.log(N,'give',await p.evaluate(give+'(-1,-1)'),await st(p));await p.waitForTimeout(1100);console.log(N,'+1s',await st(p));
await p.evaluate(take);await p.waitForTimeout(1500);await p.evaluate(give+'(-1,70000)');console.log(N,'đã Dừng ở 70s',await st(p));await p.waitForTimeout(1200);console.log(N,'vẫn dừng',await st(p),'| take khi dừng',JSON.stringify(await p.evaluate(take)));
await p.evaluate(()=>{const e=document.querySelector('.wt-tm');__ptPress(e,Date.now())});await p.evaluate(take);await p.evaluate(()=>{__ptHeld.at-=100000});await p.evaluate(give+'(-1,-1)');await p.waitForTimeout(300);console.log(N,'hết giờ lúc ẩn',await st(p));
await start(p).catch(()=>{});console.log(N,'màu',await p.evaluate(()=>[L,document.getElementById('a2hs')&&1]))}));
const w=await mk(true);await w.locator('.hd-tabs button').first().click();await w.waitForTimeout(500);console.log('widget',await w.evaluate(()=>[L,document.querySelector('.eaten')&&document.querySelector('.eaten').textContent]));await w.locator('.hdr .logo').click();await w.evaluate(()=>document.documentElement.lang='en');await w.locator('.hdr .logo').click();console.log('logo',await w.evaluate(()=>[L.slice(-2),document.querySelector('.hdr .logo').getAttribute('aria-label')]));const q=await mk(false);console.log('link hỏng',await q.locator('#ptLink').count());await q.locator('#ptLink').click();console.log(await q.evaluate(()=>L));await q.screenshot({path:'/tmp/khach-hong.png'});
await b.close()})()
