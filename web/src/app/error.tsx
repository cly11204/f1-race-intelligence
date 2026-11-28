"use client";
import Link from "next/link";
export default function ErrorPage({reset}:{error:Error & {digest?:string};reset:()=>void}){
 return <section className="apex-container py-24"><p className="eyebrow text-accent">Forecast unavailable</p><h1 className="mt-4 text-4xl font-bold">Something went wrong.</h1><p className="mt-4 text-muted">The forecast could not be displayed. Try again or return to the overview.</p><div className="mt-8 flex gap-4"><button onClick={reset} className="rounded-md bg-accent px-5 py-3 text-white">Try again</button><Link href="/" className="rounded-md border border-border px-5 py-3">Overview</Link></div></section>;
}
