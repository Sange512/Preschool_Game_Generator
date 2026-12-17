import * as T from './vendor/three.module.js';
import {WASHABLE_WRIST_Y} from './wash-progress.js';

export const WRIST_RIG=Object.freeze({baseY:-1.15,twistStartY:-1.10,blendStartY:WASHABLE_WRIST_Y,palmY:-.36,restPalmY:-.36,sideX:1.25});
const up=new T.Vector3(0,1,0),xAxis=new T.Vector3(1,0,0),yAxis=new T.Vector3(0,1,0);
function bendWeight(t){t=T.MathUtils.clamp(t,0,1);const a=.15;if(t<a)return t*t/(2*a*(1-a));if(t>1-a)return 1-(1-t)*(1-t)/(2*a*(1-a));return (t-a/2)/(1-a);}
function smooth(t){t=T.MathUtils.clamp(t,0,1);return t*t*(3-2*t);}
export function pivotPoint(hand){return new T.Vector3(hand.group.scale.x<0?-WRIST_RIG.sideX:WRIST_RIG.sideX,WRIST_RIG.restPalmY+WRIST_RIG.blendStartY,0);}
export function basePoint(hand){return new T.Vector3(hand.group.scale.x<0?-WRIST_RIG.sideX:WRIST_RIG.sideX,WRIST_RIG.restPalmY+WRIST_RIG.baseY,0);}

export function buildWristPose(side,tilt,angle,maxDepth){
 const start=new T.Vector3(side*WRIST_RIG.sideX,WRIST_RIG.restPalmY+WRIST_RIG.blendStartY,0),restLength=WRIST_RIG.palmY-WRIST_RIG.blendStartY;
 // Keep the inner radius positive; a tight bend otherwise inverts the skin.
 const length=Math.max(restLength,Math.abs(tilt)*maxDepth*1.30/.85);
 const yaw=new T.Quaternion().setFromAxisAngle(yAxis,angle),rotation=yaw.clone().multiply(new T.Quaternion().setFromAxisAngle(xAxis,tilt)),curve=[start.clone()],steps=160;
 let previous=up.clone().applyQuaternion(yaw);
 for(let i=1;i<=steps;i++){const direction=up.clone().applyAxisAngle(xAxis,tilt*bendWeight(i/steps)).applyQuaternion(yaw);curve.push(curve[i-1].clone().addScaledVector(previous,length/(2*steps)).addScaledVector(direction,length/(2*steps)));previous=direction;}
 return {side,tilt,angle,length,maxDepth,yaw,rotation,curve,steps};
}
export function wristWorldPosition(point,pose){
 const {x,y,z}=point;
 if(y<=WRIST_RIG.blendStartY){const w=smooth((y-WRIST_RIG.twistStartY)/(WRIST_RIG.blendStartY-WRIST_RIG.twistStartY));return new T.Vector3(x,0,z).applyAxisAngle(yAxis,pose.angle*w).add(new T.Vector3(pose.side*WRIST_RIG.sideX,WRIST_RIG.restPalmY+y,0));}
 if(y>=WRIST_RIG.palmY)return new T.Vector3(x,y-WRIST_RIG.palmY,z).applyQuaternion(pose.rotation).add(pose.curve[pose.steps]);
 const t=(y-WRIST_RIG.blendStartY)/(WRIST_RIG.palmY-WRIST_RIG.blendStartY),f=t*pose.steps,i=Math.min(pose.steps-1,Math.floor(f)),center=pose.curve[i].clone().lerp(pose.curve[i+1],f-i);
 return new T.Vector3(x,0,z).applyAxisAngle(xAxis,pose.tilt*bendWeight(t)).applyQuaternion(pose.yaw).add(center);
}

export function poseWrist(hand,tilt,angle){
 const geometry=hand.mesh.geometry,position=geometry.attributes.position;
 if(!hand.wristBinding){const bind=position.array.slice(),indices=[];let maxDepth=0;for(let i=0;i<position.count;i++){const y=bind[i*3+1];if(y<WRIST_RIG.palmY)indices.push(i);if(y>=WRIST_RIG.blendStartY&&y<=WRIST_RIG.palmY)maxDepth=Math.max(maxDepth,Math.abs(bind[i*3+2]));}hand.wristBinding={bind,indices,maxDepth};}
 const {bind,indices,maxDepth}=hand.wristBinding,mirror=hand.group.scale.x,pose=buildWristPose(mirror<0?-1:1,tilt,angle,maxDepth),inverse=pose.rotation.clone().invert();hand.wristBinding.pose=pose;
 hand.group.quaternion.copy(pose.rotation);hand.group.position.copy(pose.curve[pose.steps]).sub(new T.Vector3(0,WRIST_RIG.palmY,0).applyQuaternion(pose.rotation));
 const original=new T.Vector3();
 for(const i of indices){original.set(bind[i*3]*mirror,bind[i*3+1],bind[i*3+2]);const world=wristWorldPosition(original,pose).sub(hand.group.position).applyQuaternion(inverse);position.setXYZ(i,world.x/mirror,world.y,world.z);}
 position.needsUpdate=true;geometry.computeVertexNormals();geometry.computeBoundingBox();geometry.computeBoundingSphere();
 for(const name of ['position','normal']){hand.film.geometry.attributes[name].array.set(geometry.attributes[name].array);hand.film.geometry.attributes[name].needsUpdate=true;}hand.film.geometry.boundingSphere=geometry.boundingSphere.clone();
 if(hand.links){const a=new T.Vector3(),b=new T.Vector3();for(const i of indices){a.fromBufferAttribute(position,i);for(const [j] of hand.links[i]){const length=a.distanceTo(b.fromBufferAttribute(position,j));hand.links[i].set(j,length);hand.links[j].set(i,length);}}}
}

export function inspectWrist(hand){
 const binding=hand.wristBinding,position=hand.mesh.geometry.attributes.position,samples=[];
 if(binding)for(const i of binding.indices){if(binding.bind[i*3+1]<=WRIST_RIG.twistStartY){samples.push(hand.mesh.localToWorld(new T.Vector3().fromBufferAttribute(position,i)).toArray());if(samples.length===8)break;}}
 return {pivot:pivotPoint(hand).toArray(),base:basePoint(hand).toArray(),fixedBaseSamples:samples,restPalmY:WRIST_RIG.restPalmY,pivotLocalY:WRIST_RIG.blendStartY,bendLength:binding?.pose?.length};
}
