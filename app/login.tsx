"use client"
import {useActionState,useState} from "react"
import {ChartNoAxesCombined,Eye,EyeOff,ArrowRight,LockKeyhole,UserRound,ShieldCheck,CodeXml,GitFork,Users} from "lucide-react"
import {login} from "./actions"

function Skyline(){
 return <svg className="skyline" viewBox="0 0 720 280" aria-hidden="true">
  <defs>
   <linearGradient id="face" x2="0" y2="1"><stop stopColor="#4e97ff"/><stop offset="1" stopColor="#194cb5"/></linearGradient>
   <linearGradient id="shade" x2="0" y2="1"><stop stopColor="#2862d6"/><stop offset="1" stopColor="#09215a"/></linearGradient>
   <pattern id="mesh" width="30" height="20" patternUnits="userSpaceOnUse"><path d="M0 0H30L15 20Z" fill="none" stroke="#bddeff" strokeOpacity=".23"/></pattern>
  </defs>
  <circle cx="484" cy="126" r="87" fill="#70e6e1" opacity=".82"/>
  <circle cx="484" cy="126" r="101" fill="none" stroke="#79e5ff" opacity=".35"/>
  {[[530,86,164],[285,30,233],[83,135,154]].map(([x,y,w])=><g key={x}>
   <path d={`M${x} ${y} L${x-w} 254 H${x+w}Z`} fill="url(#face)"/>
   <path d={`M${x} ${y} L${x+33} 254 H${x+w}Z`} fill="url(#shade)"/>
   <path d={`M${x} ${y} L${x-w} 254 H${x+w}Z`} fill="url(#mesh)" stroke="#85c8ff" strokeWidth=".8"/>
  </g>)}
  <path d="M0 215 Q140 185 315 231 T720 195 V280H0Z" fill="#123887"/>
  <path d="M0 232 Q220 286 456 222 T720 232V280H0Z" fill="#0b245c"/>
  <path d="M0 164H96L151 109H206L285 30H352L460 138H580L645 73H720" stroke="#8df7ee" strokeWidth="2" fill="none"/>
  {[[96,164],[206,109],[285,30],[460,138],[580,138],[645,73]].map(([x,y])=><g key={x}><circle cx={x} cy={y} r="11" fill="#6fede9" opacity=".22"/><circle cx={x} cy={y} r="4" fill="white" stroke="#6bf5ea" strokeWidth="2"/></g>)}
 </svg>
}

export default function Login({ready}:{ready:boolean}){
 const [error,action,pending]=useActionState(login,"")
 const [show,reveal]=useState(false)
 return <main className="login">
  <div className="intro">
   <div className="brand"><ChartNoAxesCombined/>ภาพรวม GitHub</div>
   <div className="intro-copy">
    <div className="eyebrow">EGYPT · GITHUB ANALYTICS</div>
    <h1>สำรวจข้อมูล GitHub<br/><span>ในชุดข้อมูลอียิปต์</span></h1>
    <p>ดูว่าคลังโค้ดใช้ภาษาใดบ้าง เปรียบเทียบกิจกรรมของแต่ละกลุ่มบัญชี และติดตามยอด Stars และ Forks ในที่เดียว</p>
    <ul><li><CodeXml/>ภาษาในโครงการ</li><li><Users/>กลุ่มบัญชี</li><li><GitFork/>Stars และ Forks</li></ul>
   </div>
   <Skyline/>
  </div>
  <div className="login-panel"><div className="login-box">
   <h2>เข้าสู่ระบบ</h2>
   <p>ใช้บัญชีที่ได้รับเพื่อเข้าดูแดชบอร์ด ภาพรวม GitHub</p>
   {ready?<form action={action}>
    <div><label htmlFor="username">ชื่อผู้ใช้</label>
     <div className="field"><UserRound/><input id="username" required name="username" placeholder="กรอกชื่อผู้ใช้" autoComplete="username" autoCapitalize="none"/></div>
    </div>
    <div><label htmlFor="password">รหัสผ่าน</label>
     <div className="field"><LockKeyhole/><input id="password" required name="password" placeholder="กรอกรหัสผ่าน" autoComplete="current-password" type={show?"text":"password"}/>
     <button type="button" aria-label={show?"ซ่อนรหัสผ่าน":"แสดงรหัสผ่าน"} onClick={()=>reveal(!show)}>{show?<EyeOff size={19}/>:<Eye size={19}/>}</button>
     </div>
    </div>
    {error&&<p role="alert">{error}</p>}
    <button disabled={pending} type="submit">{pending?"กำลังตรวจสอบ…":"เข้าสู่ระบบ"}<ArrowRight size={18}/></button>
   </form>:<p role="alert">ระบบยังไม่ได้ตั้งค่าบัญชี กรุณาติดต่อผู้ดูแลเว็บไซต์</p>}
   <p className="access"><ShieldCheck size={17}/>สำหรับผู้ได้รับสิทธิ์เข้าดูข้อมูลเท่านั้น</p>
  </div></div>
 </main>
}
