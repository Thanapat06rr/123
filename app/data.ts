import fs from "node:fs"
import {createHash} from "node:crypto"
import Papa from "papaparse"
import {z} from "zod"

const count=z.number().int().nonnegative()
const field=z.string().regex(/^\d+$/).transform(Number).pipe(count)
export function loadData(){
 const base="phase1_profiling/"
 const manifest=JSON.parse(fs.readFileSync(base+"manifest.json","utf8"))
 function read(name:string){
   const path="reports/"+name
   const bytes=fs.readFileSync(base+path)
   if(createHash("sha256").update(bytes).digest("hex")!==manifest.files.find((x:{relative_path:string})=>x.relative_path===path)?.sha256) throw Error(name)
   return bytes.toString("utf8")
 }
 function csv(name:string){
   const parsed=Papa.parse(read(name+".csv"),{header:true,skipEmptyLines:true})
   if(parsed.errors.length) throw Error(name)
   return parsed.data
 }
 const s=z.object({
   source:z.object({rows:count,columns:count,sha256:z.string()}),
   grain:z.object({unique_normalized_repository_keys:count,missing_repository_key_rows:count,conflicting_repository_excess_rows:count}),
   duplicates:z.object({exact_duplicate_excess_rows:count}),
   timestamp_review:z.object({rows_with_any_date_inconsistency:count}),
   account_distribution:z.object({accounts_with_valid_repository:count,median_repositories_per_account:count}),
   language_coverage:z.object({known_language_rows:count,missing_language_rows:count})
 }).parse(JSON.parse(read("phase1_summary.json")))
 const raw=s.source.rows, repos=s.grain.unique_normalized_repository_keys, owners=s.account_distribution.accounts_with_valid_repository
 const known=s.language_coverage.known_language_rows, missing=s.language_coverage.missing_language_rows
 const duplicates=s.duplicates.exact_duplicate_excess_rows, conflicts=s.grain.conflicting_repository_excess_rows, invalid=s.grain.missing_repository_key_rows
 const all=z.array(z.object({language_raw:z.string().min(1),row_count:field})).parse(csv("language_raw_distribution"))
 const languages=all.filter(x=>!/:\/\/|@/.test(x.language_raw)).map(x=>({name:x.language_raw,value:x.row_count})).sort((a,b)=>b.value-a.value)
 const dist=z.array(z.object({repository_count:field,account_count:field})).parse(csv("account_repository_distribution"))
 const groups=["1","2–5","6–20","21–50","51+"].map(name=>({name,value:0,repos:0}))
 for(const {repository_count:n,account_count:c} of dist){
   const g=groups[n===1?0:n<=5?1:n<=20?2:n<=50?3:4]
   g.value+=c
   g.repos+=n*c
 }
 if(s.source.sha256!==manifest.source_sha256 || raw!==repos+invalid+duplicates+conflicts || known+missing!==raw || all.reduce((a,b)=>a+b.row_count,0)!==known || groups.reduce((a,b)=>a+b.value,0)!==owners || groups.reduce((a,b)=>a+b.repos,0)!==repos) throw Error("KPI mismatch")
 return {raw,columns:s.source.columns,repos,owners,known,missing,duplicates,conflicts,invalid,dates:s.timestamp_review.rows_with_any_date_inconsistency,median:s.account_distribution.median_repositories_per_account,languages,groups,created:manifest.created_at_utc as string}
}
export type Data=ReturnType<typeof loadData>
