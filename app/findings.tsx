import {useState} from "react"
import {ArrowRight,Eye,Lightbulb} from "lucide-react"
import type {Data,Analysis} from "./clean"
const fmt=(n:number)=>n.toLocaleString("en-US")
const percent=(n:number,t:number)=>(100*n/t).toFixed(2)+"%"
const steps=[
 ["What","พบอะไร",Eye],["So What","สำคัญอย่างไร",Lightbulb],["Now What","ทำอะไรต่อ",ArrowRight]
] as const

export function Story({title,parts,source,scope,result}:{result:string,title:string,parts:string[],source:string,scope:string}){
 return <article className="story">
   <div className="row"><h2>{title}</h2><span className="scope">{scope}</span></div>
   <p className="finding-result">{result}</p>
   <div className="steps">{steps.map(([key,label,Icon],i)=><div key={key}>
     <div className="step-key"><Icon size={17}/>{key}</div>
     <h3>{label}</h3><p>{parts[i]}</p>
   </div>)}</div>
   <p className="evidence">{source}</p>
 </article>
}

const observations:Record<string,string>={
 P18_01:"ข้อมูลที่ตัดออกมีสัดส่วนไม่ถึง 1% ของจำนวนคลังเดิม",
 P18_02:"JavaScript นำด้านจำนวนคลัง ส่วน Python นำด้านยอดดาวรวม",
 P18_03:"ความสัมพันธ์ตามอันดับสูงกว่าความสัมพันธ์เชิงเส้น",
 P18_04:"บัญชีที่เหลือประมาณ 90% ได้รับดาวรวมกันไม่ถึง 10%",
 P18_05:"กลุ่มนี้มีสัดส่วนคลังมากกว่าสัดส่วนบัญชีเกือบห้าเท่า",
 P18_06:"คลัง Non-fork มีอัตราได้รับดาวมากกว่า Fork ประมาณสองเท่า",
 P18_07:"ในชุดข้อมูลนี้ ปี 2020 มีคลังที่สร้างใหม่มากที่สุด"
}

const notes:Record<string,string[]>={
 P18_01:["แม้เก็บแถวได้เกือบครบ แต่ข้อมูลภาษาที่ยังว่างทำให้ตีความอันดับได้เฉพาะกลุ่มที่ระบุภาษา","ตรวจสัดส่วนที่ขาดในแต่ละปีและประเภทก่อนเปรียบเทียบ พร้อมรายงานฐานที่ใช้เสมอ","การเก็บข้อมูลได้มากไม่ได้รับรองความถูกต้องทุกช่อง"],
 P18_02:["จำนวนคลังสะท้อนความแพร่หลาย ส่วนยอดดาวสะท้อนความสนใจที่สะสมมา จึงได้ผู้นำต่างกัน","สลับอันดับภาษาเป็น Repo, บัญชี, Stars และ Forks แล้วเทียบขนาดตัวอย่างก่อนเลือกภาษาที่จะศึกษา","อันดับภาษาไม่รวม Unknown และยอดดาวอาจกระจุกอยู่ในคลังขนาดใหญ่"],
 P18_03:["บัญชีที่มีคลังมากมักมีอันดับดาวสูงขึ้น แต่จำนวนคลังอย่างเดียวอธิบายยอดดาวแบบเส้นตรงได้น้อย","อ่านยอดดาวคู่กับดาวต่อคลังและมัธยฐาน แล้วเปรียบเทียบบัญชีที่มีจำนวนคลังใกล้กัน","ความสัมพันธ์นี้ไม่ยืนยันว่าการสร้างคลังเพิ่มทำให้ได้ดาวเพิ่ม"],
 P18_04:["บัญชีที่ได้รับดาวมากเพียงบางส่วนอาจดึงค่าเฉลี่ยสูงเกินกว่าจะใช้แทนบัญชีทั่วไป","แสดงมัธยฐานควบคู่กับค่าเฉลี่ย และตรวจสัดส่วนดาวของกลุ่มบนในหน้ากลุ่มบัญชี","การจัดอันดับตามดาวไม่ใช้วัดทักษะของเจ้าของบัญชี"],
 P18_05:["ถ้านับทุกคลังเท่ากัน กลุ่มเจ้าของที่มีคลังจำนวนมากจะมีน้ำหนักสูงในผลรวม","สลับหน่วยระหว่างบัญชีกับ Repo เพื่อดูว่าภาพรวมเปลี่ยนไปอย่างไร","จำนวนคลังไม่ได้บอกคุณภาพโค้ด"],
 P18_06:["สัดส่วน Fork ที่ต่างกันอาจทำให้การเปรียบเทียบอัตราติดดาวข้ามภาษาเปลี่ยนไป","เลือกภาษาและปีเดียวกัน แล้วเปรียบเทียบ Fork กับ Non-fork ในหน้ากิจกรรม","อายุคลังและปัจจัยอื่นอาจมีผล จึงยังอธิบายเหตุและผลไม่ได้"],
 P18_07:["จำนวนคลังที่พบในแต่ละปีต่างกัน การเทียบยอดดาวรวมข้ามปีจึงขึ้นกับขนาดกลุ่มด้วย","ตรวจจำนวนคลังรายเดือนและดาวต่อคลัง โดยระวังปีแรกและปีสุดท้ายที่อาจเก็บไม่ครบ","นับตามปีสร้างของคลังที่พบในชุดนี้ ไม่ครอบคลุมประวัติ GitHub ทั้งหมด"]
}

export function Findings({analysis}:{analysis:Analysis}){
 const [choice,set]=useState("all")
 return <>
  <article className="row"><div><h2>จากข้อค้นพบสู่การตัดสินใจ</h2>
    <p>ผลวิเคราะห์ทั้งชุด {analysis.insights.length} เรื่อง · คงที่เมื่อเปลี่ยนตัวกรอง</p></div>
    <select aria-label="เลือกข้อค้นพบ" value={choice} onChange={e=>set(e.target.value)}>
      <option value="all">ทุกเรื่อง</option>
      {analysis.insights.map(x=><option key={x.insight_id} value={x.insight_id}>{x.title_th}</option>)}
    </select>
  </article>
  {analysis.insights.filter(x=>choice==="all"||x.insight_id===choice).map(x=>{
    const [meaning,action,limit]=notes[x.insight_id]
    return <Story key={x.insight_id} title={x.title_th} scope="ข้อมูลทั้งชุด"
      result={x.finding_th} parts={[observations[x.insight_id],meaning,action]} source={x.source+" · "+x.insight_id+" · "+limit}/>
  })}
 </>
}

export function LiveStory({data:d,filtered}:{data:Data,filtered:boolean}){
 const e=d.engagement!
 const first=d.languages[0]
 return <Story title="อ่านผลการติดดาว" scope={filtered?"ตามตัวกรอง":"ข้อมูลทั้งชุด"}
   result={`จาก ${fmt(d.repos)} คลัง มี ${fmt(e.starred)} คลังที่ได้อย่างน้อยหนึ่งดาว คิดเป็น ${percent(e.starred,d.repos)}`}
   parts={[`มี ${fmt(d.repos-e.starred)} คลังที่ยังไม่ได้รับดาว`,
   `เฉลี่ย ${(d.stars/d.repos).toFixed(2)} ดาวต่อคลัง ยอดดาวรวมจึงควรอ่านคู่กับสัดส่วนคลังที่ได้ดาว`,
   first?`ลองเทียบ Fork กับ Non-fork ของ ${first.name} ในปีเดียวกัน แล้วดูอัตราติดดาวในหน้ากิจกรรม`:"ตรวจความครบถ้วนของข้อมูลภาษา ก่อนเปรียบเทียบกับคลังที่ระบุภาษาได้"]}
   source="คำนวณจาก repository_filter_data.csv · ดาวเป็นยอดสะสม ณ เวลาที่สังเกต"/>
}

const pairs:Record<string,string>={A01:"คลัง × Stars",A02:"คลัง × Forks",A03:"Stars × Forks",R01:"Stars × Forks"}
export function ActivityReport({data:d,analysis}:{data:Data,analysis:Analysis}){
 const e=d.engagement!
 const [dimension,setDimension]=useState("age")
 const [monthly,toggle]=useState(false)
 const series=monthly?e.months:d.yearly
 const max=Math.max(1,...series.map(x=>x.value))
 return <>
 <article><div className="row"><h2>การมีส่วนร่วมตามประเภทคลัง</h2><span className="scope">ตามตัวกรอง</span></div>
 <p>มี Fork อย่างน้อยหนึ่งครั้ง {fmt(e.forked)} คลัง ({percent(e.forked,d.repos)}) · Open issues รวม {fmt(e.issues)} รายการ</p>
 {e.types.map(t=><div className="rate" key={t.name}><div className="row"><strong>{t.name}</strong><span>{fmt(t.starred)} จาก {fmt(t.total)} คลังได้ดาว · {percent(t.starred,t.total)}</span></div><progress value={t.starred} max={t.total}/></div>)}
 <p>นับคลังที่มีดาวอย่างน้อยหนึ่งดวงภายในแต่ละประเภท · สเกล 0–100%</p></article>
 <article><div className="row"><h2>จำนวนคลังตามเวลาที่สร้าง</h2><button onClick={()=>toggle(!monthly)}>ดูราย{monthly?"ปี":"เดือน"}</button></div>
 <p>เฉพาะช่วงที่พบคลังตามตัวกรอง · เลื่อนแนวนอนเพื่อดูทุกช่วง</p>
 <div className="year-scroll"><div className="year-bars">{series.map(x=><div key={x.name} title={fmt(x.value)+" Repo"}><strong>{fmt(x.value)}</strong><i style={{height:Math.max(2,140*x.value/max)}}/><span>{x.name}</span></div>)}</div></div></article>
 <article><div className="row"><h2>อัตราติดดาวตามลักษณะคลัง</h2><span className="scope">ข้อมูลทั้งชุด · คงที่</span></div>
 <div className="switcher"><button aria-pressed={dimension==="age"} onClick={()=>setDimension("age")}>อายุ (วัน)</button><button aria-pressed={dimension==="size"} onClick={()=>setDimension("size")}>ขนาด (KB)</button></div>
 <table><thead><tr><th>ช่วง{dimension==="age"?"อายุ":"ขนาด"}</th><th>คลัง</th><th>มีดาว</th><th>สัดส่วน</th></tr></thead>
 <tbody>{analysis.factors.filter(f=>f.dimension===dimension).map(x=><tr key={x.group}><td>{x.group.replace(" days"," วัน")}</td><td>{fmt(x.repos)}</td><td>{fmt(x.starred)}</td><td>{x.rate.toFixed(2)}%</td></tr>)}</tbody></table>
 <p>Cell 15 · {dimension==="age"?`อายุเทียบกับเวลาล่าสุดที่พบในข้อมูล เมื่อปรับให้มีโครงสร้างอายุเดียวกัน อัตราติดดาวของ Fork อยู่ที่ ${analysis.adjustedFork.toFixed(2)}% และ Non-fork ${analysis.adjustedNonfork.toFixed(2)}% ผลต่างนี้ไม่ยืนยันเหตุและผล`:"หน่วย KB เป็นการตีความเบื้องต้นของทีมข้อมูล ขนาดไฟล์ไม่ใช่ตัวชี้วัดคุณภาพ"}</p></article>
 <article><div className="row"><h2>ความสัมพันธ์ของกิจกรรมและการมีส่วนร่วม</h2><span className="scope">ข้อมูลทั้งชุด · คงที่</span></div>
 <div className="overflow-x-auto"><table><thead><tr><th>ตัวแปร</th><th>ระดับ</th><th>จำนวนคู่</th><th>Pearson</th><th>Spearman</th></tr></thead>
 <tbody>{analysis.correlations.map(c=><tr key={c.id}><td>{pairs[c.id]}</td><td>{c.id.startsWith("A")?"บัญชี":"คลัง"}</td><td>{fmt(c.n)}</td>{[c.pearson,c.spearman].map((n,j)=><td key={j} style={{backgroundColor:"rgba(45,108,245,"+Math.abs(n)*0.23+")"}}>{n.toFixed(4)}</td>)}</tr>)}</tbody></table></div>
 <p>Cell 10 · Pearson วัดความสัมพันธ์เชิงเส้น ส่วน Spearman วัดความสัมพันธ์ของอันดับ ค่ามีช่วง −1 ถึง 1 สีเข้มขึ้นตามขนาดความสัมพันธ์ ไม่ยืนยันเหตุและผล</p></article>
 </>
}

export function Concentration({analysis}:{analysis:Analysis}){
 return <><article><div className="row"><h2>จำนวนคลังกับดาวต่อคลัง</h2><span className="scope">ข้อมูลทั้งชุด · คงที่</span></div>
 <p>กลุ่มคลังมากมีมากกว่า {analysis.volumeCut} คลังต่อบัญชี กลุ่มอัตราสูงมีดาวต่อคลังตั้งแต่ {analysis.rateCut.toFixed(4)} โดยประมาณ</p>
 <div className="matrix">{analysis.matrix.map(m=><div key={String(m.volume)+String(m.rate)}><h3>{m.volume?"คลังมาก":"คลังน้อย"} · {m.rate?"อัตราสูง":"อัตราต่ำ"}</h3>
 <strong>{fmt(m.accounts)} บัญชี</strong><p>ได้รับ {m.share.toFixed(2)}% ของดาวทั้งหมด</p></div>)}</div>
 <p>Cell 14 · เกณฑ์กลุ่มใช้ยอดดาวในการแบ่ง จึงไม่ควรตีความว่าจำนวนคลังเป็นสาเหตุของยอดดาว</p></article>
 <article><div className="row"><h2>การกระจุกตัวของกิจกรรม</h2><span className="scope">ข้อมูลทั้งชุด · คงที่</span></div>
 <p>จัดอันดับบัญชีใหม่ตามแต่ละตัวชี้วัด แล้วดูส่วนแบ่งของบัญชี 20% แรก</p>
 {analysis.concentration.map(x=><div className="rate" key={x.key}><div className="row"><strong>{x.key==="repository_count"?"Repositories":x.key==="total_stars"?"Stars":"Forks"} · {x.share.toFixed(2)}%</strong><span>Gini {x.gini.toFixed(4)}</span></div>
 <progress value={x.share} max={100}/><p>ใช้ {fmt(x.accounts)} บัญชีแรกเพื่อให้ถึง 80% ของยอดรวม</p></div>)}
 <p>Cell 11 · Gini ใกล้ 1 หมายถึงยอดกระจุกในบัญชีจำนวนน้อย</p></article></>
}
