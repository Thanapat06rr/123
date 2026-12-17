import {chromium} from 'playwright-core'
import assert from 'node:assert/strict'
import fs from 'node:fs'
const browser=await chromium.launch({channel:"msedge"})
try{
 const page=await browser.newPage({viewport:{width:1440,height:1000}})
 page.setDefaultTimeout(7000)
 const errors=[]
 page.on('pageerror',e=>errors.push(e.message))
 const url="http://localhost:3000/"
 process.loadEnvFile(".env.local")
 await page.goto(url+"languages")
 await page.fill('[name=username]',process.env.LOGIN_USERNAME)
 await page.fill('[name=password]','incorrect')
 await page.click('button[type=submit]')
 await page.waitForSelector('main [role=alert]')
 await page.fill('[name=username]',process.env.LOGIN_USERNAME)
 await page.fill('[name=password]',process.env.LOGIN_PASSWORD)
 await page.click('button[type=submit]')
 await page.waitForSelector('.stats',{timeout:30000})
 const cases=JSON.parse(fs.readFileSync('phase2_cleaning/reports/filter_reference_cases.json')).cases
 for(const c of cases){
  const response=await page.goto(url+"?"+new URLSearchParams(c.filters))
  assert.equal(response.status(),200)
  const html=await response.text()
  assert(!/(acct_|repo_)[0-9a-f]{24}/.test(html))
  await page.waitForSelector('main')
  if(c.expected.repository_count){
   const values=await page.locator('.stats strong').allTextContents()
   assert.deepEqual(values.slice(0,5),['repository_count','owner_account_count','total_stars','total_forks','unique_known_languages'].map(k=>c.expected[k].toLocaleString('en-US')))
   assert.equal(values[5],c.expected.known_language_pct.toFixed(2)+'%')
  }else await page.waitForSelector('text=ไม่พบข้อมูลตามเงื่อนไข')
  if(c.case_id==="F01"&&!fs.existsSync("website_data"))await page.screenshot({path:"web_handoff/phase2_overview.png",fullPage:true})
  console.log(c.case_id)
 }
 await page.goto(url)
 await page.selectOption('select[name=language], select[aria-label=ภาษา]','JavaScript')
 await page.click('button[type=submit]')
 await page.waitForSelector('.stats >> text=25,129')
 await page.click('text=ล้างทั้งหมด')
 await page.waitForSelector('.stats >> text=200,210')
 for(const path of ['','languages','activity','segmentation','data-quality','insights','methodology','user-guide']){
  await page.setViewportSize({width:375,height:812})
  await page.goto(url+path)
  await page.waitForSelector('main')
  assert(await page.evaluate(()=>document.documentElement.scrollWidth<=375),path)
  console.log(path)
 }
 await page.click('.logout')
 await page.waitForSelector('[name=password]')
 for(const path of ['','languages','activity','segmentation','data-quality','insights','methodology','user-guide']){
   const response=await page.request.get(url+path)
   const html=await response.text()
   assert(html.includes('name="password"')&&!html.includes('200,210')&&!html.includes('173352'))
 }
 console.log("Login, logout and protected routes OK")
 assert.deepEqual(errors,[])
}finally{await browser.close()}
