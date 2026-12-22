/* Bước 2: thêm thân nữ (nắn từ thân nam theo tỉ lệ nữ + đầu nữ MakeHuman, CC0) rồi nén → body3d-data.js
   Chạy: node body3d-pack.mjs <parts.json của bước 1> <anatomy-female.glb của gói open-anatomy-3d> <body3d-data.js> */
import {NodeIO} from '@gltf-transform/core';import {ALL_EXTENSIONS} from '@gltf-transform/extensions';import {MeshoptDecoder,MeshoptSimplifier,MeshoptEncoder} from 'meshoptimizer';import fs from 'fs';import zlib from 'zlib';
const [,,IN,FEM,OUT]=process.argv;await MeshoptDecoder.ready;await MeshoptSimplifier.ready;await MeshoptEncoder.ready;
const parts=JSON.parse(fs.readFileSync(IN)).map(p=>({...p,P:new Float32Array(p.P),I:new Uint32Array(p.I),sex:0}));
// ----- nắn nam → nữ. Bảng [cao y, giá trị], nội suy mượt; x tính từ giữa người ra, z dương = phía trước
const S=.95,ss=(a,b,x)=>{x=Math.min(1,Math.max(0,(x-a)/(b-a)));return x*x*(3-2*x)},G=(d,r)=>Math.exp(-d*d/(2*r*r));
const lut=T=>y=>{let i=T.findIndex(t=>y<=t[0]);if(i<0)return T.at(-1)[1];if(!i)return T[0][1];const [a,u]=T[i-1],[b,v]=T[i];return u+(v-u)*ss(a,b,y)};
const WX=lut([[.80,1.06],[.88,1.10],[.97,1.03],[1.06,.90],[1.13,.83],[1.22,.85],[1.32,.88],[1.42,.87],[1.50,.84]]); // bề ngang thân: hông rộng, eo thon, vai hẹp
const WZ=lut([[.80,1],[.90,1.04],[1.0,.95],[1.10,.86],[1.25,.88],[1.38,.86],[1.50,.84]]);                         // bề dày thân
const ARM=[[.172,1.385,-.035],[.215,1.12,-.035],[.262,.90,.0],[.285,.76,.03]],LEG=[[.092,.92,-.01],[.094,.70,0],[.088,.47,-.02],[.090,.28,-.03],[.082,.08,-.03]];
const axis=(A,y)=>{let i=A.findIndex(a=>y>=a[1]);if(i<0)return A.at(-1);if(!i)return A[0];const a=A[i-1],b=A[i],t=(a[1]-y)/(a[1]-b[1]);return [a[0]+(b[0]-a[0])*t,y,a[2]+(b[2]-a[2])*t]};
const LT=lut([[.05,.90],[.20,.88],[.35,.95],[.47,.90],[.62,1.0],[.78,1.07],[.90,1.08]]);
function fem(x,y,z){const X=Math.abs(x),sg=x<0?-1:1;
  const c=[X*WX(y),y,-.01+(z+.01)*WZ(y)];                                            // thân
  const a=axis(ARM,y),k=.80,ar=[a[0]*.875-ss(1.3,.8,y)*.012+(X-a[0])*k,y,a[2]*.9+(z-a[2])*k]; // tay
  const l=axis(LEG,y),t=LT(y),lg=[l[0]*(1+.06*ss(.6,.9,y)-.10*G(y-.47,.14)-.06*ss(.35,.1,y))+(X-l[0])*t,y,l[2]+(z-l[2])*t]; // chân
  const xb=axis(ARM,Math.min(y,1.36))[0]-.052,wa=y>1.44?0:ss(xb-.02,xb+.02,X)*ss(1.46,1.40,y),wl=ss(.90,.76,y)*(1-wa);
  const o=c.map((v,i)=>v*(1-wa-wl)+ar[i]*wa+lg[i]*wl);
  if(z>.02&&!(wa>.9)){const q=((X-.080)/.047)**2+((y-1.262)/.043)**2,b=Math.exp(-((q/2)**1.35));o[2]+=b*.028;o[1]-=b*.006}                                        // ngực
  if(z<0){const b=G(X-.075,.045)*G(y-.885,.055);o[2]-=b*.016}                                                                 // mông
  return [o[0]*S*sg,o[1]*S,o[2]*S]}
// ----- cân của cơ chéo ngoài phủ lên cơ bụng thẳng → cắt phần giữa thành bụng trên / bụng dưới (đường f(x,y)=0, f<0 là vùng mới)
const semi=lut([[.88,.020],[.93,.045],[1.0,.066],[1.10,.074],[1.25,.080]]);
function cut(re,z,f0){for(const p of parts.filter(p=>re.test(p.z))){const P=[...p.P],ao=[...p.ao],A=[],B=[],m=new Map(),f=i=>f0(Math.abs(P[i*3]),P[i*3+1]);
  const mid=(a,b)=>{const k=a<b?a+'_'+b:b+'_'+a;if(m.has(k))return m.get(k);const t=f(a)/(f(a)-f(b)),n=ao.length;for(let q=0;q<3;q++)P.push(P[a*3+q]+(P[b*3+q]-P[a*3+q])*t);ao.push(ao[a]+(ao[b]-ao[a])*t);m.set(k,n);return n};
  for(let i=0;i<p.I.length;i+=3){const v=[...p.I.slice(i,i+3)],sg=v.map(x=>f(x)<0),c=sg.filter(Boolean).length;if(c===3){B.push(...v);continue}if(!c){A.push(...v);continue}
    const o=sg.indexOf(c===1),[a,b,d]=[v[o],v[(o+1)%3],v[(o+2)%3]],x=mid(a,b),y=mid(a,d);(c===1?B:A).push(a,x,y);(c===1?A:B).push(x,b,d,x,d,y)}
  p.P=new Float32Array(P);p.ao=ao;p.I=new Uint32Array(A);if(B.length)parts.push({...p,id:'muscular.rectus_abdominis_l',z,I:new Uint32Array(B)})}}
cut(/^abs\.obl$/,'abs.up',(x,y)=>x-semi(y));cut(/^abs\.up$/,'abs.low',(x,y)=>y-1.065);
for(let i=parts.length;i--;)if(!parts[i].I.length)parts.splice(i,1);
const isHead=id=>/regions\.(?!.*(female|foot|heel|sole|metatars|hallu|malle|ankle|hand|palm|nail|perionyx))/.test(id);
for(const p of parts){if((isHead(p.id)&&!/sternocleido/.test(p.id))||(p.sys==='skeletal'&&p.P.every((v,i)=>i%3!==1||v>1.49))||(p.sys==='muscular'&&!p.z&&p.P.every((v,i)=>i%3!==1||v>1.485)))p.sex=1; // đầu, sọ nam chỉ hiện ở thân nam
  p.F=new Float32Array(p.P.length);for(let i=0;i<p.P.length;i+=3)p.F.set(fem(p.P[i],p.P[i+1],p.P[i+2]),i)}
{ // đầu nữ: lấy nửa trái phần trên cằm
  const io=new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({'meshopt.decoder':MeshoptDecoder}),d=await io.read(FEM),n=d.getRoot().listNodes().find(n=>n.getName()==='skin'&&n.getMesh()),pr=n.getMesh().listPrimitives()[0],a=pr.getAttribute('POSITION'),M=n.getWorldMatrix(),ix=pr.getIndices().getArray(),e=[],Q=[],map=new Map(),P=[],I=[];
  for(let i=0;i<a.getCount();i++){a.getElement(i,e);Q.push([0,1,2].map(k=>M[k]*e[0]+M[4+k]*e[1]+M[8+k]*e[2]+M[12+k]))}
  const H=JSON.parse(process.env.HEAD||'[0,0,0.01,1]'),cut=q=>q[1]-(+(process.env.CY||1.415)+(.09-q[2])*.30);
  for(let i=0;i<ix.length;i+=3){const v=[Q[ix[i]],Q[ix[i+1]],Q[ix[i+2]]];if(v.some(q=>cut(q)<0)||(v[0][0]+v[1][0]+v[2][0])<-1e-4)continue;for(const q of v){const w=[Math.max(0,q[0])*H[3]+H[0],q[1]+H[1],q[2]*H[3]+H[2]],k=w.map(x=>Math.round(x*2e4)).join();let j=map.get(k);if(j===undefined){map.set(k,j=P.length/3);P.push(...w)}I.push(j)}}
  const J=[];for(let i=0;i<I.length;i+=3)if(I[i]!==I[i+1]&&I[i+1]!==I[i+2]&&I[i]!==I[i+2])J.push(I[i],I[i+1],I[i+2]);
  const pos=new Float32Array(P),[r]=MeshoptSimplifier.simplify(new Uint32Array(J),pos,3,0,.0004,['ErrorAbsolute','LockBorder']);
  parts.push({id:'regions.female_head_l',z:'',mid:false,sys:'regions',P:pos,F:pos,I:r,ao:new Float32Array(pos.length/3).fill(.9),sex:2});console.log('đầu nữ',J.length/3,'→',r.length/3)}
// ----- nén: vị trí 14 bit nam + nữ (hiệu số, tách byte), AO 8 bit, chỉ số (hiệu số)
const ZN=['',...new Set(parts.map(p=>p.z).filter(Boolean))],list=parts.sort((x,y)=>ZN.indexOf(x.z)-ZN.indexOf(y.z)||x.sex-y.sex||x.mid-y.mid);
const P=[],F=[],A=[],I=[],R=[],lo=[9,9,9],hi=[-9,-9,-9];
for(const p of list){const J=new Uint32Array(p.I),[rm,cnt]=MeshoptEncoder.reorderMesh(J,true,true),inv=new Uint32Array(cnt);rm.forEach((nw,old)=>{if(nw!==0xffffffff)inv[nw]=old});const b=A.length;
  for(const o of inv){for(let k=0;k<3;k++)for(const [T,U] of [[p.P,P],[p.F,F]]){const v=T[o*3+k];U.push(v);lo[k]=Math.min(lo[k],v);hi[k]=Math.max(hi[k],v)}A.push(Math.round(p.ao[o]*255))}
  for(const i of J)I.push(b+i);R.push([ZN.indexOf(p.z),p.mid?1:0,p.sex,J.length,p.id.split('.').pop().replace(/_l$/,'')])}
const nv=A.length;if(nv>65535)throw Error('quá 65535 đỉnh');
const sc=Math.max(...hi.map((h,k)=>h-lo[k])),out=[],enc=U=>{for(let k=0;k<3;k++){const a=[],b=[];let pr=0;for(let i=0;i<nv;i++){const q=Math.round((U[i*3+k]-lo[k])/sc*16383),d=q-pr;pr=q;const z=(d<<1)^(d>>31);a.push(z&255);b.push(z>>8&255)}out.push(a,b)}};
enc(P);let pa=0;out.push(A.map(a=>{const d=(a-pa)&255;pa=a;return d}));{let nx=0;const a=[],b=[];for(const i of I){const d=nx-i;if(!d)nx++;a.push(d&255);b.push(d>>8&255)}out.push(a,b)}
enc(F);
const js=`/* Dữ liệu mô hình cơ thể 3D nam + nữ (tự sinh, đừng sửa tay; dựng lại bằng tools/body3d-build.mjs rồi tools/body3d-pack.mjs).
   Nguồn: Z-Anatomy - The libre 3D atlas of anatomy (CC BY-SA 4.0), dựa trên BodyParts3D, (c) The Database Center for Life Science (CC BY 4.0),
   qua gói @authorod/svitylo-3d-anatomy-data 1.2.0. Đầu nữ: MakeHuman (CC0), qua gói open-anatomy-3d 0.1.0.
   Đã sửa: chọn cơ, chia vùng, giảm lưới, bỏ mặt khuất, tính bóng, nắn thêm thân nữ.
   File này phát hành theo CC BY-SA 4.0: https://creativecommons.org/licenses/by-sa/4.0/ */
window.BODY3D_DATA=${JSON.stringify({nv,ni:I.length,lo:lo.map(x=>+x.toFixed(5)),sc:+(sc/16383).toExponential(6),zones:ZN,parts:R})};
window.BODY3D_DATA.bin="${Buffer.concat(out.map(x=>Buffer.from(x))).toString('base64')}";
`;
fs.writeFileSync(OUT,js);console.log({nv,nt:I.length/3,js:js.length,gz:zlib.gzipSync(js).length});
