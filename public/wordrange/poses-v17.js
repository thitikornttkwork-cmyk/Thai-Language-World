import * as T from './vendor/three.module.min.js';
// Presentation-only choreography: no changes to hit tests, timing or damage.
export const SWING_DURATION=.42, PARRY_DURATION=.70;
const V=(x,y,z)=>new T.Vector3(x,y,z), E=(a)=>new T.Quaternion().setFromEuler(new T.Euler(...a,'XYZ'));
const clamp=(v,a=0,b=1)=>Math.max(a,Math.min(b,v)),smooth=t=>{t=clamp(t);return t*t*(3-2*t)};
const zero=V(0,0,0), forward=V(0,0,1);
const ready=[0,0,0,-.24,.13,.25];
// Each motion moves the actual grip, not the entire arm around the viewmodel origin.
const swings=[
 [[0,ready],[.22,[.10,.035,.07,-.38,.55,-.72]],[.58,[-.39,.075,-.20,.10,-.56,1.27]],[1,ready]],
 [[0,ready],[.23,[-.16,-.055,.04,.22,-.35,1.10]],[.57,[.16,.045,-.18,-.35,.42,-.61]],[1,ready]],
 [[0,ready],[.23,[.025,.20,.10,-.78,.1,.42]],[.58,[-.09,-.14,-.23,.82,-.12,.28]],[1,ready]]
];
const parry=[[0,ready],[.15,[-.19,.18,-.075,-.28,.24,1.17]],[.38,[-.13,.12,-.06,-.12,-.10,1.0]],[1,ready]];
function curve(frames,t){
 t=clamp(t);let i=1;while(i<frames.length-1&&t>frames[i][0])i++;
 const [a,p]=frames[i-1],[b,q]=frames[i],k=smooth((t-a)/(b-a));
 return {offset:V(p[0],p[1],p[2]).lerp(V(q[0],q[1],q[2]),k),quaternion:E(p.slice(3)).slerp(E(q.slice(3)),k)};
}
export function swordPose({slash=0,parry:guard=0,variant=0,phase=0,move=0,clock=0}={}){
 const active=slash>0?curve(swings[((variant%3)+3)%3],1-clamp(slash)):guard>0?curve(parry,1-clamp(guard)):curve([[0,ready],[1,ready]],0);
 active.offset.x+=Math.sin(phase)*move*.032;active.offset.y+=Math.sin(clock*2)*.009+Math.cos(phase*2)*move*.025;
 active.quaternion.multiply(E([Math.sin(clock*1.5)*.012,Math.cos(phase)*move*.018,Math.sin(phase)*move*.027]));
 return active;
}
export function viewFit(aspect,fov,blade=false){
 const depth=1.17,halfH=Math.tan(fov*Math.PI/360)*depth,halfW=halfH*Math.max(.30,aspect),narrow=aspect<.85;
 if(blade)return {x:Math.min(.38,halfW*.40),y:-halfH*.39,z:-depth,scale:narrow?.49:.57,halfW,halfH};
 return {x:Math.min(.53,halfW*(narrow?.53:.48)),y:-halfH*(narrow?.47:.53),z:-1.10,scale:narrow?.57:.64,halfW,halfH};
}
function extendArm(arm,start,end){
 const v=end.clone().sub(start),length=v.length();arm.position.copy(start);
 if(length>.001)arm.quaternion.setFromUnitVectors(forward,v.normalize());
 arm.scale.set(1,1,clamp(length/.60,.28,1.8));
}
export function poseViewBlade(rig,fit,pose,{raise=0,move=0,phase=0}={}){
 const {root,blade,support,rightForearm,leftForearm,rightWrist,leftWrist}=rig;
 if(!blade||!rightForearm||!leftForearm)return;
 blade.position.copy(pose.offset);blade.quaternion.copy(pose.quaternion);
 // Counterbalance arm is independent of the sword. Forearms are anchored at their cuffs.
 support.position.set(-Math.min(1.06,fit.halfW*1.02/fit.scale),-.26-.06*raise,.015);
 support.position.x+=Math.sin(phase)*move*.025-pose.offset.x*.12;
 support.quaternion.copy(E([-.48,-.16,-.13+pose.offset.x*.27]));
 const wristR=root.worldToLocal(rightWrist.getWorldPosition(V(0,0,0)));
 const wristL=root.worldToLocal(leftWrist.getWorldPosition(V(0,0,0)));
 const rAnchor=V(Math.min(.64,fit.halfW*.7/fit.scale),-Math.max(.51,fit.halfH*.67/fit.scale),.54);
 const lAnchor=V(-Math.min(.91,fit.halfW*1.24/fit.scale),-Math.max(.58,fit.halfH*.72/fit.scale),.56);
 extendArm(rightForearm,wristR,rAnchor);extendArm(leftForearm,wristL,lAnchor);
}
// Two-bone IK is purely visual: preserve bone lengths, solve elbow positions, then orient wrists.
function worldOrientation(node,q){const p=node.parent.getWorldQuaternion(new T.Quaternion()).invert();node.quaternion.copy(p.multiply(q));node.updateWorldMatrix(false,true)}
function aimBone(bone,child,point){
 const at=bone.getWorldPosition(V(0,0,0)),old=child.getWorldPosition(V(0,0,0)).sub(at),next=point.clone().sub(at);
 if(old.lengthSq()<1e-8||next.lengthSq()<1e-8)return;
 const q=new T.Quaternion().setFromUnitVectors(old.normalize(),next.normalize()).multiply(bone.getWorldQuaternion(new T.Quaternion()));worldOrientation(bone,q);
}
export function solveArm(bones,side,wristTarget,handQ,pole){
 const u=bones['upper_'+side]?.node,e=bones['fore_'+side]?.node,h=bones['hand_'+side]?.node;
 if(!u||!e||!h)return;
 const a=u.getWorldPosition(V(0,0,0)),b=e.getWorldPosition(V(0,0,0)),c=h.getWorldPosition(V(0,0,0)),L=a.distanceTo(b),R=b.distanceTo(c);
 let dir=wristTarget.clone().sub(a),d=dir.length();if(d<.001)return;dir.normalize();d=clamp(d,Math.abs(L-R)+.006,L+R-.006);
 const middle=(L*L-R*R+d*d)/(2*d),height=Math.sqrt(Math.max(0,L*L-middle*middle));
 let bend=pole.clone().sub(a);bend.addScaledVector(dir,-bend.dot(dir));if(bend.lengthSq()<1e-5)bend=V(0,-1,0).addScaledVector(dir,dir.y);bend.normalize();
 const elbow=a.clone().addScaledVector(dir,middle).addScaledVector(bend,height),wrist=a.clone().addScaledVector(dir,d);
 aimBone(u,e,elbow);aimBone(e,h,wrist);worldOrientation(h,handQ);
 return h;
}
export function gripFromHand(hand,root,restQ,offset=.075){
 const q=hand.getWorldQuaternion(new T.Quaternion()),p=hand.getWorldPosition(V(0,0,0)).add(V(0,offset,0).applyQuaternion(q));
 return {position:root.worldToLocal(p),quaternion:root.getWorldQuaternion(new T.Quaternion()).invert().multiply(q).multiply(restQ.clone().invert())};
}
