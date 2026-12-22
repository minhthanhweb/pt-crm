/* Dựng dữ liệu mô hình cơ thể 3D cho app: đọc GLB Z-Anatomy → chọn cơ + gán vùng → giảm lưới → tính bóng (AO) + bỏ mặt khuất → nén → body3d-data.js
   Chạy: node gen.mjs <thư mục releases/1.2.0> <file ra> */
import {NodeIO} from '@gltf-transform/core';import {ALL_EXTENSIONS} from '@gltf-transform/extensions';import {MeshoptDecoder,MeshoptSimplifier,MeshoptEncoder} from 'meshoptimizer';
import * as THREE from 'three';import {MeshBVH} from 'three-mesh-bvh';import fs from 'fs';
const [,,SRC,OUT]=process.argv,Q=process.env.Q||'standard',ERR=+(process.env.ERR||0.0006);
await MeshoptDecoder.ready;await MeshoptSimplifier.ready;await MeshoptEncoder.ready;
const io=new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({'meshopt.decoder':MeshoptDecoder});
const man=JSON.parse(fs.readFileSync(SRC+'/manifest.json'));
// ----- vùng: [mã vùng, mẫu tên] ; '' = phần nền xám (không bấm)
const RULES=[
 ['chest_up',/clavicular_head_of_pectoralis_major/],['chest',/(sternocostal_head|abdominal_part)_of_pectoralis_major/],
 ['lats',/latissimus_dorsi|teres_major_muscle_l/],['traps',/\.descending_part_of_trapezius/],
 ['midback',/(\.ascending|transverse)_part_of_trapezius|rhomboid|infraspinatus_muscle_l|teres_minor/],
 ['lowback',/posterior_layer_of_thoracolumbar|iliocostalis_lumborum|longissimus_thoracis|multifidus_lumborum|spinalis_thoracis_muscle_l/],
 ['delt_f',/clavicular_part_of_deltoid/],['delt_s',/acromial_part_of_deltoid/],['delt_r',/spinal_part_of_deltoid/],
 ['bi',/head_of_biceps_brachii|brachialis_muscle_l$/],['tri',/head_of_triceps|anconeus/],
 ['fore',/muscular\.(brachioradialis|extensor_carpi|extensor_digitorum_l$|extensor_digiti|flexor_carpi_radialis|palmaris_longus|pronator_quadratus|abductor_pollicis_longus|extensor_pollicis|extensor_indicis|flexor_digitorum_(profundus|superf)|flexor_pollicis_longus|supinator)|head_of_(extensor|flexor)_(carpi|digitorum_superf)|head_of_pronator/],
 ['abs',/rectus_abdominis|external_abdominal_oblique|pyramidalis/],
 ['glute',/gluteus_(maximus|medius)_muscle_l$/],['quad',/rectus_femoris_muscle|vastus_/],
 ['ham',/head_of_biceps_femoris|semimembranosus_muscle|semitendinosus/],['adduct',/muscular\.(adductor_(longus|magnus|brevis|minimus)|gracilis|pectineus)/],
 ['calf',/head_of_gastrocnemius|soleus_muscle/],
 ['',/muscular\.(serratus_anterior|sartorius|tensor_fasciae|iliotibial|tibialis_anterior|fibularis_(longus|brevis|tertius)|extensor_(digitorum|hallucis)_longus_l$|tendon_of_extensor_digitorum_longus|flexor_digitorum_longus|flexor_hallucis_longus|calcaneal_tendon|sternocleido|sternohyoid|sternothyroid|omohyoid|levator_scapulae|scalenus|splenius|semispinalis_c|linea_alba|coracobrachialis_muscle|popliteus|plantaris|lateral_patellar|medial_patellar|supraspinatus|longissimus_c|gluteus_minimus|inguinal_lig|thyrohyoid|posterior_belly|anterior_belly|mylohyoid|flexor_retinaculum_of_wrist|extensor_retinaculum_of_wrist|external_intercostal)/],
];
const SKIN=/regions\..*(auric|helix|tragus|concha|scapha|triangular_fossa|fossa_antihelica|eminentia|lobule|intertragic|frontal_region|eyebrow_l$|mastoid|occipital_region|parietal|temporal_region|buccal|infra_orbital|mental|mentolabial|nasal|nasolabial|(?<!ect)oral_region|mouth|labial|philtrum|upper_lip|orbital_region|parotideo|zygomatic_region|_foot|heel|sole|metatarsal|hallucial|malle|ankle|_hand|palm|nail|perionyx)/,NOSKIN=/hairs|eyelash|arch_of_foot|_thigh|palmar_apon/,BONE=/^skeletal/;
const NOBONE=/tooth|incisor|canine|molar|cartilage_of_lar|ossicle|stapes|incus|malleus|hyoid/;
const want=new Map();
// Gói nguồn ghi ngược tên 2 phần cơ thang: 'descending' là phần dưới, 'ascending' là phần trên cổ → đổi lại cho đúng giải phẫu
const FIX={'muscular.descending_part_of_trapezius_muscle_l':'muscular.ascending_part_of_trapezius_muscle_l','muscular.ascending_part_of_trapezius_muscle_l':'muscular.descending_part_of_trapezius_muscle_l'};
for(const s0 of man.structures){ const s={...s0,id:FIX[s0.id]||s0.id}; if(!s.meshes||s.id.endsWith('_r'))continue; let z=null;
  for(const [k,re] of RULES)if(s.system==='muscular'&&re.test(s.id)){z=k;break}
  if(z===null&&s.system==='regions'&&SKIN.test(s.id)&&!NOSKIN.test(s.id))z='';
  if(z===null&&s.system==='skeletal'&&BONE.test(s.id)&&!NOBONE.test(s.id))z='';
  if(z!==null)for(const m of s.meshes)want.set(m,{id:s.id,z,mid:!s.side,sys:s.system}); }
const loW=y=>y>1.21?0:y>1.12?(1.21-y)/.09*.058:y>1.0?.058+(1.12-y)/.12*.02:.078;
const parts=[];
for(const c of man.chunks){ if(![...want.keys()].some(m=>m>=c.meshStart&&m<c.meshStart+c.meshCount))continue;
  const d=await io.read(SRC+'/'+c.files[Q].path);
  for(const n of d.getRoot().listNodes())for(const p of n.getMesh()?.listPrimitives()||[]){
    const id=p.getAttribute('_ID'),pos=p.getAttribute('POSITION'),ix=p.getIndices().getArray(),mw=n.getWorldMatrix(),M=new THREE.Matrix4().fromArray(mw),v=new THREE.Vector3(),e=[],by=new Map();
    let mx=0;for(let i=0;i<id.getCount();i++)mx=Math.max(mx,id.getElement(i,[])[0]); const off=mx<c.meshCount?c.meshStart:0;
    for(let i=0;i<ix.length;i+=3){const k=id.getElement(ix[i],e)[0]+off;if(!want.has(k))continue;(by.get(k)||by.set(k,[]).get(k)).push(ix[i],ix[i+1],ix[i+2])}
    for(const [k,t] of by){const map=new Map(),P=[],I=[];for(const a of t){pos.getElement(a,e);v.fromArray(e).applyMatrix4(M);const key=v.toArray().map(x=>Math.round(x*2e4)).join();let j=map.get(key);if(j===undefined){map.set(key,j=P.length/3);P.push(v.x,v.y,v.z)}I.push(j)}
      const J=[];for(let i=0;i<I.length;i+=3)if(I[i]!==I[i+1]&&I[i+1]!==I[i+2]&&I[i]!==I[i+2])J.push(I[i],I[i+2],I[i+1]);
      const w=want.get(k);
      // Lưng dưới: phần gân (cân ngực - thắt lưng) của cơ xô phủ lên cơ dựng sống → tách ra thành vùng lowback để bấm được
      if(/latissimus_dorsi/.test(w.id)){const A=[],B=[],f=i=>Math.abs(P[i*3])-loW(P[i*3+1]),cut=new Map();
        const mid=(a,b)=>{const k=a<b?a+'_'+b:b+'_'+a;if(cut.has(k))return cut.get(k);const t=f(a)/(f(a)-f(b)),n=P.length/3;for(let q=0;q<3;q++)P.push(P[a*3+q]+(P[b*3+q]-P[a*3+q])*t);cut.set(k,n);return n};
        for(let i=0;i<J.length;i+=3){const v=[J[i],J[i+1],J[i+2]],sg=v.map(x=>f(x)<0),c=sg.filter(Boolean).length;if(c===3){B.push(...v);continue}if(!c){A.push(...v);continue}
          const o=sg.indexOf(c===1),[a,b,d]=[v[o],v[(o+1)%3],v[(o+2)%3]],m=mid(a,b),n=mid(a,d);(c===1?B:A).push(a,m,n);(c===1?A:B).push(m,b,d,m,d,n)}
        w.lock=1;
        parts.push({...w,P:new Float32Array(P),I:new Uint32Array(A)},{...w,id:'muscular.erector_spinae_l',z:'lowback',P:new Float32Array(P),I:new Uint32Array(B)});continue}
      parts.push({...w,P:new Float32Array(P),I:new Uint32Array(J)})}
  }}
let t0=0,t1=0;
for(const p of parts){t0+=p.I.length/3;const er=p.sys==='muscular'?ERR:ERR*1.6;const [r]=MeshoptSimplifier.simplify(p.I,p.P,3,0,er,p.lock?['ErrorAbsolute','LockBorder']:['ErrorAbsolute']);p.I=r;t1+=r.length/3}
if(process.env.DBG){const by={};for(const p of parts){let v=0;for(let i=0;i<p.I.length;i+=3){const q=j=>new THREE.Vector3().fromArray(p.P,p.I[i+j]*3);v+=q(0).dot(q(1).cross(q(2)))}by[p.id]=(v/6*1e6).toFixed(0)+'cm3 '+p.I.length/3}console.log(by);process.exit()}
console.log('phần',parts.length,'tam giác',t0,'→',t1);
// ----- bóng AO + bỏ mặt khuất (vật che gồm cả nửa phản chiếu)
{const V=[],F=[];const add=(p,s)=>{const b=V.length/3;for(let i=0;i<p.P.length;i+=3)V.push(p.P[i]*s,p.P[i+1],p.P[i+2]);for(let i=0;i<p.I.length;i+=3)F.push(b+p.I[i],b+p.I[i+1],b+p.I[i+2])};
 for(const p of parts){add(p,1);if(!p.mid)add(p,-1)}
 const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.BufferAttribute(new Float32Array(V),3));g.setIndex(new THREE.BufferAttribute(new Uint32Array(F),1));const bvh=new MeshBVH(g);
 const N=48,dirs=[];for(let i=0;i<N;i++){const y=1-2*(i+.5)/N,r=Math.sqrt(1-y*y),a=i*2.39996;dirs.push(new THREE.Vector3(r*Math.cos(a),y,r*Math.sin(a)))}
 const ray=new THREE.Ray(),o=new THREE.Vector3(),n=new THREE.Vector3(),a=new THREE.Vector3(),b=new THREE.Vector3(),c=new THREE.Vector3();
 let keep=0;
 for(const p of parts){const nv=p.P.length/3,nm=new Float32Array(nv*3);
  for(let i=0;i<p.I.length;i+=3){const [x,y,z]=[p.I[i],p.I[i+1],p.I[i+2]];a.fromArray(p.P,x*3);b.fromArray(p.P,y*3).sub(a);c.fromArray(p.P,z*3).sub(a);b.cross(c);for(const q of [x,y,z]){nm[q*3]+=b.x;nm[q*3+1]+=b.y;nm[q*3+2]+=b.z}}
  // tỉ lệ tia thoát ra ngoài; hai mặt: tấm mỏng thử cả 2 phía
  const vis=(px,py,pz,nx,ny,nz)=>{n.set(nx,ny,nz).normalize();let h=0,w=0;for(const d of dirs){const k=d.dot(n);if(k<=.05)continue;w+=k;o.set(px,py,pz).addScaledVector(n,.0008);ray.origin.copy(o);ray.direction.copy(d);if(!bvh.raycastFirst(ray,THREE.DoubleSide))h+=k}return h/w};
  p.ao=new Float32Array(nv);const used=new Uint8Array(nv);for(const i of p.I)used[i]=1;
  for(let i=0;i<nv;i++)if(used[i])p.ao[i]=vis(p.P[i*3],p.P[i*3+1],p.P[i*3+2],nm[i*3],nm[i*3+1],nm[i*3+2]);
  if(/linea_alba|sternum|manubrium|xiphoid/.test(p.id))for(let i=0;i<nv;i++)p.ao[i]=Math.max(p.ao[i],.55); // khe giữa ngực, bụng: khỏi thành vệt đen
  const K=[];for(let i=0;i<p.I.length;i+=3){const [x,y,z]=[p.I[i],p.I[i+1],p.I[i+2]];let m=Math.max(p.ao[x],p.ao[y],p.ao[z]);
   if(m<.03){a.fromArray(p.P,x*3);b.fromArray(p.P,y*3);c.fromArray(p.P,z*3);const cx=(a.x+b.x+c.x)/3,cy=(a.y+b.y+c.y)/3,cz=(a.z+b.z+c.z)/3;b.sub(a);c.sub(a);b.cross(c);m=vis(cx,cy,cz,b.x,b.y,b.z)}
   if(m>=.03||/linea_alba|sternum|manubrium|xiphoid/.test(p.id))K.push(x,y,z)}
  p.I=new Uint32Array(K);keep+=K.length/3}
 console.log('còn sau khi bỏ mặt khuất',keep)}
// ----- gộp theo vùng, nén: vị trí 16 bit (hiệu số, tách byte), chỉ số (hiệu số), AO 8 bit
const ZN=['',...RULES.map(r=>r[0]).filter(Boolean)];
const list=parts.filter(p=>p.I.length).sort((x,y)=>ZN.indexOf(x.z)-ZN.indexOf(y.z)||x.mid-y.mid);
const P=[],A=[],I=[],R=[];let lo=[9,9,9],hi=[-9,-9,-9];
for(const p of list){const im=new Map(),J=new Uint32Array(p.I);const [rm,cnt]=(()=>{MeshoptEncoder.reorderMesh;return MeshoptEncoder.reorderMesh(J,true,true)})();
 const inv=new Uint32Array(cnt);rm.forEach((nw,old)=>{if(nw!==0xffffffff)inv[nw]=old});const b=P.length/3;
 for(const o of inv){for(let k=0;k<3;k++){const v=p.P[o*3+k];P.push(v);lo[k]=Math.min(lo[k],v);hi[k]=Math.max(hi[k],v)}A.push(Math.round(p.ao[o]*255))}
 for(const i of J)I.push(b+i);R.push([ZN.indexOf(p.z),p.mid?1:0,p.sys==='regions'?1:p.sys==='skeletal'?2:0,J.length,p.id.split('.').pop().replace(/_l$/,'')])}
const nv=A.length,nt=I.length/3;if(nv>65535)console.warn('quá 65535 đỉnh');
const sc=Math.max(...hi.map((h,k)=>h-lo[k])),bytes=[];
const planes=[[],[],[],[],[],[]];for(let k=0;k<3;k++){let pr=0;for(let i=0;i<nv;i++){const q=Math.round((P[i*3+k]-lo[k])/sc*16383),d=q-pr;pr=q;const z=(d<<1)^(d>>31);planes[k*2].push(z&255);planes[k*2+1].push(z>>8&255)}}
let pa=0;const ap=A.map(a=>{const d=(a-pa)&255;pa=a;return d});
let nx=0;const i0=[],i1=[];for(const i of I){const d=nx-i;if(i===nx)nx++;i0.push(d&255);i1.push(d>>8&255)}
const bin=Buffer.concat([...planes,ap,i0,i1].map(x=>Buffer.from(x)));
const js=`/* Dữ liệu mô hình cơ thể 3D (tự sinh, đừng sửa tay; dựng lại bằng tools/body3d-build.mjs).
   Nguồn: Z-Anatomy - The libre 3D atlas of anatomy (CC BY-SA 4.0), dựa trên BodyParts3D, (c) The Database Center for Life Science (CC BY 4.0),
   qua gói @authorod/svitylo-3d-anatomy-data 1.2.0. Đã sửa: chọn cơ, gộp vùng, giảm lưới, bỏ mặt khuất, tính bóng.
   File này phát hành theo CC BY-SA 4.0: https://creativecommons.org/licenses/by-sa/4.0/ */
window.BODY3D_DATA=${JSON.stringify({nv,ni:I.length,lo:lo.map(x=>+x.toFixed(5)),sc:+(sc/16383).toExponential(6),zones:ZN,parts:R})};
window.BODY3D_DATA.bin="${bin.toString('base64')}";
`;
fs.writeFileSync(OUT,js);const zlib=await import('zlib');
console.log({nv,nt,js:js.length,gz:zlib.gzipSync(js).length,lo,hi});
