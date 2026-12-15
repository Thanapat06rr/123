import type {Data} from "./clean"

type View=Pick<Data,"repos"|"owners"|"stars"|"forks"|"known"|"missing"|"median"|"languages"|"yearly"|"groups">
type Breakdown=[median:number,groups:number[][],years:number[][]]
export type FilterIndex={views:Record<string,View>,breakdowns:Record<string,Breakdown>}

export function filterView(index:FilterIndex,base:Data,query:string):View|null{
 if(!query)return base
 if(Object.hasOwn(index.views,query))return index.views[query]
 const params=new URLSearchParams(query)
 const language=params.get("language"),year=params.get("created_year"),type=params.get("repository_type")
 if(!language||!base.options.includes(language)||(!year&&!type)||
    (year&&!base.years.includes(year))||(type&&!["Fork","Non-fork"].includes(type))||
    Array.from(params.keys()).some(k=>!["language","created_year","repository_type"].includes(k)))return null

 // The export omits empty intersections. Baseline account segments are disjoint.
 const [median,counts,years]=index.breakdowns[query]??[null,[],[]]
 let repos=0,owners=0,stars=0,forks=0
 const groups=base.segments.map((name,i)=>{
   const [accounts,total,s,f]=counts[i]??[0,0,0,0]
   repos+=total; owners+=accounts; stars+=s; forks+=f
   return {name,value:accounts,owners:accounts,repos:total,stars:s,forks:f}
 })
 const totals={value:repos,owners,stars,forks}
 const known=language==="Unknown"?0:repos
 const languages=known?[{name:language,...totals}]:[]
 const yearly=year&&repos?[{name:year,...totals}]:years.map(([y,value,owners,stars,forks])=>({
   name:String(y),value,owners,stars,forks
 }))
 return {repos,owners,stars,forks,known,missing:repos-known,median,groups,languages,yearly}
}
