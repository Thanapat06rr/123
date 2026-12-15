import {createHash} from "node:crypto"
import snapshot from "./summary.json"
import type {Data} from "./clean"

export type View=Pick<Data,"repos"|"owners"|"stars"|"forks"|"known"|"missing"|"median"|"languages"|"yearly"|"groups">
const {baseline,views}=snapshot.payload as {baseline:Data,views:Record<string,View>}
let checked=false
export function summaryData(filters:Record<string,string>){
 if(!checked){
   const actual=createHash("sha256").update(JSON.stringify(snapshot.payload)).digest("hex")
   if(actual!==snapshot.sha256)throw Error("Summary integrity")
   checked=true
 }
 const key=new URLSearchParams(filters).toString()
 if(!key)return baseline
 if(!Object.hasOwn(views,key))return null
 return {...baseline,...views[key]}
}

// Only called after authentication and snapshot verification.
export function filterViews(){
 summaryData({})
 return views
}
