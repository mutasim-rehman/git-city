import { csvParse } from "d3-dsv";
import { loadCityData } from "../data/csvClient";
import { mapCsvToBuildings } from "../city/scaling";
import type { Building, CityId, CsvUser } from "../types";
import { hash } from "./architecture";

interface Manifest {groups:string[][]}
export async function loadWorld(city:CityId,legacy:boolean) {
  if(legacy)return mapCsvToBuildings(city,await loadCityData(city));
  const [roster,manifest,live]=await Promise.all([
    fetch(`/world/${city}/roster.csv`).then(async res=>{
      if(!res.ok)throw Error("City roster unavailable");
      return csvParse(await res.text()) as unknown as CsvUser[];
    }),
    fetch(`/world/${city}/communities.json`).then(async res=>{
      if(!res.ok)throw Error("Community assignments unavailable");
      return res.json() as Promise<Manifest>;
    }),
    loadCityData(city).catch(()=>[]),
  ]);
  const indexed=new Map(roster.map(row=>[row.Username.toLowerCase(),row]));
  for(const row of live){
    const uid=row.Username.toLowerCase();
    const previous=indexed.get(uid);
    indexed.set(uid,{...previous,...row,Field:row.Field||previous?.Field});
  }
  const buildings=mapCsvToBuildings(city,[...indexed.values()],true);
  const people=new Map(buildings.map(b=>[b.username.toLowerCase(),b]));
  const remaining=new Set(people.keys());
  const lots:Building[]=[];
  for(const group of manifest.groups){
    const occupants=group.flatMap(uid=>{
      const b=people.get(uid);
      if(!b || !remaining.delete(uid))return [];
      return [b];
    });
    if(occupants.length)lots.push(makeLot(city,group[0],occupants));
  }
  for(const uid of remaining)lots.push(makeLot(city,uid,[people.get(uid)!]));
  return lots;
}

const names={
 islamabad:["Margalla House","Saidpur Court","Chinar Works","Jasmine Exchange"],
 lahore:["Brick Court","Jharoka House","Ravi Workshop","Garden Haveli"],
 karachi:["Harbour Exchange","Limestone Arcade","Clifton Court","Saddar Works"],
};
function makeLot(city:CityId,anchor:string,occupants:Building[]):Building {
  const id=city+"-address-"+anchor, seed=hash(id);
  const lifetimeCommits=occupants.reduce((sum,b)=>sum+b.lifetimeCommits,0);
  const publicRepos=occupants.reduce((sum,b)=>sum+b.publicRepos,0);
  let floor=1;
  const workspaces=occupants.map(person=>{
    const size=1+Number(person.lifetimeCommits>=400)+Number(person.lifetimeCommits>=4000);
    const start=floor;
    floor+=size;
    return {person,start,end:floor-1};
  });
  const floors=Math.max(floor-1,2+Math.round(Math.log10(lifetimeCommits/30+1)*2)+
    (seed%97===0?18:seed%37===0?7:0));
  return {...occupants[0],id,communityName:occupants.length>1?names[city][seed%4]+" · "+occupants[0].username:"@"+occupants[0].username,
    communityMembers:occupants,workspaces,floors,height:5+floors*3.5,publicRepos,lifetimeCommits};
}
