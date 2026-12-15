import {cookies} from "next/headers"
import {createHmac,randomBytes,timingSafeEqual,createHash} from "node:crypto"

const name="gitscope_session"
const seconds=8*60*60
const username=process.env.LOGIN_USERNAME
const password=process.env.LOGIN_PASSWORD
const secret=process.env.SESSION_SECRET
export const configured=Boolean(username && password && password.length>=16 && secret && secret.length>=32)
export function equal(a:string,b:string){
 const digest=(s:string)=>createHash("sha256").update(s).digest()
 return timingSafeEqual(digest(a),digest(b))
}
function sign(body:string){
 return createHmac("sha256",secret!).update(JSON.stringify([username,password,body])).digest("base64url")
}
export async function sessionExpiry(){
 if(!configured)return 0
 const token=(await cookies()).get(name)?.value
 if(!token)return 0
 const [end,nonce,sig,...extra]=token.split(".")
 if(extra.length||!nonce||!sig||!Number.isSafeInteger(+end)||+end<=Date.now())return 0
 return equal(sign(end+"."+nonce),sig)?+end:0
}
export async function authenticate(user:string,pass:string){
 if(!configured)return false
 const userOK=equal(user,username!)
 const passOK=equal(pass,password!)
 if(!userOK||!passOK)return false
 const body=(Date.now()+seconds*1000)+"."+randomBytes(18).toString("base64url")
 ;(await cookies()).set(name,body+"."+sign(body),{
   httpOnly:true,sameSite:"lax",secure:process.env.NODE_ENV==="production",path:"/",maxAge:seconds
 })
 return true
}
export async function clearSession(){
 ;(await cookies()).delete(name)
}
