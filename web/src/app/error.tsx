"use client";
export default function ErrorPage(){
 return <main style={{minHeight:"100dvh",padding:"30vh 8vw",background:"linear-gradient(90deg,#061829ef,transparent),url(/northstar.webp) center/cover #102339",color:"#fff6de"}}>
 <h1 style={{fontSize:48,fontWeight:800}}>Northstar</h1><p>The game could not start. Check your connection and WebGL support.</p>
 <button style={{cursor:"pointer",padding:16,marginTop:24,background:"#ffc56f",color:"#102339"}} onClick={()=>location.reload()}>Retry ↻</button></main>
}
