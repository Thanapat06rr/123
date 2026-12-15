import fs from "node:fs"
import {createHash} from "node:crypto"
import Papa from "papaparse"
import {z} from "zod"

const base="phase2_cleaning/"
const json=(p:string)=>JSON.parse(fs.readFileSync(base+p,"utf8"))
type Row={owner:string,language:string,year:string,type:string,segment:string,archived:string,stars:number,forks:number}
type Query=Record<string,string>
function read(){
 const manifest=json("meta/manifest.json")
 for(const f of manifest.files){
   if(!/^[\w/-]+\.\w+$/.test(f.path)) throw Error("Invalid path")
   const bytes=fs.readFileSync(base+f.path)
   if(bytes.length!==f.size_bytes||createHash("sha256").update(bytes).digest("hex")!==f.sha256) throw Error("Integrity: "+f.path)
 }
 const contract=json("meta/data_contract.json")
 const quality=json("reports/quality_report.json")
 const baseline=json("reports/baseline_kpi.json")
 const version=manifest.data_version as string
 if(contract.contract_version!=="1.0.0"||[contract,quality,baseline].some(x=>x.data_version!==version)) throw Error("Version mismatch")
 const owners=new Map<string,string>(), ids=new Set<string>(), rows:Row[]=[]
 const languages=new Set<string>(),years=new Set<string>()
 function parse(file:string,accept:(r:Query)=>void){
   Papa.parse<Query>(fs.readFileSync(base+"clean/"+file+".csv","utf8"),{header:true,skipEmptyLines:true,step:({data,errors})=>{
     if(errors.length) throw Error("Invalid CSV")
     accept(data)
   }})
 }
 parse("account_data",r=>{
   if(!r.account_id||owners.has(r.account_id))throw Error("Invalid account")
   owners.set(r.account_id,r.repository_segment)
 })
 const segments=["1","2-5","6-20","21-50","51+"]
 parse("cleaned_data",r=>{
   if(!r.repository_id||ids.has(r.repository_id)||owners.get(r.account_id)!==r.account_segment||
     !segments.includes(r.account_segment)||!/^\d+$/.test(r.stars)||!/^\d+$/.test(r.forks)||
     !/^\d{4}$/.test(r.created_year)||!["True","False"].includes(r.is_archived)||
     !["Fork","Non-fork"].includes(r.repository_type)||r.language_display!==(r.language||"Unknown")) throw Error("Invalid repository")
   ids.add(r.repository_id)
   languages.add(r.language_display)
   years.add(r.created_year)
   rows.push({owner:r.account_id,language:r.language_display,year:r.created_year,type:r.repository_type,segment:r.account_segment,archived:r.is_archived,stars:+r.stars,forks:+r.forks})
 })
 if(rows.length!==contract.datasets.repository.row_count||owners.size!==manifest.account_rows)throw Error("Row count")
 const count=z.number().int().nonnegative()
 const audit=z.object({raw_shape:z.array(count),rows_removed_total:count,date_consistency_flagged_rows:count,numeric_iqr_flagged_rows:count,duplicate_repository_ids:count,missing_language_count:count}).parse(quality)
 return {rows,version,audit,baseline,segments,options:[...languages].sort(),years:[...years].sort().reverse()}
}
function bucket(name:string){return {name,value:0,stars:0,forks:0,accounts:new Set<string>()}}
function summarize(b:ReturnType<typeof bucket>){
 return {name:b.name,value:b.value,stars:b.stars,forks:b.forks,owners:b.accounts.size}
}
function aggregate(source:ReturnType<typeof read>,q:Query){
 const {rows,version,audit,segments,options,years}=source
 const accounts=new Map<string,number>()
 const langs=new Map<string,ReturnType<typeof bucket>>()
 const yearly=new Map<string,ReturnType<typeof bucket>>()
 const groups=new Map(segments.map(s=>[s,bucket(s)]))
 const min=Number(q.min||0),max=Number(q.max||Infinity)
 let repos=0,stars=0,forks=0,missing=0
 for(const r of rows){
   if((q.language&&q.language!==r.language)||(q.created_year&&String(q.created_year)!==r.year)||
      (q.repository_type&&q.repository_type!==r.type)||(q.account_segment&&q.account_segment!==r.segment)||
      (q.archived&&q.archived!==r.archived)||r.stars<min||r.stars>max)continue
   repos++;stars+=r.stars;forks+=r.forks
   accounts.set(r.owner,(accounts.get(r.owner)||0)+1)
   if(r.language==="Unknown")missing++
   if(!langs.has(r.language))langs.set(r.language,bucket(r.language))
   if(!yearly.has(r.year))yearly.set(r.year,bucket(r.year))
   for(const b of [langs.get(r.language)!,yearly.get(r.year)!,groups.get(r.segment)!]){
     b.value++;b.stars+=r.stars;b.forks+=r.forks;b.accounts.add(r.owner)
   }
 }
 langs.delete("Unknown")
 const sorted=[...accounts.values()].sort((a,b)=>a-b),owners=accounts.size
 const median=owners?(sorted[Math.floor(owners/2)]+sorted[Math.floor((owners-1)/2)])/2:null
 return {version,audit,options,years,segments,repos,owners,stars,forks,known:repos-missing,missing,median,
   languages:[...langs.values()].map(summarize).sort((a,b)=>b.value-a.value),
   yearly:[...yearly.values()].map(summarize).sort((a,b)=>+a.name- +b.name),
   groups:[...groups.values()].map(summarize).map(g=>({...g,repos:g.value,value:g.owners}))}
}
let baseline:ReturnType<typeof aggregate>|undefined
let cached:ReturnType<typeof read>|undefined
export function loadData(q:Query={}){
 if(!cached){
   const source=read()
   const d=aggregate(source,{}),b=source.baseline
   if(d.repos!==b.repository_count||d.owners!==b.owner_account_count||d.stars!==b.total_stars||d.forks!==b.total_forks||d.known!==b.known_language_repositories||d.languages.length!==b.unique_known_languages)throw Error("Baseline mismatch")
   baseline=d
   cached=source
 }
 if(!Object.keys(q).length && baseline) return baseline
 return aggregate(cached,q)
}
export type Data=ReturnType<typeof loadData>

// Export only aggregates. Partition once so each language query scans its own rows.
export function* languageBreakdowns(){
 loadData()
 const source=cached!
 const byLanguage=new Map<string,Row[]>()
 for(const row of source.rows){
   if(!byLanguage.has(row.language))byLanguage.set(row.language,[])
   byLanguage.get(row.language)!.push(row)
 }
 for(const [language,rows] of byLanguage){
   const subset={...source,rows}
   for(const created_year of ["",...new Set(rows.map(r=>r.year))]){
     for(const repository_type of ["","Fork","Non-fork"]){
       if(!created_year&&!repository_type)continue
       const filters:Query={language}
       if(created_year)filters.created_year=created_year
       if(repository_type)filters.repository_type=repository_type
       const result=aggregate(subset,filters)
       if(result.repos)yield {filters,result}
     }
   }
 }
}
