import assert from 'node:assert/strict';
import fs from 'node:fs';
import {gunzipSync} from 'node:zlib';
import * as T from '../dist/vendor/three.module.min.js';
import {GLTFLoader} from '../dist/vendor/GLTFLoader.js';
import {swordPose,viewFit,poseViewBlade,solveArm,gripFromHand} from '../dist/poses-v17.js';
const load=async n=>{const buf=gunzipSync(fs.readFileSync('dist/assets/v16/'+n+'.glb.gz'));return (await new GLTFLoader().parseAsync(buf.buffer.slice(buf.byteOffset,buf.byteOffset+buf.byteLength),'')).scene};
const root=await load('blade-v17'),get=n=>root.getObjectByName(n);
const rig={root,blade:get('BladeRig'),support:get('Support'),rightForearm:get('RightForearm'),leftForearm:get('LeftForearm'),rightWrist:get('RightWrist'),leftWrist:get('LeftWrist')};
assert.ok(Object.values(rig).every(Boolean),'Blade must include separate forearms and wrist nodes');
const bladeProp=get('BladeProp');assert.ok(bladeProp);assert.ok(!bladeProp.getObjectByName('SwordGrip'));assert.ok(!bladeProp.getObjectByName('RightForearm'));
const view=new T.Group(),cam=new T.PerspectiveCamera(80,.55,.1,100);view.add(root);cam.add(view);
for(const [w,h] of [[320,640],[390,844],[430,932],[768,1024],[844,390],[1920,1080]]){
 cam.aspect=w/h;cam.fov=cam.aspect<.85?80:68;cam.updateProjectionMatrix();const fit=viewFit(cam.aspect,cam.fov,true);
 view.position.set(fit.x,fit.y,fit.z);view.scale.setScalar(fit.scale);
 poseViewBlade(rig,fit,swordPose({clock:0}),{});cam.updateMatrixWorld(true);
 const grip=rig.blade.getWorldPosition(new T.Vector3()).project(cam),tip=get('Muzzle').getWorldPosition(new T.Vector3()).project(cam);
 assert.ok(grip.x<.85&&grip.x>-.85&&grip.y>-.8&&grip.y<-.1,'grip framed '+w+' '+grip.toArray());
 assert.ok(Math.abs(tip.x)<.93&&Math.abs(tip.y)<.93,'tip framed '+w+' '+tip.toArray());
 const cuff=rig.rightForearm.getWorldPosition(new T.Vector3()),wrist=rig.rightWrist.getWorldPosition(new T.Vector3());
 assert.ok(cuff.distanceTo(wrist)<1e-5,'cuff connected');
 for(let variant=0;variant<3;variant++)for(let j=0;j<=12;j++){
  const p=swordPose({slash:1-j/12,variant,move:.7,phase:j*.3});
  poseViewBlade(rig,fit,p,{move:.7,phase:j*.3});cam.updateMatrixWorld(true);
  assert.ok(rig.rightForearm.getWorldPosition(new T.Vector3()).distanceTo(rig.rightWrist.getWorldPosition(new T.Vector3()))<1e-5,'cuff during slash');
  assert.ok([...rig.blade.position,...rig.blade.quaternion].every(Number.isFinite));
 }
 console.log('PASS framing and anchored cuffs:',w+'x'+h, 'tip',tip.toArray().map(n=>n.toFixed(2)).join(','));
}
for(const n of ['atlas','lyra','atlas-lod','lyra-lod']){
 const actor=await load(n),bones={};actor.traverse(o=>{if(o.isBone)bones[o.name]={node:o,rest:o.quaternion.clone()}});actor.updateMatrixWorld(true);
 for(const k of ['R','L']){const hand=bones['hand_'+k].node,fore=bones['fore_'+k].node,upper=bones['upper_'+k].node;
  const target=hand.getWorldPosition(new T.Vector3()).add(new T.Vector3(k==='R'?.02:-.02,.035,.03)),restQ=hand.getWorldQuaternion(new T.Quaternion()),len1=upper.getWorldPosition(new T.Vector3()).distanceTo(fore.getWorldPosition(new T.Vector3())),len2=fore.getWorldPosition(new T.Vector3()).distanceTo(hand.getWorldPosition(new T.Vector3()));
  solveArm(bones,k,target,restQ,new T.Vector3(k==='R'?.4:-.4,1.03,.02));actor.updateMatrixWorld(true);
  assert.ok(hand.getWorldPosition(new T.Vector3()).distanceTo(target)<.015,'IK wrist reaches target '+n);
  assert.ok(Math.abs(upper.getWorldPosition(new T.Vector3()).distanceTo(fore.getWorldPosition(new T.Vector3()))-len1)<.001);
  assert.ok(Math.abs(fore.getWorldPosition(new T.Vector3()).distanceTo(hand.getWorldPosition(new T.Vector3()))-len2)<.001);
 }
 console.log('PASS actual skeleton IK:',n)
}
