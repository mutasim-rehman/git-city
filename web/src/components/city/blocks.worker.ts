import {prepare,buffers} from "./blocks";
self.onmessage=({data})=>{
  const block=prepare(data.lots,data.key,data.night,data.city);
  self.postMessage(block,{transfer:buffers(block)});
};
