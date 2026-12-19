import { useForm } from '@inertiajs/react';
import { useState } from 'react';
import { ArrowRight, CalendarDays, Clock, Eye, EyeOff, FileText, Moon, Sun, Users } from 'lucide-react';

export function Logo({ companyName, small }) {
  return (
    <span style={{display:'flex',alignItems:'center',gap:10,minWidth:0}}>
      <span className="logo-tile" style={small?{width:36,height:36}:null}><Users size={19} /></span>
      <span style={{minWidth:0}}>
        <span style={{display:'block',fontWeight:800,fontSize:17,lineHeight:1.1}}>Staffia</span>
        {companyName ? <span style={{display:'block',fontSize:12,color:'var(--dim)',whiteSpace:'nowrap',overflow:'hidden',textOverflow:'ellipsis',maxWidth:180}}>{companyName}</span> : null}
      </span>
    </span>
  );
}
export function useTheme() {
  const [dark, setDark] = useState(() => document.documentElement.dataset.theme === 'dark');
  const toggle = () => {
    const next = !dark; setDark(next);
    document.documentElement.dataset.theme = next ? 'dark' : 'light';
    try { localStorage.setItem('staffia-theme', next ? 'dark' : 'light'); } catch(e) {}
  };
  return [dark, toggle];
}
export const rp = (n) => 'Rp ' + Number(n || 0).toLocaleString('id-ID');
export const fmtDate = (iso) => {
  if (!iso) return '-';
  const d = new Date(iso + 'T00:00:00');
  return d.toLocaleDateString('en-GB', { day:'numeric', month:'short', year:'numeric' });
};

export default function Login({ companyName, errors }) {
  const [dark, toggleTheme] = useTheme();
  const [show, setShow] = useState(false);
  const form = useForm({ username: '', password: '' });
  const submit = (e) => { e.preventDefault(); form.post('/login'); };
  return (
    <div className="login-wrap">
      <div style={{display:'flex',justifyContent:'space-between',alignItems:'center',padding:'16px 0'}}>
        <Logo companyName={null} small />
        <button type="button" className="icon-circle" onClick={toggleTheme} aria-label="Toggle dark mode" title="Dark mode">
          {dark ? <Sun size={18} /> : <Moon size={18} />}
        </button>
      </div>
      <div className="login-grid">
        <section className="card card-lime" style={{padding:28}}>
          <span className="pill pill-white">{companyName || 'PT Staffia Indonesia'}</span>
          <h1 style={{fontSize:'clamp(30px,4vw,36px)',fontWeight:800,lineHeight:1.15,margin:'16px 0 8px'}}>
            Your whole team, in one place.
          </h1>
          <p style={{fontSize:14,fontWeight:500,opacity:.8,margin:0,lineHeight:1.6}}>
            Attendance, leave, overtime, and payroll for your company — simple for HR, simple for every employee.
          </p>
          <div style={{display:'grid',gridTemplateColumns:'repeat(3,1fr)',gap:12,marginTop:24}}>
            {[[Clock,'Attendance','daily check-in'],[CalendarDays,'Leave','fast approval'],[FileText,'Payslips','ready to print']].map(([Icon,t,s]) => (
              <div key={t} className="hero-tile">
                <Icon size={19} style={{margin:'0 auto 4px'}} />
                <div style={{fontSize:14,fontWeight:800}}>{t}</div>
                <div style={{fontSize:12,opacity:.75}}>{s}</div>
              </div>
            ))}
          </div>
        </section>
        <section className="card" style={{padding:28}}>
          <h2 style={{fontSize:20,fontWeight:800,margin:0}}>Welcome back</h2>
          <p style={{fontSize:14,color:'var(--dim)',margin:'4px 0 0'}}>Sign in with your username and password.</p>
          <form onSubmit={submit} style={{marginTop:20,display:'grid',gap:12}}>
            <div>
              <label className="label" htmlFor="username">Username</label>
              <input id="username" className="input" autoComplete="username" value={form.data.username}
                onChange={(e)=>form.setData('username',e.target.value)} placeholder="Your username" />
            </div>
            <div>
              <label className="label" htmlFor="password">Password</label>
              <div style={{position:'relative'}}>
                <input id="password" className="input" type={show?'text':'password'} autoComplete="current-password"
                  value={form.data.password} onChange={(e)=>form.setData('password',e.target.value)}
                  placeholder="Your password" style={{paddingRight:48}} />
                <button type="button" onClick={()=>setShow(!show)} aria-label={show?'Hide password':'Show password'}
                  className="icon-circle" style={{position:'absolute',right:4,top:'50%',transform:'translateY(-50%)',width:36,height:36,minHeight:36,boxShadow:'none',background:'var(--surface-2)'}}>
                  {show ? <EyeOff size={17} /> : <Eye size={17} />}
                </button>
              </div>
            </div>
            {errors?.username ? <p className="error-alert" role="alert" style={{margin:0}}>{errors.username}</p> : null}
            <button className="btn btn-lime" style={{width:'100%',padding:'12px 16px'}} disabled={form.processing}>
              {form.processing ? 'Signing in...' : <>Sign in <ArrowRight size={16} /></>}
            </button>
          </form>
          <p style={{fontSize:12,color:'var(--dim)',margin:'16px 0 0'}}>Forgot your password? Contact your HR admin.</p>
        </section>
      </div>
    </div>
  );
}
