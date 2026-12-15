import "@fontsource/inter/latin-600.css"
import "@fontsource/inter/latin-400.css"
import "@fontsource/noto-sans-thai/thai-400.css"
import "@fontsource/noto-sans-thai/thai-600.css"
import "./styles.css"
import "./login.css"
export const metadata={title:"ภาพรวม GitHub | Egypt GitHub Analytics"}
export default function Layout({children}:{children:React.ReactNode}){
 return <html lang="th"><body>{children}</body></html>
}
