import Link from "next/link";
import {
  ArrowRight, ArrowUpRight, BellRing, Check, CheckCircle2, Clock3,
  GraduationCap, LayoutDashboard, ListChecks, ShieldCheck, Sparkles,
  Users, Workflow, Zap, TrendingUp, MessageCircle, CalendarCheck,
} from "lucide-react";

const features = [
  { icon: Users, title: "One home for every inquiry", copy: "Bring prospective students from calls, WhatsApp, social media and website forms into one organized workspace." },
  { icon: Workflow, title: "A pipeline your team can trust", copy: "See every student's journey, who owns the next step, and which conversations need attention." },
  { icon: CalendarCheck, title: "Follow-ups that actually happen", copy: "Schedule the next conversation, spot overdue tasks and keep promising leads from going cold." },
  { icon: TrendingUp, title: "A clearer view of growth", copy: "Understand inquiry volume, team activity and how interest moves toward enrollment." },
];

const stages = [
  { name: "New inquiry", count: 24, color: "violet", people: ["AM", "SK"] },
  { name: "Contacted", count: 18, color: "blue", people: ["JL", "FA"] },
  { name: "Interested", count: 12, color: "amber", people: ["RS", "AM"] },
  { name: "Enrolled", count: 9, color: "green", people: ["SK", "JL"] },
];

export default function HomePage() {
  return (
    <main className="cp-site">
      <header className="cp-nav">
        <Link href="/" className="cp-brand"><span className="cp-mark"><span /></span><span>classpath</span></Link>
        <nav className="cp-nav-links"><a href="#product">Product</a><a href="#workflow">How it works</a><a href="#features">Features</a></nav>
        <div className="cp-nav-actions"><Link href="/login" className="cp-login">Log in</Link><Link href="/register" className="cp-nav-cta">Get started <ArrowUpRight size={15}/></Link></div>
      </header>

      <section className="cp-hero">
        <div className="cp-hero-grid" />
        <div className="cp-hero-copy">
          <div className="cp-eyebrow"><span className="cp-eyebrow-pulse"/> THE ADMISSIONS WORKSPACE <span className="cp-eyebrow-line"/></div>
          <h1>Every inquiry<br/>deserves a <em>next step.</em></h1>
          <p>Classpath helps education teams capture leads, organize admissions and follow up at the right time — without the spreadsheet chaos.</p>
          <div className="cp-hero-actions"><Link href="/register" className="cp-button-primary">Build your workspace <ArrowRight size={17}/></Link><a href="#product" className="cp-button-quiet">See how it works <span>↓</span></a></div>
          <div className="cp-trust-line"><span><CheckCircle2 size={15}/> Made for academies and course providers</span><span><ShieldCheck size={15}/> Private team workspaces</span></div>
        </div>

        <div className="cp-visual" id="product">
          <div className="cp-orbit cp-orbit-a"/><div className="cp-orbit cp-orbit-b"/><div className="cp-visual-glow"/>
          <div className="cp-floating-chip cp-chip-top"><span className="cp-chip-icon"><MessageCircle size={15}/></span><span><b>New inquiry</b><small>Website form · just now</small></span><i/></div>
          <div className="cp-dashboard">
            <div className="cp-dash-sidebar">
              <div className="cp-dash-brand"><span className="cp-mark cp-mark-mini"><span /></span> classpath</div>
              <div className="cp-dash-label">WORKSPACE</div>
              <div className="cp-dash-nav active"><LayoutDashboard size={14}/> Overview</div>
              <div className="cp-dash-nav"><Users size={14}/> Leads <b>24</b></div>
              <div className="cp-dash-nav"><ListChecks size={14}/> Follow-ups</div>
              <div className="cp-dash-nav"><Workflow size={14}/> Pipeline</div>
              <div className="cp-dash-user"><span>AM</span><div><b>Alex Morgan</b><small>Workspace admin</small></div></div>
            </div>
            <div className="cp-dash-main">
              <div className="cp-dash-top"><div><small>MONDAY, 21 DECEMBER</small><h3>Admissions overview</h3></div><span className="cp-dash-live"><i/> Live workspace preview</span></div>
              <div className="cp-stat-grid"><div><small>Total inquiries</small><b>128</b><span><TrendingUp size={11}/> +12 this week</span></div><div><small>In progress</small><b>46</b><span>Across 4 stages</span></div><div><small>Enrolled</small><b>32</b><span>Current intake</span></div></div>
              <div className="cp-pipeline"><div className="cp-panel-title"><b>Admissions pipeline</b><small>Lead overview</small></div><div className="cp-stage-grid">{stages.map((stage)=><div className="cp-stage" key={stage.name}><div className="cp-stage-top"><span>{stage.name}</span><b>{stage.count}</b></div><div className={"cp-stage-bar "+stage.color}/><div className="cp-stage-people">{stage.people.map((p,i)=><i key={i}>{p}</i>)}</div></div>)}</div></div>
              <div className="cp-followup"><span className="cp-followup-icon"><BellRing size={15}/></span><div><b>Follow-up due today</b><small>Call Jordan Lee · Digital Marketing</small></div><span className="cp-due">TODAY</span></div>
            </div>
          </div>
          <div className="cp-floating-chip cp-chip-bottom"><span className="cp-success-check"><Check size={15}/></span><span><b>Next step scheduled</b><small>No promising lead left behind.</small></span></div>
          <div className="cp-visual-caption"><Sparkles size={13}/> A clearer picture of every admission.</div>
        </div>
        <div className="cp-scroll-note">SCROLL TO EXPLORE <span>↓</span></div>
      </section>

      <section className="cp-audience"><span>BUILT FOR THE PEOPLE BEHIND</span><div><b>Academies</b><i/><b>Training centres</b><i/><b>Course providers</b><i/><b>Education businesses</b></div></section>

      <section className="cp-section cp-features" id="features">
        <div className="cp-section-intro"><div className="cp-section-kicker">LESS ADMIN. MORE MOMENTUM.</div><h2>Admissions, without<br/><em>the loose ends.</em></h2><p>All the moving parts between a student's first question and their first day — finally working together.</p></div>
        <div className="cp-feature-grid">{features.map(({icon:Icon,title,copy},i)=><article className="cp-feature" key={title}><div className="cp-feature-top"><span><Icon size={20}/></span><small>0{i+1}</small></div><h3>{title}</h3><p>{copy}</p><div className="cp-feature-arrow"><ArrowUpRight size={16}/></div></article>)}</div>
      </section>

      <section className="cp-workflow" id="workflow"><div className="cp-workflow-inner">
        <div className="cp-workflow-copy"><div className="cp-section-kicker">A FLOW THAT MAKES SENSE</div><h2>From first hello<br/>to <em>enrolled.</em></h2><p>No more guessing who spoke to a student last or what should happen next. Every lead has a place, an owner and a next step.</p><Link href="/register" className="cp-inline-link">See what your team can do <ArrowRight size={16}/></Link></div>
        <div className="cp-flow-list"><div className="cp-flow-line"/>{[{n:"01",t:"Capture",d:"Bring every inquiry into one shared view.",ic:MessageCircle},{n:"02",t:"Organize",d:"Move students through a clear admissions pipeline.",ic:Workflow},{n:"03",t:"Follow up",d:"Assign owners and schedule the next conversation.",ic:Clock3},{n:"04",t:"Understand",d:"See activity and spot what needs attention.",ic:TrendingUp}].map(({n,t,d,ic:Icon})=><div className="cp-flow-item" key={n}><span className="cp-flow-number">{n}</span><span className="cp-flow-icon"><Icon size={18}/></span><div><b>{t}</b><small>{d}</small></div><CheckCircle2 size={16} className="cp-flow-check"/></div>)}</div>
      </div></section>

      <section className="cp-bottom-cta"><div className="cp-cta-decoration"><div/><div/><div/></div><div className="cp-section-kicker">YOUR NEXT INTAKE STARTS HERE</div><h2>Give every inquiry<br/>a way forward.</h2><p>Make your admissions process easier to see, manage and improve.</p><Link href="/register" className="cp-button-primary">Create your workspace <ArrowRight size={17}/></Link><small>Set up your workspace and bring your team together.</small></section>

      <footer className="cp-footer"><Link href="/" className="cp-brand"><span className="cp-mark"><span/></span><span>classpath</span></Link><p>Thoughtful admissions management for education teams.</p><div><Link href="/login">Log in</Link><Link href="/register">Get started</Link></div><small>© {new Date().getFullYear()} Classpath. All rights reserved.</small></footer>
    </main>
  );
}
