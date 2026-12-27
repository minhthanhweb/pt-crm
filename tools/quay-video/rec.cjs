/* Quay video hướng dẫn từ app thật (chạy trên giả lập), dùng lại mỗi khi app đổi giao diện.
   node rec.cjs <tên trong scenes.cjs> <vi|en>  → out/<tên>_<vi|en>.mp4 + .json (mốc phụ đề); STILL=1300 thì chỉ ra ảnh xem nhanh.
   Cần: giả lập ở /home/user/sim/live, ffmpeg, playwright, npm i @fortawesome/fontawesome-free@6 @fontsource/be-vietnam-pro cạnh file này.
   Quay xong: chép mp4 vào video/, gộp các .json thành video/moc.json, video mới thì thêm dòng vào LIST ở tour-video.js. */
const {open}=require('./lib.cjs'),fs=require('fs'),{spawn}=require('child_process');
const VW=390,VH=560,FPS=30;
const S=require('./scenes.cjs');
(async()=>{const [name,lang]=process.argv.slice(2),sc=S[name],L=(a)=>a[lang==='en'?1:0];
const {b,p,errs}=await open({vh:VH,locale:lang==='en'?'en-US':'vi-VN',ls:{pt_crm_lang:lang}});
await p.addStyleTag({content:'#festTop,#festBottom,#toTopBtn,#tourHere{display:none!important} html{scroll-behavior:auto!important}'});
await p.evaluate(()=>{document.documentElement.classList.remove('fest');document.documentElement.removeAttribute('data-fest')});
const R={t:0,shots:[],cam:[{t:0,d:0,x:VW/2,y:VH/2,s:1}],fing:[{t:0,d:0,x:VW*.62,y:VH*.7}],taps:[],caps:[],show:[]};
const shot=async(f=0)=>{R.shots.push({t:R.t,f,b:(await p.screenshot({type:'jpeg',quality:92})).toString('base64')})};
const cam=(x,y,s,d=600)=>R.cam.push({t:R.t,d,x,y,s});
const rect=(sel)=>p.evaluate(s=>{const v=[...document.querySelectorAll(s)].find(e=>e.getBoundingClientRect().width>0);if(!v)throw Error('không thấy '+s);const r=v.getBoundingClientRect();return{x:r.left+r.width/2,y:r.top+r.height/2,w:r.width,h:r.height}},sel);
const nudge=()=>{const l=R.fing[R.fing.length-1];return{x:Math.min(VW-24,l.x+34),y:Math.min(VH-20,l.y+40)}};
const minCap=()=>{const c=R.caps[R.caps.length-1];if(c)R.t=Math.max(R.t,c.t+1500+c.text.length*48)};
const A={p,L,lang,
 hold:(ms)=>{R.t+=ms},
 cap:(vi,en)=>{minCap();R.caps.push({t:R.t,text:lang==='en'?en:vi});R.t+=350},
 cam,rect,wide:(d=600)=>{cam(VW/2,VH/2,1,d);R.t+=d},
 async scroll(sel,at=.45){const r=await rect(sel);const dy=await p.evaluate(({s,at,VH})=>{const e=[...document.querySelectorAll(s)].find(e=>e.getBoundingClientRect().width>0);let q=e.parentElement;while(q&&q!==document.body&&!(/(auto|scroll)/.test(getComputedStyle(q).overflowY)&&q.scrollHeight>q.clientHeight+2))q=q.parentElement;const sc=window.__sc=(!q||q===document.body)?document.scrollingElement:q;const b=e.getBoundingClientRect();window.__s0=sc.scrollTop;return Math.max(-sc.scrollTop,Math.min(sc.scrollHeight-sc.clientHeight-sc.scrollTop,b.top+b.height/2-VH*at))},{s:sel,at,VH});
  if(Math.abs(dy)<4)return;cam(VW/2,VH/2,1,350);R.t+=300;const n=Math.max(10,Math.min(24,Math.round(Math.abs(dy)/28)));
  for(let i=1;i<=n;i++){const k=i/n,e=k<.5?2*k*k:1-2*(1-k)*(1-k);await p.evaluate(y=>{__sc.scrollTop=__s0+y},dy*e);R.t+=1000/FPS;await shot()}R.t+=200},
 async move(sel,z=1.25,ox=0){let r=await rect(sel);if(r.y<70||r.y>VH-120&&!/Foot|foot|pk-l1/.test(sel)){await A.scroll(sel);r=await rect(sel)}
  cam(r.x,r.y,z,650);R.fing.push({t:R.t+100,d:600,x:r.x+ox,y:r.y});R.t+=800;return r},
 async tap(sel,{z,act,ox,after=550,settle=450,f=120,stay}={}){await A.move(sel,z,ox);R.taps.push(R.t);R.t+=180;
  if(act)await p.evaluate(act.f||act,act.a);else await p.evaluate(s=>[...document.querySelectorAll(s)].find(e=>e.getBoundingClientRect().width>0).click(),sel);
  await p.waitForTimeout(settle);await shot(f);if(!stay)R.fing.push({t:R.t+120,d:420,...nudge()});R.t+=after},
 async type(sel,text,{z=1.35}={}){await A.tap(sel,{z,ox:-20,after:150,settle:150,act:{f:s=>document.querySelector(s).focus({preventScroll:true}),a:sel}});
  for(const ch of String(text)){await p.evaluate(({s,ch})=>{const e=document.querySelector(s);e.value+=ch;e.dispatchEvent(new Event('input',{bubbles:true}))},{s:sel,ch});R.t+=75+(ch.charCodeAt(0)*7)%45;await shot()}
  await p.evaluate(s=>document.querySelector(s).dispatchEvent(new Event('change',{bubbles:true})),sel);await p.waitForTimeout(80);await shot();R.t+=250},
 async pick(sel,val){await A.tap(sel,{z:1.3,act:{f:({s,v})=>{const e=document.querySelector(s);e.value=v;e.dispatchEvent(new Event('input',{bubbles:true}));e.dispatchEvent(new Event('change',{bubbles:true}))},a:{s:sel,v:val}}})},
 async anim(n,fn,arg){for(let i=1;i<=n;i++){await p.evaluate(fn,{k:i/n,arg});await p.waitForTimeout(20);R.t+=1000/FPS;await shot()}},
 async closeModal(){R.t+=200;const ok=await p.evaluate(()=>{const m=[...document.querySelectorAll('.fixed.inset-0')].filter(x=>x.getBoundingClientRect().height>0).pop();const b=m&&[...m.querySelectorAll('button')].find(x=>x.querySelector('.fa-xmark')||/^(×|Đóng|Close|Hủy|Cancel)$/.test(x.textContent.trim()));if(b)b.id='gv_x';return!!b});if(!ok)throw Error('không thấy nút đóng');await A.tap('#gv_x',{z:1.05,settle:600})},
 async fields(){const ids=await p.evaluate(()=>[...document.querySelectorAll('#foodLibCard form input')].filter(x=>x.getBoundingClientRect().width).map(x=>[x.id,x.placeholder,x.value]));console.log(JSON.stringify(ids));const v={fP:'9',fC:'4',fF:'5',fCal:'97'};for(const [id] of ids){const k=/pro|^fP$/i.test(id)?'9':/carb|^fC$/i.test(id)?'4':/fat|^fF$/i.test(id)?'5':/cal|kcal/i.test(id)?'97':'';if(k){await p.evaluate(i=>document.getElementById(i).value='',id);await A.type('#'+id,k,{z:1.25})}}},
 async price(){const id=await p.evaluate(()=>{const i=[...document.querySelectorAll('#revTbody input:not([type=checkbox])')].filter(x=>x.getBoundingClientRect().width)[0];let q=i.parentElement;while(q&&!(q.scrollWidth>q.clientWidth+2&&/(auto|scroll)/.test(getComputedStyle(q).overflowX)))q=q.parentElement;window.__h=q;i.id=i.id||'gv_price';const r=i.getBoundingClientRect(),b=q?q.getBoundingClientRect():0;window.__hx=q?Math.min(q.scrollWidth-q.clientWidth,r.left-b.left-90):0;return i.id});await A.scroll('#'+id,.5);await A.anim(15,({k})=>{if(__h)__h.scrollLeft=__hx*(k<.5?2*k*k:1-2*(1-k)*(1-k))});await A.move('#'+id,1.25)},
 async rehab(){console.log('rehab',await p.evaluate(()=>[...document.querySelectorAll('#rhCard button')].filter(x=>x.getBoundingClientRect().width).map(x=>x.dataset.a+'|'+x.dataset.x+'|'+x.textContent.trim().slice(0,24)).join(' ; ')))},
 shot};
await sc.prep(A);await p.waitForTimeout(700);
R.caps.push({t:0,text:L(sc.intro)});R.t=1900;await shot(250);R.t+=300;
await sc.run(A);minCap();A.wide();R.t+=700;const dur=R.t;
fs.mkdirSync('out',{recursive:true});
// ghép khung hình
const q=await b.newPage();await q.setContent(`<style>@import url(https://fonts.googleapis.com/css2?x)</style><canvas width=${VW*2} height=${VH*2}></canvas>`);
await q.route('**/*',r=>r.abort());
const FS=__dirname+'/node_modules/@fontsource/be-vietnam-pro/files/';
for(const s of ['latin','latin-ext','vietnamese']){const d=fs.readFileSync(`${FS}be-vietnam-pro-${s}-800-normal.woff2`).toString('base64');await q.evaluate(async({d,s})=>{const f=new FontFace('BV'+s,`url(data:font/woff2;base64,${d})`);await f.load();document.fonts.add(f)},{d,s})}
await q.evaluate(async({R,title,sub,VW,VH})=>{const c=document.querySelector('canvas'),g=c.getContext('2d');const im=R.shots.map(s=>{const i=new Image();i.src='data:image/jpeg;base64,'+s.b;return i});for(const i of im)await i.decode();
const E=k=>k<=0?0:k>=1?1:k<.5?4*k*k*k:1-Math.pow(-2*k+2,3)/2;
const tw=(K,t,ks)=>{let v={};ks.forEach(k=>v[k]=K[0][k]);for(let i=1;i<K.length;i++){const a=K[i];if(t<a.t)break;const e=a.d?E((t-a.t)/a.d):1;ks.forEach(k=>v[k]+=(a[k]-v[k])*e)}return v};
let last='';window.draw=(t)=>{let i=0;while(i+1<R.shots.length&&R.shots[i+1].t<=t)i++;const s=R.shots[i],fade=s.f?Math.min(1,(t-s.t)/s.f):1;const v=tw(R.cam,t,['x','y','s']),f=tw(R.fing,t,['x','y']);const tp=R.taps.filter(x=>t>=x-90&&t<x+520).pop();
const key=[i,fade.toFixed(3),v.x.toFixed(1),v.y.toFixed(1),v.s.toFixed(4),f.x.toFixed(1),f.y.toFixed(1),tp?t:'',t<2300?t:''].join();if(key===last)return null;last=key;
const hw=VW/2/v.s,hh=VH/2/v.s,cx=Math.max(hw,Math.min(VW-hw,v.x)),cy=Math.max(hh,Math.min(VH-hh,v.y));
g.setTransform(1,0,0,1,0,0);g.globalAlpha=1;g.fillStyle='#fff';g.fillRect(0,0,c.width,c.height);
const k=2*v.s;g.setTransform(k,0,0,k,-(cx-hw)*k,-(cy-hh)*k);g.imageSmoothingQuality='high';
if(fade<1&&i)g.drawImage(im[i-1],0,0,VW,VH);g.globalAlpha=i?fade:1;g.drawImage(im[i],0,0,VW,VH);g.globalAlpha=1;
// ngón tay
const px=(f.x-cx+hw)*k,py=(f.y-cy+hh)*k;g.setTransform(1,0,0,1,px,py);let r=34;if(tp){const d=t-tp;if(d<0)r=34-8*(d+90)/90;else{r=26+8*Math.min(1,d/200);const q=d/520;g.beginPath();g.arc(0,0,34+56*q,0,7);g.lineWidth=6*(1-q)+1;g.strokeStyle='rgba(255,170,0,'+(1-q)*.9+')';g.stroke()}}
g.beginPath();g.arc(0,0,r,0,7);g.fillStyle='rgba(255,176,0,.62)';g.shadowColor='rgba(0,0,0,.35)';g.shadowBlur=14;g.fill();g.shadowBlur=0;g.lineWidth=5;g.strokeStyle='#fff';g.stroke();
// màn mở đầu
if(t<2250){const a=t<1900?1:1-(t-1900)/350,e=E(Math.min(1,t/700));g.setTransform(1,0,0,1,0,0);g.globalAlpha=a;g.fillStyle='#0d0d0d';g.fillRect(0,0,c.width,c.height);g.fillStyle='#fff';const F='BVlatin,BVlatin-ext,BVvietnamese,sans-serif';g.font='800 86px '+F;g.textBaseline='alphabetic';
const W=title.split(' '),ls=[];let l='';for(const w of W){if(g.measureText(l+' '+w).width>640&&l){ls.push(l);l=w}else l=l?l+' '+w:w}ls.push(l);const y0=560-(ls.length-1)*50;g.globalAlpha=a*e;ls.forEach((x,n)=>g.fillText(x,70,y0+n*100+(1-e)*40));g.fillStyle='#ffb000';g.font='800 36px '+F;g.fillText(sub,72,y0-110+(1-e)*24);g.globalAlpha=1}
return c.toDataURL('image/jpeg',.93).slice(23)}},{R,title:L(sc.title),sub:L(sc.sub),VW,VH});
if(process.env.STILL){const o=[];for(let t=2600;t<dur;t+=+process.env.STILL){const d=await q.evaluate(t=>draw(t),t);if(d){const f=`/tmp/st_${name}_${lang}_${String(o.length).padStart(2,'0')}.jpg`;fs.writeFileSync(f,Buffer.from(d,'base64'));o.push(f)}}require('child_process').execFileSync('montage',[...o,'-tile','8x','-geometry','230x330+3+3',`st_${name}_${lang}.jpg`]);console.log(name,lang,dur|0,errs);return b.close()}
const ff=spawn('ffmpeg',['-y','-loglevel','error','-f','image2pipe','-c:v','mjpeg','-r',FPS,'-i','-','-c:v','libx264','-preset','medium','-crf','29','-vf','scale=702:1008:flags=lanczos','-pix_fmt','yuv420p','-g',FPS,'-movflags','+faststart',`out/${name}_${lang}.mp4`],{stdio:['pipe','inherit','inherit']});
let buf;const N=Math.round(dur/1000*FPS);for(let i=0;i<N;i++){const d=await q.evaluate(t=>draw(t),i*1000/FPS);if(d)buf=Buffer.from(d,'base64');if(!ff.stdin.write(buf))await new Promise(r=>ff.stdin.once('drain',r))}
ff.stdin.end();await new Promise(r=>ff.on('close',r));
fs.writeFileSync(`out/${name}_${lang}.json`,JSON.stringify({dur:Math.round(dur),caps:R.caps.map(c=>[Math.round(c.t),c.text])}));
console.log(name,lang,(dur/1000).toFixed(1)+'s',(fs.statSync(`out/${name}_${lang}.mp4`).size/1024|0)+'KB',errs);await b.close()})().catch(e=>{console.error(e);process.exit(1)});
