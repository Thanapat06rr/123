"use client"
export default function ErrorView({reset}:{reset:()=>void}){
 return <article role="alert">โหลดข้อมูลไม่ได้ กรุณาตรวจไฟล์ใน phase2_cleaning และ SHA-256 ใน meta/manifest.json <button onClick={reset}>ลองอีกครั้ง</button></article>
}
