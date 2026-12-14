# คำขอข้อมูลจากทีมเว็บไซต์ · WEB PHASE 1

ทุกคำขอเป็น Pending ภายในโครงการ ยังไม่ได้ส่งออกภายนอก ชื่อฟิลด์และชนิดต่อไปนี้เป็นข้อเสนอเพื่อให้ทีม Data ตรวจและยืนยันก่อนใช้ ห้ามเปลี่ยนนิยาม KPI เอง

|ID / Priority|Feature และเหตุผล|ไฟล์และ schema ที่เสนอ|หน่วยและวิธีรวม|Filters|
|---|---|---|---|---|
|D01 Critical|ตรวจฐาน KPI ให้ตรงก่อนเปิดการ์ด|phase1_summary.json, language_summary.json, engagement_bounds.json และ kpi.json ระบุ metric, grain, formula เป็นข้อความ และ value หรือ lower/upper เป็นตัวเลข พร้อม denominator|ทั้งชุด แยก raw กับ simulated ระบุวิธีเลือกค่าต่ำสุดและสูงสุดต่อคีย์ก่อนรวม และนโยบาย null|Baseline คงที่|
|D02 Critical|เลี่ยงการนับซ้ำและรองรับตัวกรองร่วม|cleaned_data.csv ภายในเท่านั้น และ dashboard_data.json ที่ตัดข้อมูลระบุตัวตน มี repo_id, owner_id แบบรหัสแทน, language ข้อความหรือ null, created_at เวลา ISO, fork/archived boolean, stargazers_count/forks_count จำนวนเต็มไม่ติดลบหรือ null|หนึ่งแถวต่อ repo_id กรองก่อนนับคีย์และเจ้าของไม่ซ้ำ รวมค่าที่ทราบพร้อมจำนวนที่ขาด|ภาษา ปีสร้าง สถานะ fork กลุ่มบัญชี archived ช่วงดาว|
|D03 High|จัดอันดับภาษาและตรวจความครอบคลุม|language_preliminary.csv และส่วนภาษาใน dashboard_data.json มี language, category, year, fork, repositories, accounts, stars, forks และ missing_language_by_group.csv|ภาษา × ปี × fork แยกประเภทตามทีม Data นับบัญชีใหม่จาก D02 ทุกครั้งที่รวมข้ามกลุ่ม ระบุฐาน known/all|ภาษา ปี fork ตามมิติที่ส่ง|
|D04 High|Scatter, Pearson, Spearman และ Pareto ต้องใช้ค่าคู่|account_activity_summary.csv, account_segments_preliminary.csv และผล EDA ใน dashboard_data.json มี owner_id แบบรหัสแทน, repositories, stars, forks จำนวนเต็ม, segment ข้อความ และวิธีจัดอันดับเมื่อค่าเท่ากัน|หนึ่งแถวต่อบัญชี รวมจาก repo ที่ไม่ซ้ำ ขอจำนวนคู่สมบูรณ์และวิธีจัดการค่าสุดโต่ง|กลุ่มบัญชี ยืนยันว่าจัดกลุ่มก่อนหรือหลังกรอง เงื่อนไขอื่นต้องคำนวณใหม่จาก D02|
|D05 High|หลักฐานคุณภาพและที่มา|date_coverage.csv, objective_coverage_final.csv, data_provenance.json, before_after_stats.json, quality_report.json ระบุ field, rule, status, source, cutoff, before, after และจำนวนที่ได้รับผล|ต่อกฎและระยะงาน เทียบฐานเดียวกัน ระบุแถวที่ซ้อนกัน|ระยะงานและกฎเฉพาะตาราง|
|D06 Critical|ตรวจผลก่อนเปิด FINAL|verification_report.json, filter_reference_cases.json มี case_id, version, filters แบบ object, expected KPI และผลรายกราฟ, tolerance, status|ต่อกรณี ขอไม่กรอง กรองร่วม ขอบช่วงดาว ภาษาไม่ทราบ ไม่มีผล และ reset พร้อมผลที่ทีม Data คำนวณอิสระ|ครบทุกตัวที่รองรับ|
|D07 Medium|ข้อค้นพบที่ตรวจย้อนกลับได้|insights.json มี what, so_what, now_what, metric, source, scope, limitations, version|ต่อข้อค้นพบ อ้าง KPI ที่ผ่านการตรวจ|แสดงตามขอบเขตที่ยืนยันเท่านั้น|
|D08 Low มีเงื่อนไข|ตอบโจทย์ผู้ติดตามและพื้นที่เมื่อได้รับอนุญาต|JSON แยกส่วน ขอหลักฐานสิทธิ์ แหล่งที่มา วันอ้างอิง และ coverage ก่อนรับ followers จำนวนเต็มหรือ null ต่อรหัสบัญชี และ region แบบรวมกลุ่มพร้อมจำนวนบัญชี|จับคู่ followers กับผลรวมรายบัญชี ณ ช่วงที่เทียบกันได้ พื้นที่ต้องผ่านเกณฑ์ปกปิดกลุ่มเล็กของทีม|เฉพาะมิติที่ได้รับอนุญาต หากไม่มีให้แจ้งว่าไม่มี|

## คำถามที่ต้องปิดก่อนใช้ตัวเลข

1. ขอผลกระทบของแถวผิดรูปและรายการภาษาแบบ URL ต่อ 218 ค่าดิบ เทียบ 217 หมวดอ้างอิง พร้อมตารางเทียบชื่อ เช่น MATLAB และนโยบาย Unknown ขอฐานยืนยัน 134,230 และ 65,980 แยกจากแถวดิบ
2. ขอวิธีตัดสิน 177 กลุ่มขัดแย้งและผลกระทบต่อช่วง Stars/Forks ยืนยันวิธีจัดการคีย์หายและค่าตัวเลขว่าง
3. ยืนยันเกณฑ์ missing ของ description และ name รวมถึงวันตัดข้อมูล เขตเวลา และการตีความวันที่ของ fork

## การส่งมอบทุกครั้ง

ส่งเฉพาะชุดที่ตรวจแล้วทันทีที่พร้อม แยกโฟลเดอร์รายเวอร์ชัน เก็บชุดเดิม แนบ manifest.json พร้อม SHA-256 รายไฟล์และต้นทาง วันสร้าง Phase, Data Version, PRELIMINARY / CLEANED / ANALYZED / FINAL, team_handoff.md, change log พร้อมผลกระทบ, ข้อจำกัดและผลตรวจ รวม data_dictionary.csv และ data_contract.md ระบุชนิด คีย์ grain, nullable, สูตร KPI, วิธีรวม ตัวกรอง ข้อมูลหาย การปัดเศษ และ baseline/dynamic แจ้งก่อนเปลี่ยนสัญญา

ทีมเว็บเปลี่ยนสถานะเป็น Delivered เมื่อรับไฟล์ และ Verified เมื่อผ่าน hash, schema, privacy, reconciliation และกรณีทดสอบที่เกี่ยวข้อง หากสร้างไม่ได้ให้ระบุเหตุผลและขอบเขตที่ยังใช้ได้
