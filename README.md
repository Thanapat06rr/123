# GitScope · Phase 2 Cleaning · 1.0.0-cleaned

เปิด http://localhost:3000 ภายในเครื่อง ถ้าพอร์ตว่างใช้ npm run dev หรือ npm run build แล้ว npm start ติดตั้งใหม่ด้วย npm ci ใช้ Node 26 ในการทดสอบ

วาง phase2_cleaning/ ที่รากโครงการนอก public และเก็บเฉพาะในทีม ห้ามเผยแพร่ชุดข้อมูลรายแถว ชุดนี้ยังไม่อนุมัติให้เผยแพร่สาธารณะ ระบบอ่าน app/clean.ts แทน app/data.ts ของ Phase 1 ซึ่งเก็บไว้เทียบย้อนหลัง

ตรวจ SHA-256 รายไฟล์ตาม meta/manifest.json เมื่อเริ่มอ่าน แล้วโหลดคอลัมน์ที่จำเป็นไว้ในหน่วยความจำฝั่งเซิร์ฟเวอร์ เมื่อเปลี่ยนเวอร์ชันให้ตรวจสัญญาและรีสตาร์ต กรองก่อนรวมและคำนวณบัญชีไม่ซ้ำใหม่ทุกครั้ง ยึดกลุ่มบัญชีเดิมของชุดเต็ม

- node verify.mjs เทียบ F01–F06 รายงานใน web_handoff/phase2_validation.json
- npm run typecheck และ npm run build ตรวจ TypeScript และ build
- node check-ui.mjs เมื่อเซิร์ฟเวอร์ทำงาน ใช้ Edge เทียบการ์ดทั้งหกกรณี ทดสอบส่งฟอร์ม ล้างตัวกรอง ตรวจหน้าล้นที่ 375px ทั้ง 8 หน้า และบันทึก web_handoff/phase2_overview.png

ผ่านการทดสอบข้างต้น ยังรอ EDA, dashboard_data.json, insights.json และผลตรวจขั้นสุดท้าย ไม่มีข้อมูล Followers หรือ Location
