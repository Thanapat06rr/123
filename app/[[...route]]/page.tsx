import Login from "../login"
import {configured,sessionExpiry} from "../session"
import {redirect} from "next/navigation"
import {summaryData,filterViews} from "../summary"
import Dashboard from "../dashboard"
import {internalData,internalMode,loadData} from "../clean"
import {notFound} from "next/navigation"
export const dynamic="force-dynamic"
export default async function Page({params,searchParams}:{searchParams:Promise<Record<string,string|string[]>>,params:Promise<{route?:string[]}>}){
 const path=(await params).route?.join("/")??""
 const index=["","languages","activity","segmentation","data-quality","insights","methodology","user-guide"].indexOf(path)
 if(index<0&&path!=="login") notFound()
 const expires=await sessionExpiry()
 if(!expires)return <Login ready={configured}/>
 if(path==="login")redirect("/")

 const internal=internalMode()
 const filters:Record<string,string>={}
 const search=await searchParams
 for(const key of ['language','created_year','repository_type','account_segment','archived','min','max']){
   const v=search[key]
   if(internal&&key==="language"&&v===""){filters[key]="__empty__";continue}
   if(internal&&key==="language"&&Array.isArray(v)){
     filters[key]=v.filter(Boolean).join("|")
     continue
   }
   if(typeof v==='string'&&v.length&&v.length<(internal?4096:100)&&(!['min','max'].includes(key)||/^\d+$/.test(v))) filters[key]=v
 }
 try {
   const summary=!internal&&process.env.DASHBOARD_SUMMARY_ONLY==="yes"
   const read=summary?summaryData:loadData
   const handoff=internal?internalData(filters):undefined
   const data=handoff?.data??read(filters)
   if(!data)return <main><article><h2>ไม่มีผลสรุปสำหรับเงื่อนไขนี้</h2><p>เลือกภาษา ปีสร้าง และประเภทร่วมกันได้ ส่วนกลุ่มบัญชีและสถานะเก็บถาวรใช้แยกทีละตัว</p><a href={"/"+path}>ล้างทั้งหมด</a></article></main>
   const baseline=Object.keys(filters).length ? handoff?.full??read({}) : undefined
   const sessionMs=expires-Date.now()
   if(sessionMs<=0)return <Login ready={configured}/>
   return <Dashboard analysis={handoff?.analysis} views={summary?filterViews():undefined} sessionMs={sessionMs} summary={summary} key={JSON.stringify(filters)} filters={filters} data={data} baseline={baseline}/>
 } catch(error) {
   console.error("Dashboard data load failed",error)
   const message=error instanceof Error ? error.message : ""
   const file=message.match(/^Integrity: ([\w/.-]+)$/)?.[1]
   const missing=error instanceof Error && "code" in error && error.code==="ENOENT"
   const reason=file ? "ขนาดหรือ SHA-256 ของ "+file+" ไม่ตรงกับ meta/manifest.json"
     : message==="Summary integrity" ? "ไฟล์สรุปไม่ผ่านการตรวจ SHA-256 กรุณาสร้างไฟล์สรุปใหม่"
     : missing ? "ไม่พบไฟล์ที่จำเป็นในชุดข้อมูลที่เลือก"
     : message==="Baseline mismatch" ? "ยอดรวมไม่ตรงกับ baseline_kpi.json"
     : "อ่านหรือตรวจสอบข้อมูลไม่สำเร็จ ดูรายละเอียดในบันทึกเซิร์ฟเวอร์"
   return <main><article role="alert"><h2>โหลดข้อมูลไม่ได้</h2><p>{reason}</p>
     <form className="mt-4" method="get">
       {Object.entries(filters).map(([name,value])=><input key={name} type="hidden" name={name} value={value}/>)}
       <button type="submit">ลองอีกครั้ง</button>
     </form>
   </article></main>
 }
}
