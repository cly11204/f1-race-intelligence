import type {Metadata} from "next";
import Navbar from "@/components/layout/navbar";
import Footer from "@/components/layout/footer";
import "./globals.css";
export const metadata:Metadata={title:{default:"APEX — Race Intelligence",template:"%s | APEX"},description:"Experimental 2027 Formula 1 forecasts powered by historical data and machine learning.",openGraph:{title:"APEX — Race Intelligence",description:"Explore experimental race and championship forecasts.",type:"website",siteName:"APEX"},twitter:{card:"summary",title:"APEX — Race Intelligence",description:"Experimental motorsport forecasts."}};
export default function RootLayout({children}:Readonly<{children:React.ReactNode}>){return <html lang="en"><body><Navbar/><main className="min-h-screen">{children}</main><Footer/></body></html>;}
