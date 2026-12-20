import * as T from 'three'

// RGB material endpoints, tile layer and physical scale, roughness, relief and finish class.
export function palette(rows){
 const t=new T.DataTexture(Uint8Array.from(rows.flat()),3,rows.length)
 t.needsUpdate=true
 return t
}
export async function surfaceArray(url){
 const bitmap=new Image()
 bitmap.src=url
 await bitmap.decode()
 const w=bitmap.width, depth=bitmap.height/w
 if(!Number.isInteger(depth)||depth!==11)throw Error('unexpected surface atlas')
 // One square canvas also works on phones with a limited maximum canvas height.
 const canvas=document.createElement('canvas');canvas.width=canvas.height=w
 const g=canvas.getContext('2d',{willReadFrequently:true})
 const layers=new Uint8Array(w*w*depth*4)
 for(let i=0;i<depth;i++){
  g.drawImage(bitmap,0,i*w,w,w,0,0,w,w)
  layers.set(g.getImageData(0,0,w,w).data,i*w*w*4)
 }
 canvas.width=canvas.height=1
 const t=new T.DataArrayTexture(layers,w,w,depth)
 t.generateMipmaps=true;t.minFilter=T.LinearMipmapLinearFilter;t.magFilter=T.LinearFilter
 t.wrapS=t.wrapT=T.RepeatWrapping;t.anisotropy=4;t.needsUpdate=true
 return t
}

export const vert=`
attribute vec4 tint;
attribute vec3 occ;
uniform sampler2D paletteMap;
varying vec2 vMap;
varying vec3 P,N,irradiance;
flat out vec2 offsetUV;
flat out vec4 lowTone,highTone,finishInfo;
void main(){
 P=position;N=normal;vMap=uv;irradiance=occ;
 int row=int(tint.r+0.5);
 lowTone=texelFetch(paletteMap,ivec2(0,row),0);
 highTone=texelFetch(paletteMap,ivec2(1,row),0);
 finishInfo=texelFetch(paletteMap,ivec2(2,row),0);
 offsetUV=tint.gb/255.;
 gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
}`

export const frag=`
varying vec2 vMap;
varying vec3 P,N,irradiance;
flat in vec2 offsetUV;
flat in vec4 lowTone,highTone,finishInfo;
uniform highp sampler2DArray surfaces;
uniform sampler2D occlusionMap,sunMap,lampMap;
uniform vec2 dim;
uniform vec3 eyeDir;
uniform float opacity,evening;
float sq(float a){return a*a;}
float pool(vec2 center,vec2 scale){
 vec2 d=(P.xy-center)*scale;return exp(-dot(d,d));
}
vec3 shoulder(vec3 c){
 vec3 over=max(c-.87,vec3(0.));
 return min(c,vec3(.87))+.13*over/(.13+over);
}
void main(){
 vec3 n=normalize(N);
 vec2 st=vMap/dim;
 vec3 light=vMap.x>0.?vec3(texture2D(occlusionMap,st).r,texture2D(sunMap,st).r,texture2D(lampMap,st).r):irradiance;
 float ao=light.r;
 float layer=floor(lowTone.a*255.+.5)-1.;
 int kind=int(finishInfo.a*255.+.5);
 // Box projection in metres, with independent origins for individual floorboards.
 vec3 coord=P*80./(255.*highTone.a);
 vec3 axis=abs(n);
 vec2 q=(axis.z>.58)?coord.xy:(axis.x>axis.y?coord.yz:coord.xz);
 if(kind==1)q=q.yx;
 q.y=-q.y;
 vec2 dx=dFdx(q),dy=dFdy(q);
 vec3 texel=vec3(.5);
 if(layer>=0.)texel=textureGrad(surfaces,vec3(q+offsetUV,layer),dx,dy).rgb;
 float grain=dot(texel,vec3(.299,.587,.114));
 float rough=clamp(finishInfo.x+5.26*(texel.b-grain)*finishInfo.y,.06,.95);
 float height=(texel.r-grain)*finishInfo.z;
 vec3 base=mix(lowTone.rgb,highTone.rgb,clamp(.5+(grain-.5)*1.19,0.,1.));
 // Height gradients in the local tangent plane, fading smoothly at distance.
 vec3 dpdx=dFdx(P),dpdy=dFdy(P);
 vec3 tx=cross(dpdy,n),ty=cross(n,dpdx);
 float det=dot(dpdx,tx);
 vec3 slope=dFdx(height)*tx+dFdy(height)*ty;
 float detail=1.-smoothstep(.005,.035,max(length(dpdx),length(dpdy)));
 n=normalize(n-.0032*detail*sign(det)*slope/max(1e-8,abs(det)));
 vec3 v=eyeDir;
 vec3 refl=reflect(-v,n);
 float edge=pow(1.-clamp(abs(dot(v,n)),0.,1.),4.);
 float sky=clamp(pool(vec2(.19,5.43),vec2(.51,.40))+
   pool(vec2(-5.8,5.17),vec2(.75,.56))+pool(vec2(-2.8,4.67),vec2(.79,.53))+
   pool(vec2(-6.17,-2.19),vec2(.68,.67))+pool(vec2(-1.88,-2.95),vec2(.86,.56)),0.,1.);
 float ambient=.155+.845*pow(ao,1.27);
 float key=dot(n,normalize(vec3(-.62,-.40,1.)));
 float sun=light.g;
 vec3 day=vec3(1.022,1.001,.982)*ambient*(.924+.127*key+.041*n.z)
          +vec3(.095,.128,.178)*sky*ambient
          +vec3(.427,.356,.269)*sun+vec3(.053,.044,.034)*light.b;
 vec3 warm=vec3(.70,.647,.604)*(.99+.16*key)*ambient
          +vec3(.653,.501,.344)*light.b+vec3(.032,.064,.124)*sky*ambient;
 vec3 lighting=mix(day,warm,evening);
 vec3 color=base*lighting+vec3(.026,.023,.021)*ambient;
 // Soft reflection lobes, strongest on polished stone, glazing and metal.
 float gloss=sq(1.-rough);
 float shine=pow(max(0.,dot(refl,normalize(vec3(.46,1.,.60)))),mix(55.,3.,rough));
 float band=smoothstep(.34,.89,abs(refl.y))*(.18+.82*sky);
 vec3 reflection=vec3(.89,.95,1.)*(.19*band+.30*shine*(.18+sun)+.28*edge)*mix(1.,.29,evening)
   +vec3(1.,.84,.62)*(.13+.40*evening)*light.b*pow(max(0.,refl.z),5.);
 // The sliding door reflected on polished living-room tiles.
 if(layer==4. && P.x> -1.53 && P.y>1.30 && P.y<4.88 && n.z>.98 && refl.y>.02){
  vec2 xz=P.xz+refl.xz*(4.91-P.y)/refl.y;
  float blur=.05+.18*rough+.05*(4.91-P.y);
  float pane=1.-smoothstep(1.46-blur,1.46+blur,abs(xz.x-.24));
  pane*=1.-smoothstep(1.16-blur,1.16+blur,abs(xz.y-1.24));
  pane*=smoothstep(.0,blur*1.1,abs(xz.x-.24));
  color=mix(color,vec3(.96,.986,1.),pane*gloss*(.31+.32*edge)*(1.-evening));
 }
 if(kind==3)color+=base*(.08+.36*abs(refl.z))*(.35+gloss);
 if(kind==4)color=vec3(1.25,1.095,.81);
 if(kind==2)color+=vec3(.09,.083,.079)*ambient*edge;
 color+=gloss*reflection*(.47+.53*ao);
 if(opacity<1.)color=mix(base,vec3(.68,.78,.86),.21)*mix(1.,.58,evening)+reflection;
 gl_FragColor=vec4(shoulder(color),opacity);
}`
