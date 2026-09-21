"use client";
import Link from "next/link";
import { useState } from "react";
import { ArrowUpRight, ArrowRight, Check, Circle, Pause, Play, Menu, X } from "lucide-react";
import { Wordmark } from "@/components/ui/wordmark";
import { Ribbon } from "@/components/marketing/ribbon";
import { Cta } from "@/components/marketing/sections/cta";
import type { RegionOption } from "@/lib/regions";
import { messages } from "@/lib/messages";
const views = {
  Today: { label: "Make room for the work.", rows: [["01", "Book the CNC slot", "Tomorrow"], ["02", "Review the front wing", "Design"], ["03", "Finish the sponsor deck", "Marketing"]], href: "today" },
  Plan: { label: "A shared path to race day.", rows: [["06", "CAD freeze", "In progress"], ["08", "Machining", "Up next"], ["12", "Portfolio draft", "Planned"]], href: "plan" },
  Car: { label: "Every iteration, together.", rows: [["v4", "Front wing", "Latest version"], ["v3", "Body development", "Under review"], ["v2", "Wheel assembly", "Tested"]], href: "car" },
};
export function RefinedLanding({ regions }: { regions: RegionOption[] }) {
  const [view, setView] = useState<keyof typeof views>("Today");
  const [paused,setPaused] = useState(false);
  const [menu,setMenu] = useState(false);
  const current = views[view];
  return <main className="refined-landing" id="top">
    <header className="landing-nav"><Wordmark href="/"/><nav aria-label="Main navigation"><a href="#workspace">The workspace</a><a href="#beta">Early access</a><Link href="/login">Sign in</Link></nav><Link className="pill-action" href="/preview">Explore <ArrowUpRight size={16}/></Link><button className="mobile-menu" aria-label={menu ? "Close menu" : "Open menu"} aria-expanded={menu} onClick={()=>setMenu(!menu)}>{menu ? <X/> : <Menu/>}</button>{menu && <div className="landing-mobile-links"><a href="#workspace" onClick={()=>setMenu(false)}>The workspace</a><a href="#beta" onClick={()=>setMenu(false)}>Early access</a><Link href="/login">Sign in</Link></div>}</header>
    <section className="refined-hero">
      <div className="hero-art"><Ribbon paused={paused}/></div>
      <div className="hero-copy"><p className="eyebrow"><span/>THE WORK BEHIND THE RACE</p><h1>Small car.<br/>Whole team.<br/><em>One direction.</em></h1><Link href="/preview" className="pill-action primary-action">Explore the workspace <ArrowUpRight size={19}/></Link></div>
      <div className="hero-foot"><span>A home for ambitious student teams.</span><button onClick={()=>setPaused(!paused)} aria-label={paused ? "Resume animation" : "Pause animation"}>{paused ? <Play size={14}/> : <Pause size={14}/>}</button><span>DESIGN · BUILD · COMPETE</span></div>
    </section>
    <section id="workspace" className="landing-product"><div className="product-heading"><p className="eyebrow">ONE TEAM. A CLEARER VIEW.</p><h2>Less chasing.<br/><span>More making.</span></h2></div>
      <div className="product-preview"><div className="preview-topline"><Wordmark href="/preview"/><span>Sample workspace</span><Link href="/preview" aria-label="Open interactive workspace"><ArrowUpRight size={20}/></Link></div><div className="product-preview-body"><div className="product-view-nav" role="tablist" aria-label="Workspace preview">{(Object.keys(views) as (keyof typeof views)[]).map(key=><button key={key} role="tab" id={`preview-tab-${key}`} aria-controls="preview-panel" aria-selected={view===key} tabIndex={view===key ? 0 : -1} onKeyDown={event=>{const keys=Object.keys(views) as (keyof typeof views)[];const index=keys.indexOf(key);const next=event.key==="ArrowRight" ? keys[(index+1)%keys.length] : event.key==="ArrowLeft" ? keys[(index+keys.length-1)%keys.length] : event.key==="Home" ? keys[0] : event.key==="End" ? keys[keys.length-1] : undefined;if(next){event.preventDefault();setView(next);document.getElementById(`preview-tab-${next}`)?.focus();}}} onClick={()=>setView(key)}>{key}<ArrowRight size={16}/></button>)}</div><div className="product-view" id="preview-panel" role="tabpanel" aria-labelledby={`preview-tab-${view}`}><p className="eyebrow">YOUR TEAM / {view.toUpperCase()}</p><h3>{current.label}</h3><div className="product-rows" key={view}>{current.rows.map(([id,title,status],i)=><Link href={`/preview/${current.href}`} key={id}><span className="demo-check">{i===0 ? <Check size={13}/> : <Circle size={13}/>}</span><span className="demo-id">{id}</span><strong>{title}</strong><small>{status}</small><ArrowUpRight size={15}/></Link>)}</div><Link className="text-action" href={`/preview/${current.href}`}>Try it with sample data <ArrowRight size={16}/></Link></div></div></div>
    </section>
    <Cta regions={regions}/>
    <footer className="refined-footer"><Wordmark href="/"/><span>Built around the team.</span><span className="refined-copyright">© {new Date().getFullYear()} {messages.app.name}</span><Link href="/privacy">Privacy</Link><Link href="/terms">Terms</Link><a href="#top">Back to top ↑</a></footer>
  </main>;
}
