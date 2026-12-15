"use server"
import {redirect} from "next/navigation"
import {authenticate,clearSession} from "./session"

export async function login(_previous:string,form:FormData){
 const username=form.get("username"),password=form.get("password")
 if(typeof username!=="string" || typeof password!=="string" ||
    !(await authenticate(username.trim(),password))){
   return "ชื่อผู้ใช้หรือรหัสผ่านไม่ถูกต้อง"
 }
 redirect("/")
}
export async function logout(){
 await clearSession()
 redirect("/login")
}
