import * as T from './vendor/three.module.min.js';
// Original game-art geometry. No model downloads, no real-world weapon specifications.
let highDetail=true;
export function setModelDetail(v){highDetail=!!v}
export function sculpt(rings,steps=18){
 if(highDetail){
  // Catmull-Rom cross sections with bounded radii: curved fabric, gloves and helmets.
  const src=rings.map(a=>[a[0],a[1],a[2],a[3]||0]),dense=[];
  const cat=(a,b,c,d,t)=>.5*((2*b)+(-a+c)*t+(2*a-5*b+4*c-d)*t*t+(-a+3*b-3*c+d)*t*t*t);
  for(let i=0;i<src.length-1;i++){const a=src[Math.max(0,i-1)],b=src[i],c=src[i+1],d=src[Math.min(src.length-1,i+2)];
   for(let j=0;j<3;j++){let t=j/3;dense.push([b[0]+(c[0]-b[0])*t,Math.max(.001,cat(a[1],b[1],c[1],d[1],t)),Math.max(.001,cat(a[2],b[2],c[2],d[2],t)),cat(a[3],b[3],c[3],d[3],t)])}
  }dense.push(src.at(-1));rings=dense;steps=Math.max(32,Math.round(steps*1.6));
 }
 const pos=[],uv=[],idx=[];
 for(let i=0;i<rings.length;i++){const [y,rx,rz,off=0]=rings[i];for(let j=0;j<=steps;j++){let a=j/steps*Math.PI*2;pos.push(Math.cos(a)*rx,y,Math.sin(a)*rz+off);uv.push(j/steps,i/(rings.length-1))}}
 for(let i=0;i<rings.length-1;i++)for(let j=0;j<steps;j++){let a=i*(steps+1)+j,b=a+1,c=a+steps+1,d=c+1; if(rings[1][0]>rings[0][0])idx.push(a,c,b,b,c,d);else idx.push(a,b,c,b,d,c)}
 const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.setIndex(idx);g.computeVertexNormals();return g
}
export function addMesh(parent,g,m,x=0,y=0,z=0){const o=new T.Mesh(g,m);o.position.set(x,y,z);parent.add(o);return o}
export function bevel(parent,m,x,y,z,w,h,d,edge=.016){
 const c=Math.min(w,h)*.15,p=new T.Shape();p.moveTo(-w/2+c,-h/2);p.lineTo(w/2-c,-h/2);p.lineTo(w/2,-h/2+c);p.lineTo(w/2,h/2-c);p.lineTo(w/2-c,h/2);p.lineTo(-w/2+c,h/2);p.lineTo(-w/2,h/2-c);p.lineTo(-w/2,-h/2+c);p.closePath();
 const g=new T.ExtrudeGeometry(p,{depth:d,steps:1,bevelEnabled:true,bevelThickness:edge,bevelSize:edge,bevelSegments:highDetail?4:1});g.translate(0,0,-d/2);return addMesh(parent,g,m,x,y,z)
}
export function armorPlate(parent,m,x,y,z,w,h,d){const o=bevel(parent,m,x,y,z,w,h,d,Math.min(w,h)*.055);return o}
export function createVanguard(parent,m,scale=1){
 const g=new T.Group();g.scale.setScalar(scale);parent.add(g);
 // Cross-section mesh with fullered highlights, tapered tip, and a sculpted grip.
 const vertices=[],colors=[],faces=[];
 const sections=[[.20,.062,.018],[.29,.079,.024],[.67,.064,.020],[1.03,.045,.016],[1.29,.025,.009],[1.42,.001,.001]];
 for(const [y,w,d] of sections){for(const [x,z] of [[-w,0],[-w*.56,-d],[w*.56,-d],[w,0],[w*.56,d],[-w*.56,d]]){vertices.push(x,y,z);colors.push(...(Math.abs(x)>w*.95?[.84,.94,1]:[.38,.55,.67]))}}
 for(let i=0;i<sections.length-1;i++)for(let j=0;j<6;j++){let a=i*6+j,b=i*6+(j+1)%6,c=a+6,d=b+6;faces.push(a,b,c,b,d,c)}
 let geo=new T.BufferGeometry();geo.setAttribute('position',new T.Float32BufferAttribute(vertices,3));geo.setAttribute('color',new T.Float32BufferAttribute(colors,3));geo.setIndex(faces);geo.computeVertexNormals();
 const blade=new T.MeshStandardMaterial({color:0xffffff,metalness:.72,roughness:.22,vertexColors:true,side:T.DoubleSide});blade.userData.baseColor='9ad2e9';addMesh(g,geo,blade);
 const guard=bevel(g,m.metal,0,.17,0,.31,.06,.095,.012);guard.rotation.z=.10;bevel(g,m.accent||m.amber,0,.19,0,.19,.047,.083,.009);
 let grip=addMesh(g,sculpt([[-.29,.027,.026],[-.24,.041,.038],[-.13,.042,.038],[.03,.039,.036],[.14,.029,.03]],12),m.rubber||m.glove);
 for(let i=0;i<7;i++){let band=addMesh(g,new T.TorusGeometry(.040,.006,highDetail?9:5,highDetail?28:14),m.metal,0,-.22+i*.051,0);band.rotation.x=Math.PI/2}
 addMesh(g,new T.SphereGeometry(.062,highDetail?28:14,highDetail?18:10),m.metal,0,-.28,0).scale.set(1,.72,.85);
 return g
}
export function sleeveBetween(parent,a,b,r,cloth,armor,trim){
 const A=new T.Vector3(...a),B=new T.Vector3(...b),delta=B.clone().sub(A),L=delta.length(),grp=new T.Group();grp.position.copy(A);grp.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),delta.clone().normalize());parent.add(grp);
 addMesh(grp,sculpt([[0,.64*r,.63*r],[L*.13,.88*r,.85*r],[L*.25,.92*r,.86*r],[L*.35,r,.91*r],[L*.43,.93*r,.84*r],[L*.52,1.02*r,.96*r],[L*.62,.96*r,.89*r],[L*.71,1.04*r,.97*r],[L*.79,.93*r,.89*r],[L*.87,.96*r,.89*r],[L,.82*r,.78*r]],18),cloth);
 const cuff=addMesh(grp,sculpt([[.012,.73*r,.73*r],[L*.12,.91*r,.91*r],[L*.19,.98*r,.95*r]],14),trim);
 const plate=bevel(grp,armor,0,L*.48,-r*.82,r*1.43,L*.33,r*.35,.014);plate.rotation.x=-.07;
 for(let i=0;i<3;i++)bevel(grp,trim,0,L*(.36+i*.105),-r*.99,r*1.1,.022,.014,.005);
 return grp
}
// Merge rigid objects by material on WebGL (preserving local transforms and UVs).
// Leave articulated joint groups and textured labels separate.
export function mergeRigid(parent,filter=()=>true){
 const groups=new Map();for(const o of parent.children){if(!o.isMesh||!o.geometry?.attributes.position||Array.isArray(o.material)||o.material.transparent||!filter(o))continue;const key=o.material.uuid+':'+!!o.castShadow+':'+!!o.receiveShadow;if(!groups.has(key))groups.set(key,[]);groups.get(key).push(o)}
 for(const arr of groups.values()){if(arr.length<3)continue;let pos=[],norm=[],uv=[],clr=[],hasColor=arr.every(o=>o.geometry.attributes.color);for(const o of arr){o.updateMatrix();let g=o.geometry.index?o.geometry.toNonIndexed():o.geometry.clone();g.applyMatrix4(o.matrix);const a=g.attributes;for(let i=0;i<a.position.count;i++){pos.push(a.position.getX(i),a.position.getY(i),a.position.getZ(i));norm.push(a.normal?.getX(i)||0,a.normal?.getY(i)||0,a.normal?.getZ(i)||0);uv.push(a.uv?.getX(i)||0,a.uv?.getY(i)||0);if(hasColor)clr.push(a.color.getX(i),a.color.getY(i),a.color.getZ(i))}g.dispose()}
 const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setAttribute('normal',new T.Float32BufferAttribute(norm,3));g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));if(hasColor)g.setAttribute('color',new T.Float32BufferAttribute(clr,3));g.computeBoundingSphere();const m=new T.Mesh(g,arr[0].material);m.castShadow=arr[0].castShadow;m.receiveShadow=arr[0].receiveShadow;parent.remove(...arr);parent.add(m)}
}
