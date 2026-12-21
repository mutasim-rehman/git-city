// Local motion about a slip or a channel centreline. Lengths in metres.
export function vessel(phase:number,moored=false){
  return {phase,moored,x:0,z:moored?0:980*Math.sin(phase),speed:0,sway:0,heave:0,
    vy:0,pitch:0,roll:0,yaw:Math.cos(phase)>0?0:Math.PI,turn:0,heading:Math.cos(phase)>0?1:-1};
}
export function floatHull(b:ReturnType<typeof vessel>,time:number,delta:number,wind:number,blocked?:(x:number,z:number)=>boolean){
  const {sin,cos,abs}=Math;
  const dt=Math.min(.05,delta);
  const t=time+b.phase+b.z*.035;
  const wave=(.09+.15*wind)*sin(t*1.43)+.043*cos(t*2.21);
  b.vy+=((wave-b.heave)*13-4.7*b.vy)*dt;
  b.heave+=b.vy*dt;
  b.pitch+=(.026*cos(t*1.43)*(1+wind)-b.pitch)*dt*3;
  b.roll+=(.042*sin(t*.91)*(1+wind)+b.turn*.065-b.roll)*dt*3;
  if(b.moored){
    // Slack line, then fender contact at the finger pier.
    b.sway+=(sin(t*.63)*(.22+.7*wind)-b.x*.9-b.sway*.85)*dt;
    b.x+=b.sway*dt;
    if(abs(b.x)>.48){b.x=Math.sign(b.x)*.48;b.sway*=-.24}
    b.yaw=.019*sin(t*.42);
    return;
  }
  if(b.z*b.heading>1110)b.heading*=-1;
  const target=Math.atan2(-b.x*.085,b.heading);
  const error=Math.atan2(sin(target-b.yaw),cos(target-b.yaw));
  const helm=Math.max(-1,Math.min(1,error*1.6));
  b.turn+=(helm*(.13+.056*b.speed)-b.turn)*dt*2.4;
  b.yaw+=b.turn*dt;
  const thrust=(2.35+.6*sin(b.phase))*(1-.86*abs(helm));
  b.speed+=(thrust-.012*b.speed*abs(b.speed))*dt;
  const x=b.x+sin(b.yaw)*b.speed*dt,z=b.z+cos(b.yaw)*b.speed*dt;
  if(blocked?.(x+sin(b.yaw)*12,z+cos(b.yaw)*12)){
    b.speed=Math.min(0,-b.speed*.09);
    b.heading=cos(b.yaw)>0?-1:1;
    b.yaw+=dt*.55;
  }else{b.x=x;b.z=z}
}
