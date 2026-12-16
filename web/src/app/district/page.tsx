import {redirect} from "next/navigation";

export default async function DistrictPage({searchParams}:{searchParams:Promise<{developer?:string|string[]}>}){
  const {developer}=await searchParams;
  redirect(typeof developer==="string" ? `/?destination=${encodeURIComponent(developer)}` : "/");
}
