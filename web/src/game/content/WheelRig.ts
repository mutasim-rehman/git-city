import * as T from "three";
import type {WheelSpan} from "./autoGeometry";
import type {Ride} from "../physics/Ride";
import type {Crush} from "../physics/Impact";

// Four rigid wheel bones and one fixed chassis retain the coach's material
// batches and shadow pass. Only the locally driven LOD gets skin attributes.
export function wheelRig(body:T.BufferGeometry,materials:T.Material[]){
  const spans=body.userData.wheels as WheelSpan[]|undefined;
  if(!spans?.length)return;
  const root=new T.Bone(),bones=[root];
  const count=body.getAttribute("position").count;
  const index=new Uint8Array(count*4),weights=new Uint8Array(count*4);
  const pivots=Array.from({length:4},(_,i)=>spans.find(s=>s.pivot.index===i)?.pivot);
  if(!pivots.every(p=>!!p))return;
  for(const pivot of pivots){
    const bone=new T.Bone();
    bone.position.set(pivot.x,pivot.y,pivot.z);
    root.add(bone);bones.push(bone);
  }
  for(let i=0;i<count;i++)weights[4*i]=255;
  for(const {pivot,offset,count} of spans)
    for(let j=offset;j<offset+count;j++)index[j*4]=pivot.index+1;
  body.setAttribute("skinIndex",new T.Uint8BufferAttribute(index,4));
  body.setAttribute("skinWeight",new T.Uint8BufferAttribute(weights,4,true));
  const mesh=new T.SkinnedMesh(body,materials);
  mesh.add(root);
  mesh.bind(new T.Skeleton(bones));
  mesh.castShadow=mesh.receiveShadow=true;
  mesh.frustumCulled=false;
  return {mesh,update(ride:Ride,wear?:Crush){
    for(const p of pivots){
      const wheel=ride.wheels[p.index],bone=bones[p.index+1];
      const bend=(wear?.[p.index]??0)*.0019;
      bone.position.y=p.y+wheel.travel;
      bone.rotation.set(wheel.angle/p.y,p.index<2?ride.steer:0,Math.sign(p.x)*bend,"YZX");
    }
  }};
}
