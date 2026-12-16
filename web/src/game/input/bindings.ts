const codes = ["KeyW","KeyA","KeyS","KeyD","KeyF","KeyE","Space","ShiftLeft","KeyV","KeyM"];
export const actions = ["Forward","Left","Reverse","Right","Vehicle","Interact / horn","Brake / jump","Sprint","View","Map"];
export const bindings = codes.slice();
try {
  const saved = JSON.parse(localStorage.getItem("northstar.keys") || "null");
  if(Array.isArray(saved) && saved.length===codes.length && codes.every(c=>saved.includes(c))) bindings.splice(0,codes.length,...saved);
} catch {}
export function bind(index:number,code:string){
  const other=bindings.indexOf(code);
  if(other<0)return;
  [bindings[index],bindings[other]]=[bindings[other],bindings[index]];
  try{localStorage.setItem("northstar.keys",JSON.stringify(bindings))}catch{}
}
export const inputCode=(e:KeyboardEvent)=>codes[bindings.indexOf(e.code)]??e.code;
export const label=(code:string)=>(bindings[codes.indexOf(code)]??code).replace("Key","").replace("ShiftLeft","Shift");
