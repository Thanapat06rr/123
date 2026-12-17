import {gunzipSync} from "node:zlib"
import {loadData} from "../app/clean.ts"
import fs from "node:fs"
import assert from "node:assert/strict"
const ref=JSON.parse(fs.readFileSync("phase2_cleaning/reports/filter_reference_cases.json"))
const results=ref.cases.map(c=>{
 const d=loadData(Object.fromEntries(new URLSearchParams(c.filters)))
 const actual={repository_count:d.repos,owner_account_count:d.owners,total_stars:d.stars,total_forks:d.forks,known_language_count:d.known,unknown_language_count:d.missing,unique_known_languages:d.languages.length,known_language_pct:d.repos?100*(d.known/d.repos):null}
 for(const [k,v] of Object.entries(c.expected))assert.ok(v===actual[k] || (typeof v==="number"&&typeof actual[k]==="number"&&Math.abs(v-actual[k])<1e-9),c.case_id+" "+k)
 return {...c,actual,status:"PASS"}
})
console.log(results.map(r=>r.case_id))
fs.writeFileSync("web_handoff/phase2_validation.json",JSON.stringify({version:ref.data_version,results},null,2))
import {filterView} from "../app/filter-view.ts"
const {baseline,views,breakdowns}=JSON.parse(fs.readFileSync("app/summary.json")).payload
const index={views,breakdowns:JSON.parse(gunzipSync(Buffer.from(breakdowns,"base64")).toString("utf8"))}
for(const language of ["JavaScript","C++","Unknown","Python"]){
 for(const created_year of ["2009","2024",""]){
  for(const repository_type of ["","Fork","Non-fork"]){
   const filters={language,...created_year&&{created_year},...repository_type&&{repository_type}}
   const view=filterView(index,baseline,new URLSearchParams(filters).toString())
   assert.deepEqual({...baseline,...view},loadData(filters))
  }
 }
}
console.log("36 language filter comparisons passed")
