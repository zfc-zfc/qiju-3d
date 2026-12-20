import {vert,frag,palette,surfaceArray} from "./finish.js"
import * as T from "three"
import { unzlibSync } from "fflate"
const $=id=>document.getElementById(id), pi=Math.PI
const icons={
 sun:"M17 12a5 5 0 1 1-10 0 5 5 0 1 1 10 0ZM12 2v2m0 16v2M2 12h2m16 0h2M5 5l1.5 1.5m11 11L19 19M5 19l1.5-1.5m11-11L19 5",
 moon:"M20.7 14.2A9 9 0 0 1 9.8 3.3a9 9 0 1 0 10.9 10.9Z",
 cube:"M12 2 2.8 7v10L12 22l9.2-5V7ZM3 7l9 5 9-5m-9 5v10",
 layers:"M12 3 2 8l10 5 10-5-10-5ZM2 12l10 5 10-5M2 16l10 5 10-5",
 plan:"M3 3h18v18H3zM3 11h5m4 0h2m0-8v12m0 4v2",
 pin:"M20 10c0 5-8 12-8 12s-8-7-8-12a8 8 0 1 1 16 0Zm-5 0a3 3 0 1 1-6 0 3 3 0 1 1 6 0Z",
 help:"M22 12A10 10 0 1 1 2 12a10 10 0 0 1 20 0ZM9 9a3 3 0 1 1 4.7 2.48C12.6 12.1 12 12.6 12 14m0 3h.01",
 expand:"M8 3H3v5m13-5h5v5M3 16v5h5m13-5v5h-5",
 shrink:"M3 8h5V3m13 5h-5V3M3 16h5v5m13-5h-5v5",
 spin:"M5 8C-2 10 .7 15 9 16m7-8c9 1 9 7-1 8h-3m3-3-3 3 3 3M8 10l4-7 4 7Z",
 stop:"M8 5v14m8-14v14",
 focus:"M9 3H5a2 2 0 0 0-2 2v4m12-6h4a2 2 0 0 1 2 2v4M3 15v4a2 2 0 0 0 2 2h4m12-6v4a2 2 0 0 1-2 2h-4M16 12a4 4 0 1 1-8 0 4 4 0 0 1 8 0Z",
 plus:"M12 5v14M5 12h14",minus:"M5 12h14",close:"M6 6l12 12M18 6 6 18",prev:"m15 5-7 7 7 7",next:"m9 5 7 7-7 7",
 hand:"M8 13V5a1.5 1.5 0 0 1 3 0v6-8a1.5 1.5 0 0 1 3 0v8-6a1.5 1.5 0 0 1 3 0v7-4a1.5 1.5 0 0 1 3 0v7c0 4-3 7-7 7-3 0-5-1-7-4l-3-5c-.8-2 1.5-3 3-1L8 14"
}
function icon(i,w=20){return '<svg aria-hidden="true" xmlns="http://www.w3.org/2000/svg" width="'+w+'" height="'+w+'" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="1.75"><path d="'+icons[i]+'"/></svg>'}
document.querySelectorAll('[data-i]').forEach(e=>e.insertAdjacentHTML('afterbegin',icon(e.dataset.i,e.id==='modes'||e.closest('nav')||e.parentElement.id==='note'?18:20)))
const pics=['入户看客厅','客厅回望玄关','电视墙','沙发区','餐厅','厨房','冰箱与水槽','主卧','主卧衣柜','次卧','次卧衣柜','书房','卫生间','洗衣阳台','走廊']
const rooms=[['客厅',3,.36,3.23],['餐厅',4,.23,1.15],['主卧',7,-5.9,3.33],['次卧',9,-2.93,3.21],['书房',11,-6.17,-.72],['厨房',5,-1.82,-1.99],['卫生间',12,-3.25,-.34],['阳台',13,.2,5.55]]
const store={},canvas=$('viewer'),gallery=$('gallery'),help=$('help')
let cur=0,swipe,dayPart='d',requestID=0
const evening={value:0}, version=__REVISION__
const source=key=>store[key]||'./'+key+'?v='+version
function setLight(id){
 if(dayPart===id)return
 dayPart=id;evening.value=Number(id==='n')
 document.body.classList.toggle('night',!!evening.value)
 for(const btn of document.querySelectorAll('[data-time]'))btn.setAttribute('aria-pressed',btn.dataset.time===id)
 for(const [k,[,i]] of rooms.entries())$('rooms').children[k].firstChild.src=store['s'+id+(i+1)+'.webp']
 if(viewer)refresh()
 if(gallery.open)show(cur)
}
const photoPath=(id,i)=>source('rooms/'+id+(i+1)+'.webp')
function show(i){
 cur=(i+pics.length)%pics.length
 const req=++requestID,pic=$('photo'),next=new Image()
 if(!gallery.open)pic.removeAttribute('src')
 pic.classList.add('busy')
 $('caption').textContent=pics[cur]
 next.onload=()=>{
  if(req!==requestID)return
  pic.src=next.src;pic.alt=pics[cur];pic.classList.remove('busy')
  if(!navigator.connection?.saveData){
   const warm=new Image();warm.src=photoPath(dayPart==='d'?'n':'d',cur)
  }
 }
 next.onerror=()=>{if(req===requestID){pic.removeAttribute('src');pic.alt='';$('caption').textContent='未加载，点此重试';$('caption').onclick=()=>show(cur)}}
 $('caption').onclick=null
 next.src=photoPath(dayPart,cur)
 $('count').textContent=String(cur+1).padStart(2,'0')+' / '+pics.length
 if(!gallery.open){spin(false);gallery.showModal()}
}
function images(){
 for(const b of document.querySelectorAll('[data-time]'))b.onclick=()=>setLight(b.dataset.time)
 for(const [r,i] of rooms){
  const b=document.createElement('button');b.innerHTML='<img draggable="false" alt="" src="'+store['sd'+(i+1)+'.webp']+'"><span>'+r+'</span>';b.onclick=()=>show(i);$('rooms').append(b)
 }
 $('prev').onclick=()=>show(cur-1);$('next').onclick=()=>show(cur+1)
 gallery.ontouchstart=e=>swipe=e.touches.length===1?e.touches[0]:null
 gallery.ontouchend=e=>{if(swipe){let dx=e.changedTouches[0].clientX-swipe.clientX;if(Math.abs(dx)>48)show(cur-Math.sign(dx))}swipe=null}
 $('how').onclick=()=>{spin(false);help.showModal()}
 for(let el of [help,gallery])el.querySelector('.close').onclick=()=>el.close()
 gallery.addEventListener('click',e=>{if(e.target===$('gframe')&&e.clientY<56)gallery.close()})
 if(!document.fullscreenEnabled)$('screen').hidden=true
 $('screen').onclick=async()=>{try{if(document.fullscreenElement)await document.exitFullscreen();else await document.documentElement.requestFullscreen()}catch{$('screen').hidden=true}}
 document.onfullscreenchange=()=>{$('screen').innerHTML=icon(document.fullscreenElement?'shrink':'expand')}
 $('rail').onwheel=e=>{if($('rail').scrollWidth>innerWidth&&Math.abs(e.deltaY)>Math.abs(e.deltaX)){$('rail').scrollLeft+=e.deltaY;e.preventDefault()}}
}
const model=new T.Scene(),cam=new T.OrthographicCamera(-1,1,1,-1,.01,84),V=T.Vector3
let renderer,maps,surfaces,parts=[],markers=[],mode=0,mark=false,auto=false,tween,raf=0,last=0,viewer=false
function decode(file){
 let b=unzlibSync(store[file]),pos=0
 function get(C,n){const v=new C(b.buffer.slice(pos,pos+n*C.BYTES_PER_ELEMENT));pos+=v.byteLength;return v}
 let meta=JSON.parse(new TextDecoder().decode(get(Uint8Array,get(Int32Array,1)[0])))
 function read(A,n,dim,div){
  const d=get(A,n*dim),res=new Float32Array(n*dim)
  for(let j=0;j<dim;j++){
   let k=j*n
   for(let i=0;i<n;i++,k++){
    if(i)d[k]+=d[k-1]
    res[i*dim+j]=d[k]/div
   }
  }
  return new T.BufferAttribute(res,dim)
 }
 const paletteMap=palette(meta.materials)
 for(let [id,n,count] of meta.groups){
  let g=new T.BufferGeometry()
  g.setAttribute('position',read(Int16Array,n,3,4000))
  g.setAttribute('normal',read(Int8Array,n,3,125))
  g.setAttribute('uv',read(Int16Array,n,2,8))
  g.setAttribute('tint',read(Uint8Array,n,4,1))
  g.setAttribute('occ',read(Uint8Array,n,3,255))
  let indices=get(Uint32Array,count)
  for(let i=1;i<count;i++)indices[i]+=indices[i-1]
  g.setIndex(new T.BufferAttribute(indices,1))
  const glass=id%3
  const mat=new T.ShaderMaterial({vertexShader:vert,fragmentShader:frag,side:T.DoubleSide,transparent:!!glass,depthWrite:!glass,uniforms:{
   occlusionMap:{value:maps[0]},sunMap:{value:maps[1]},lampMap:{value:maps[2]},
   surfaces:{value:surfaces},paletteMap:{value:paletteMap},eyeDir:{value:normal},evening,dim:{value:new T.Vector2(meta.w,meta.h)},opacity:{value:[1,.15,.44][glass]}
  }})
  mat.forceSinglePass=true
  const mesh=new T.Mesh(g,mat)
  parts.push({mesh,group:Math.floor(id/3),opaque:!glass})
  model.add(mesh)
 }
 delete store[file]
}
function ground(){
 let image=document.createElement('canvas');image.width=image.height=1024
 let c=image.getContext('2d')
 for(let [blur,alpha,dx,dy] of [[45,.12,17,22],[16,.18,4,7],[5,.16,1,3]]){
  c.save();c.shadowColor='rgba(47,35,19,'+alpha+')';c.shadowBlur=blur;c.shadowOffsetX=dx+1800;c.shadowOffsetY=dy
  c.beginPath()
  for(const [x,y] of [[-7.68,-2.15],[-4.76,-2.15],[-4.76,-1.46],[-3.53,-1.46],[-3.53,-2.93],[-.1,-2.93],[-.1,-1.17],[2.15,-1.17],[2.15,6.22],[-1.53,6.22],[-1.53,4.78],[-4.27,4.78],[-4.27,5.1],[-4.82,5.1],[-4.82,5.62],[-6.75,5.62],[-6.75,5.1],[-7.68,5.1]])c.lineTo(512+64*(x+2.765)-1800,512-64*(y-1.645))
  c.closePath();c.fill();c.restore()
 }
 const t=new T.CanvasTexture(image);t.colorSpace=T.SRGBColorSpace
 const shadow=new T.Mesh(new T.PlaneGeometry(16,16),new T.MeshBasicMaterial({map:t,transparent:true,depthWrite:false}))
 shadow.position.set(-2.765,1.645,-.163);shadow.renderOrder=-2;model.add(shadow)
}

const origin=new V(-2.76,1.63,.91)
let state={yaw:.567,tilt:.496,zoom:1,target:origin.clone()},w=0,h=0,px=1,midY=0
const clamp=(n,l,h)=>Math.max(l,Math.min(n,h))
const right=new V(),up=new V(),normal=new V()
const pointers=new Map()
const portrait=()=>innerHeight>innerWidth && innerWidth<781
const point=e=>({x:e.clientX,y:e.clientY})
const distance=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y)
const avg=(a,b)=>({x:(a.x+b.x)/2,y:(a.y+b.y)/2})
const clickRay=new T.Raycaster()
let frameHeight=0,frameWidth=0
function resize(){
 const r=$('modes').getBoundingClientRect(),foot=$('foot').getBoundingClientRect()
 const top=r.bottom+Math.min(16,innerHeight*.022),bottom=foot.top-(portrait()?38:10)
 w=innerWidth;h=innerHeight;midY=(top+bottom)/2
 frameWidth=w*(portrait()?.938:w<950?.82:.85);frameHeight=Math.max(110,bottom-top)
 renderer.setPixelRatio(Math.min(Math.max(1.55,devicePixelRatio),2.3,Math.sqrt(3600000/(w*h))))
 renderer.setSize(w,h,false)
 refresh()
}
function refresh(){if(!raf)raf=requestAnimationFrame(draw)}
function draw(time){
 raf=0
 if(tween){
  let t=clamp((time-tween.time)/tween.ms,0,1),a=t*t*(3-2*t)
  for(let k of ['yaw','tilt','zoom'])state[k]=tween.from[k]*(1-a)+tween.to[k]*a
  state.target.lerpVectors(tween.from.target,tween.to.target,a)
  if(t>=1)tween=null
  else refresh()
 }
 if(auto){state.yaw+=.00023*Math.min(time-last,50);refresh()}
 last=time
 const {yaw,tilt,zoom,target}=state
 right.set(Math.cos(yaw),Math.sin(yaw),0)
 up.set(-Math.sin(yaw)*Math.cos(tilt),Math.cos(yaw)*Math.cos(tilt),Math.sin(tilt))
 normal.crossVectors(right,up)
 let base=mode===2?[10.15,9.45]:[12.98,mode===1?11.68:12.33]
 px=Math.min(frameWidth/base[0],frameHeight/base[1])*zoom
 cam.position.copy(target).addScaledVector(normal,35)
 cam.quaternion.setFromRotationMatrix(new T.Matrix4().makeBasis(right,up,normal))
 cam.left=-w/(2*px);cam.right=-cam.left;cam.top=midY/px;cam.bottom=(midY-h)/px
 cam.updateProjectionMatrix()
 for(let {mesh,group} of parts)mesh.visible=!group||group===(mode===0?1:2)
 renderer.render(model,cam)
 if(mark){
  let used=[]
  for(let [el,v] of markers){
   let q=v.clone(); q.z=mode===0?1.62:.74;q.project(cam)
   let x=(q.x+1)*w/2,y=(1-q.y)*h/2
   let hide=x<25||x>w-25||y<midY-frameHeight/2-5||y>midY+frameHeight/2+10||used.some(a=>Math.abs(x-a[0])<(portrait()?52:75)&&Math.abs(y-a[1])<32)
   el.hidden=hide
   if(!hide){el.style.transform='translate('+Math.round(x)+'px,'+Math.round(y)+'px) translate(-50%,-50%)';used.push([x,y])}
  }
 }
}
function focus(to,ms=475){
 spin(false)
 let from={...state,target:state.target.clone()}
 from.yaw=to.yaw+Math.atan2(Math.sin(from.yaw-to.yaw),Math.cos(from.yaw-to.yaw))
 tween={to,from,time:performance.now(),ms:matchMedia('(prefers-reduced-motion:reduce)').matches?1:ms}
 refresh()
}
function spin(on){
 auto=on;$('play').innerHTML=icon(on?'stop':'spin');$('play').setAttribute('aria-pressed',on)
 $('play').title=on?'停止旋转':'自动旋转';$('play').setAttribute('aria-label',$('play').title)
 if(on){tween=null;refresh()}
}
function reset(){
 let tilt=[.496,.60,0][mode],yaw=mode===2?0:.567
 let t=origin.clone();t.z=mode===0?1.09:.47
 focus({yaw,tilt,target:t,zoom:1})
}
function labels(show){
 mark=show;$('pins').hidden=!show;$('tags').setAttribute('aria-pressed',show);refresh()
}
function change(i){
 mode=i
 document.querySelectorAll('[data-mode]').forEach((b,k)=>b.setAttribute('aria-pressed',i===k))
 $('play').hidden=mode===2
 $('tip').textContent=mode===2?'拖动平移 · 双击聚焦 · 点标记看室内':matchMedia('(pointer: coarse)').matches?'单指旋转 · 双指缩放或平移 · 双击聚焦':'拖动旋转 · 滚轮缩放 · 右键平移 · 双击聚焦'
 labels(i===2);reset()
}
function zoomBy(f,x=w/2,y=midY){
 let z=clamp(state.zoom*f,.56,6)
 let m=(1-state.zoom/z)/px
 state.target.addScaledVector(right,(x-w/2)*m).addScaledVector(up,(midY-y)*m)
 state.zoom=z
}
function pan(dx,dy){state.target.addScaledVector(right,-dx/px).addScaledVector(up,dy/px)}
function constrain(){
 state.target.x=clamp(state.target.x,-7.9,2.3);state.target.y=clamp(state.target.y,-3,6.3);state.target.z=clamp(state.target.z,-.12,2.77)
 state.tilt=clamp(state.tilt,.025,1.44)
 if(mode===2)state.tilt=state.yaw=0
 refresh()
}
function double(p){
 if(state.zoom>1.75)return reset()
 clickRay.setFromCamera(new T.Vector2(2*p.x/w-1,1-2*p.y/h),cam)
 const hit=clickRay.intersectObjects(parts.filter(o=>o.mesh.visible&&o.opaque).map(o=>o.mesh),false)[0]
 if(hit)focus({...state,target:hit.point,zoom:2.65},345)
 else reset()
}
function interaction(){
 let tap,lastTap
 canvas.oncontextmenu=e=>e.preventDefault()
 canvas.onpointerdown=e=>{
  if(e.button>2)return
  spin(false);tween=null
  canvas.setPointerCapture(e.pointerId)
  pointers.set(e.pointerId,point(e))
  tap=pointers.size===1&&e.button===0?{...point(e),time:performance.now()}:null
 }
 canvas.onpointermove=e=>{
  if(!pointers.has(e.pointerId))return
  let prev=pointers.get(e.pointerId),p=point(e),before=[...pointers.values()]
  pointers.set(e.pointerId,p)
  if(tap&&distance(p,tap)>7)tap=null
  if(pointers.size===1){
   const dx=p.x-prev.x,dy=p.y-prev.y
   if(e.buttons>1||e.shiftKey||mode===2)pan(dx,dy)
   else {state.yaw-=dx*4.4/Math.min(w,h);state.tilt-=dy*3/Math.min(w,h)}
  }else if(pointers.size===2){
   let after=[...pointers.values()],c=avg(...before),d=avg(...after)
   let dist=distance(...before)
   if(dist>9)zoomBy(distance(...after)/dist,d.x,d.y)
   pan(d.x-c.x,d.y-c.y)
  }
  constrain()
 }
 function release(e){
  if(e.type==='pointerup'&&pointers.size===1&&tap&&performance.now()-tap.time<340){
   if(lastTap&&tap.time-lastTap.time<355&&distance(tap,lastTap)<26){double(tap);lastTap=null}
   else lastTap=tap
  }
  tap=null;pointers.delete(e.pointerId)
 }
 canvas.onpointerup=canvas.onpointercancel=canvas.onlostpointercapture=release
 canvas.onwheel=e=>{
  e.preventDefault();spin(false);tween=null
  zoomBy(Math.exp(-clamp(e.deltaY*(e.deltaMode?18:1)*(e.ctrlKey?.012:.00165),-.52,.52)),e.clientX,e.clientY);constrain()
 }
 for(let [id,f] of [['zoomin',1.3],['zoomout',1/1.3]])$(id).onclick=()=>focus({...state,target:state.target.clone(),zoom:clamp(state.zoom*f,.56,6)},180)
 $('fit').onclick=reset;$('play').onclick=()=>spin(!auto);$('tags').onclick=()=>labels(!mark)
 document.querySelectorAll('[data-mode]').forEach((b,i)=>b.onclick=()=>change(i))
 for(let [name,idx,x,y] of [...rooms,['玄关',0,.74,-.69],['过道',14,-3.84,1.1]]){
  let b=document.createElement('button');b.textContent=name;b.className='tag';b.onclick=()=>show(idx)
  $('pins').append(b);markers.push([b,new V(x,y,.68)])
 }
 document.addEventListener('keydown',e=>{
  if(help.open)return
  if(gallery.open){if(e.key==='ArrowLeft')show(cur-1);if(e.key==='ArrowRight')show(cur+1);return}
  if(e.key==='0'||e.key==='Home')return reset()
  if('123'.includes(e.key))return change(+e.key-1)
  if(e.key==='+'||e.key==='=')$('zoomin').click()
  if(e.key==='-')$('zoomout').click()
  if(e.key.startsWith('Arrow')){
   e.preventDefault();spin(false);tween=null
   let dx=(e.key==='ArrowRight')-(e.key==='ArrowLeft'),dy=(e.key==='ArrowDown')-(e.key==='ArrowUp')
   if(mode===2)pan(-40*dx,-40*dy)
   else {state.yaw+=dx*.12;state.tilt+=dy*.12}
   constrain()
  }
 })
 window.addEventListener('resize',resize)
 canvas.addEventListener('webglcontextrestored',refresh)
}
async function init(surfaceTask){
 images()
 try{
  maps=await Promise.all([0,1,2].map(async i=>{
   const image=new Image();image.src=store['b'+i+'.webp'];await image.decode()
   const t=new T.Texture(image);t.flipY=false;t.generateMipmaps=false;t.minFilter=T.LinearFilter;t.needsUpdate=true
   return t
  }))
  surfaces=await surfaceTask
  if(!surfaces)surfaces=await surfaceArray(source('surfaces.webp'))
  renderer=new T.WebGLRenderer({canvas,alpha:true,antialias:true,powerPreference:'low-power'})
  decode('full.geo');decode('cut.geo')
  ground();interaction();viewer=true
 }catch(e){console.error(e)}
 $('stage').hidden=false
 if(viewer){change(0);tween=null;state.target.z=1.09;resize();draw(performance.now())}
 else{
  for(let el of [canvas,document.querySelector('#stage>.lighting'),$('tags'),$('modes'),$('note'),document.querySelector('aside')])el.hidden=true
  $('fallback').hidden=false;$('fallback').querySelector('img').src=store['overview.webp']
 }
 $('splash').hidden=true
}

async function boot(){
 const packed=$('bundle')
 let bytes,surfaceTask
 if(packed){
  let raw=atob(packed.textContent.trim());bytes=new Uint8Array(raw.length)
  for(let i=0;i<raw.length;i++)bytes[i]=raw.charCodeAt(i)
  packed.remove()
 }else{
  surfaceTask=surfaceArray(source('surfaces.webp')).catch(()=>null)
  let res=await fetch(source('space.bin'))
  if(!res.ok)throw Error('model '+res.status)
  bytes=new Uint8Array(await res.arrayBuffer())
 }
 const length=new DataView(bytes.buffer).getUint32(0,true)
 const manifest=JSON.parse(new TextDecoder().decode(bytes.subarray(4,4+length)))
 let at=length+4
 for(let [name,n] of manifest){
  const data=bytes.subarray(at,at+n)
  store[name]=name.endsWith('.webp')?URL.createObjectURL(new Blob([data],{type:'image/webp'})):data
  at+=n
 }
 if(bytes.length!==at)throw Error('incomplete')
 bytes=null
 $('status').textContent='正在加载家具与光影'
 await init(surfaceTask)
}
boot().catch(e=>{console.error(e);$('status').textContent='加载未完成，请点这里重试';$('status').onclick=()=>location.reload()})

