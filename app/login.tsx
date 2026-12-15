"use client"
import {useActionState,useState} from "react"
import {ChartNoAxesCombined,Eye,EyeOff,ArrowRight,LockKeyhole} from "lucide-react"
import {login} from "./actions"

export default function Login({ready}:{ready:boolean}){
 const [error,action,pending]=useActionState(login,"")
 const [show,reveal]=useState(false)
 return <main className="login">
  <article>
   <div className="brand"><ChartNoAxesCombined/>GitScope</div>
   <h1>เข้าสู่ระบบ</h1>
   <p>Egypt GitHub Developers Analytics</p>
   {ready?<form action={action}>
    <label>ชื่อผู้ใช้<input required name="username" autoComplete="username" autoCapitalize="none"/></label>
    <label>รหัสผ่าน<span>
     <input required name="password" autoComplete="current-password" type={show?"text":"password"}/>
     <button type="button" aria-label={show?"ซ่อนรหัสผ่าน":"แสดงรหัสผ่าน"} onClick={()=>reveal(!show)}>{show?<EyeOff size={18}/>:<Eye size={18}/>}</button>
    </span></label>
    {error&&<p role="alert">{error}</p>}
    <button disabled={pending} type="submit">{pending?"กำลังตรวจสอบ…":"เข้าสู่ระบบ"}<ArrowRight size={18}/></button>
   </form>:<p role="alert">ระบบยังไม่ได้ตั้งค่าบัญชี กรุณาติดต่อผู้ดูแลเว็บไซต์</p>}
   <p className="access"><LockKeyhole size={14}/>สำหรับผู้ได้รับสิทธิ์เข้าดูข้อมูล</p>
  </article>
 </main>
}
