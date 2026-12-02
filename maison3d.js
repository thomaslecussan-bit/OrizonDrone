/* OrizonDrone : maison témoin en 3D (animation) */
(function(){
var root=document.querySelector('.m3d');if(!root)return;
var B=((document.currentScript&&document.currentScript.src)||'/maison3d.js').replace(/maison3d\.js.*$/,'');
var SRC=root.getAttribute('data-src')||(B+'maison.bin');
root.innerHTML="<div class=\"m3d-card\">\n  <div class=\"m3d-st\" data-m=\"st\">\n    <div class=\"m3d-load\" data-m=\"load\"><div>Chargement de la maison en 3D<b><i data-m=\"lbar\"></i></b></div></div>\n    <div class=\"m3d-flash\" data-m=\"flash\"></div>\n    <div class=\"m3d-count\" data-m=\"count\"><span>Photos prises</span><b data-m=\"cnt\">0</b></div>\n    <div class=\"m3d-ready\" data-m=\"ready\">Votre maison en 3D est prête</div>\n    <div class=\"m3d-res\" data-m=\"res\"><p>Mesures</p></div>\n    <div class=\"m3d-hint\" data-m=\"hint\" style=\"opacity:0\"></div>\n    <svg class=\"m3d-cur\" data-m=\"cur\" viewBox=\"0 0 22 30\" aria-hidden=\"true\"><path d=\"M1 1 L1 23 L7 17 L11 27 L15 25 L11 16 L19 16 Z\" fill=\"#fff\" stroke=\"#16201e\" stroke-width=\"1.6\" stroke-linejoin=\"round\"/></svg>\n  </div>\n  <div class=\"m3d-foot\"><div class=\"m3d-dots\"><span class=\"on\"><b>1</b>Je viens faire le vol</span><span><b>2</b>Je calcule le modèle</span><span><b>3</b>Je mesure votre toiture</span></div><span class=\"m3d-small\">Maison témoin, modèle réel issu d'un vol de drone</span></div>\n</div>";
root.setAttribute('role','img');root.setAttribute('aria-label',"Animation : le drone scanne une maison, le modèle 3D est calculé, puis chaque pan de la toiture est mesuré jusqu'à la surface totale");
function start(){

const $=id=>root.querySelector('[data-m="'+id+'"]');
const st=$('st'),load=$('load'),lbar=$('lbar'),flash=$('flash'),count=$('count'),cnt=$('cnt'),ready=$('ready'),res=$('res'),hint=$('hint'),cur=$('cur'),help=$('help');
const cl=(x,a,b)=>Math.min(1,Math.max(0,(x-a)/(b-a))),ease=x=>x<.5?2*x*x:1-(-2*x+2)**2/2,lerp=(a,b,f)=>a+(b-a)*f;
const fmt=(v,d)=>v.toFixed(d).replace('.',',');
const still=matchMedia('(prefers-reduced-motion: reduce)').matches;

const R=new THREE.WebGLRenderer({antialias:true,alpha:true});R.setPixelRatio(Math.min(devicePixelRatio,2));st.prepend(R.domElement);
const S=new THREE.Scene(),C=new THREE.PerspectiveCamera(32,16/9,.1,300);
const W=()=>st.clientWidth,H=()=>st.clientHeight;
const size=()=>{R.setSize(W(),H(),false);C.aspect=W()/H();C.updateProjectionMatrix();};new ResizeObserver(size).observe(st);size();
S.add(new THREE.AmbientLight(0xffffff,1));

// ombre douce au sol
{const c=document.createElement('canvas');c.width=c.height=256;const g=c.getContext('2d');const r=g.createRadialGradient(128,128,20,128,128,128);r.addColorStop(0,'rgba(20,40,36,.28)');r.addColorStop(1,'rgba(20,40,36,0)');g.fillStyle=r;g.fillRect(0,0,256,256);
 const m=new THREE.Mesh(new THREE.PlaneGeometry(44,44),new THREE.MeshBasicMaterial({map:new THREE.CanvasTexture(c),transparent:true,depthWrite:false}));m.rotation.x=-Math.PI/2;m.position.y=-.05;S.add(m);}

// drone
const drone=new THREE.Group();{const bm=new THREE.MeshBasicMaterial({color:0x2b3332});drone.add(new THREE.Mesh(new THREE.BoxGeometry(.9,.3,.6),bm));
 [[1,1],[1,-1],[-1,1],[-1,-1]].forEach(([a,b])=>{const arm=new THREE.Mesh(new THREE.BoxGeometry(1.1,.08,.1),bm);arm.position.set(a*.45,.05,b*.38);arm.rotation.y=a*b*.65;drone.add(arm);
 const p=new THREE.Mesh(new THREE.CylinderGeometry(.42,.42,.02,24),new THREE.MeshBasicMaterial({color:0xffffff,transparent:true,opacity:.55}));p.position.set(a*.85,.14,b*.68);drone.add(p);});
 const led=new THREE.Mesh(new THREE.SphereGeometry(.09),new THREE.MeshBasicMaterial({color:0x14b8a6}));led.position.set(0,-.18,.3);drone.add(led);}
S.add(drone);
const cone=new THREE.LineSegments(new THREE.BufferGeometry(),new THREE.LineBasicMaterial({color:0x0F766E,transparent:true,opacity:.45}));S.add(cone);

// mesures (groupe 3D + bulles HTML)
const mG=new THREE.Group();S.add(mG);let bubbles=[];
const dotGeo=new THREE.SphereGeometry(.15,20,14),ringGeo=new THREE.SphereGeometry(.21,20,14),ringMat=new THREE.MeshBasicMaterial({color:0xffffff,depthTest:false,transparent:true}),dotMat=new THREE.MeshBasicMaterial({color:0x14b8a6,depthTest:false,transparent:true});
const lineMat=new THREE.LineBasicMaterial({color:0xffffff,depthTest:false,linewidth:2});
const fillMat=new THREE.MeshBasicMaterial({color:0x14b8a6,transparent:true,opacity:.38,side:THREE.DoubleSide,depthTest:false});
const addDot=p=>{const o=new THREE.Mesh(ringGeo,ringMat);o.position.copy(p);o.renderOrder=3;mG.add(o);const d=new THREE.Mesh(dotGeo,dotMat);d.position.copy(p);d.renderOrder=4;mG.add(d);return d;};
const tubeMat=new THREE.MeshBasicMaterial({color:0xffffff,depthTest:false,transparent:true});
const addLine=(a,b)=>{const d=a.distanceTo(b);const m=new THREE.Mesh(new THREE.CylinderGeometry(.06,.06,d,8),tubeMat);m.position.copy(a).lerp(b,.5);m.quaternion.setFromUnitVectors(new THREE.Vector3(0,1,0),new THREE.Vector3().subVectors(b,a).normalize());m.renderOrder=2;mG.add(m);return m;};
const addBub=(p,html,cls)=>{const e=document.createElement('div');e.className='m3d-bub on '+(cls||'');e.innerHTML=html;st.appendChild(e);const b={p:p.clone(),e};bubbles.push(b);return b;};
const addFill=pts=>{const g=new THREE.BufferGeometry();const v=[];for(let i=1;i<pts.length-1;i++)v.push(pts[0],pts[i],pts[i+1]);g.setFromPoints(v);const m=new THREE.Mesh(g,fillMat);m.renderOrder=1;mG.add(m);return m;};
const area=pts=>{const n=new THREE.Vector3();for(let i=0;i<pts.length;i++){const a=pts[i],b=pts[(i+1)%pts.length];n.add(new THREE.Vector3().crossVectors(a,b));}return n.length()/2;};
const clearM=()=>{while(mG.children.length)mG.remove(mG.children[0]);bubbles.forEach(b=>b.e.remove());bubbles=[];res.querySelectorAll('div').forEach(d=>d.remove());};
const addRes=(n,v)=>{const d=document.createElement('div');const s=document.createElement('span');s.textContent=n;const b=document.createElement('b');b.textContent=v;d.append(s,b);res.appendChild(d);};
const placeBubbles=()=>bubbles.forEach(b=>{const p=b.p.clone().project(C);b.e.style.left=((p.x+1)/2*W())+'px';b.e.style.top=((1-p.y)/2*H())+'px';b.e.style.display=p.z<1?'':'none';});

// caméra en orbite
const tgt=new THREE.Vector3(0,2,1);let az=.9,el=.62,dist=34;
const setCam=()=>{const k=Math.max(1,1.55/C.aspect),d=dist*k;C.position.set(tgt.x+Math.cos(az)*Math.cos(el)*d,tgt.y+Math.sin(el)*d,tgt.z+Math.sin(az)*Math.cos(el)*d);C.lookAt(tgt);};

// coins du pan de démonstration (relevés sur le modèle)
const PAN=[[-6.31,3.119,.725],[-2.996,3.089,8.66],[2.72,4.924,6.279],[-.595,4.954,-1.656]].map(a=>new THREE.Vector3(...a));
const PANS=[{"k": "A", "pts": [[-0.66, 4.944, -1.68], [-6.28, 3.132, 0.8], [-2.94, 3.111, 8.68], [2.76, 4.931, 6.32]], "a": 55.53}, {"k": "B", "pts": [[5.1, 2.684, -7.56], [1.14, 3.945, -5.88], [2.38, 3.947, -2.94], [-0.52, 4.869, -1.72], [2.82, 4.88, 6.24], [7.78, 3.304, 4.16], [10.36, 2.741, 5.32]], "a": 82.7}, {"k": "C", "pts": [[2.26, 3.938, -2.96], [-0.24, 3.164, -1.9], [-1.42, 3.164, -4.82], [1.02, 3.92, -5.86]], "a": 8.8}, {"k": "F", "pts": [[-0.64, 2.488, -2.66], [-0.32, 2.989, -1.9], [-5.66, 3.026, 0.32], [-5.94, 2.602, -0.32]], "a": 5.16}, {"k": "E", "pts": [[-5.94, 2.958, 0.52], [-6.32, 2.898, 0.74], [-6.28, 2.889, 0.96], [-9.64, 2.391, 2.36], [-10.6, 2.404, 0.26], [-9.78, 2.534, -0.22], [-9.84, 2.54, -0.44], [-6.94, 2.975, -1.72]], "a": 10.84}, {"k": "D", "pts": [[-9.64, 2.384, 2.4], [-6.24, 2.889, 0.96], [-3.02, 2.847, 8.74], [-2.38, 2.942, 8.48], [-1.48, 2.947, 10.36], [-5.54, 2.345, 12.06]], "a": 40.21}, {"k": "G", "pts": [[-1.38, 2.599, 10.36], [-2.26, 3.377, 8.48], [7.84, 3.399, 4.24], [10.36, 2.643, 5.38]], "a": 25.98}];
const NAMES={A:'Pan principal',B:'Grand pan arrière',D:'Pan de l\'aile gauche',G:'Auvent avec panneaux',C:'Petit pan haut',E:'Pan d\'angle',F:'Bande haute'};
const panC=PAN.reduce((s,p)=>s.add(p),new THREE.Vector3()).multiplyScalar(.25);
const panN=new THREE.Vector3().crossVectors(new THREE.Vector3().subVectors(PAN[1],PAN[0]),new THREE.Vector3().subVectors(PAN[3],PAN[0])).normalize();if(panN.y<0)panN.negate();
const panAz=Math.atan2(panN.z,panN.x);

let mesh,pts,ptsN=0,meshMat,ptsMat,mode='auto',t0=null,vis=true,tool='rot';
const proj=v=>{const p=v.clone().project(C);return [(p.x+1)/2*W(),(1-p.y)/2*H()];};

// chargement
const xhr=new XMLHttpRequest();xhr.open('GET',SRC);xhr.responseType='arraybuffer';
xhr.onprogress=e=>{if(e.total)lbar.style.width=(e.loaded/e.total*100)+'%';};
xhr.onload=()=>{const b=xhr.response,h=new Uint32Array(b,0,2),nv=h[0],nf=h[1];
  const pos=new Float32Array(b,8,nv*3),idx=new Uint32Array(b,8+nv*12,nf*3),col=new Uint8Array(b,8+nv*12+nf*12,nv*3);
  const labOff=8+nv*12+nf*12+nv*3;const lab=b.byteLength>=labOff+nf?new Uint8Array(b,labOff,nf):null;
  const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.BufferAttribute(pos,3));g.setAttribute('color',new THREE.BufferAttribute(col,3,true));g.setIndex(new THREE.BufferAttribute(idx,1));g.computeBoundingSphere();
  meshMat=new THREE.MeshBasicMaterial({vertexColors:true,transparent:true,opacity:1});mesh=new THREE.Mesh(g,meshMat);S.add(mesh);
  if(lab){const L=PANS.length;const lists=Array.from({length:L},()=>[]);for(let f=0;f<nf;f++){const k=lab[f];if(k)lists[k-1].push(idx[f*3],idx[f*3+1],idx[f*3+2]);}
    lists.forEach((li,k)=>{const pg=new THREE.BufferGeometry();pg.setAttribute('position',g.getAttribute('position'));pg.setIndex(li);const m=new THREE.MeshBasicMaterial({color:0x14b8a6,transparent:true,opacity:0,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-4,polygonOffsetUnits:-4});const me=new THREE.Mesh(pg,m);me.renderOrder=1;S.add(me);PANS[k].mat=m;});}
  // nuage de points mélangé pour l'apparition
  const n=Math.min(nv,70000),pp=new Float32Array(n*3),pc=new Uint8Array(n*3);for(let i=0;i<n;i++){const j=Math.floor(Math.random()*nv);for(let k=0;k<3;k++){pp[i*3+k]=pos[j*3+k];pc[i*3+k]=col[j*3+k];}}
  const pg=new THREE.BufferGeometry();pg.setAttribute('position',new THREE.BufferAttribute(pp,3));pg.setAttribute('color',new THREE.BufferAttribute(pc,3,true));ptsN=n;
  ptsMat=new THREE.PointsMaterial({size:.12,vertexColors:true,transparent:true});pts=new THREE.Points(pg,ptsMat);S.add(pts);
  load.style.opacity=0;setTimeout(()=>load.remove(),500);
  if(still)goFree();else requestAnimationFrame(loop);};
xhr.send();

// ---------- animation ----------
const T=31,shots=[];for(let k=0;k<18;k++)shots.push(.5+k*.33);
const dots=[...root.querySelectorAll('.m3d-dots span')];const setStep=i=>dots.forEach((d,j)=>d.classList.toggle('on',j===i));
const clicks=[{t:10.4,p:PAN[0]},{t:11.6,p:PAN[1]},{t:12.9,p:PAN[2]},{t:14.1,p:PAN[3]},{t:15.1,p:PAN[0]}];let fired=new Set();
const V3=a=>new THREE.Vector3(a[0],a[1],a[2]);
const OTHERS=PANS.filter(p=>p.k!=='A');const TOTAL=PANS.reduce((s,p)=>s+p.a,0);
const otherT=k=>17.6+k*1.15;
const fillMats=[];
const outl=[];const addPan=(p,big)=>{const pts=p.pts.map(V3);if(p.mat)fillMats.push(p.mat);for(let i=0;i<pts.length;i++)outl.push(addLine(pts[i],pts[(i+1)%pts.length]));
  const c=pts.reduce((s,q)=>s.add(q),new THREE.Vector3()).multiplyScalar(1/pts.length);addBub(c,fmt(p.a,1)+' m²',big?'big':'');addRes(NAMES[p.k],fmt(p.a,1)+' m²');};
const runEvent=(k)=>{
  if(k<4){addDot(PAN[k]);if(k>0){addLine(PAN[k-1],PAN[k]);const d=PAN[k-1].distanceTo(PAN[k]);const mid=PAN[k-1].clone().lerp(PAN[k],.5);
    const nm=k===1?'Gouttière':k===2?'Rampant':'Faîtage';addBub(mid,'<small>'+nm+'</small>'+fmt(d,2)+' m');}}
  if(k===4){addLine(PAN[3],PAN[0]);const pa=PANS.find(q=>q.k==='A');if(pa&&pa.mat){pa.mat.opacity=.42;}else addFill(PAN);const a=area(PAN);addBub(panC,'<small>Pan principal</small>'+fmt(a,1)+' m²','big');addRes(NAMES.A,fmt(a,1)+' m²');}
};
const view=(t)=>{
  const O=new THREE.Vector3(0,2,1.5);
  if(t<8.8){az=.9+t*.12;el=lerp(.62,.55,cl(t,0,8));dist=34;tgt.copy(O);return;}
  if(t<10){const f=ease(cl(t,8.8,10));az=lerp(.9+8.8*.12,panAz,f);el=lerp(.55,.78,f);dist=lerp(34,24,f);tgt.lerpVectors(O,panC,f);return;}
  const a0=panAz+Math.sin(6*.25)*.05;
  if(t<16){az=panAz+Math.sin((t-10)*.25)*.05;el=.78;dist=24;tgt.copy(panC);return;}
  if(t<17.4){const f=ease(cl(t,16,17.4));az=lerp(a0,a0+.15,f);el=lerp(.78,1.5,f);dist=lerp(24,40,f);tgt.lerpVectors(panC,O,f);return;}
  if(t<25.8){az=a0+.15;el=1.5;dist=40;tgt.copy(O);return;}
  const f=ease(cl(t,25.8,27.6));az=a0+.15+f*.5+Math.max(0,t-27.6)*.08;el=lerp(1.5,.72,f);dist=lerp(40,32,f);tgt.copy(O);
};
const totBub=document.createElement('div');totBub.style.background='#0F766E';totBub.className='m3d-ready';st.appendChild(totBub);
const loop=ts=>{
  if(mode!=='auto'){return;}
  if(!vis){t0=null;requestAnimationFrame(loop);return;}
  if(t0===null)t0=ts;let t=(ts-t0)/1000;if(t>T){t0=ts;t=0;}
  if(t<.05&&fired.size){fired.clear();clearM();outl.length=0;fillMats.length=0;PANS.forEach(q=>{if(q.mat)q.mat.opacity=0;});res.classList.remove('on');res.querySelectorAll('.m3d-tot').forEach(e=>e.remove());}
  const scan=cl(t,.3,6.2),build=cl(t,6.2,7.6);
  view(t);setCam();
  const da=t*1.05;drone.position.set(Math.cos(da)*13,11+Math.sin(t*2)*.15,1+Math.sin(da)*13);drone.rotation.y=-da;drone.visible=t<7;
  const g=[];const c=drone.position;[[-3,-3],[3,-3],[3,3],[-3,3]].forEach(([x,z])=>{g.push(c.clone(),new THREE.Vector3(c.x*.35+x,0,c.z*.35+z));});cone.geometry.setFromPoints(g);cone.visible=t<6.4;
  let f=0;shots.forEach(s=>{if(t>=s&&t<s+.16)f=1-(t-s)/.16;});flash.style.opacity=f*.45;
  cnt.textContent=Math.round(Math.min(312,scan*312));count.style.opacity=t<7.2?1:0;
  pts.geometry.setDrawRange(0,Math.floor(ptsN*scan));ptsMat.opacity=1-build;pts.visible=build<1;
  meshMat.opacity=build;mesh.visible=build>0;meshMat.depthWrite=build>.5;
  ready.classList.toggle('on',t>7.2&&t<8.8);
  setStep(t<6.2?0:t<8.8?1:2);
  res.classList.toggle('on',t>10&&t<30.2);
  clicks.forEach((c,k)=>{if(t>=c.t&&!fired.has(k)){fired.add(k);runEvent(k);}});
  // les points et bulles de la mesure en 4 coins s'effacent avant la vue d'ensemble
  if(t>=16.6&&!fired.has('hide')){fired.add('hide');bubbles.forEach(b=>{if(!/Pan principal/.test(b.e.innerHTML))b.e.remove();});bubbles=bubbles.filter(b=>b.e.isConnected);mG.children.filter(o=>o.geometry&&o.geometry.type==='SphereGeometry').forEach(o=>mG.remove(o));}
  OTHERS.forEach((p,k)=>{if(t>=otherT(k)&&!fired.has('p'+k)){fired.add('p'+k);addPan(p);}});
  fillMats.forEach((m,k)=>{m.opacity=.42*cl(t,otherT(k),otherT(k)+.4);});
  if(t>=25.8&&!fired.has('o3d')){fired.add('o3d');outl.forEach(o=>mG.remove(o));outl.length=0;}
  if(t>=26&&!fired.has('tot')){fired.add('tot');const d=document.createElement('div');d.className='m3d-tot';d.style.cssText='border-top:2px solid #0F766E;margin-top:.2rem;padding-top:.35rem;font-weight:700';const s1=document.createElement('span');s1.textContent='Toiture complète';const b1=document.createElement('b');b1.textContent=fmt(TOTAL,1)+' m²';d.append(s1,b1);res.appendChild(d);}
  totBub.innerHTML='Toiture complète : '+fmt(TOTAL,1)+' m²';totBub.classList.toggle('on',t>26&&t<30.2);totBub.style.top='16%';
  bubbles.forEach(b=>b.e.style.opacity=t>30.2?0:(t>26?.0:1));
  let cp=null;const prev=k=>k===0?[W()*.85,H()*.85]:proj(clicks[k-1].p);
  for(let k=0;k<clicks.length;k++){const c=clicks[k];if(t>=c.t-1&&t<c.t+.1){const a=prev(k),b=proj(c.p),q=ease(cl(t,c.t-.9,c.t));cp=[lerp(a[0],b[0],q),lerp(a[1],b[1],q)];}}
  if(!cp&&t>=10&&t<15.8){const k=clicks.findIndex(c=>c.t>t);cp=k>0?proj(clicks[k-1].p):proj(PAN[0]);}
  if(cp){cur.style.opacity=1;cur.style.transform=`translate(${cp[0]-2}px,${cp[1]-1}px)`;}else cur.style.opacity=0;
  R.render(S,C);placeBubbles();requestAnimationFrame(loop);
};
new IntersectionObserver(e=>{vis=e[0].isIntersecting;}).observe(st);

// ---------- sans animation (réglage d'accessibilité) ----------
function goFree(){mode='still';drone.visible=false;cone.visible=false;pts.visible=false;meshMat.opacity=1;meshMat.depthWrite=true;count.style.opacity=0;setStep(2);
  for(let k=0;k<5;k++)runEvent(k);OTHERS.forEach(p=>addPan(p));fillMats.forEach(m=>m.opacity=.42);res.classList.add('on');az=panAz+.35;el=1.12;dist=36;tgt.set(0,2,1.5);setCam();R.render(S,C);placeBubbles();
  new ResizeObserver(()=>{setCam();R.render(S,C);placeBubbles();}).observe(st);}

}
function boot(){if(window.THREE){start();return;}var s=document.createElement('script');s.src=B+'three.min.js';s.onload=start;document.head.appendChild(s);}
if('IntersectionObserver' in window){var io=new IntersectionObserver(function(e){if(e[0].isIntersecting){io.disconnect();boot();}},{rootMargin:'300px'});io.observe(root);}else boot();
})();
