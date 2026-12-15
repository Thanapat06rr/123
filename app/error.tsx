"use client"

export default function ErrorView({error}:{error:Error & {digest?:string}}){
 return <main><article role="alert">
  <h2>เปิดหน้านี้ไม่ได้</h2>
  <p>ลองโหลดหน้าใหม่เพื่อรับเว็บเวอร์ชันล่าสุด ตัวกรองในลิงก์จะยังอยู่</p>
  {error.digest && <p>รหัสข้อผิดพลาด {error.digest}</p>}
  <div className="mt-4 flex gap-4">
   <button onClick={()=>window.location.reload()}>ลองอีกครั้ง</button>
   <a href="/">กลับหน้าภาพรวม</a>
  </div>
 </article></main>
}
