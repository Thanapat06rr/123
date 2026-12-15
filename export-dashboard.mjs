import {loadData} from "./app/clean.ts"
import {writeFileSync} from "node:fs"
import {createHash} from "node:crypto"
import assert from "node:assert/strict"

const baseline=loadData()
const views={}
function include(query){
  const {repos,owners,stars,forks,known,missing,median,languages,yearly,groups}=loadData(query)
  assert.equal(known+missing,repos)
  assert.equal(groups.reduce((sum,g)=>sum+g.value,0),owners)
  assert.equal(yearly.reduce((sum,y)=>sum+y.value,0),repos)
  views[new URLSearchParams(query).toString()]={repos,owners,stars,forks,known,missing,median,languages,yearly,groups}
}
for(const language of baseline.options)include({language})
for(const account_segment of baseline.segments)include({account_segment})
for(const archived of ["True","False"])include({archived})
for(const created_year of ["",...baseline.years]){
  for(const repository_type of ["","Fork","Non-fork"]){
    if(created_year||repository_type) include({...created_year&&{created_year},...repository_type&&{repository_type}})
  }
}
const payload={baseline,views}
const body=JSON.stringify(payload)
assert(!/acct_|repo_[a-f0-9]{24}|"account_id"|"repository_id"/.test(body))
const sha256=createHash("sha256").update(body).digest("hex")
writeFileSync("app/summary.json",JSON.stringify({sha256,payload})+"\n")
console.log(Object.keys(views).length,"aggregate views",body.length,"bytes")
