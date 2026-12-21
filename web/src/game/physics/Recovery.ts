import {box,contact} from "./Footprints";
import {ground,type Space} from "../airspace";
import {surface} from "../../lib/city/relief";
type Pose={x:number;z:number;yaw:number};
export function recall(space:Space,last:Pose,w:number,d:number,h:number,onRoad:(x:number,z:number)=>unknown){
  const c=Math.cos(last.yaw),s=Math.sin(last.yaw);
  for(const distance of [0,12,-12,25,-25,40,-40]){
    for(const side of [0,5,-5]){
      const x=last.x+c*side+s*distance,z=last.z-s*side+c*distance;
      if(!onRoad(x,z))continue;
      const y=ground(x,z);
      if(y<surface(x,z)+.2 || Math.abs(ground(x+d*s,z+d*c)-ground(x-d*s,z-d*c))>d*.7)continue;
      const car=box("player","recall",x,z,w+.28,d+.48,h,y,last.yaw);
      if([...space.physical.at(x,z)??[]].some(b=>contact(car,b)))continue;
      if(space.motion.props.some(p=>!p.broken&&contact(car,p.body)))continue;
      if(space.driver.vehicles.some(v=>contact(car,v.body)))continue;
      if(space.traffic.some(p=>Math.hypot(p.x-x,p.z-z)<d+6))continue;
      if(space.pedestrians.some(p=>Math.hypot(p.x-x,p.z-z)<d))continue;
      return {x,z,y,yaw:last.yaw};
    }
  }
}
