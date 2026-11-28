"use client";
import Link from "next/link";
import {usePathname} from "next/navigation";
import {Activity} from "lucide-react";
import {NAVIGATION} from "@/lib/constants";
export default function Navbar(){const pathname=usePathname();return <header className="sticky top-0 z-50 border-b border-border bg-background/95 backdrop-blur"><div className="apex-container flex flex-wrap items-center justify-between gap-4 py-5"><Link href="/" className="flex items-center gap-3"><Activity className="text-accent"/><div><div className="text-3xl font-black italic tracking-tighter">APEX<span className="text-accent">.</span></div><div className="eyebrow">Race Intelligence</div></div></Link><nav className="flex flex-wrap gap-5">{NAVIGATION.map(n=><Link key={n.href} href={n.href} aria-current={pathname===n.href?"page":undefined} className={`text-sm ${pathname===n.href?"text-accent":"text-muted hover:text-white"}`}>{n.label}</Link>)}</nav><span className="eyebrow hidden lg:block">2027 / Forecast</span></div></header>;}
