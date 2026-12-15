import {gunzipSync} from "node:zlib"
import {createHash} from "node:crypto"
import snapshot from "./summary.json"
import type {Data} from "./clean"

import {filterView,type FilterIndex} from "./filter-view"
const {baseline,views}=snapshot.payload as {baseline:Data,views:FilterIndex["views"]}
const index:FilterIndex={views,breakdowns:JSON.parse(gunzipSync(Buffer.from(snapshot.payload.breakdowns,"base64")).toString("utf8"))}
let checked=false
export function summaryData(filters:Record<string,string>){
 if(!checked){
   const actual=createHash("sha256").update(JSON.stringify(snapshot.payload)).digest("hex")
   if(actual!==snapshot.sha256)throw Error("Summary integrity")
   checked=true
 }
 const key=new URLSearchParams(filters).toString()
 if(!key)return baseline
 const view=filterView(index,baseline,key)
 return view?{...baseline,...view}:null
}

// Only called after authentication and snapshot verification.
export function filterViews(){
 summaryData({})
 return index
}
