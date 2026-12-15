"use client";

import {useLayoutEffect,useMemo,useRef} from "react";
import * as T from "three";
import {useFrame} from "@react-three/fiber";
import type {CityId,PositionedBuilding} from "@/lib/types";
import {design,hash} from "@/lib/district/architecture";
import {Batch as ArchitecturalBatch,type Instance} from "./CommunityMeshes";

const palettes:Record<CityId,string[]> = {
  islamabad:["#d6d8c8","#a1a8ad","#69818b","#697766","#d3b99b","#6b7c96","#b6a398"],
  lahore:["#a35440","#ba774f","#9a6b61","#d4a67b","#804739","#989479","#917f89"],
  karachi:["#d9c6a5","#b1a596","#899da9","#c4b8a8","#a38374","#64828c","#a5ad98"],
};
type Module = {x:number;y:number;z:number;w:number;h:number;d:number;color:string;variant:number};
function exterior(b:PositionedBuilding):Module[]{
  const seed=hash(b.id),style=seed%7;
  const color=palettes[b.city][(seed>>>7)%7];
  const trim=b.city==="lahore"?"#ad784f":b.city==="karachi"?"#ddd0ac":"#d8d6c5";
  const {height:h,width:w,depth:d,x,z}=b;
  const parts:Module[]=[];
  const add=(px:number,bottom:number,pz:number,width:number,height:number,depth:number,finish:string,variant:number)=>{
    if(height>0.04)parts.push({x:x+px,y:bottom+height/2,z:z+pz,w:width,h:height,d:depth,color:finish,variant});
  };
  const occupied=5+(b.workspaces?.at(-1)?.end??1)*3.5;
  const podium=Math.min(h,occupied);
  add(0,0,0,w*.86,podium,d*.84,color,style);
  add(0,3.6,0,w*.96,.55,d*.99,trim,-1);
  const upper=h-podium;
  const distinctive=seed%97===0||seed%37===0;
  if(upper>0&&!distinctive){
    const twin=style===4 && upper>=7;
    const taper=style===1 || style===5;
    const crown=taper?Math.min(upper*.25,5):0;
    add(twin?-w*.21:style===6?w*.09:0,podium,-d*.07,
        twin?w*.38:w*(style===1?.62:.73),upper-crown,d*.67,color,style);
    if(twin){
      add(w*.23,podium,-d*.02,w*.32,upper*.66,d*.58,color,2);
      add(0,podium+upper*.4,-d*.03,w*.19,2,d*.24,trim,3);
    }
    if(taper)add(0,h-crown,-d*.07,w*.47,crown,d*.48,trim,2);
    if(style===6)add(-w*.32,podium,0,w*.19,upper*.46,d*.55,trim,1);
  }
  if(!distinctive)add(0,h-.15,-d*.067,w*(upper>0?.48:.89),.65,d*(upper>0?.49:.87),trim,-1);
  if(style%3!==0){
    add(-w*.12,h+.38,-d*.12,w*.23,1.1,d*.27,style===2?"#485e48":color,-1);
  }
  if(seed%97===0){
    add(0,h,0,w*.19,4,d*.19,trim,3);
    add(0,h+4,0,.28,6,.28,trim,-1);
  }
  return parts;
}

function facadeShader(night:boolean):T.MeshStandardMaterial["onBeforeCompile"]{
  return shader=>{
    shader.vertexShader=`attribute float facadeStyle;
      varying vec3 blockPoint; varying vec3 blockNormal; varying float buildingStyle;
      varying vec2 blockCenter;\n`+shader.vertexShader.replace("#include <begin_vertex>",`#include <begin_vertex>
      blockPoint=position * vec3(instanceMatrix[0][0],instanceMatrix[1][1],instanceMatrix[2][2]);
      blockPoint.y+=instanceMatrix[3].y; blockCenter=instanceMatrix[3].xz;
      blockNormal=normal; buildingStyle=facadeStyle;`);
    shader.fragmentShader=`varying vec3 blockPoint; varying vec3 blockNormal; varying float buildingStyle;
      varying vec2 blockCenter;\n`+shader.fragmentShader.replace("#include <color_fragment>",`#include <color_fragment>
      if(abs(blockNormal.y)<.5 && buildingStyle>=0.){
        float x=abs(blockNormal.z)>.5?blockPoint.x:blockPoint.z;
        float y=blockPoint.y;
        float ground=1.-step(4.5,y);
        float course=fract(y*(buildingStyle<2.?2.2:1.45));
        float bayWidth=buildingStyle==3.?1.82:2.65;
        vec2 cell=vec2(x/bayWidth,(y-5.)/3.5);
        vec2 pane=fract(cell);
        float grain=fract(sin(dot(floor(vec2(x,y)*42.),vec2(12.9898,78.233)))*43758.5453);
        float windowEdge=buildingStyle==3.?.12:.21;
        float arch=max(0.,.72-length(vec2((pane.x-.5)*1.95,(pane.y-.45)*1.43)));
        float top=(buildingStyle==0.||buildingStyle==5.)?.26+arch*.72:.76;
        float aperture=step(windowEdge,pane.x)*step(pane.x,1.-windowEdge)*step(.19,pane.y)*step(pane.y,top);
        float entrance=(1.-step(1.13,abs(x)))*step(.12,y)*step(y,3.15);
        aperture=mix(aperture,entrance,ground);
        diffuseColor.rgb*=.88+grain*.17+.075*step(.13,course);
        float jamb=step(windowEdge-.07,pane.x)*step(pane.x,windowEdge+.02)*step(.18,pane.y)*step(pane.y,top);
        diffuseColor.rgb*=1.-jamb*.57*(1.-ground);
        float lit=fract(sin(dot(floor(cell)+blockCenter*.035,vec2(141.19,67.29)))*43758.);
        vec3 glass=mix(vec3(.031,.071,.094),vec3(.24,.36,.43),.33+.54*pane.y);
        glass=mix(glass,vec3(.62,.43,.24),step(.76,lit)*${night?"1.":"0.22"});
        glass*=1.-.6*step(.479,pane.x)*step(pane.x,.521);
        diffuseColor.rgb=mix(diffuseColor.rgb,glass,aperture);
      }`);
    if(night)shader.fragmentShader=shader.fragmentShader.replace("#include <emissivemap_fragment>",`#include <emissivemap_fragment>
      if(max(diffuseColor.r-diffuseColor.b,0.)>.21 && buildingStyle>=0.) totalEmissiveRadiance+=diffuseColor.rgb*.36;`);
  };
}
function BuildingBatch({blocks,night,street}:{blocks:Module[];night:boolean;street:boolean}){
  const palette=useRef<T.InstancedMesh>(null);
  const geometry=useMemo(()=>{
    const geometry=new T.BoxGeometry();
    geometry.setAttribute("facadeStyle",new T.InstancedBufferAttribute(Float32Array.from(blocks,b=>b.variant),1));
    return geometry;
  },[blocks]);
  useLayoutEffect(()=>{
    const mesh=palette.current!, matrix=new T.Matrix4(), color=new T.Color();
    for(let i=0;i<blocks.length;i++){
      const b=blocks[i];
      matrix.makeScale(b.w,b.h,b.d).setPosition(b.x,b.y,b.z);
      mesh.setMatrixAt(i,matrix);
      mesh.setColorAt(i,color.set(b.color));
    }
    mesh.instanceMatrix.needsUpdate=true;
    if(mesh.instanceColor)mesh.instanceColor.needsUpdate=true;
    mesh.computeBoundingSphere();
  },[blocks]);
  useFrame(({camera})=>{
    const mesh=palette.current;
    const center=mesh?.boundingSphere?.center;
    if(!mesh||!center)return;
    mesh.visible=!street||Math.hypot(camera.position.x-center.x,camera.position.z-center.z)<970;
  });
  return <instancedMesh ref={palette} args={[geometry,undefined,blocks.length]} castShadow receiveShadow>
    <meshStandardMaterial key={String(night)} customProgramCacheKey={()=>"world-facade-"+night}
      onBeforeCompile={facadeShader(night)} roughness={.85}/>
  </instancedMesh>;
}

function streetDetails(b:PositionedBuilding):Module[]{
  const seed=hash(b.id),w=b.width*.86,front=b.depth*.42;
  const stone=b.city==="lahore"?"#ccad85":b.city==="karachi"?"#d1bb91":"#c8c6b5";
  const metal=["#354658","#635b4e","#324c46","#594b56"][seed%4];
  const parts:Module[]=[];
  const add=(x:number,y:number,z:number,width:number,height:number,depth:number,color:string)=>parts.push({x:b.x+x,y,z:b.z+z,w:width,h:height,d:depth,color,variant:-1});
  // Recessed entry, projecting canopy, stone jambs and steps.
  add(0,1.65,front+.025,2.35,3.3,.16,"#142b36");
  for(const x of [-1.45,1.45])add(x,1.9,front+.18,.42,3.8,.48,stone);
  add(0,3.7,front+.8,4.3,.22,1.85,metal);
  for(let i=0;i<3;i++)add(0,.12+i*.16,front+1.3-i*.35,3.4,.24,.6,stone);
  const bays=Math.max(2,Math.floor(w/3.4));
  for(let i=0;i<=bays;i++){
    const x=(i/bays-.5)*w;
    add(x,2,front+.16,.23,4,.42,stone);
  }
  const floors=Math.min(b.floors,9);
  for(let f=1;f<=floors;f++){
    const y=5+(f-1)*3.5;
    if(y>b.height-1)break;
    const balcony=(f+(seed%3))%3===0;
    const span=w*(balcony?.83:.94);
    add(0,y-.05,front+.24,span,.16,balcony?1.7:.58,stone);
    if(balcony){
      add(0,y+1,front+1.02,span,.11,.11,metal);
      for(let j=0;j<=bays*2;j++)add((j/(bays*2)-.5)*span,y+.48,front+1.02,.07,.94,.07,metal);
      for(const x of [-span*.5,span*.5])add(x,y+.48,front+.56,.08,.94,1.02,metal);
    }else if(b.city==="karachi" || (seed+f)%3===0){
      for(let j=0;j<bays;j++)add((j+.5)/bays*w-w/2,y+2.62,front+.34,w/bays*.72,.12,.9,stone);
    }
  }
  for(const x of [-w*.35,w*.35]){
    add(x,.52,front+.68,1.2,1.04,1.05,metal);
    add(x,1.2,front+.68,1.05,.45,.91,"#486b43");
  }
  add(0,b.height+.45,-b.depth*.08,w*.45,.14,b.depth*.38,metal);
  return parts;
}

export default function WorldBuildings({buildings,night,street,detailAt}:{buildings:PositionedBuilding[];night:boolean;street:boolean;detailAt:{x:number;z:number}|null}){
  const landmarks=useMemo(()=>{
    const groups=new Map<string,Instance[]>();
    for(const b of buildings){
      const seed=hash(b.id);
      if(seed%97!==0&&seed%37!==0)continue;
      const bottom=5+(b.workspaces?.at(-1)?.end??1)*3.5;
      if(b.height<=bottom)continue;
      const grammar=design({username:b.id,commits:b.lifetimeCommits,repositories:b.publicRepos,stars:null,language:null,cohort:null});
      const maxY=Math.max(...grammar.parts.map(p=>p.position[1]+p.size[1]/2));
      const sy=(b.height-bottom)/maxY;
      for(const part of grammar.parts){
        const key=part.shape+"/"+part.surface;
        const group=groups.get(key)??[];
        group.push({owner:0,x:b.x,z:b.z,sx:b.width/16,sz:b.depth/16,sy,part:{...part,position:[part.position[0],part.position[1]+bottom/sy,part.position[2]],color:part.surface==="stone"?palettes[b.city][(seed>>>7)%7]:part.color}});
        groups.set(key,group);
      }
    }
    return [...groups];
  },[buildings]);
  const detailX=detailAt?Math.round(detailAt.x/90)*90:null;
  const detailZ=detailAt?Math.round(detailAt.z/90)*90:null;
  const details=useMemo(()=>{
    if(detailX===null||detailZ===null)return [];
    return buildings.filter(b=>Math.hypot(b.x-detailX,b.z-detailZ)<230)
      .sort((a,b)=>Math.hypot(a.x-detailX,a.z-detailZ)-Math.hypot(b.x-detailX,b.z-detailZ))
      .slice(0,100).flatMap(streetDetails);
  },[buildings,detailX,detailZ]);
  const chunks=useMemo(()=>{
    const groups=new Map<string,Module[]>();
    for(const building of buildings){
      const key=Math.floor(building.x/440)+":"+Math.floor(building.z/440);
      const parts=groups.get(key)??[];
      for(const part of exterior(building))parts.push(part);
      groups.set(key,parts);
    }
    return [...groups];
  },[buildings]);
  return <>{chunks.map(([key,blocks])=><BuildingBatch key={key} blocks={blocks} night={night} street={street}/>)}
    {details.length>0&&<BuildingBatch key={`detail-${detailX}-${detailZ}`} blocks={details} night={night} street={false}/>}
    {landmarks.map(([key,entries])=><ArchitecturalBatch key={key} entries={entries}/>)}</>;
}
