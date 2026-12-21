import Link from "next/link";
import {
  ArrowRight, ArrowUpRight, BellRing, Check, CheckCircle2, ChevronRight,
  Clock3, LayoutDashboard, ListChecks, ShieldCheck,
  Users, Workflow, Zap,
} from "lucide-react";

const features = [
  { icon: Users, title: "Every inquiry, in one place", copy: "Bring leads from calls, social media, website forms and messages into one organized workspace." },
  { icon: Workflow, title: "A clear admissions pipeline", copy: "See where every prospective student stands, from first inquiry to enrollment." },
  { icon: Clock3, title: "Follow up at the right time", copy: "Schedule next steps, spot overdue follow-ups and keep conversations moving." },
  { icon: LayoutDashboard, title: "Know what is working", copy: "Get a useful view of inquiries, conversions and your team's progress." },
];
const steps = [
  ["01", "Capture", "Add inquiries as they arrive, whatever channel they came from."],
  ["02", "Organize", "Track each prospective student through your admissions stages."],
  ["03", "Follow through", "Assign ownership and schedule the next conversation."],
];

export default function HomePage() {
  return (
    <main className="marketing-page">
      <header className="marketing-nav">
        <Link href="/" className="marketing-brand" aria-label="Classpath home"><img src="https://imgs.search.brave.com/FdBothJwyMBhVtoiGNL4Uea-7Pw_3LOPos3e_cnm2cw/rs:fit:860:0:0:0/g:ce/aHR0cHM6Ly90My5m/dGNkbi5uZXQvanBn/LzAxLzQ0LzUwLzM2/LzM2MF9GXzE0NDUwMzY5N19lckZUZ0lX/YzhQbklvREliRTFr/UVJmZHdjdDJobTU0/Ry5qcGc" alt="Classpath logo" className="classpath-logo" /><span>classpath</span></Link>
        <nav className="marketing-nav-links" aria-label="Main navigation"><a href="#features">Features</a><a href="#how-it-works">How it works</a></nav>
        <div className="marketing-nav-actions"><Link href="/login" className="marketing-login">Log in</Link><Link href="/register" className="marketing-nav-cta">Get started <ArrowUpRight size={15}/></Link></div>
      </header>
      <section className="marketing-hero">
        <div className="marketing-hero-copy">
          <div className="marketing-kicker"><span className="marketing-kicker-dot"/> THE ADMISSIONS WORKSPACE FOR EDUCATION TEAMS</div>
          <h1>Turn more inquiries into <span>enrollments.</span></h1>
          <p className="marketing-hero-description">Stop losing prospective students in scattered chats and spreadsheets. Classpath gives your team one clear place to manage leads, follow-ups and the path to enrollment.</p>
          <div className="marketing-hero-actions"><Link href="/register" className="marketing-primary">Start organizing admissions <ArrowRight size={17}/></Link><a href="#features" className="marketing-secondary">Explore features <ChevronRight size={16}/></a></div>
          <div className="marketing-proof"><span><CheckCircle2 size={15}/> Built for academies and training providers</span><span><ShieldCheck size={15}/> Your workspace stays private</span></div>
        </div>
        <div className="marketing-preview-wrap" aria-label="Illustrative product dashboard preview">
          <div className="marketing-glow"/>
          <div className="marketing-preview">
            <div className="preview-sidebar">
              <div className="preview-brand"><img src="https://imgs.search.brave.com/FdBothJwyMBhVtoiGNL4Uea-7Pw_3LOPos3e_cnm2cw/rs:fit:860:0:0:0/g:ce/aHR0cHM6Ly90My5m/dGNkbi5uZXQvanBn/LzAxLzQ0LzUwLzM2/LzM2MF9GXzE0NDUwMzY5N19lckZUZ0lX/YzhQbklvREliRTFr/UVJmZHdjdDJobTU0/Ry5qcGc" alt="" className="classpath-logo-small" /> classpath</div>
              <div className="preview-nav active"><LayoutDashboard size={13}/> Overview</div><div className="preview-nav"><Users size={13}/> Leads</div><div className="preview-nav"><ListChecks size={13}/> Follow-ups</div><div className="preview-nav"><Workflow size={13}/> Pipeline</div>
              <div className="preview-sidebar-bottom"><span className="preview-avatar">AM</span><span>Alex Morgan<small>Workspace admin</small></span></div>
            </div>
            <div className="preview-main">
              <div className="preview-topline"><div><small>YOUR WORKSPACE</small><strong>Admissions overview</strong></div><span className="preview-live"><i/> Example view</span></div>
              <div className="preview-metrics"><div><small>Total inquiries</small><strong>128</strong><em>Across all channels</em></div><div><small>In progress</small><strong>46</strong><em>Need a next step</em></div><div><small>Enrolled</small><strong>32</strong><em>This intake</em></div></div>
              <div className="preview-panel"><div className="preview-panel-head"><strong>Admissions pipeline</strong><small>Illustrative data</small></div>
                <div className="preview-stage"><span>New inquiry</span><b>28</b><i style={{width:"82%"}}/></div><div className="preview-stage"><span>Contacted</span><b>21</b><i style={{width:"64%"}}/></div><div className="preview-stage"><span>Interested</span><b>16</b><i style={{width:"48%"}}/></div><div className="preview-stage"><span>Enrolled</span><b>32</b><i style={{width:"96%"}}/></div>
              </div>
              <div className="preview-task"><span className="preview-task-icon"><BellRing size={14}/></span><span><strong>Follow-up due today</strong><small>Call Jordan Lee · Digital Marketing</small></span><span className="preview-task-tag">Today</span></div>
            </div>
          </div>
          <div className="preview-float-card"><span><Check size={14}/></span><div><strong>Next step scheduled</strong><small>Keep every conversation moving.</small></div></div>
        </div>
      </section>
      <section className="marketing-strip"><span>MADE FOR TEAMS THAT HELP PEOPLE LEARN</span><div><span>Academies</span><i/> <span>Training centres</span><i/> <span>Course providers</span><i/> <span>Education businesses</span></div></section>
      <section className="marketing-section" id="features">
        <div className="marketing-section-heading"><div className="marketing-section-label">LESS ADMIN. MORE MOMENTUM.</div><h2>Everything admissions needs.<br/><span>Nothing it doesn't.</span></h2><p>Simple tools for the work between a student's first question and their first day.</p></div>
        <div className="marketing-feature-grid">{features.map(({icon:Icon,title,copy},index)=><article className="marketing-feature-card" key={title}><div className="marketing-feature-icon"><Icon size={20}/></div><small>0{index+1}</small><h3>{title}</h3><p>{copy}</p></article>)}</div>
      </section>
      <section className="marketing-how" id="how-it-works">
        <div className="marketing-how-copy"><div className="marketing-section-label">A SIMPLE, REPEATABLE FLOW</div><h2>From first hello<br/>to <span>enrolled.</span></h2><p>Give every inquiry a clear owner and a clear next step. Your whole team can see what needs attention.</p><Link href="/register" className="marketing-text-link">Set up your workspace <ArrowRight size={16}/></Link></div>
        <div className="marketing-steps">{steps.map(([number,title,copy])=><div className="marketing-step" key={number}><span>{number}</span><div><h3>{title}</h3><p>{copy}</p></div><Zap size={17}/></div>)}</div>
      </section>
      <section className="marketing-cta"><div className="marketing-cta-orb"/><div className="marketing-section-label">YOUR NEXT INTAKE STARTS HERE</div><h2>Make every inquiry<br/>count.</h2><p>Bring your admissions workflow into one calm, clear workspace.</p><Link href="/register" className="marketing-primary">Create your workspace <ArrowRight size={17}/></Link></section>
      <footer className="marketing-footer"><Link href="/" className="marketing-brand"><img src="https://imgs.search.brave.com/FdBothJwyMBhVtoiGNL4Uea-7Pw_3LOPos3e_cnm2cw/rs:fit:860:0:0:0/g:ce/aHR0cHM6Ly90My5m/dGNkbi5uZXQvanBn/LzAxLzQ0LzUwLzM2/LzM2MF9GXzE0NDUwMzY5N19lckZUZ0lX/YzhQbklvREliRTFr/UVJmZHdjdDJobTU0/Ry5qcGc" alt="Classpath logo" className="classpath-logo" /><span>classpath</span></Link><span>Admissions, thoughtfully organized.</span><div><Link href="/login">Log in</Link><Link href="/register">Get started</Link></div><small>© {new Date().getFullYear()} Classpath. All rights reserved.</small></footer>
    </main>
  );
}
