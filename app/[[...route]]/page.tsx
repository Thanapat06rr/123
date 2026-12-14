import Dashboard from "../dashboard"
import {loadData} from "../clean"
import {notFound} from "next/navigation"
export const dynamic="force-dynamic"
export default async function Page({params,searchParams}:{searchParams:Promise<Record<string,string|string[]>>,params:Promise<{route?:string[]}>}){
 const path=(await params).route?.join("/")??""
 const index=["","languages","activity","segmentation","data-quality","insights","methodology","user-guide"].indexOf(path)
 if(index<0) notFound()

 const filters:Record<string,string>={}
 const search=await searchParams
 for(const key of ['language','created_year','repository_type','account_segment','archived','min','max']){
   const v=search[key]
   if(typeof v==='string'&&v.length&&v.length<100&&(!['min','max'].includes(key)||/^\d+$/.test(v))) filters[key]=v
 }
 return <Dashboard key={JSON.stringify(filters)} filters={filters} data={loadData(filters)} baseline={Object.keys(filters).length ? loadData() : undefined}/>
}
