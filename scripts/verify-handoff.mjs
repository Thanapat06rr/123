import {internalData,metrics} from "../app/clean.ts"
import fs from "node:fs"
import assert from "node:assert/strict"
const read=p=>JSON.parse(fs.readFileSync("website_data/"+p))
const folder="web_handoff/internal/"
fs.mkdirSync(folder,{recursive:true})
const write=(name,data)=>fs.writeFileSync(folder+name,JSON.stringify(data,null,2))
const cases=read("validation/website_filter_reference_cases.json")
const previous=read("dashboard/reference/previous_filter_reference_cases.json").cases
const map={language_display:"language",is_archived:"archived",stars_min:"min",stars_max:"max"}
function normalize(filters){
 const q={}
 for(const [k,v] of Object.entries(filters)){
   if(k==="stars"){q.min=q.max=String(v);continue}
   if(k==="stars_gt"){q.min=String(v+1);continue}
   if(k==="language_known"){q.language=v?internalData().full.options.filter(l=>l!=="Unknown").join("|"):"Unknown";continue}
   if(k==="is_fork"){q.repository_type=v?"Fork":"Non-fork";continue}
   q[map[k]||k]=[v].flat().map(x=>typeof x==="boolean"?(x?"True":"False"):String(x)).join("|")
 }
 return q
}
function test(id,filters,expected){
 const q=normalize(filters)
 const {data:d}=internalData(q)
 const m=metrics(d)
 const values={...m,owner_account_count:d.owners,unique_languages:d.languages.length,
   known_language_count:d.known,unknown_language_count:d.missing,known_language_pct:m.language_coverage_pct,
   starred_repository_rate_pct:m.starred_repository_pct,mean_stars_per_repository:m.average_stars_per_repository,
   average_repositories_per_account:d.owners?d.repos/d.owners:null,top_language:d.languages[0]?.name??null,
   top_language_repository_count:d.languages[0]?.value??0,top_language_pct_of_known:d.known?100*d.languages[0].value/d.known:null,
   stars_per_repo:m.average_stars_per_repository,starred_rate_pct:m.starred_repository_pct,repositories_with_stars:m.starred_repository_count}
 const actual={},failed=[],unavailable=[]
 for(const [k,x] of Object.entries(expected)){
   if(!(k in values)){unavailable.push(k);continue}
   const y=actual[k]=values[k]
   if(x!==y&&!(typeof x==="number"&&typeof y==="number"&&Math.abs(x-y)<1e-6))failed.push(k)
 }
 return {id,q,expected,actual,failed,unavailable,status:failed.length?"FAIL":unavailable.length?"PARTIAL":"PASS"}
}
const results=cases.map(c=>test(c.case_id,c.filters,c.expected))
const named={all_repositories:{},javascript:{language:"JavaScript"},python:{language:"Python"},fork_only:{is_fork:true},nonfork_only:{is_fork:false},unknown_language:{language:"Unknown"},known_language:{language_known:true},archived_only:{is_archived:true},empty_result:{created_year:1900},python_nonfork:{language:"Python",is_fork:false}}
// Additional historical checks, independent of the web interface.
import Papa from "papaparse"
const rows=[]
Papa.parse(fs.readFileSync("website_data/internal_only/repository_filter_data.csv","utf8"),{
 header:true,skipEmptyLines:true,step:({data:r})=>rows.push({id:r.account_id,language:r.language_display,
 repository_type:r.repository_type,created_year:r.created_year,account_segment:r.account_segment,
 stars:+r.stars,forks:+r.forks})
})
function ranks(a){
 const values=[...a].sort((a,b)=>a-b),rank=new Map()
 for(let i=0;i<values.length;){
  let j=i+1
  while(values[j]===values[i]&&j<values.length)j++
  rank.set(values[i],(i+j-1)/2)
  i=j
 }
 return a.map(v=>rank.get(v))
}
function pearson(x,y){
 const mean=a=>a.reduce((s,v)=>s+v,0)/a.length
 const mx=mean(x),my=mean(y)
 let xx=0,yy=0,xy=0
 for(let i=0;i<x.length;i++){
  const a=x[i]-mx,b=y[i]-my
  xx+=a*a;yy+=b*b;xy+=a*b
 }
 return xx&&yy?xy/Math.sqrt(xx*yy):null
}
function corr(x,y){
 const r=pearson(x,y)
 return {pearson:r,spearman:r===null?null:pearson(ranks(x),ranks(y)),valid_pair_count:x.length,status:x.length<2?"INSUFFICIENT_SAMPLE":r===null?"CONSTANT_VARIABLE":"OK"}
}
function gini(values){
 const sum=values.reduce((s,v)=>s+v,0)
 if(!sum)return null
 return values.sort((a,b)=>a-b).reduce((s,v,i)=>s+(2*i+1-values.length)*v,0)/(values.length*sum)
}
function extras(q){
 const filters=Object.entries(q)
 const subset=rows.filter(r=>filters.every(([k,v])=>k==="min"?r.stars>=+v:k==="max"?r.stars<=+v:r[k]===v))
 const owners=new Map()
 for(const r of subset){
   const x=owners.get(r.id)??{base:r.account_segment,n:0,s:0,f:0}
   x.n++;x.s+=r.stars;x.f+=r.forks;owners.set(r.id,x)
 }
 const a=[...owners.values()]
 const counts=fn=>Object.fromEntries(Object.entries(Object.groupBy(a,fn)).map(([k,v])=>[k,v.length]))
 return {repository_stars_vs_forks:corr(subset.map(r=>r.stars),subset.map(r=>r.forks)),
   account_repository_count_vs_stars:corr(a.map(x=>x.n),a.map(x=>x.s)),
   baseline_account_segment_counts:counts(x=>x.base),
   dynamic_account_segment_counts:counts(({n})=>n===1?"1":n<=5?"2-5":n<=20?"6-20":n<=50?"21-50":"51+"),
   dynamic_engagement_segment_counts:counts(({s,f})=>s&&f?"Stars & Forks":s?"Stars Only":f?"Forks Only":"No Engagement"),
   repository_count_gini:gini(a.map(x=>x.n)),total_stars_gini:gini(a.map(x=>x.s)),total_forks_gini:gini(a.map(x=>x.f))}
}
function same(a,b){
 if(a===b)return true
 if(typeof a==="number"&&typeof b==="number")return Math.abs(a-b)<1e-6
 return !!a&&!!b&&typeof a==="object"&&typeof b==="object"&&Object.keys(a).length===Object.keys(b).length&&Object.keys(a).every(k=>same(a[k],b[k]))
}
const old=previous.map(({integration_case_id:id,reference_case:r})=>{
 const {case:label,...expected}=r
 const filters=r.filters??named[label]
 if(!filters){
   const item=internalData().analysis.factors.find(x=>x.group===({age_0_365:"0-365 days",age_1826_plus:"1826+ days",zero_size:"0"})[label])
   if(!item)return {id,label,status:"UNSUPPORTED"}
   const actual={repository_count:item.repos,account_count:item.owners,total_stars:item.stars,total_forks:item.forks,repositories_with_stars:item.starred,stars_per_repo:item.stars/item.repos,starred_rate_pct:item.rate}
   return {id,label,expected,actual,method:"Cell 15 baseline table",status:same(actual,expected)?"PASS":"FAIL"}
 }
 const row=test(id,filters,r.expected??expected)
 if(row.unavailable.length){
   const stats=extras(row.q)
   row.method="App KPI with independent historical calculations"
   for(const k of row.unavailable){
     row.actual[k]=stats[k]
     if(!same(stats[k],row.expected[k]))row.failed.push(k)
   }
   row.unavailable=[]
   row.status=row.failed.length?"FAIL":"PASS"
 }
 return row
})
write("validation.json",{version:internalData().full.version,results,old})
console.log(results.filter(x=>x.status==="PASS").length,Object.groupBy(old.map(x=>x.status),s=>s).PASS?.length,old.filter(x=>x.status==="FAIL").map(x=>[x.id,x.failed]))
assert(results.length===20&&results.every(x=>x.status==="PASS"))
assert(old.length===78&&old.every(x=>x.status==="PASS"))

