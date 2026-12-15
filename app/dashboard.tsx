"use client"
import Image from "next/image"
import languageIcons from "./language-icons.json"
import {logout} from "./actions"
import {LogOut,Database,ChevronRight,ChartBar,ChartPie as PieIcon} from "lucide-react"
import {useEffect,useState,useTransition} from "react"
import {usePathname,useRouter,useSearchParams} from "next/navigation"
import {PieChart,Pie,Tooltip} from "recharts"
import {LayoutDashboard,CodeXml,Activity,Users,ShieldCheck,Lightbulb,BookOpen,HelpCircle,Menu,GitFork,Star,FolderGit2,ArrowUpRight,Search,ChartNoAxesCombined,PanelLeft,Info,SlidersHorizontal,RotateCcw,ChartPie,CalendarDays} from "lucide-react"
import {filterView,type FilterIndex} from "./filter-view"
import {ActivityReport,Concentration,Findings,LiveStory,Story} from "./findings"
import type {Data,Analysis} from "./clean"
const names=["ภาพรวม","ภาษาในโครงการ","กิจกรรมบัญชี","กลุ่มบัญชี","คุณภาพข้อมูล","ข้อค้นพบ","วิธีวิเคราะห์","คู่มือการใช้งาน"]
const icons=[LayoutDashboard,CodeXml,Activity,Users,ShieldCheck,Lightbulb,BookOpen,HelpCircle]
const paths=["","languages","activity","segmentation","data-quality","insights","methodology","user-guide"]
const fmt=(n:number)=>n.toLocaleString("en-US")
const pct=(n:number,d:number)=>!d?"—":(100*n/d).toFixed(2)+"%"
function LanguageName({name}:{name:string}){
 const slug=(languageIcons as Record<string,string>)[name]
 return <span className="language-name">
  {slug?<Image unoptimized src={"/languages/"+slug+".svg"} alt="" width={19} height={19}/>:<span className="language-short" aria-hidden="true">{name.slice(0,2).toUpperCase()}</span>}
  <span>{name}</span>
 </span>
}
function Bars({rows,unit,language=false}:{language?:boolean,rows:{name:string,value:number}[],unit:string}){
 const max=Math.max(1,...rows.map(r=>r.value))
 return <div className="bars">{rows.map(r=><div key={r.name} title={r.name+" · "+fmt(r.value)+" "+unit}>{language?<LanguageName name={r.name}/>:<span>{r.name}</span>}<i><b style={{width:r.value/max*100+"%"}}/></i><strong>{fmt(r.value)}</strong></div>)}</div>
}
function Languages({data:d}:{data:Data}){
 const [q,query]=useState(""), [sort,order]=useState("desc"), [page,go]=useState(0)
 const rows=d.languages.filter(x=>x.name.toLowerCase().includes(q.trim().toLowerCase())).sort((a,b)=>sort==="az"?a.name.localeCompare(b.name):sort==="asc"?a.value-b.value:b.value-a.value)
 return <article><h2>ภาษาตาม Repository</h2><p>แยก Unknown ออกจากอันดับ · ค้นหาเฉพาะตาราง</p>
 <div className="flex flex-wrap items-center gap-3 my-4"><label><Search size={16}/><input aria-label="ค้นหาภาษา" placeholder="ค้นหาภาษา" value={q} onChange={e=>{query(e.target.value);go(0)}}/></label>
 <select aria-label="เรียงลำดับ" value={sort} onChange={e=>{order(e.target.value);go(0)}}><option value="desc">จำนวนมากไปน้อย</option><option value="asc">จำนวนน้อยไปมาก</option><option value="az">ชื่อ A–Z</option></select>
 <button onClick={()=>{query("");order("desc");go(0)}}>ล้างตัวกรอง</button></div>
 <p role="status">{rows.length?rows.length+" รายการ":"ไม่พบข้อมูล ลองเปลี่ยนคำค้นหา"}</p>
 <div className="overflow-x-auto"><table><thead><tr><th>ชื่อ</th><th>Repo</th><th>บัญชี</th><th>Stars</th><th>Forks</th><th>% ที่ทราบภาษา</th></tr></thead><tbody>{rows.slice(page*10,page*10+10).map(r=><tr key={r.name}><td><LanguageName name={r.name}/></td><td>{fmt(r.value)}</td><td>{fmt(r.owners)}</td><td>{fmt(r.stars)}</td><td>{fmt(r.forks)}</td><td>{pct(r.value,d.known)}</td></tr>)}</tbody></table></div>
 <div className="flex items-center justify-end gap-3 mt-4"><button disabled={!page} onClick={()=>go(page-1)}>ก่อนหน้า</button>{page+1}<button disabled={(page+1)*10>=rows.length} onClick={()=>go(page+1)}>ถัดไป</button></div></article>
}
export default function Dashboard({analysis,data,baseline,filters,summary,sessionMs,views}:{analysis?:Analysis,views?:FilterIndex,sessionMs:number,summary:boolean,data:Data,baseline?:Data,filters:Record<string,string>}){
 const router=useRouter()
 useEffect(()=>{
   // Use a server-calculated duration so clock skew cannot trigger a reload loop.
   const deadline=performance.now()+sessionMs
   const timer=setTimeout(()=>router.refresh(),sessionMs+500)
   const restore=(event:PageTransitionEvent)=>{if(event.persisted)router.refresh()}
   const resume=()=>{
     if(document.visibilityState==="visible" && performance.now()>=deadline)router.refresh()
   }
   window.addEventListener("pageshow",restore)
   document.addEventListener("visibilitychange",resume)
   return ()=>{
     clearTimeout(timer)
     window.removeEventListener("pageshow",restore)
     document.removeEventListener("visibilitychange",resume)
   }
 },[sessionMs,router])
 const path=usePathname()
 const i=Math.max(0,paths.indexOf(path.replace(/^\/|\/$/g,"")))
 const search=useSearchParams()
 const [pending,transition]=useTransition()
 const f:Record<string,string>={}
 for(const key of ["language","created_year","repository_type","account_segment","archived","min","max"]){
   const value=summary?search.get(key):filters[key]
   if(value)f[key]=value
 }
 const query=new URLSearchParams(f).toString()
 const full=baseline??data
 const view=views?filterView(views,full,query):null
 const d=i>=4?full:!summary?data:view?{...full,...view}:full
 function apply(next:string){
   if(query===next)return
   const url=path+(next?"?"+next:"")
   if(summary&&views&&filterView(views,full,next))window.history.pushState(null,"",url)
   else transition(()=>router.push(url,{scroll:false}))
 }
 function submit(event:React.FormEvent<HTMLFormElement>){
   event.preventDefault()
   const params=new URLSearchParams()
   for(const [key,value] of new FormData(event.currentTarget)){
     if(typeof value==="string"&&value)params.set(key,value)
   }
   apply(params.toString())
 }
 function clear(event:React.MouseEvent<HTMLAnchorElement>){
   if(event.ctrlKey||event.metaKey||event.shiftKey||event.altKey)return
   event.preventDefault()
   select({})
   setLanguages([])
   const form=event.currentTarget.closest("form")
   if(form&&!summary)form.reset()
   apply("")
 }
 function navigate(event:React.MouseEvent<HTMLAnchorElement>){
   if(event.button!==0||event.ctrlKey||event.metaKey||event.shiftKey||event.altKey)return
   event.preventDefault()
   const target=event.currentTarget.href
   if(target!==window.location.href)window.history.pushState(null,"",target)
   window.scrollTo(0,0)
   if(window.matchMedia("(max-width: 767px)").matches)set(false)
 }
 const [toggle,set]=useState(false), [metric,change]=useState(false)
 const [more,showMore]=useState(Boolean(f.min||f.max||f.archived||f.account_segment))
 const [selected,select]=useState(f)
 useEffect(()=>{
   const current=Object.fromEntries(new URLSearchParams(query))
   select(current)
   if(current.archived||current.account_segment)showMore(true)
 },[query])
 function update(key:string,value:string){
   if(!value)return select({...selected,[key]:""})
   const combined=["language","created_year","repository_type"].includes(key)
   select(combined?{language:selected.language||"",created_year:selected.created_year||"",repository_type:selected.repository_type||"",[key]:value}:{[key]:value})
 }
 const [rankingKey,rank]=useState<"owners"|"value"|"stars"|"forks">("value")
 const units={value:"Repo",owners:"บัญชี",stars:"Stars",forks:"Forks"}
 const leaders=[...d.languages].sort((a,b)=>b[rankingKey]-a[rankingKey])
 const [languages,setLanguages]=useState((f.language||"").split("|").filter(l=>d.options.includes(l)))
 const stats=[["Repositories",fmt(d.repos),"คลังโค้ดไม่ซ้ำ",FolderGit2],["บัญชีเจ้าของ",fmt(d.owners),"เจ้าของคลังไม่ซ้ำ",Users],["Stars",fmt(d.stars),"ยอดติดดาวรวม",Star],["Forks",fmt(d.forks),"ยอดแยกสำเนารวม",GitFork],["หมวดภาษา",fmt(d.languages.length),"ไม่รวม Unknown",CodeXml],["ระบุภาษาได้",pct(d.known,d.repos),fmt(d.known)+" Repo",ChartPie]] as const
 const suffix=query?"?"+query:""
 const a=d.audit
 const selects:[string,string,string[]][]=[["language","ภาษา",d.options],["created_year","ปีสร้าง",d.years],["repository_type","ประเภท",["Fork","Non-fork"]],["account_segment","กลุ่มบัญชีเดิม",d.segments],["archived","เก็บถาวร",["True","False"]]]
 const peak=Math.max(1,...d.yearly.map(y=>y.value))
 const yearly=<article className="year"><h2><CalendarDays size={18}/> Repository ตามปีที่สร้าง</h2><p>จำนวนคลังโค้ดตามปีสร้าง UTC · ปีแรกและปีสุดท้ายอาจไม่ครบปี</p>
 <div className="year-scroll"><div className="year-bars">{d.yearly.map(y=><div key={y.name} title={y.name+" · "+fmt(y.value)+" Repo"}>
 <strong>{fmt(y.value)}</strong><i style={{height:Math.max(2,y.value/peak*140)}}/><span>{y.name}</span></div>)}</div></div></article>
 const pie=[{name:"ระบุภาษาได้",value:d.known,fill:"#2962ed"},{name:"ไม่ระบุภาษา",value:d.missing,fill:"#16b8a6"}]
 const group=<article className="segments"><div className="row"><h2>การแบ่งกลุ่มตามจำนวน Repository</h2><select aria-label="หน่วยของกราฟ" value={Number(metric)} onChange={e=>change(e.target.value==="1")}><option value="0">จำนวนบัญชี</option><option value="1">จำนวน Repo</option></select></div><p>กลุ่มคงที่ตามจำนวน Repository ต่อบัญชีในชุดเต็ม · ยอดคำนวณหลังกรอง</p><Bars rows={d.groups.map(g=>({name:g.name,value:metric?g.repos:g.value}))} unit={metric?"Repo":"บัญชี"}/></article>
 const ranking=<article className="ranking">
  <div className="row"><h2><ChartBar/>ภาษายอดนิยม</h2>
   <div className="switcher" role="group" aria-label="จัดอันดับตาม">
    {(Object.keys(units) as (keyof typeof units)[]).map(k=><button key={k} aria-pressed={rankingKey===k} onClick={()=>rank(k)}>{units[k]}</button>)}
   </div>
  </div>
  <p>10 อันดับแรกตามจำนวน {units[rankingKey]} · ไม่รวม Unknown</p>
  <Bars language rows={leaders.slice(0,10).map(r=>({name:r.name,value:r[rankingKey]}))} unit={units[rankingKey]}/>
  {!d.languages.length&&<p>ไม่มี Repository ที่ระบุภาษา</p>}
  {!i&&<a onClick={navigate} href={"/languages"+suffix}>ดูตารางภาษาทั้งหมด <ArrowUpRight size={16}/></a>}
 </article>
 const coverage=<article className="coverage"><h2><PieIcon/>ความครบถ้วนของภาษา</h2><p>จาก {fmt(d.repos)} Repository ที่เลือก</p><div className="donut"><PieChart width={242} height={242}><Pie data={pie} dataKey="value" innerRadius={80} outerRadius={111} cornerRadius={5} paddingAngle={d.known&&d.missing?2:0} startAngle={90} endAngle={-270} isAnimationActive={false}/><Tooltip/></PieChart><div><strong>{pct(d.known,d.repos)}</strong><p>ระบุภาษาได้</p></div></div>{pie.map(x=><div className="legend" key={x.name}><i style={{background:x.fill}}/>{x.name}<strong>{fmt(x.value)}</strong>{pct(x.value,d.repos)}</div>)}</article>
 const limits=<div className="note"><Info size={18}/>ชุดข้อมูลนี้ไม่มีข้อมูลผู้ติดตามและตำแหน่งที่ตั้งของบัญชี</div>
 return <div className={toggle?"shell toggle":"shell"}>
 <aside><div className="brand"><ChartNoAxesCombined/>ภาพรวม GitHub</div><small>การวิเคราะห์</small>{names.map((name,j)=>{const Icon=icons[j];return <div key={name}>{j===6&&<small>ข้อมูลอ้างอิง</small>}<a onClick={navigate} aria-current={i===j?"page":undefined} href={"/"+paths[j]+suffix} ><Icon size={19}/>{name}</a></div>})}<div className="sidefoot"><Database size={18}/><div>ข้อมูลระยะที่ {analysis?4:2}<p>{d.version}</p></div></div></aside>
 {toggle&&<button className="veil" aria-label="ปิดเมนู" onClick={()=>set(false)}/>}
 <section><header><button aria-label="สลับเมนู" onClick={()=>set(!toggle)}><PanelLeft className="hidden md:block" size={20}/><Menu className="md:hidden" size={20}/></button><span className="crumb">ภาพรวม GitHub <ChevronRight size={14}/></span>{names[i]}<em>{analysis?"วิเคราะห์แล้ว · ภายในทีม":"ผ่านการทำความสะอาดแล้ว"}</em><form action={logout}><button className="logout" aria-label="ออกจากระบบ"><LogOut size={17}/><span>ออกจากระบบ</span></button></form></header>
 <main className={"screen-"+i}>
 <div className="heading">
  <div>
   {!i&&<div className="kicker">EGYPT · GITHUB ANALYTICS</div>}
   <h1>{i?names[i]:"ภาพรวม GitHub ในอียิปต์"}</h1>
   <p>{i<4?(summary?"กรองภาษา ปีสร้าง และประเภทพร้อมกันได้":"สำรวจคลังโค้ด ภาษา และกิจกรรมของบัญชีเจ้าของ"):"ข้อมูลอ้างอิงทั้งชุด · "+d.version}</p>
  </div>
  {!i&&<svg aria-hidden="true" className="horizon" viewBox="0 0 520 144">
   <defs>
    <linearGradient id="ridge" x2="0" y2="1"><stop stopColor="#7edbff"/><stop offset="1" stopColor="#2e64e8"/></linearGradient>
    <pattern id="gridline" width="20" height="14" patternUnits="userSpaceOnUse"><path d="M0 0H20L10 14Z" fill="none" stroke="#c6edff" strokeOpacity=".33"/></pattern>
   </defs>
   <circle cx="370" cy="78" r="55" fill="#64e5d8"/><circle cx="370" cy="78" r="64" stroke="#b3fff5" fill="none" opacity=".35"/>
   {[[413,61,107],[240,20,156],[118,84,85]].map(([x,y,w])=><g key={x}>
    <path d={`M${x} ${y}L${x-w} 144h${2*w}Z`} fill="url(#ridge)"/>
    <path d={`M${x} ${y}L${x+17} 144H${x+w}Z`} fill="#143e9b"/>
    <path d={`M${x} ${y}L${x-w} 144h${2*w}Z`} fill="url(#gridline)" stroke="#8bc9ff" strokeWidth=".7"/>
   </g>)}
   <path d="M0 144Q95 115 217 136T520 109V144" fill="#13357c"/>
   <path d="M5 109H74L130 53H207L240 20H282L356 94H445L520 19" fill="none" stroke="#8dfff0" strokeWidth="1.7"/>
   {[[74,109],[130,53],[240,20],[356,94],[445,94]].map(([x,y])=><circle key={x} cx={x} cy={y} r="4.5" fill="white" stroke="#46d8cd" strokeWidth="2"/>)}
  </svg>}
 </div>
 {i<4&&<><form onSubmit={submit} aria-busy={pending} key={i} className={more?"filters expanded":"filters"} method="get">

 {selects.map(([key,title,options])=>analysis&&key==="language"?<div className="multi" key={key}><label>ภาษา · เลือกได้หลายภาษา<select aria-label="ภาษา" value="" onChange={e=>{const v=e.target.value;setLanguages(v?[...languages,v]:[])}}><option value="" disabled>{languages.length?"เพิ่มภาษา":"ทั้งหมด"}</option>{options.filter(o=>!languages.includes(o)).map(o=><option key={o}>{o}</option>)}</select></label>{languages.length>0&&<input type="hidden" name="language" value={languages.join("|")}/>}</div>:<label key={key}>{title}<select name={key} {...(summary?{value:selected[key]||"",onChange:(e:React.ChangeEvent<HTMLSelectElement>)=>update(key,e.target.value)}:{defaultValue:f[key]||""})}><option value="">ทั้งหมด</option>{options.map(o=><option key={o} value={o}>{o==="True"?"ใช่":o==="False"?"ไม่ใช่":o}</option>)}</select></label>)}
 {!summary&&["min","max"].map((k,j)=><label key={k}>{j?"ดาวสูงสุด":"ดาวต่ำสุด"}<input type="number" min="0" name={k} defaultValue={f[k]} placeholder={j?"ไม่จำกัด":"0"}/></label>)}
 <button type="button" aria-label="ตัวกรองเพิ่มเติม" className="expand" aria-expanded={more} onClick={()=>showMore(!more)}><SlidersHorizontal size={16}/>{more?"ย่อ":"เพิ่มเติม"}{Object.keys(f).length>0&&<b>{Object.keys(f).length}</b>}</button>
 <button disabled={pending} type="submit"><Search size={16}/>{pending?"กำลังกรอง…":"กรองข้อมูล"}</button><a onClick={clear} href={"/"+paths[i]}><RotateCcw size={15}/>ล้างทั้งหมด</a>{analysis&&languages.length>0&&<div className="chips">{languages.map(l=><button key={l} type="button" aria-label={"ลบ "+l} onClick={()=>setLanguages(languages.filter(x=>x!==l))}>{l} ×</button>)}</div>}</form>
 {(i>0||!d.repos)&&<div className="row"><strong role="status">พบ {fmt(d.repos)} Repository · {fmt(d.owners)} บัญชี</strong><span>Unknown {fmt(d.missing)} Repo</span></div>}</>}
 {i<4&&!d.repos?<article>ไม่พบข้อมูลตามเงื่อนไข ลองเปลี่ยนตัวกรองหรือกดล้างทั้งหมด</article>:<>
 {!i&&<><div className="stats">{stats.map(([label,val,sub,Icon])=><article key={label}><div><Icon size={18}/>{label}</div><strong>{val}</strong><p>{sub}</p></article>)}</div><div className="charts">{ranking}{coverage}</div>{group}{yearly}{analysis&&<LiveStory data={d} filtered={!!query}/>}{limits}</>}
 {i===1&&<><div className="charts">{ranking}{coverage}</div><Languages key={query} data={d}/><p>บัญชีเดียวอาจพบในหลายภาษา จึงไม่ควรนำยอดบัญชีแต่ละภาษามาบวกกัน</p></>}
 {i===2&&<><article><h2>Repository ต่อบัญชี</h2><h1>เฉลี่ย {(d.repos/d.owners).toFixed(2)} · มัธยฐาน {d.median}</h1><p>จาก {fmt(d.owners)} บัญชีที่ตรงเงื่อนไข</p></article>{analysis&&<ActivityReport data={d} analysis={analysis}/>}{group}{limits}</>}
 {i===3&&<>{group}{analysis&&<Concentration analysis={analysis}/>}<article><h2>สัดส่วนจากผลกรอง</h2><div className="overflow-x-auto"><table><thead><tr><th>Repo ต่อบัญชี</th><th>บัญชี (%)</th><th>Repo (%)</th><th>Stars</th><th>Forks</th></tr></thead><tbody>{d.groups.map(g=><tr key={g.name}><td>{g.name}</td><td>{fmt(g.value)} ({pct(g.value,d.owners)})</td><td>{fmt(g.repos)} ({pct(g.repos,d.repos)})</td><td>{fmt(g.stars)}</td><td>{fmt(g.forks)}</td></tr>)}</tbody></table></div></article></>}

 </>}
 {i===4&&<article><h2>ผลการทำความสะอาดทั้งชุด</h2><table><tbody>{[["แถวดิบ",a.raw_shape[0]],["แถวที่นำออก",a.rows_removed_total],...(analysis?[["↳ ซ้ำทุกฟิลด์",analysis.removed[0]],["↳ คีย์ใช้ไม่ได้",analysis.removed[1]],["↳ คีย์ซ้ำส่วนเกิน",analysis.removed[2]]]:[]),["Repository หลังทำความสะอาด",d.repos],["คีย์ Repository ซ้ำ",a.duplicate_repository_ids],["ไม่ระบุภาษา",a.missing_language_count],["วันที่ต้องตรวจสอบ",a.date_consistency_flagged_rows],["ติดธง IQR",a.numeric_iqr_flagged_rows]].map(([k,v])=><tr key={k}><td>{k}</td><td>{fmt(Number(v))}</td></tr>)}</tbody></table><p>คงค่าที่ผิดสังเกตและติดธงไว้ การติดธงเพียงอย่างเดียวไม่ได้บ่งชี้ว่าข้อมูลผิด</p></article>}
 {i===5&&analysis&&<Findings analysis={analysis}/>}
 {i===5&&!analysis&&<>
   <Story title="บัญชีที่มีตั้งแต่ 51 คลังขึ้นไป" scope="ข้อมูลทั้งชุด"
     result={`กลุ่มนี้คิดเป็น ${pct(d.groups[4].value,d.owners)} ของบัญชี และมี ${pct(d.groups[4].repos,d.repos)} ของคลังทั้งหมด`}
     parts={[`มี ${fmt(d.groups[4].value)} บัญชี รวม ${fmt(d.groups[4].repos)} คลัง`,
       "บัญชีที่มีคลังจำนวนมากมีน้ำหนักสูงเมื่อเรานับทีละคลัง",
       "ดูสัดส่วนบัญชีเทียบกับสัดส่วนคลังในหน้ากลุ่มบัญชี แล้วอ่านมัธยฐานคู่กับค่าเฉลี่ย"]}
     source="cleaned_data.csv · สถิติพรรณนา"/>
   <Story title="ความครบถ้วนของข้อมูลภาษา" scope="ข้อมูลทั้งชุด"
     result={`ไม่ระบุภาษา ${fmt(d.missing)} จาก ${fmt(d.repos)} คลัง (${pct(d.missing,d.repos)})`}
     parts={[`จัดอันดับภาษาได้จาก ${fmt(d.repos-d.missing)} คลังที่ระบุภาษา`,
       "อันดับภาษาอาจเปลี่ยนได้หากทราบภาษาของคลังที่เหลือ",
       "ตรวจสัดส่วนคลังที่ระบุภาษาของแต่ละปีก่อนเปรียบเทียบอันดับข้ามปี"]}
     source="cleaned_data.csv · อันดับภาษาไม่รวมคลังที่ไม่ระบุภาษา"/>
   {limits}</>}
 {i===6&&<><article><h2>2_Egypt_Developers_GitHub.csv</h2><p>{summary?"ใช้ผลรวมที่ตรวจสอบก่อนส่งออกและตรวจ SHA-256 ของไฟล์สรุป":"ตรวจ SHA-256 กับ meta/manifest.json และเทียบยอดกับ baseline_kpi.json"} · ยังไม่ทราบวันเก็บข้อมูลที่ยืนยันแล้ว</p><p>{analysis?"repository_filter_data.csv":"cleaned_data.csv"} มีหนึ่งแถวต่อ Repository กรองแถวก่อนนับบัญชีเจ้าของไม่ซ้ำและรวม Stars กับ Forks แยกกัน บัญชีอาจเป็นองค์กร</p><p>ความครบถ้วนของภาษา = จำนวน Repository ที่ทราบภาษา ÷ จำนวนหลังกรอง โดยแยก Unknown ออกจากอันดับ</p><p>กลุ่มบัญชีอิงจำนวน Repository ในชุดเต็มเสมอ ปีอ้างอิงวันที่สร้าง UTC ดาวเป็นยอด ณ เวลาที่สังเกต ไม่ใช่ดาวที่ได้รับในปีนั้น</p></article>{limits}</>}
 {i===7&&<article><h2>วิธีใช้งาน</h2><p>1. {summary?"เลือกภาษา ปีสร้าง และประเภทพร้อมกันได้ ส่วนกลุ่มบัญชีและสถานะเก็บถาวรใช้แยกทีละตัว แล้วกดกรองข้อมูล":"กดตัวกรองเพิ่มเติมเพื่อดูทุกเงื่อนไข เลือกภาษา ปีสร้าง ประเภท กลุ่มบัญชี สถานะเก็บถาวร หรือช่วงดาวรวมค่าขอบ แล้วกดกรองข้อมูล"}</p><p>2. สี่หน้าแรกใช้ตัวกรองร่วมกัน เลือกล้างทั้งหมดเพื่อคืนค่า หน้าอื่นอ้างอิงชุดเต็ม</p><p>3. ในหน้าภาษา ค้นหาและเรียงเฉพาะตาราง หรือเลือก Unknown ในแถบกรองเพื่อดูยอดที่ขาดภาษา</p><p>4. สลับกราฟกลุ่มระหว่างบัญชีกับคลังโค้ด Stars คือยอดติดดาว Forks คือยอดแยกสำเนา</p>{analysis&&<><p>5. เลือกภาษาเพิ่มได้หลายรายการ ระบบรวมคลังที่ใช้ภาษาใดภาษาหนึ่ง แล้วจำกัดตามปีและเงื่อนไขอื่นร่วมกัน กด × เพื่อนำชื่อออกก่อนกดกรองอีกครั้ง</p><p>6. อ่าน What, So What และ Now What ใต้ข้อมูล ดูสิ่งที่พบ ความหมาย และข้อเสนอแนะ ป้ายข้อมูลทั้งชุดหมายถึงตัวกรองไม่มีผลต่อข้อค้นพบนั้น</p></>}</article>}
 <footer>ภาพรวม GitHub · Phase {analysis?4:2} · ใช้ภายในทีม<a onClick={navigate} href={"/methodology"+suffix}>ที่มาและวิธีคำนวณ</a></footer></main></section></div>
}
