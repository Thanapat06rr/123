import {chromium} from "playwright-core"
import fs from "node:fs"
import assert from "node:assert/strict"
process.loadEnvFile(".env.local")
const dir="web_handoff/internal/"
const {results}=JSON.parse(fs.readFileSync(dir+"validation.json"))
const url="http://localhost:3100/"
const browser=await chromium.launch({channel:"msedge"})
const report={cases:[],screens:[],errors:[]}
try{
 const p=await browser.newPage({viewport:{width:1440,height:960}})
 p.setDefaultTimeout(20000)
 p.on("pageerror",e=>report.errors.push(e.name))
 await p.goto(url+"login",{waitUntil:"networkidle"})
 assert.match(await p.title(),/^ภาพรวม GitHub/)
 assert.equal(await p.locator(".brand").textContent(),"ภาพรวม GitHub")
 await p.fill("#username",process.env.LOGIN_USERNAME)
 await p.fill("#password",process.env.LOGIN_PASSWORD)
 const start=performance.now()
 await p.click('button[type=submit]')
 await p.waitForSelector(".stats")
 report.loginToDashboardMs=Math.round(performance.now()-start)
 await p.waitForSelector(".story")
 assert.equal(await p.locator(".story .finding-result + .steps").count(),1)
 await p.click('.switcher button:has-text("Stars")')
 assert.equal(await p.locator(".ranking .language-name").first().innerText(),"Python")
 await p.click('.switcher button:has-text("Forks")')
 assert.equal(await p.locator(".ranking .language-name").first().innerText(),"Python")
 for(const c of results){
   const t=performance.now()
   const response=await p.goto(url+"?"+new URLSearchParams(c.q))
   const html=await response.text()
   assert(!/(acct_|repo_)[a-f0-9]{24}/.test(html))
   if(c.expected.repository_count){
     await p.waitForSelector(".stats")
     const v=await p.locator(".stats strong").allTextContents()
     assert.deepEqual(v,["repository_count","account_count","total_stars","total_forks","unique_known_languages"].map(k=>c.expected[k].toLocaleString("en-US")).concat(c.expected.language_coverage_pct.toFixed(2)+"%"),c.id)
   }else await p.waitForSelector("text=ไม่พบข้อมูลตามเงื่อนไข")
   report.cases.push({id:c.id,ms:Math.round(performance.now()-t),status:"PASS"})
 }
 await p.goto(url)
 await p.selectOption('[aria-label="ภาษา"]',"JavaScript")
 await p.selectOption('[aria-label="ภาษา"]',"Python")
 const filterTime=performance.now()
 await p.click('.filters button[type=submit]')
 await p.waitForSelector('.stats >> text='+results[12].expected.repository_count.toLocaleString("en-US"))
 report.multiFilterMs=Math.round(performance.now()-filterTime)
 await p.click('.filters a')
 await p.waitForSelector('.stats >> text=200,210')
 for(const width of [1440,768,375]){
   await p.setViewportSize({width,height:960})
   for(const path of ["","languages","activity","segmentation","data-quality","insights","methodology","user-guide"]){
     await p.goto(url+path)
     await p.waitForSelector('main h1')
     assert.doesNotMatch(await p.locator("body").innerText(),/GitScope|\b(?:3W|W3)\b|\?{3}/i)
     if(path==="insights"){
       assert.equal(await p.locator(".story .finding-result + .steps").count(),7)
       assert.equal(await p.locator(".story").count(),7)
       assert.equal(await p.locator(".step-key").count(),21)
     }
     if(path==="segmentation")assert.equal(await p.locator(".matrix h3").count(),4)
     if(path==="activity")await p.waitForSelector("text=0.0823")
     const overflow=await p.evaluate(()=>document.documentElement.scrollWidth>innerWidth)
     report.screens.push({width,path,overflow})
     if(width!==768&&["","insights","activity","segmentation"].includes(path))await p.screenshot({path:dir+(path||"overview")+width+".png",fullPage:true})
   }
 }
 await p.goto(url+"insights")
 await p.selectOption('[aria-label="เลือกข้อค้นพบ"]',"P18_02")
 assert.equal(await p.locator(".story").count(),1)
 await p.click(".logout")
 await p.waitForSelector("#username")
 assert.equal(report.errors.length,0)
 console.log(report.cases.length,report.screens.filter(x=>x.overflow),report.loginToDashboardMs,report.multiFilterMs)
}finally{
 fs.writeFileSync(dir+"browser.json",JSON.stringify(report,null,2))
 await browser.close()
}
