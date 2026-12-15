# GitScope · ข้อมูลภายใน Phase 4 และหลัก 3W

เปิด http://localhost:3100/insights ใน Docker Desktop โดยใช้ docker compose up -d --build --wait ที่รากโปรเจกต์ หรือ http://localhost:3000/insights เมื่อรัน Next.js ในเครื่อง ต้องมี .env.local และโฟลเดอร์ website_data/ ที่มีโครงสร้างเดิม Docker ใช้ bind mount แบบอ่านอย่างเดียว อิมเมจไม่มีชุดข้อมูล Phase 4 และไม่ควรย้ายชุดนี้ไปไว้ใน public เมื่อเปลี่ยนชุดข้อมูลให้ restart เซิร์ฟเวอร์เพื่ออ่านไฟล์ใหม่

โหมดภายในอ่านข้อมูลหลังตรวจ session และ manifest ใช้ shared/baseline_kpi.json ตรวจฐาน ตัวกรองคำนวณจาก internal_only/repository_filter_data.csv ฝั่งเซิร์ฟเวอร์ นับบัญชีไม่ซ้ำหลังกรองและคงกลุ่มบัญชีเดิม ข้อมูลสรุปทั้งชุดมาจาก shared/primary_insights.json และรายงาน Cell 10, 11, 14, 15 ข้อเสนอแนะและข้อจำกัดของ 3W เรียบเรียงเป็นภาษาไทยสำหรับเว็บ

ใช้ node verify-handoff.mjs ตรวจ backend แล้ว node check-handoff.mjs ตรวจ Docker ใน Edge ผลอยู่ใน web_handoff/internal/ ซึ่งละเว้นจาก Git รายงานชุดนี้ใช้ภายในเท่านั้น โหมดสรุปบน Vercel ยังคงใช้ข้อมูลเวอร์ชันเดิม

## เอกสารอ้างอิงระบบเดิม

# GitScope · Phase 2 Cleaning · 1.0.0-cleaned

เปิด http://localhost:3000 ภายในเครื่อง ถ้าพอร์ตว่างใช้ npm run dev หรือ npm run build แล้ว npm start ติดตั้งใหม่ด้วย npm ci ใช้ Node 26 ในการทดสอบ

วาง phase2_cleaning/ ที่รากโครงการนอก public และเก็บเฉพาะในทีม ห้ามเผยแพร่ชุดข้อมูลรายแถว ชุดนี้ยังไม่อนุมัติให้เผยแพร่สาธารณะ ระบบอ่าน app/clean.ts แทน app/data.ts ของ Phase 1 ซึ่งเก็บไว้เทียบย้อนหลัง

ตรวจ SHA-256 รายไฟล์ตาม meta/manifest.json เมื่อเริ่มอ่าน แล้วโหลดคอลัมน์ที่จำเป็นไว้ในหน่วยความจำฝั่งเซิร์ฟเวอร์ เมื่อเปลี่ยนเวอร์ชันให้ตรวจสัญญาและรีสตาร์ต กรองก่อนรวมและคำนวณบัญชีไม่ซ้ำใหม่ทุกครั้ง ยึดกลุ่มบัญชีเดิมของชุดเต็ม

- node verify.mjs เทียบ F01–F06 รายงานใน web_handoff/phase2_validation.json
- npm run typecheck และ npm run build ตรวจ TypeScript และ build
- node check-ui.mjs เมื่อเซิร์ฟเวอร์ทำงาน ใช้ Edge เทียบการ์ดทั้งหกกรณี ทดสอบส่งฟอร์ม ล้างตัวกรอง ตรวจหน้าล้นที่ 375px ทั้ง 8 หน้า และบันทึก web_handoff/phase2_overview.png

ผ่านการทดสอบข้างต้น ยังรอ EDA, dashboard_data.json, insights.json และผลตรวจขั้นสุดท้าย ไม่มีข้อมูล Followers หรือ Location

## โหมดสรุปสำหรับ Vercel

เมื่อ VERCEL=1 หรือ DASHBOARD_MODE=summary หรือไม่มีโฟลเดอร์ phase2_cleaning ตอน build ระบบใช้ app/summary.json ที่นำเข้าฝั่งเซิร์ฟเวอร์ ตรวจ SHA-256 ของ payload ก่อนอ่าน กรองภาษา ปีสร้าง และประเภทร่วมกันได้ ส่วนกลุ่มบัญชีและสถานะเก็บถาวรใช้ทีละตัว ไม่มีตัวกรองช่วงดาว หากเปิดลิงก์ที่ไม่มีผลสรุป ระบบแจ้งให้ล้างเงื่อนไข ไม่แสดงยอดชุดเต็มแทน

สร้างผลสรุปใหม่จากเครื่องที่มีชุดข้อมูลครบด้วย node verify.mjs แล้ว node export-dashboard.mjs ตรวจความเป็นส่วนตัวและการอนุมัติก่อนเผยแพร่ รวมไฟล์ app/summary.json ในชุด build เมื่ออนุมัติแล้วเท่านั้น ห้ามเพิ่ม phase2_cleaning ลง Git หรือ public ไฟล์ .vercelignore กันไฟล์ต้นทางจากการส่งด้วย CLI

เมื่อมีไฟล์ต้นทางในเครื่องและไม่ได้เลือกโหมดสรุป ระบบจะตรวจ manifest และใช้ตัวกรองเต็มรูปแบบตามเดิม หากตรวจไม่ผ่านจะรายงานปัญหาโดยไม่สลับโหมด

## บัญชีเข้าชม

ใช้บัญชีเดียวแบบอ่านอย่างเดียว ตั้งค่า LOGIN_USERNAME, LOGIN_PASSWORD (สุ่มอย่างน้อย 16 ตัวอักษร) และ SESSION_SECRET (สุ่มอย่างน้อย 32 ตัวอักษร แยกจากรหัสผ่าน) ใน .env.local สำหรับเครื่องนี้ อย่า commit ไฟล์นี้ บน Vercel ให้ใส่ทั้งสามค่าใน Project Settings → Environment Variables ของ Production ก่อน deploy ใหม่ ห้ามใช้คำนำหน้า NEXT_PUBLIC_ หากขาดค่าใด ระบบจะปิดการเข้าใช้

เปิด /login หรือเส้นทางแดชบอร์ดเพื่อเข้าสู่ระบบ เซสชันมีอายุ 8 ชั่วโมง ปุ่มออกจากระบบลบคุกกี้เบราว์เซอร์นี้ เปลี่ยน SESSION_SECRET แล้ว deploy ใหม่เพื่อยกเลิกเซสชันทุกเครื่อง ส่งเฉพาะชื่อผู้ใช้และรหัสผ่านให้กรรมการผ่านช่องทางส่วนตัว ห้ามส่ง SESSION_SECRET

การป้องกันครอบคลุมเฉพาะเว็บเวอร์ชันที่มีระบบนี้ ตรวจสิทธิ์เข้าถึง GitHub แยกต่างหาก รวมถึงไฟล์ app/summary.json และ deployment รุ่นก่อนหน้า
