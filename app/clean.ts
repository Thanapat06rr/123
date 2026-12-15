import fs from "node:fs"
import {createHash} from "node:crypto"
import Papa from "papaparse"
import {z} from "zod"

const base="phase2_cleaning/"
const json=(p:string)=>JSON.parse(fs.readFileSync(base+p,"utf8"))
type Row={owner:string,language:string,year:string,type:string,segment:string,archived:string,stars:number,forks:number,issues?:number,month?:string}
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
export function aggregate(source:Omit<ReturnType<typeof read>,"baseline">,q:Query){
 const {rows,version,audit,segments,options,years}=source
 const accounts=new Map<string,number>()
 const langs=new Map<string,ReturnType<typeof bucket>>()
 const yearly=new Map<string,ReturnType<typeof bucket>>()
 const groups=new Map(segments.map(s=>[s,bucket(s)]))
 const min=Number(q.min||0),max=Number(q.max||Infinity)
 let repos=0,stars=0,forks=0,missing=0,issues=0,starred=0,forked=0
 const types=new Map<string,{total:number,starred:number,stars:number}>()
 const months=new Map<string,number>()
 const allowed=(key:string)=>q[key]===undefined?null:new Set(q[key].split("|"))
 const language=allowed("language"),year=allowed("created_year"),type=allowed("repository_type"),segment=allowed("account_segment"),archived=allowed("archived")
 for(const r of rows){
   if((language&&!language.has(r.language))||(year&&!year.has(r.year))||
      (type&&!type.has(r.type))||(segment&&!segment.has(r.segment))||
      (archived&&!archived.has(r.archived))||r.stars<min||r.stars>max)continue
   if(r.issues!==undefined){
     issues+=r.issues
     starred+=Number(r.stars>0)
     forked+=Number(r.forks>0)
     if(r.month)months.set(r.month,(months.get(r.month)??0)+1)
     const part=types.get(r.type)??{total:0,starred:0,stars:0}
     part.total++;part.starred+=Number(r.stars>0);part.stars+=r.stars
     types.set(r.type,part)
   }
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
 return {version,audit,options,years,segments,...(rows[0]?.issues!==undefined?{engagement:{issues,starred,forked,types:[...types].map(([name,v])=>({name,...v})),months:[...months].sort().map(([name,value])=>({name,value}))}}:{}),repos,owners,stars,forks,known:repos-missing,missing,median,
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

// Phase 4 is a private, read-only runtime mount. Never import these files into a client bundle.
export function internalMode(){
 return !process.env.VERCEL && (process.env.INTERNAL_HANDOFF==="1"||fs.existsSync("website_data"))
}
type Source=Parameters<typeof aggregate>[0]
function readHandoff(){
 const dir="website_data/"
 const readJson=(path:string)=>JSON.parse(fs.readFileSync(dir+path,"utf8"))
 const manifest=readJson("meta/manifest.json")
 const verified=new Set<string>()
 for(const item of manifest.files){
   if(!/^[\w./ -]+$/.test(item.path)||item.path.includes(".."))throw Error("Invalid path")
   const bytes=fs.readFileSync(dir+item.path)
   if(bytes.length!==item.size_bytes||createHash("sha256").update(bytes).digest("hex")!==item.sha256)throw Error("Integrity: "+item.path)
   verified.add(item.path)
 }
 function file(path:string){
   if(!verified.has(path))throw Error("Missing manifest entry")
   return dir+path
 }
 const json=(path:string)=>JSON.parse(fs.readFileSync(file(path),"utf8"))
 function csv(path:string,step:(r:Query)=>void){
   Papa.parse<Query>(fs.readFileSync(file(path),"utf8"),{header:true,skipEmptyLines:true,step:({data,errors})=>{
     if(errors.length)throw Error("Invalid CSV")
     step(data)
   }})
 }
 const contract=json("dashboard/meta/data_contract.json")
 const kpi=json("shared/baseline_kpi.json")
 const options=json("dashboard/data/filter_options.json")
 const audit=json("analysis/phase2_cleaning/reports/quality_report.json")
 const accounts=new Map<string,string>(),ids=new Set<string>()
 const source:Source={version:manifest.data_version,segments:options.account_segment,options:options.language_display,
   years:options.created_year.map(String).reverse(),rows:[],audit:{
    raw_shape:audit.raw_shape,rows_removed_total:audit.rows_removed_total,duplicate_repository_ids:audit.duplicate_repository_ids,
    date_consistency_flagged_rows:audit.date_consistency_flagged_rows,numeric_iqr_flagged_rows:audit.numeric_iqr_flagged_rows,
    missing_language_count:audit.missing_language_count}}
 csv("internal_only/account_analysis_data.csv",r=>{
   if(!r.account_id||accounts.has(r.account_id))throw Error("Account key")
   accounts.set(r.account_id,r.repository_segment)
 })
 const labels=new Set(source.options)
 csv("internal_only/repository_filter_data.csv",r=>{
   if(!r.repository_id||ids.has(r.repository_id)||accounts.get(r.account_id)!==r.account_segment||
     !source.segments.includes(r.account_segment)||!labels.has(r.language_display)||
     !options.repository_type.includes(r.repository_type)||!source.years.includes(r.created_year)||
     !["True","False"].includes(r.is_archived)||![r.stars,r.forks,r.open_issues].every(n=>/^\d+$/.test(n)))throw Error("Invalid repository")
   ids.add(r.repository_id)
   source.rows.push({owner:r.account_id,language:r.language_display,year:r.created_year,month:r.created_month,
    type:r.repository_type,segment:r.account_segment,archived:r.is_archived,stars:+r.stars,forks:+r.forks,issues:+r.open_issues})
 })
 if(ids.size!==contract.repository_rows||accounts.size!==contract.account_rows)throw Error("Row count")
 const full=aggregate(source,{})
 const actual=metrics(full)
 for(const [key,v] of Object.entries(actual)){
   if(typeof v!=="number"||typeof kpi[key]!=="number"||Math.abs(kpi[key]-v)>1e-6)throw Error("Baseline mismatch")
 }
 for(const [path,key,items] of [
   ["language","language_display",full.languages],["year","created_year",full.yearly]
 ] as const){
   const byName=new Map(items.map(r=>[r.name,r]))
   for(const row of json("dashboard/data/aggregates/"+path+".json")){
     if(row[key]==="Unknown")continue
     const item=byName.get(String(row[key]))
     if(!item||item.value!==row.repository_count||item.owners!==row.account_count||item.stars!==row.total_stars||item.forks!==row.total_forks)throw Error("Aggregate mismatch")
   }
 }
 const correlations:{id:string,n:number,pearson:number,spearman:number}[]=[]
 csv("analysis/phase3_eda/cell10_correlation_engagement/reports/correlation_results.csv",r=>{
   if(["A01","A02","A03","R01"].includes(r.pair_id))correlations.push({id:r.pair_id,n:+r.valid_pair_count,pearson:+r.pearson_r,spearman:+r.spearman_rho})
 })
 const concentration:{key:string,gini:number,share:number,accounts:number}[]=[]
 csv("analysis/phase3_eda/cell11_segmentation/reports/concentration_summary.csv",r=>{
   concentration.push({key:r.metric,gini:+r.gini_coefficient,share:+r.top_20_pct_metric_share,accounts:+r.accounts_required_for_80_pct})
 })
 const insights=z.array(z.object({insight_id:z.string(),title_th:z.string(),finding_th:z.string(),source:z.string()})).parse(json("shared/primary_insights.json"))
 const cleaning=json("shared/cleaning_summary.json")
 const thresholds=json("analysis/phase3_advanced/cell14/reports/cell14_thresholds.json").developer_matrix
 const matrix:{volume:boolean,rate:boolean,accounts:number,share:number}[]=[]
 csv("analysis/phase3_advanced/cell14/reports/developer_engagement_matrix.csv",r=>matrix.push({
   volume:r.engagement_group.startsWith("Higher"),rate:r.engagement_group.endsWith("Higher Rate"),
   accounts:+r.account_count,share:+r.star_share_pct
 }))
 const factors:{dimension:string,group:string,repos:number,owners:number,stars:number,forks:number,starred:number,rate:number}[]=[]
 for(const dimension of ["age","size"]){
   csv("analysis/phase3_advanced/cell15/reports/repository_"+dimension+"_factors.csv",r=>{
     factors.push({dimension,group:r[dimension+"_group15"],repos:+r.repository_count,owners:+r.account_count,
       stars:+r.total_stars,forks:+r.total_forks,starred:+r.repositories_with_stars,rate:+r.starred_rate_pct})
   })
 }
 const standard=json("analysis/phase3_advanced/cell15/reports/age_standardization.json")
 const analysis={matrix,factors,volumeCut:+thresholds.repository_threshold,rateCut:+thresholds.stars_per_repository_threshold,
   adjustedFork:+standard.standardized_fork_starred_rate_pct,adjustedNonfork:+standard.standardized_nonfork_starred_rate_pct,insights,correlations,concentration,removed:[cleaning.exact_duplicate_rows_removed,cleaning.invalid_repository_keys_excluded,cleaning.duplicate_repository_key_excess_removed] as number[]}
 return {source,full,analysis}
}
let handoff:ReturnType<typeof readHandoff>|undefined
export function internalData(filters:Query={}){
 handoff??=readHandoff()
 const {source,full,analysis}=handoff
 return {full,analysis,data:Object.keys(filters).length?aggregate(source,filters):full}
}
export type Analysis=ReturnType<typeof internalData>["analysis"]
export function metrics(d:Data){
 const e=d.engagement!
 const ratio=(v:number,factor=1)=>d.repos?v/d.repos*factor:null
 return {repository_count:d.repos,account_count:d.owners,total_stars:d.stars,total_forks:d.forks,total_open_issues:e.issues,
   unique_known_languages:d.languages.length,known_language_repositories:d.known,unknown_language_repositories:d.missing,
   language_coverage_pct:ratio(d.known,100),average_stars_per_repository:ratio(d.stars),average_forks_per_repository:ratio(d.forks),
   starred_repository_count:e.starred,forked_repository_count:e.forked,starred_repository_pct:ratio(e.starred,100),forked_repository_pct:ratio(e.forked,100)}
}
