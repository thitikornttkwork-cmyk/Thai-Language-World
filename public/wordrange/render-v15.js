import * as T from './vendor/three.module.min.js';

// Original real-time graphics pipeline. Use inexpensive bounded effects rather than
// expensive full-screen volumetric fog or a separate render for every shiny surface.
const vertexWorld=`
varying vec3 worldPosition;
void main(){vec4 p=modelMatrix*vec4(position,1.0);worldPosition=p.xyz;gl_Position=projectionMatrix*viewMatrix*p;}
`;
const volumeFragment=`
varying vec3 worldPosition;
uniform vec3 center,extent;
uniform float age, strength, mode, seed, detail;
float hash(vec3 p){p=fract(p*.3183099+vec3(.11,.27,.43));p*=17.0;return fract(p.x*p.y*p.z*(p.x+p.y+p.z));}
float noise3(vec3 p){vec3 i=floor(p),f=fract(p);f=f*f*(3.0-2.0*f);
return mix(mix(mix(hash(i),hash(i+vec3(1,0,0)),f.x),mix(hash(i+vec3(0,1,0)),hash(i+vec3(1,1,0)),f.x),f.y),mix(mix(hash(i+vec3(0,0,1)),hash(i+vec3(1,0,1)),f.x),mix(hash(i+vec3(0,1,1)),hash(i+vec3(1,1,1)),f.x),f.y),f.z);}
void main(){
 vec3 d=normalize(worldPosition-cameraPosition)/extent;
 vec3 o=(cameraPosition-center)/extent;
 float a=dot(d,d),b=dot(o,d),c=dot(o,o)-1.0,h=b*b-a*c;
 if(h<=0.0)discard;
 float lo=max(0.0,(-b-sqrt(h))/a),hi=(-b+sqrt(h))/a;
 if(hi<=lo)discard;
 float N=detail,stepLength=(hi-lo)/N;
 vec3 acc=vec3(0.0);float opacity=0.0;
 float jitter=fract(sin(dot(gl_FragCoord.xy,vec2(12.9898,78.233)))*43758.5453);
 for(int i=0;i<24;i++){
  if(float(i)>=N)break;
  vec3 p=o+d*(lo+(float(i)+jitter)*stepLength);
  float edge=1.0-length(p);
  float n=noise3(p*4.2+vec3(seed, -age*1.8, age*.65))*.68+noise3(p*9.4+vec3(seed*2.0, -age*2.6, 0.0))*.32;
  float dens;vec3 emission;
  if(mode>1.5){
   // Restricted cone of illuminated mist, brightest near its overhead source.
   float r=length(p.xz),width=mix(.85,.15,(p.y+1.0)*.5);
   dens=(1.0-smoothstep(width*.45,width,r))*smoothstep(-1.0,-.8,p.y)*(1.0-smoothstep(.73,1.0,p.y))*(.5+n*.5)*.19;
   emission=vec3(1.13,.93,.65);
  }else if(mode<.5){
   dens=smoothstep(-.04,.36,edge+(n-.48)*.56)*(.46+n*.72)*.86;
   emission=mix(vec3(.20,.25,.28),vec3(.67,.72,.74),clamp(n+.24*p.y,0.0,1.0));
  }else{
   float fire=smoothstep(.12,.82,n+edge*.22-age*.55);
   dens=smoothstep(-.07,.37,edge+(n-.5)*.68)*(.25+n*.9)*1.4;
   vec3 smoke=mix(vec3(.13,.15,.17),vec3(.38,.32,.25),n);
   vec3 ember=mix(vec3(1.9,.17,.025),vec3(5.4,2.2,.37),smoothstep(.25,.92,fire));
   emission=mix(smoke,ember,fire*(1.0-smoothstep(.27,.93,age)));
  }
  float al=1.0-exp(-dens*stepLength*strength);
  acc+=emission*al*(1.0-opacity);
  opacity+=al*(1.0-opacity);
  if(opacity>.97)break;
 }
 if(opacity<.002)discard;
 gl_FragColor=vec4(acc/max(.001,opacity),opacity);
 #include <tonemapping_fragment>
 #include <colorspace_fragment>
}`;
const cube=new T.BoxGeometry(2,2,2);
export function volume(parent,{kind='smoke',x=0,y=1,z=0,rx=1,ry=1,rz=1,mobile=false,seed=1}={}){
 const mat=new T.ShaderMaterial({uniforms:{center:{value:new T.Vector3()},extent:{value:new T.Vector3(rx,ry,rz)},age:{value:0},strength:{value:1},mode:{value:kind==='smoke'?0:kind==='beam'?2:1},seed:{value:seed},detail:{value:mobile?12:20}},vertexShader:vertexWorld,fragmentShader:volumeFragment,side:T.FrontSide,transparent:true,depthWrite:false});
 const m=new T.Mesh(cube,mat);m.position.set(x,y,z);m.scale.set(rx,ry,rz);m.renderOrder=5;parent.add(m);
 const u=mat.uniforms;
 return {mesh:m,update(life,age,camera,{rx=m.scale.x,ry=m.scale.y,rz=m.scale.z}={}){
   m.scale.set(rx,ry,rz);m.getWorldPosition(u.center.value);u.extent.value.set(rx,ry,rz);u.age.value=age;u.strength.value=life;
   const c=camera.getWorldPosition(new T.Vector3()),v=c.sub(u.center.value).divide(u.extent.value);
   const side=Math.max(Math.abs(v.x),Math.abs(v.y),Math.abs(v.z))<1.01?T.BackSide:T.FrontSide;if(mat.side!==side){mat.side=side;mat.needsUpdate=true}
 },dispose(){parent.remove(m);mat.dispose()}}
}
export function addBeams(parent,positions,camera,mobile){
 // This is intentionally subtle and distant, never a full-screen flashlight effect.
 const beams=positions.map(([x,y,z],i)=>volume(parent,{kind:'beam',x,y,z,rx:.85,ry:2.3,rz:.85,seed:i+2,mobile}));
 return (time)=>beams.forEach(b=>b.update(.28,time*.09,camera))
}
function patch(parent,x,z,w,h,material){const m=new T.Mesh(new T.PlaneGeometry(w,h),material);m.rotation.x=-Math.PI/2;m.position.set(x,.095,z);m.renderOrder=1;parent.add(m);return m}
export function createGraphics(renderer,scene,camera,mobile){
 if(renderer.software)return null;
 // Main offscreen color buffer (HDR where supported) and single-pass multi-tap bloom.
 const hdr=renderer.extensions.has('EXT_color_buffer_float'),type=hdr?T.HalfFloatType:T.UnsignedByteType;
 const target=new T.WebGLRenderTarget(1,1,{type,depthBuffer:true,stencilBuffer:false});
 const sz=new T.Vector2(), res=new T.Vector2(1,1);
 const post=new T.Scene(),screenCamera=new T.OrthographicCamera(-1,1,1,-1,0,1);
 const screenMat=new T.ShaderMaterial({uniforms:{image:{value:target.texture},pixel:{value:res},amount:{value:hdr?.26:.15},threshold:{value:hdr?1.12:.74}},
 vertexShader:'varying vec2 vUv;void main(){vUv=uv;gl_Position=vec4(position.xy,0.,1.);}',
 fragmentShader:`varying vec2 vUv;uniform sampler2D image;uniform vec2 pixel;uniform float amount,threshold;
 vec3 hot(vec2 p){vec3 c=texture2D(image,p).rgb;float l=max(max(c.r,c.g),c.b);return c*smoothstep(threshold,threshold+.75,l);}
 void main(){vec3 c=texture2D(image,vUv).rgb,b=vec3(0.);vec2 r=pixel*5.;
 b+=hot(vUv+vec2(r.x,0.))+hot(vUv-vec2(r.x,0.))+hot(vUv+vec2(0.,r.y))+hot(vUv-vec2(0.,r.y));
 r*=2.2;b+=(hot(vUv+r)+hot(vUv-r)+hot(vUv+vec2(r.x,-r.y))+hot(vUv+vec2(-r.x,r.y)))*.57;
 c+=b*amount/6.28;
 gl_FragColor=vec4(c,1.);
 #include <tonemapping_fragment>
 #include <colorspace_fragment>
 }`,depthTest:false,depthWrite:false});
 post.add(new T.Mesh(new T.PlaneGeometry(2,2),screenMat));
 // One shared mirrored-camera render. Irregular rough wet patches sample it in world space.
 const reflection=new T.WebGLRenderTarget(mobile?320:512,mobile?192:320,{depthBuffer:true,type:T.UnsignedByteType});
 const mirror=new T.PerspectiveCamera(),project=new T.Matrix4(),floor=new T.Group();scene.add(floor);
 const mat=new T.ShaderMaterial({uniforms:{refl:{value:reflection.texture},reflectMatrix:{value:project},tint:{value:new T.Color(0x667175)},time:{value:0}},
 vertexShader:`varying vec2 vUv;varying vec4 mirrorCoord;varying vec3 world;uniform mat4 reflectMatrix;void main(){vUv=uv;vec4 p=modelMatrix*vec4(position,1.);world=p.xyz;mirrorCoord=reflectMatrix*p;gl_Position=projectionMatrix*viewMatrix*p;}`,
 fragmentShader:`varying vec2 vUv;varying vec3 world;varying vec4 mirrorCoord;uniform sampler2D refl;uniform vec3 tint;uniform float time;
 void main(){vec2 q=vUv*2.-1.;float irregular=length(q)+sin(q.x*17.+q.y*9.)*.055+cos(q.y*21.)*.045;
 float a=1.-smoothstep(.64,.99,irregular);if(a<.01)discard;vec2 uv=mirrorCoord.xy/mirrorCoord.w*.5+.5;
 if(uv.x<0.||uv.x>1.||uv.y<0.||uv.y>1.)discard;
 vec2 rip=vec2(sin(world.z*22.+time*.32),cos(world.x*19.))*.0017;
 vec3 col=texture2D(refl,uv+rip).rgb*.48;
 col+=(texture2D(refl,uv+vec2(.003,0.)+rip).rgb+texture2D(refl,uv-vec2(.003,0.)+rip).rgb)*.26;
 float grazing=pow(1.-abs(normalize(cameraPosition-world).y),3.);
 gl_FragColor=vec4(mix(tint*.69,col,.40+.5*grazing),a*(.27+.43*grazing));
 #include <tonemapping_fragment>
 #include <colorspace_fragment>
 }`,transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-1});
 const practice=[patch(floor,-4.9,-5.3,2.6,4.8,mat),patch(floor,5.2,-14.8,3.4,4.5,mat),patch(floor,1.6,-20.1,2.8,2.1,mat)];
 const arena=[patch(floor,-6.5,-3.8,2.6,4.0,mat),patch(floor,5.0,-14.5,3.4,3.9,mat),patch(floor,-2.2,-20,2.6,3.8,mat),patch(floor,7.1,1.5,2.8,2.8,mat)];
 const clip=new T.Plane(new T.Vector3(0,1,0),-.105),direction=new T.Vector3(),position=new T.Vector3(),lastPos=new T.Vector3(Infinity,0,0);
 let lastReflect=-Infinity,lastYaw=99,level=2,lastArena=null;
 
 function reflect(now,live){
   if(lastArena!==live){lastArena=live;lastReflect=-Infinity}
   practice.forEach(m=>m.visible=!live);arena.forEach(m=>m.visible=live);
   floor.visible=level>0;if(!floor.visible)return;
   const yaw=camera.rotation.y;
   if(now-lastReflect<(mobile?200:125))return;
   if(now-lastReflect<800&&lastPos.distanceTo(camera.position)<.22&&Math.abs(yaw-lastYaw)<.075)return;
   lastReflect=now;lastPos.copy(camera.position);lastYaw=yaw;
   const y=.095;camera.getWorldPosition(position);camera.getWorldDirection(direction);
   mirror.copy(camera,false);mirror.layers.set(0);mirror.position.set(position.x,2*y-position.y,position.z);
   mirror.up.set(0,-1,0);mirror.lookAt(mirror.position.clone().add(new T.Vector3(direction.x,-direction.y,direction.z)));mirror.updateMatrixWorld();mirror.updateProjectionMatrix();
   project.multiplyMatrices(mirror.projectionMatrix,mirror.matrixWorldInverse);
   const bg=scene.background,clipping=renderer.clippingPlanes,up=renderer.shadowMap.needsUpdate;
   floor.visible=false;scene.background=new T.Color(0xa9b6b7);renderer.clippingPlanes=[clip];renderer.shadowMap.needsUpdate=false;
   renderer.setRenderTarget(reflection);renderer.autoClear=true;renderer.render(scene,mirror);
   renderer.setRenderTarget(null);renderer.clippingPlanes=clipping;renderer.shadowMap.needsUpdate=up;scene.background=bg;floor.visible=true;
 }
 function world(){
   camera.layers.set(0);renderer.autoClear=true;renderer.render(scene,camera);renderer.clearDepth();camera.layers.set(1);renderer.autoClear=false;const bg=scene.background;scene.background=null;renderer.render(scene,camera);scene.background=bg;renderer.autoClear=true;camera.layers.set(0);
 }
 return {render(now,live){
   reflect(now,live);mat.uniforms.time.value=now*.001;
   if(level<2){renderer.setRenderTarget(null);world();return}
   renderer.getDrawingBufferSize(sz);const w=Math.max(1,Math.floor(sz.x)),h=Math.max(1,Math.floor(sz.y));if(target.width!==w||target.height!==h){target.setSize(w,h);res.set(1/w,1/h)}
   renderer.setRenderTarget(target);world();renderer.setRenderTarget(null);renderer.render(post,screenCamera);
 },adapt(fps){if(fps<23)level=0;else if(fps<32&&level===2)level=1;},get level(){return level}}
}
