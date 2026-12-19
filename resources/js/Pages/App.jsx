import { Link, router, useForm } from '@inertiajs/react';
import { useEffect, useMemo, useState } from 'react';
import {
  ArrowRight, BarChart3, Bell, Building2, CalendarDays, Check, Clock, Download, Eye, EyeOff,
  FileText, Heart, Home, LayoutGrid, LogOut, Moon, MoreHorizontal, Pencil, Plus, Printer,
  RefreshCw, Search, Settings, Sun, Trash2, User, Users, Wallet, X, Zap,
} from 'lucide-react';
import { Logo, fmtDate, rp, useTheme } from './Login.jsx';

const PASTELS = ['#9fd3f2', '#f5df6b', '#b9e36e', '#f2b8b5'];
const AVATAR_BG = ['#cdea6b', '#cfe8f7', '#fdf3b8', '#fde3e3', '#e9f6c3'];
const STATUS = {
  present: ['Present', 'pill-lime'], late: ['Late', 'pill-yellow'], permit: ['Excused', 'pill-blue'],
  sick: ['Sick', 'pill-blue'], leave: ['On Leave', 'pill-blue'], absent: ['Absent', 'pill-pink'],
  pending: ['Pending', 'pill-yellow'], approved: ['Approved', 'pill-lime'], rejected: ['Rejected', 'pill-pink'],
  draft: ['Draft', 'pill-yellow'], paid: ['Paid', 'pill-lime'],
  active: ['Active', 'pill-lime'], inactive: ['Inactive', 'pill-grey'],
  annual: ['Annual Leave', 'pill-blue'],
};
export function Pill({ status, label }) {
  const [text, cls] = STATUS[status] || [label || status, 'pill-grey'];
  return <span className={`pill ${cls}`}>{label || text}</span>;
}
export function Avatar({ name, size = 36 }) {
  const initials = (name || '?').split(' ').slice(0, 2).map((w) => w[0]).join('').toUpperCase();
  let h = 0; for (const c of name || '') h = (h * 31 + c.charCodeAt(0)) % 997;
  return <span className="avatar" style={{ width: size, height: size, fontSize: size * 0.36, background: AVATAR_BG[h % AVATAR_BG.length] }}>{initials}</span>;
}
function CardTitle({ icon: Icon, title, action }) {
  return (
    <div className="card-title">
      <h2>{Icon ? <Icon size={19} /> : null}<span>{title}</span></h2>
      <span className="spacer" />{action}
    </div>
  );
}
function Modal({ title, onClose, wide, children }) {
  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className={`modal${wide ? ' wide' : ''}`} onClick={(e) => e.stopPropagation()} role="dialog" aria-label={title}>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 16 }}>
          <h2 style={{ fontSize: 18, fontWeight: 800, margin: 0 }}>{title}</h2>
          <button className="icon-circle" style={{ width: 36, height: 36, minHeight: 36, background: 'var(--surface-2)', boxShadow: 'none' }} onClick={onClose} aria-label="Close"><X size={17} /></button>
        </div>
        {children}
      </div>
    </div>
  );
}
function Confirm({ title, text, confirmLabel = 'Delete', onClose, onConfirm }) {
  return (
    <Modal title={title} onClose={onClose}>
      <p style={{ fontSize: 14, color: 'var(--dim)', marginTop: 0, lineHeight: 1.6 }}>{text}</p>
      <div style={{ display: 'flex', gap: 8 }}>
        <button className="btn btn-danger" style={{ flex: 1 }} onClick={onConfirm}>{confirmLabel}</button>
        <button className="btn btn-soft" style={{ flex: 1 }} onClick={onClose}>Cancel</button>
      </div>
    </Modal>
  );
}
function Field({ label, children }) {
  return <div><label className="label">{label}</label>{children}</div>;
}
const qs = (obj) => {
  const p = new URLSearchParams();
  Object.entries(obj).forEach(([k, v]) => { if (v !== '' && v != null) p.set(k, v); });
  const s = p.toString(); return s ? '?' + s : '';
};
function Pager({ data, path, filters }) {
  if (!data.totalPages || data.totalPages <= 1) return null;
  return (
    <div style={{ display: 'flex', alignItems: 'center', gap: 8, justifyContent: 'flex-end', marginTop: 16, fontSize: 13, fontWeight: 600, color: 'var(--dim)' }}>
      <button className="btn btn-soft btn-sm" disabled={data.pageNum <= 1}
        onClick={() => router.visit(path + qs({ ...filters, page: data.pageNum - 1 }), { preserveScroll: true })}>Previous</button>
      Page {data.pageNum} of {data.totalPages}
      <button className="btn btn-soft btn-sm" disabled={data.pageNum >= data.totalPages}
        onClick={() => router.visit(path + qs({ ...filters, page: data.pageNum + 1 }), { preserveScroll: true })}>Next</button>
    </div>
  );
}
const post = (url, data, done) => router.post(url, data, { preserveScroll: true, onSuccess: done });
const put = (url, data, done) => router.put(url, data, { preserveScroll: true, onSuccess: done });
const del = (url, done) => router.delete(url, { preserveScroll: true, onSuccess: done });

const ADMIN_NAV = [
  ['dashboard', '/', 'Dashboard', LayoutGrid], ['employees', '/employees', 'Employees', Users],
  ['attendance', '/attendance', 'Attendance', Clock], ['leave', '/leave', 'Leave & Time Off', CalendarDays],
  ['overtime', '/overtime', 'Overtime', Zap], ['payroll', '/payroll', 'Payroll', Wallet],
  ['reports', '/reports', 'Reports', BarChart3], ['settings', '/settings', 'Settings', Settings],
];
const EMP_NAV = [
  ['myhome', '/', 'Home', Home], ['attendance', '/attendance', 'Attendance', Clock],
  ['leave', '/leave', 'Leave', CalendarDays], ['overtime', '/overtime', 'Overtime', Zap],
  ['payslips', '/payslips', 'Payslips', FileText], ['profile', '/profile', 'Profile', User],
];
const TITLES = { dashboard: 'Dashboard', employees: 'Employees', attendance: 'Attendance', leave: 'Leave & Time Off',
  overtime: 'Overtime', payroll: 'Payroll', reports: 'Reports', settings: 'Settings',
  myhome: 'Home', payslips: 'Payslips', profile: 'Profile' };

function Shell({ props, children }) {
  const { user, settings, pending, page } = props;
  const [dark, toggleTheme] = useTheme();
  const [notif, setNotif] = useState(false);
  const [more, setMore] = useState(false);
  const [toast, setToast] = useState(null);
  useEffect(() => {
    if (props.flash) { setToast(props.flash); const t = setTimeout(() => setToast(null), 4500); return () => clearTimeout(t); }
  }, [props.flash]);
  const errMsg = props.errors ? Object.values(props.errors)[0] : null;
  useEffect(() => {
    if (errMsg) { setToast(errMsg); const t = setTimeout(() => setToast(null), 4500); return () => clearTimeout(t); }
  }, [errMsg]);
  const isAdmin = user.role === 'admin';
  const nav = isAdmin ? ADMIN_NAV : EMP_NAV;
  const pendingTotal = (pending?.leave || 0) + (pending?.overtime || 0);
  const badgeFor = (key) => key === 'leave' ? pending?.leave : key === 'overtime' ? pending?.overtime : 0;
  const mobileMain = isAdmin ? nav.slice(0, 4) : nav;
  const mobileMore = isAdmin ? nav.slice(4) : [];
  const moreActive = mobileMore.some(([k]) => k === page);
  return (
    <div className="shell">
      <aside className="sidebar">
        <div style={{ padding: '8px 8px 0', marginBottom: 16 }}><Logo companyName={settings.companyName} /></div>
        <nav>
          {nav.map(([key, href, label, Icon]) => (
            <Link key={key} href={href} className={`nav-item${page === key ? ' active' : ''}`} style={{ textDecoration: 'none' }}>
              <Icon size={19} />{label}
              {badgeFor(key) > 0 ? <span className="nav-badge">{badgeFor(key)}</span> : null}
            </Link>
          ))}
        </nav>
        <div className="profile-card">
          <Avatar name={user.employeeName || user.username} size={40} />
          <div style={{ minWidth: 0 }}>
            <div style={{ fontSize: 14, fontWeight: 800, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{user.employeeName || user.username}</div>
            <div style={{ fontSize: 12, color: 'var(--dim)', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
              {isAdmin ? 'HR Admin' : 'Employee'} · {user.username}
            </div>
          </div>
        </div>
      </aside>
      <div className="main-col">
        <header className="topbar">
          <span className="mobile-only"><span className="logo-tile" style={{ width: 36, height: 36 }}><Users size={18} /></span></span>
          <div style={{ minWidth: 0, flex: 1 }}>
            <div style={{ fontSize: 18, fontWeight: 800, lineHeight: 1.15, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{TITLES[page] || 'Staffia'}</div>
            <div style={{ fontSize: 12, color: 'var(--dim)', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
              {settings.companyName} · {isAdmin ? 'HR Admin' : (user.employeeName || user.username)}
            </div>
          </div>
          <div style={{ position: 'relative', display: 'flex', gap: 6 }}>
            <button className="icon-circle" onClick={() => setNotif(!notif)} aria-label="Notifications" title="Notifications">
              <Bell size={18} />{pendingTotal > 0 ? <span className="badge">{pendingTotal}</span> : null}
            </button>
            <button className="icon-circle" onClick={toggleTheme} aria-label="Toggle dark mode" title="Dark mode">
              {dark ? <Sun size={18} /> : <Moon size={18} />}
            </button>
            <button className="icon-circle" onClick={() => router.post('/logout')} aria-label="Sign out" title="Sign out">
              <LogOut size={18} />
            </button>
            {notif ? (
              <div className="notif-panel">
                <div style={{ display: 'flex', alignItems: 'center', gap: 8, fontWeight: 800, marginBottom: 12 }}><Bell size={17} /> Notifications</div>
                {pendingTotal === 0 ? <p style={{ fontSize: 14, color: 'var(--dim)', margin: 0 }}>Nothing needs your attention.</p> : (
                  <div style={{ display: 'grid', gap: 8 }}>
                    {pending.leave > 0 ? (
                      <Link href="/leave" onClick={() => setNotif(false)} style={{ display: 'flex', gap: 12, background: 'var(--surface-2)', borderRadius: 24, padding: 12, textDecoration: 'none', color: 'inherit' }}>
                        <span style={{ width: 40, height: 40, borderRadius: 16, background: 'var(--blue-soft)', display: 'grid', placeItems: 'center', flexShrink: 0 }}><CalendarDays size={18} /></span>
                        <span><b style={{ fontSize: 14 }}>{pending.leave} leave request{pending.leave > 1 ? 's' : ''} pending</b>
                        <span style={{ display: 'block', fontSize: 12, color: 'var(--dim)' }}>Waiting for your decision</span></span>
                      </Link>) : null}
                    {pending.overtime > 0 ? (
                      <Link href="/overtime" onClick={() => setNotif(false)} style={{ display: 'flex', gap: 12, background: 'var(--surface-2)', borderRadius: 24, padding: 12, textDecoration: 'none', color: 'inherit' }}>
                        <span style={{ width: 40, height: 40, borderRadius: 16, background: 'var(--yellow-soft)', display: 'grid', placeItems: 'center', flexShrink: 0 }}><Zap size={18} /></span>
                        <span><b style={{ fontSize: 14 }}>{pending.overtime} overtime record{pending.overtime > 1 ? 's' : ''} pending</b>
                        <span style={{ display: 'block', fontSize: 12, color: 'var(--dim)' }}>Waiting for approval</span></span>
                      </Link>) : null}
                  </div>
                )}
              </div>
            ) : null}
          </div>
        </header>
        <main className="main">{children}</main>
      </div>
      <nav className="bottom-nav">
        {mobileMain.map(([key, href, label, Icon]) => (
          <Link key={key} href={href} className={`bottom-item${page === key ? ' active' : ''}`} style={{ textDecoration: 'none' }}>
            <Icon size={20} />{label === 'Leave & Time Off' ? 'Leave' : label}
          </Link>
        ))}
        {isAdmin ? (
          <button className={`bottom-item${moreActive || more ? ' active' : ''}`} onClick={() => setMore(!more)}>
            <MoreHorizontal size={20} />More
          </button>
        ) : null}
      </nav>
      {more && isAdmin ? (
        <>
          <div className="sheet-backdrop" onClick={() => setMore(false)} />
          <div className="more-sheet">
            {mobileMore.map(([key, href, label, Icon]) => (
              <Link key={key} href={href} className="more-tile" style={{ textDecoration: 'none' }} onClick={() => setMore(false)}>
                <Icon size={21} />{label}
              </Link>
            ))}
          </div>
        </>
      ) : null}
      {toast ? <div className="toast" role="status">{toast}</div> : null}
    </div>
  );
}

function Donut({ present, late, other, total }) {
  const r = 52, c = 2 * Math.PI * r;
  const segs = [[present, '#9fd3f2'], [late, '#f5df6b'], [other, '#b9e36e']];
  let offset = 0;
  const pct = total ? Math.round(((present + late) / total) * 100) : 0;
  return (
    <div style={{ position: 'relative', width: 160, height: 160, margin: '8px auto' }}>
      <svg viewBox="0 0 160 160" style={{ width: 160, height: 160, transform: 'rotate(-90deg)' }}>
        <circle cx="80" cy="80" r={r} fill="none" stroke="var(--surface-2)" strokeWidth="17" />
        {segs.map(([v, color], i) => {
          const len = total ? (v / total) * c : 0;
          const el = <circle key={i} cx="80" cy="80" r={r} fill="none" stroke={color} strokeWidth="17"
            strokeLinecap="round" strokeDasharray={`${Math.max(0, len - 3)} ${c}`} strokeDashoffset={-offset} />;
          offset += len; return el;
        })}
      </svg>
      <div style={{ position: 'absolute', inset: 0, display: 'grid', placeItems: 'center', textAlign: 'center' }}>
        <div><div className="num" style={{ fontSize: 30, fontWeight: 800 }}>{pct}%</div>
        <div style={{ fontSize: 12, color: 'var(--dim)' }}>present</div></div>
      </div>
    </div>
  );
}
function LineChart({ chart }) {
  const vals = chart.map((d) => d.present + d.late);
  const max = Math.max(4, ...vals);
  const pts = vals.map((v, i) => [10 + i * (280 / Math.max(1, vals.length - 1)), 64 - (v / max) * 54]);
  return (
    <div>
      <svg viewBox="0 0 300 74" style={{ width: '100%', marginTop: 8 }}>
        <polyline points={pts.map((p) => p.join(',')).join(' ')} fill="none" stroke="var(--ink)" strokeWidth="2.4" strokeLinejoin="round" strokeLinecap="round" />
        {pts.map((p, i) => <circle key={i} cx={p[0]} cy={p[1]} r="3.4" fill="var(--ink)" />)}
      </svg>
      <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 12, fontWeight: 700, opacity: .7 }}>
        {chart.map((d) => <span key={d.date}>{d.label}</span>)}
      </div>
    </div>
  );
}
function PendingCard({ href, className, icon: Icon, title, count, caption }) {
  return (
    <Link href={href} className={`card ${className}`} style={{ padding: 16, textDecoration: 'none', color: 'inherit', display: 'flex', flexDirection: 'column', minHeight: 153 }}>
      <Icon size={17} />
      <div style={{ fontSize: 13, fontWeight: 700, marginTop: 6 }}>{title}</div>
      <div className="num" style={{ fontSize: 36, fontWeight: 800, lineHeight: 1.1 }}>{count}</div>
      <div style={{ fontSize: 12, opacity: .75, marginTop: 'auto' }}>{caption}</div>
    </Link>
  );
}
function Dashboard({ data }) {
  const d = data;
  const presentOnly = Math.max(0, d.presentToday - d.lateToday);
  const other = Math.max(0, d.totalActive - d.presentToday);
  const pct = d.totalActive ? Math.round((d.presentToday / d.totalActive) * 100) : 0;
  const maxBar = Math.max(4, ...d.chart.map((c) => c.present + c.late + c.other));
  return (
    <>
      <div className="grid-gap desk-3">
        <section className="card card-lime">
          <CardTitle icon={Heart} title="Present Today" action={<MoreHorizontal size={18} />} />
          <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginTop: 8 }}>
            <span className="num" style={{ fontSize: 48, fontWeight: 800, lineHeight: 1 }}>{d.presentToday}</span>
            <span className="pill pill-white">{pct}% of {d.totalActive} employees</span>
          </div>
          <p style={{ fontSize: 14, opacity: .8, margin: '8px 0 0' }}>{d.lateToday} late · {other} not present yet</p>
          <LineChart chart={d.chart} />
        </section>
        <section className="card">
          <CardTitle icon={Clock} title="Attendance Today" action={<span className="pill pill-lime">Today</span>} />
          <Donut present={presentOnly} late={d.lateToday} other={other} total={d.totalActive} />
          <div style={{ display: 'grid', gap: 6, fontSize: 14 }}>
            {[[presentOnly, '#9fd3f2', 'Present'], [d.lateToday, '#f5df6b', 'Late'], [other, '#b9e36e', 'Leave / sick / absent']].map(([v, c, l]) => (
              <div key={l} style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                <span style={{ width: 10, height: 10, borderRadius: '50%', background: c }} />
                <span style={{ flex: 1 }}>{l}</span><b className="num">{v}</b>
              </div>
            ))}
          </div>
        </section>
        <div style={{ display: 'grid', gap: 16, alignContent: 'start' }}>
          <section className="card card-blue">
            <CardTitle icon={Wallet} title="Total Payroll This Period"
              action={d.payrollStatus ? <Pill status={d.payrollStatus} /> : null} />
            <div className="num" style={{ fontSize: 30, fontWeight: 800, marginTop: 8, whiteSpace: 'nowrap' }}>{rp(d.payrollTotal)}</div>
            <p style={{ fontSize: 14, opacity: .8, margin: '4px 0 12px' }}>Period {d.payrollMonthLabel}</p>
            <div className="seg-bar">{[0,1,2,3,4,5].map((i) => <span key={i} className={i < (d.payrollStatus === 'paid' ? 6 : 4) ? 'on' : ''} />)}</div>
            <Link href="/payroll" className="btn btn-soft btn-sm" style={{ marginTop: 14, textDecoration: 'none' }}>
              Manage Payroll <ArrowRight size={15} />
            </Link>
          </section>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 16 }}>
            <PendingCard href="/leave" className="card-yellow" icon={CalendarDays} title="Leave Pending"
              count={d.pendingLeave} caption="requests need a decision" />
            <PendingCard href="/overtime" className="" icon={Zap} title="Overtime Pending"
              count={d.pendingOvertime} caption="records need approval" />
          </div>
        </div>
      </div>
      <div className="grid-gap desk-3">
        <section className="card">
          <CardTitle icon={BarChart3} title="Attendance, Last 7 Days" action={<span className="pill pill-lime">7 Days</span>} />
          <div style={{ display: 'flex', alignItems: 'flex-end', gap: 8, height: 144, marginTop: 12 }}>
            {d.chart.map((c) => {
              const total = c.present + c.late + c.other;
              return (
                <div key={c.date} style={{ flex: 1, display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 6, minWidth: 0 }}>
                  <span className="num" style={{ fontSize: 12, fontWeight: 700 }}>{total}</span>
                  <div style={{ width: '100%', maxWidth: 36, height: 96, borderRadius: 12, background: 'var(--surface-2)', display: 'flex', flexDirection: 'column-reverse', overflow: 'hidden' }}>
                    <div style={{ height: `${(c.present / maxBar) * 100}%`, background: '#9fd3f2' }} />
                    <div style={{ height: `${(c.late / maxBar) * 100}%`, background: '#f5df6b' }} />
                    <div style={{ height: `${(c.other / maxBar) * 100}%`, background: '#f2b8b5' }} />
                  </div>
                  <span style={{ fontSize: 12, color: 'var(--dim)' }}>{c.label}</span>
                </div>
              );
            })}
          </div>
          <p style={{ fontSize: 12, color: 'var(--dim)', margin: '10px 0 0' }}>Present, late, and other statuses per day.</p>
        </section>
        <section className="card">
          <CardTitle icon={Building2} title="Employees by Department" action={<MoreHorizontal size={18} />} />
          <div style={{ display: 'grid', gap: 14, marginTop: 14 }}>
            {d.byDepartment.length === 0 ? <div className="empty">No departments yet.</div> : d.byDepartment.map((dep, i) => (
              <div key={dep.name}>
                <div style={{ display: 'flex', justifyContent: 'space-between', gap: 8, fontSize: 14, marginBottom: 6 }}>
                  <span style={{ fontWeight: 600, minWidth: 0 }}>{dep.name}</span>
                  <b className="num" style={{ whiteSpace: 'nowrap' }}>{dep.count} people</b>
                </div>
                <div className="bar-track"><div className="bar-fill" style={{ width: `${d.totalActive ? (dep.count / d.totalActive) * 100 : 0}%`, background: PASTELS[i % 4] }} /></div>
              </div>
            ))}
          </div>
          <p style={{ fontSize: 14, color: 'var(--dim)', margin: '14px 0 0' }}>Total {d.totalActive} active employees</p>
        </section>
        <section className="card">
          <CardTitle icon={CalendarDays} title="Latest Leave Requests"
            action={<Link href="/leave" className="btn btn-ghost btn-sm" style={{ textDecoration: 'none' }}>View all</Link>} />
          {d.recentLeave.length === 0 ? <div className="empty">No leave requests yet.</div> : (
            <div>{d.recentLeave.map((l, i) => (
              <div key={l.id} style={{ display: 'flex', alignItems: 'center', gap: 12, padding: '10px 0', borderBottom: i < d.recentLeave.length - 1 ? '1px solid var(--border)' : 'none' }}>
                <Avatar name={l.employeeName} size={36} />
                <div style={{ flex: 1, minWidth: 0 }}>
                  <div style={{ fontSize: 14, fontWeight: 700, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{l.employeeName}</div>
                  <div style={{ fontSize: 12, color: 'var(--dim)', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                    {(STATUS[l.type]?.[0] || l.type)} · {fmtDate(l.startDate)}
                  </div>
                </div>
                <Pill status={l.status} />
              </div>
            ))}</div>
          )}
        </section>
      </div>
      <section className="card">
        <CardTitle icon={Clock} title="Latest Attendance Today"
          action={<Link href="/attendance" className="btn btn-ghost btn-sm" style={{ textDecoration: 'none' }}>View all</Link>} />
        {d.recentAttendance.length === 0 ? <div className="empty">No attendance recorded today.</div> : (
          <div className="grid-gap desk-2" style={{ gap: '0 32px', marginTop: 6 }}>
            {d.recentAttendance.map((a) => (
              <div key={a.id} style={{ display: 'flex', alignItems: 'center', gap: 12, padding: '10px 0', borderBottom: '1px solid var(--border)' }}>
                <Avatar name={a.employeeName} size={36} />
                <div style={{ flex: 1, minWidth: 0 }}>
                  <div style={{ fontSize: 14, fontWeight: 700, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{a.employeeName}</div>
                  <div style={{ fontSize: 12, color: 'var(--dim)' }}>{a.departmentName || '-'} · in {a.checkIn || '-'} · out {a.checkOut || '-'}</div>
                </div>
                <Pill status={a.status} />
              </div>
            ))}
          </div>
        )}
      </section>
    </>
  );
}

function EmployeeForm({ data, employee, onClose }) {
  const form = useForm(employee ? {
    id: employee.id, nik: employee.nik, name: employee.name, departmentId: employee.departmentId || '',
    position: employee.position, status: employee.status, joinDate: employee.joinDate || '',
    baseSalary: employee.baseSalary, allowance: employee.allowance, leaveBalance: employee.leaveBalance,
  } : { id: null, nik: '', name: '', departmentId: '', position: '', status: 'active',
    joinDate: new Date().toISOString().slice(0, 10), baseSalary: 0, allowance: 0, leaveBalance: 12 });
  const submit = (e) => { e.preventDefault(); form.post('/employees', { preserveScroll: true, onSuccess: onClose }); };
  const f = (k, label, type = 'text', extra = {}) => (
    <Field label={label}><input className="input" type={type} value={form.data[k]} {...extra}
      onChange={(e) => form.setData(k, e.target.value)} required /></Field>
  );
  return (
    <Modal title={employee ? 'Edit Employee' : 'Add Employee'} onClose={onClose} wide>
      <form onSubmit={submit} className="form-grid two">
        {f('nik', 'Employee ID')}{f('name', 'Name')}{f('position', 'Position')}
        <Field label="Department">
          <select className="input" value={form.data.departmentId} onChange={(e) => form.setData('departmentId', e.target.value)}>
            <option value="">No department</option>
            {data.departments.map((d) => <option key={d.id} value={d.id}>{d.name}</option>)}
          </select>
        </Field>
        <Field label="Status">
          <select className="input" value={form.data.status} onChange={(e) => form.setData('status', e.target.value)}>
            <option value="active">Active</option><option value="inactive">Inactive</option>
          </select>
        </Field>
        {f('joinDate', 'Join Date', 'date')}
        {f('baseSalary', 'Base Salary (Rp)', 'number', { min: 0 })}
        {f('allowance', 'Allowance (Rp)', 'number', { min: 0 })}
        {f('leaveBalance', 'Leave Balance (days)', 'number', { min: 0 })}
        <div style={{ display: 'flex', gap: 8, gridColumn: '1 / -1' }}>
          <button className="btn btn-ink" style={{ flex: 1 }} disabled={form.processing}>Save</button>
          <button type="button" className="btn btn-soft" style={{ flex: 1 }} onClick={onClose}>Cancel</button>
        </div>
      </form>
    </Modal>
  );
}
function Employees({ data }) {
  const [tab, setTab] = useState('employees');
  const [formEmp, setFormEmp] = useState(undefined);
  const [delEmp, setDelEmp] = useState(null);
  const [deptForm, setDeptForm] = useState(undefined);
  const [delDept, setDelDept] = useState(null);
  const [filters, setFilters] = useState(data.filters);
  const apply = (next) => { setFilters(next); router.visit('/employees' + qs(next), { preserveScroll: true, preserveState: true }); };
  const deptName = (id) => data.departments.find((d) => d.id === id)?.name || '';
  return (
    <>
      <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', alignItems: 'center' }}>
        <div className="tabs">
          <button className={`tab${tab === 'employees' ? ' active' : ''}`} onClick={() => setTab('employees')}>Employees</button>
          <button className={`tab${tab === 'departments' ? ' active' : ''}`} onClick={() => setTab('departments')}>Departments</button>
        </div>
        <span style={{ flex: 1 }} />
        {tab === 'employees' ? <>
          <a className="btn btn-soft" href={'/export/employees' + qs(filters)}><Download size={15} /> Export CSV</a>
          <button className="btn btn-ink" onClick={() => setFormEmp(null)}><Plus size={15} /> Add Employee</button>
        </> : <button className="btn btn-ink" onClick={() => setDeptForm(null)}><Plus size={15} /> Add Department</button>}
      </div>
      {tab === 'employees' ? (
        <>
          <section className="card" style={{ padding: '16px 20px' }}>
            <div className="form-grid" style={{ gridTemplateColumns: undefined }}>
              <div style={{ display: 'grid', gap: 12 }} className="filter-grid">
                <div style={{ position: 'relative' }}>
                  <Search size={16} style={{ position: 'absolute', left: 12, top: '50%', transform: 'translateY(-50%)', color: 'var(--dim)' }} />
                  <input className="input" style={{ paddingLeft: 38 }} placeholder="Search name, ID, or position"
                    value={filters.search} onChange={(e) => apply({ ...filters, search: e.target.value })} />
                </div>
                <select className="input" value={filters.departmentId} onChange={(e) => apply({ ...filters, departmentId: e.target.value })}>
                  <option value="">All departments</option>
                  {data.departments.map((d) => <option key={d.id} value={d.id}>{d.name}</option>)}
                </select>
                <select className="input" value={filters.status} onChange={(e) => apply({ ...filters, status: e.target.value })}>
                  <option value="">All statuses</option><option value="active">Active</option><option value="inactive">Inactive</option>
                </select>
              </div>
            </div>
            <style>{`@media(min-width:1024px){.filter-grid{grid-template-columns:1fr 220px 180px!important}}`}</style>
          </section>
          <section className="card">
            <CardTitle icon={Users} title={`Employees (${data.total})`} />
            {data.employees.length === 0 ? <div className="empty">No employees found. Add your first employee to get started.</div> : <>
              <div className="desk-only table-wrap" style={{ marginTop: 10 }}>
                <table className="tbl"><thead><tr>
                  <th>Employee</th><th>Position</th><th>Department</th><th>Status</th><th>Joined</th>
                  <th>Base Salary</th><th>Allowance</th><th>Leave Balance</th><th>Actions</th>
                </tr></thead><tbody>
                  {data.employees.map((e) => (
                    <tr key={e.id}>
                      <td><div style={{ display: 'flex', alignItems: 'center', gap: 10 }}><Avatar name={e.name} size={34} />
                        <span><b>{e.name}</b><span style={{ display: 'block', fontSize: 12, color: 'var(--dim)' }}>{e.nik}</span></span></div></td>
                      <td>{e.position}</td><td>{e.departmentName || '-'}</td><td><Pill status={e.status} /></td>
                      <td className="num">{fmtDate(e.joinDate)}</td><td className="num">{rp(e.baseSalary)}</td>
                      <td className="num">{rp(e.allowance)}</td><td className="num">{e.leaveBalance} days</td>
                      <td><div style={{ display: 'flex', gap: 6 }}>
                        <button className="btn btn-soft btn-sm" onClick={() => setFormEmp(e)} aria-label="Edit"><Pencil size={14} /></button>
                        <button className="btn btn-danger btn-sm" onClick={() => setDelEmp(e)} aria-label="Delete"><Trash2 size={14} /></button>
                      </div></td>
                    </tr>
                  ))}
                </tbody></table>
              </div>
              <div className="mobile-only" style={{ display: 'grid', gap: 12, marginTop: 14 }}>
                {data.employees.map((e) => (
                  <div key={e.id} className="row-card">
                    <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                      <Avatar name={e.name} size={44} />
                      <div style={{ flex: 1, minWidth: 0 }}>
                        <b style={{ display: 'block', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{e.name}</b>
                        <span style={{ fontSize: 12, color: 'var(--dim)' }}>{e.nik} · {e.position}</span>
                        <span style={{ display: 'block', fontSize: 12, color: 'var(--dim)' }}>{e.departmentName || '-'} · joined {fmtDate(e.joinDate)}</span>
                      </div>
                      <Pill status={e.status} />
                    </div>
                    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3,1fr)', gap: 8, marginTop: 12 }}>
                      {[['Base Salary', rp(e.baseSalary)], ['Allowance', rp(e.allowance)], ['Leave', e.leaveBalance + ' days']].map(([l, v]) => (
                        <div key={l} className="stat-tile"><div style={{ fontSize: 11, color: 'var(--dim)' }}>{l}</div>
                        <div className="num" style={{ fontSize: 13, fontWeight: 800 }}>{v}</div></div>
                      ))}
                    </div>
                    <div style={{ display: 'flex', gap: 8, marginTop: 12 }}>
                      <button className="btn btn-soft btn-sm" style={{ flex: 1 }} onClick={() => setFormEmp(e)}><Pencil size={14} /> Edit</button>
                      <button className="btn btn-danger btn-sm" style={{ flex: 1 }} onClick={() => setDelEmp(e)}><Trash2 size={14} /> Delete</button>
                    </div>
                  </div>
                ))}
              </div>
            </>}
            {data.totalPages > 1 ? (
              <div style={{ display: 'flex', alignItems: 'center', gap: 8, justifyContent: 'flex-end', marginTop: 16, fontSize: 13, fontWeight: 600, color: 'var(--dim)' }}>
                <button className="btn btn-soft btn-sm" disabled={data.pageNum <= 1}
                  onClick={() => router.visit('/employees' + qs({ ...filters, page: data.pageNum - 1 }))}>Previous</button>
                Page {data.pageNum} of {data.totalPages}
                <button className="btn btn-soft btn-sm" disabled={data.pageNum >= data.totalPages}
                  onClick={() => router.visit('/employees' + qs({ ...filters, page: data.pageNum + 1 }))}>Next</button>
              </div>
            ) : null}
          </section>
        </>
      ) : (
        <section className="card">
          <CardTitle icon={Building2} title="Departments" />
          {data.departments.length === 0 ? <div className="empty">No departments yet.</div> : (
            <div className="grid-gap desk-2" style={{ marginTop: 14 }}>
              {data.departments.map((d, i) => (
                <div key={d.id} className="row-card" style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                  <span style={{ width: 44, height: 44, borderRadius: 16, background: PASTELS[i % 4], display: 'grid', placeItems: 'center', flexShrink: 0, color: '#17202b' }}><Building2 size={19} /></span>
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <b style={{ display: 'block', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{d.name}</b>
                    <span style={{ fontSize: 12, color: 'var(--dim)' }}>{d.employeeCount} employees</span>
                  </div>
                  <button className="btn btn-soft btn-sm" onClick={() => setDeptForm(d)} aria-label="Edit"><Pencil size={14} /></button>
                  <button className="btn btn-danger btn-sm" onClick={() => setDelDept(d)} aria-label="Delete"><Trash2 size={14} /></button>
                </div>
              ))}
            </div>
          )}
        </section>
      )}
      {formEmp !== undefined ? <EmployeeForm data={data} employee={formEmp} onClose={() => setFormEmp(undefined)} /> : null}
      {delEmp ? <Confirm title="Delete Employee" text={`Delete ${delEmp.name} with their attendance, leave, overtime, payslips, and login account?`}
        onClose={() => setDelEmp(null)} onConfirm={() => del('/employees/' + delEmp.id, () => setDelEmp(null))} /> : null}
      {deptForm !== undefined ? (
        <Modal title={deptForm ? 'Edit Department' : 'Add Department'} onClose={() => setDeptForm(undefined)}>
          <DeptForm dept={deptForm} onClose={() => setDeptForm(undefined)} />
        </Modal>
      ) : null}
      {delDept ? <Confirm title="Delete Department" text={`Delete the ${delDept.name} department?`}
        onClose={() => setDelDept(null)} onConfirm={() => del('/departments/' + delDept.id, () => setDelDept(null))} /> : null}
    </>
  );
}
function DeptForm({ dept, onClose }) {
  const form = useForm({ id: dept?.id || null, name: dept?.name || '' });
  return (
    <form onSubmit={(e) => { e.preventDefault(); form.post('/departments', { preserveScroll: true, onSuccess: onClose }); }} style={{ display: 'grid', gap: 12 }}>
      <Field label="Department Name"><input className="input" value={form.data.name} required
        onChange={(e) => form.setData('name', e.target.value)} placeholder="e.g. Operations" /></Field>
      <button className="btn btn-ink" style={{ width: '100%' }} disabled={form.processing}>Save</button>
    </form>
  );
}

function RecapTiles({ r }) {
  const tiles = [['Present', r.present], ['Late', r.late], ['Excused', r.permit], ['Sick', r.sick], ['On Leave', r.leave], ['Absent', r.absent]];
  return (
    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3,1fr)', gap: 8 }} className="recap-tiles">
      {tiles.map(([l, v]) => (
        <div key={l} className="stat-tile"><div style={{ fontSize: 12, color: 'var(--dim)' }}>{l}</div>
        <div className="num" style={{ fontSize: 16, fontWeight: 800 }}>{v}</div></div>
      ))}
      <style>{`@media(min-width:1024px){.recap-tiles{grid-template-columns:repeat(6,1fr)!important}}`}</style>
    </div>
  );
}
function AttendancePage({ props, data }) {
  const isAdmin = props.user.role === 'admin';
  const [tab, setTab] = useState('list');
  const [formRow, setFormRow] = useState(undefined);
  const [delRow, setDelRow] = useState(null);
  const [filters, setFilters] = useState(data.filters);
  const apply = (next) => { setFilters(next); router.visit('/attendance' + qs(next), { preserveScroll: true, preserveState: true }); };
  const own = data.recap.find((r) => r.employeeId === props.user.employeeId);
  if (!isAdmin) {
    return (
      <>
        <section className="card">
          <CardTitle icon={Clock} title="My Attendance"
            action={<input type="month" className="input" style={{ width: 170 }} value={data.month}
              onChange={(e) => apply({ month: e.target.value })} aria-label="Month" />} />
          {own ? <div style={{ marginTop: 14 }}><RecapTiles r={own} /></div> : null}
          {data.rows.length === 0 ? <div className="empty">No attendance this month.</div> : (
            <div style={{ marginTop: 8 }}>{data.rows.map((a, i) => {
              const d = new Date(a.date + 'T00:00:00');
              return (
                <div key={a.id} style={{ display: 'flex', alignItems: 'center', gap: 12, padding: '10px 0', borderBottom: i < data.rows.length - 1 ? '1px solid var(--border)' : 'none' }}>
                  <span style={{ width: 44, height: 44, borderRadius: 16, background: PASTELS[d.getDate() % 4], display: 'grid', placeItems: 'center', flexShrink: 0, color: '#17202b', textAlign: 'center' }}>
                    <span><b style={{ display: 'block', fontSize: 14, lineHeight: 1 }}>{d.getDate()}</b>
                    <span style={{ fontSize: 10 }}>{d.toLocaleDateString('en-GB', { month: 'short' })}</span></span>
                  </span>
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <b style={{ fontSize: 14 }}>In {a.checkIn || '-'} · Out {a.checkOut || '-'}</b>
                    <div style={{ fontSize: 12, color: 'var(--dim)' }}>{fmtDate(a.date)}{a.note ? ' · ' + a.note : ''}</div>
                  </div>
                  <Pill status={a.status} />
                </div>
              );
            })}</div>
          )}
          <Pager data={data} path="/attendance" filters={{ month: data.month }} />
        </section>
      </>
    );
  }
  return (
    <>
      <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', alignItems: 'center' }}>
        <div className="tabs">
          <button className={`tab${tab === 'list' ? ' active' : ''}`} onClick={() => setTab('list')}>Attendance List</button>
          <button className={`tab${tab === 'recap' ? ' active' : ''}`} onClick={() => setTab('recap')}>Recap by Employee</button>
        </div>
        <span style={{ flex: 1 }} />
        <a className="btn btn-soft" href={'/export/attendance' + qs(filters)}><Download size={15} /> Export CSV</a>
        <button className="btn btn-ink" onClick={() => setFormRow(null)}><Plus size={15} /> Add Attendance</button>
      </div>
      {tab === 'list' ? (
        <>
          <section className="card" style={{ padding: '16px 20px' }}>
            <div style={{ display: 'grid', gap: 12 }} className="att-filters">
              <Field label="Date"><input type="date" className="input" value={filters.date}
                onChange={(e) => apply({ ...filters, date: e.target.value })} /></Field>
              <Field label="Employee">
                <select className="input" value={filters.employeeId} onChange={(e) => apply({ ...filters, employeeId: e.target.value })}>
                  <option value="">All employees</option>
                  {data.employees.map((e) => <option key={e.id} value={e.id}>{e.name}</option>)}
                </select>
              </Field>
              <Field label="Status">
                <select className="input" value={filters.status} onChange={(e) => apply({ ...filters, status: e.target.value })}>
                  <option value="">All statuses</option>
                  {['present','late','leave','permit','sick','absent'].map((s) => <option key={s} value={s}>{STATUS[s][0]}</option>)}
                </select>
              </Field>
              <div style={{ display: 'flex', alignItems: 'flex-end' }}>
                <button className="btn btn-soft" onClick={() => apply({ date: new Date().toISOString().slice(0, 10), month: '', employeeId: '', status: '' })}>Today</button>
              </div>
            </div>
            <style>{`@media(min-width:1024px){.att-filters{grid-template-columns:repeat(4,1fr)!important}}`}</style>
          </section>
          <section className="card">
            <CardTitle icon={Clock} title={`Attendance${filters.date ? ' ' + fmtDate(filters.date) : ''} (${data.total})`} />
            {data.rows.length === 0 ? <div className="empty">No attendance records found.</div> : <>
              <div className="desk-only table-wrap" style={{ marginTop: 10 }}>
                <table className="tbl"><thead><tr><th>Employee</th><th>Department</th><th>Date</th><th>Status</th><th>In</th><th>Out</th><th>Note</th><th>Actions</th></tr></thead>
                <tbody>{data.rows.map((a) => (
                  <tr key={a.id}>
                    <td><div style={{ display: 'flex', alignItems: 'center', gap: 10 }}><Avatar name={a.employeeName} size={32} /><b>{a.employeeName}</b></div></td>
                    <td>{a.departmentName || '-'}</td><td className="num">{fmtDate(a.date)}</td><td><Pill status={a.status} /></td>
                    <td className="num">{a.checkIn || '-'}</td><td className="num">{a.checkOut || '-'}</td>
                    <td style={{ color: 'var(--dim)' }}>{a.note || '-'}</td>
                    <td><div style={{ display: 'flex', gap: 6 }}>
                      <button className="btn btn-soft btn-sm" onClick={() => setFormRow(a)} aria-label="Edit"><Pencil size={14} /></button>
                      <button className="btn btn-danger btn-sm" onClick={() => setDelRow(a)} aria-label="Delete"><Trash2 size={14} /></button>
                    </div></td>
                  </tr>
                ))}</tbody></table>
              </div>
              <div className="mobile-only" style={{ display: 'grid', gap: 12, marginTop: 14 }}>
                {data.rows.map((a) => (
                  <div key={a.id} className="row-card">
                    <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                      <Avatar name={a.employeeName} size={40} />
                      <div style={{ flex: 1, minWidth: 0 }}>
                        <b style={{ display: 'block', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{a.employeeName}</b>
                        <span style={{ fontSize: 12, color: 'var(--dim)' }}>{a.departmentName || '-'} · {fmtDate(a.date)}{a.note ? ' · ' + a.note : ''}</span>
                      </div>
                      <Pill status={a.status} />
                    </div>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginTop: 10, fontSize: 14 }}>
                      <span>In <b className="num">{a.checkIn || '-'}</b></span><span>Out <b className="num">{a.checkOut || '-'}</b></span>
                      <span style={{ flex: 1 }} />
                      <button className="btn btn-soft btn-sm" onClick={() => setFormRow(a)} aria-label="Edit"><Pencil size={14} /></button>
                      <button className="btn btn-danger btn-sm" onClick={() => setDelRow(a)} aria-label="Delete"><Trash2 size={14} /></button>
                    </div>
                  </div>
                ))}
              </div>
            </>}
            <Pager data={data} path="/attendance" filters={filters} />
          </section>
        </>
      ) : (
        <section className="card">
          <CardTitle icon={BarChart3} title="Attendance Recap" action={
            <span style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
              <input type="month" className="input" style={{ width: 170 }} value={data.month}
                onChange={(e) => apply({ ...filters, month: e.target.value })} aria-label="Month" />
              <a className="btn btn-soft btn-sm" href={'/export/report-attendance?month=' + data.month}><Download size={14} /> CSV</a>
            </span>} />
          <div className="desk-only table-wrap" style={{ marginTop: 10 }}>
            <table className="tbl"><thead><tr><th>Employee</th><th>Department</th><th>Present</th><th>Late</th><th>Excused</th><th>Sick</th><th>On Leave</th><th>Absent</th></tr></thead>
            <tbody>{data.recap.map((r) => (
              <tr key={r.employeeId}><td><b>{r.employeeName}</b></td><td>{r.departmentName || '-'}</td>
              <td className="num">{r.present}</td><td className="num">{r.late}</td><td className="num">{r.permit}</td>
              <td className="num">{r.sick}</td><td className="num">{r.leave}</td><td className="num">{r.absent}</td></tr>
            ))}</tbody></table>
          </div>
          <div className="mobile-only" style={{ display: 'grid', gap: 12, marginTop: 14 }}>
            {data.recap.map((r) => (
              <div key={r.employeeId} className="row-card">
                <b>{r.employeeName}</b>
                <div style={{ fontSize: 12, color: 'var(--dim)', marginBottom: 10 }}>{r.departmentName || '-'}</div>
                <RecapTiles r={r} />
              </div>
            ))}
          </div>
        </section>
      )}
      {formRow !== undefined ? <AttendanceForm data={data} row={formRow} onClose={() => setFormRow(undefined)} /> : null}
      {delRow ? <Confirm title="Delete Attendance" text={`Delete the attendance record for ${delRow.employeeName} on ${fmtDate(delRow.date)}?`}
        onClose={() => setDelRow(null)} onConfirm={() => del('/attendance/' + delRow.id, () => setDelRow(null))} /> : null}
    </>
  );
}
function AttendanceForm({ data, row, onClose }) {
  const form = useForm(row ? { id: row.id, employeeId: row.employeeId, date: row.date, status: row.status,
    note: row.note || '', checkIn: row.checkIn || '', checkOut: row.checkOut || '' }
    : { id: null, employeeId: data.employees[0]?.id || '', date: new Date().toISOString().slice(0, 10),
      status: 'present', note: '', checkIn: '', checkOut: '' });
  return (
    <Modal title={row ? 'Edit Attendance' : 'Add Attendance'} onClose={onClose}>
      <form onSubmit={(e) => { e.preventDefault(); form.post('/attendance', { preserveScroll: true, onSuccess: onClose }); }} className="form-grid two">
        <Field label="Employee">
          <select className="input" value={form.data.employeeId} onChange={(e) => form.setData('employeeId', e.target.value)} required>
            {data.employees.map((e) => <option key={e.id} value={e.id}>{e.name}</option>)}
          </select>
        </Field>
        <Field label="Date"><input type="date" className="input" value={form.data.date} required
          onChange={(e) => form.setData('date', e.target.value)} /></Field>
        <Field label="Status">
          <select className="input" value={form.data.status} onChange={(e) => form.setData('status', e.target.value)}>
            {['present','late','leave','permit','sick','absent'].map((s) => <option key={s} value={s}>{STATUS[s][0]}</option>)}
          </select>
        </Field>
        <Field label="Note"><input className="input" value={form.data.note}
          onChange={(e) => form.setData('note', e.target.value)} /></Field>
        <Field label="Check-in Time"><input type="time" className="input" value={form.data.checkIn}
          onChange={(e) => form.setData('checkIn', e.target.value)} /></Field>
        <Field label="Check-out Time"><input type="time" className="input" value={form.data.checkOut}
          onChange={(e) => form.setData('checkOut', e.target.value)} /></Field>
        <div style={{ display: 'flex', gap: 8, gridColumn: '1 / -1' }}>
          <button className="btn btn-ink" style={{ flex: 1 }} disabled={form.processing}>Save</button>
          <button type="button" className="btn btn-soft" style={{ flex: 1 }} onClick={onClose}>Cancel</button>
        </div>
      </form>
    </Modal>
  );
}

function LeaveCard({ l, actions }) {
  return (
    <div className="row-card">
      <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
        <Avatar name={l.employeeName} size={42} />
        <div style={{ flex: 1, minWidth: 0 }}>
          <b style={{ display: 'block', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{l.employeeName}</b>
          <span style={{ fontSize: 12, color: 'var(--dim)' }}>{l.departmentName || '-'}</span>
        </div>
        <Pill status={l.status} />
      </div>
      <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap', marginTop: 12 }}>
        <Pill status={l.type} />
        <span className="pill pill-grey">{fmtDate(l.startDate)} – {fmtDate(l.endDate)}</span>
        <span className="pill pill-grey">{l.days} day{l.days > 1 ? 's' : ''}</span>
      </div>
      {l.reason ? <p style={{ fontSize: 14, margin: '10px 0 0' }}>{l.reason}</p> : null}
      {l.adminNote ? <p style={{ fontSize: 14, color: 'var(--dim)', margin: '6px 0 0' }}>HR note: {l.adminNote}</p> : null}
      {actions}
    </div>
  );
}
function LeavePage({ props, data }) {
  const isAdmin = props.user.role === 'admin';
  const [decide, setDecide] = useState(null);
  const [create, setCreate] = useState(false);
  const status = data.filters.status;
  const setStatus = (s) => router.visit('/leave' + qs({ status: s }), { preserveScroll: true, preserveState: true });
  const tabs = [['', 'All'], ['pending', 'Pending'], ['approved', 'Approved'], ['rejected', 'Rejected']];
  return (
    <>
      {isAdmin ? (
        <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', alignItems: 'center' }}>
          <div className="tabs">{tabs.map(([v, l]) => (
            <button key={v} className={`tab${status === v ? ' active' : ''}`} onClick={() => setStatus(v)}>{l}</button>
          ))}</div>
          <span style={{ flex: 1 }} />
          <a className="btn btn-soft" href={'/export/leave' + qs({ status })}><Download size={15} /> Export CSV</a>
        </div>
      ) : (
        <div className="grid-gap desk-3">
          <section className="card card-blue">
            <CardTitle icon={CalendarDays} title="Annual Leave Balance" />
            <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginTop: 8 }}>
              <span className="num" style={{ fontSize: 48, fontWeight: 800, lineHeight: 1 }}>{data.leaveBalance ?? 0}</span>
              <span className="pill pill-white">days left</span>
            </div>
            <p style={{ fontSize: 14, opacity: .8, margin: '8px 0 0' }}>Approved annual leave reduces your balance.</p>
          </section>
          <section className="card" style={{ gridColumn: 'span 2' }}>
            <CardTitle icon={Plus} title="Request Leave" />
            <p style={{ fontSize: 14, color: 'var(--dim)', margin: '10px 0 14px' }}>Annual leave, excused absence, or sick leave — HR will review your request.</p>
            <button className="btn btn-ink" onClick={() => setCreate(true)}><Plus size={15} /> New Request</button>
          </section>
        </div>
      )}
      <section className="card">
        <CardTitle icon={CalendarDays} title={`${isAdmin ? 'Leave & Time Off Requests' : 'My Requests'} (${data.total})`} />
        {data.rows.length === 0 ? <div className="empty">No leave requests found.</div> : (
          <div className="grid-gap desk-2" style={{ marginTop: 14 }}>
            {data.rows.map((l) => (
              <LeaveCard key={l.id} l={l} actions={isAdmin && l.status === 'pending' ? (
                <div style={{ display: 'flex', gap: 8, marginTop: 12 }}>
                  <button className="btn btn-lime btn-sm" style={{ flex: 1 }} onClick={() => setDecide({ l, decision: 'approved' })}><Check size={14} /> Approve</button>
                  <button className="btn btn-danger btn-sm" style={{ flex: 1 }} onClick={() => setDecide({ l, decision: 'rejected' })}><X size={14} /> Reject</button>
                </div>
              ) : null} />
            ))}
          </div>
        )}
        <Pager data={data} path="/leave" filters={data.filters} />
      </section>
      {decide ? <DecideLeaveModal decide={decide} onClose={() => setDecide(null)} /> : null}
      {create ? <CreateLeaveModal onClose={() => setCreate(false)} /> : null}
    </>
  );
}
function DecideLeaveModal({ decide, onClose }) {
  const [note, setNote] = useState('');
  const { l, decision } = decide;
  return (
    <Modal title={decision === 'approved' ? 'Approve Leave' : 'Reject Leave'} onClose={onClose}>
      <p style={{ fontSize: 14, color: 'var(--dim)', marginTop: 0, lineHeight: 1.6 }}>
        {l.employeeName} · {STATUS[l.type]?.[0]} · {fmtDate(l.startDate)} – {fmtDate(l.endDate)} ({l.days} days)
      </p>
      <Field label="Note for Employee (optional)">
        <textarea className="input" rows={3} value={note} onChange={(e) => setNote(e.target.value)} />
      </Field>
      <div style={{ display: 'flex', gap: 8, marginTop: 14 }}>
        <button className={`btn ${decision === 'approved' ? 'btn-lime' : 'btn-danger'}`} style={{ flex: 1 }}
          onClick={() => post(`/leave/${l.id}/decide`, { decision, adminNote: note }, onClose)}>
          {decision === 'approved' ? 'Approve' : 'Reject'}
        </button>
        <button className="btn btn-soft" style={{ flex: 1 }} onClick={onClose}>Cancel</button>
      </div>
    </Modal>
  );
}
function CreateLeaveModal({ onClose }) {
  const today = new Date().toISOString().slice(0, 10);
  const form = useForm({ type: 'annual', startDate: today, endDate: today, reason: '' });
  return (
    <Modal title="Request Leave" onClose={onClose}>
      <form onSubmit={(e) => { e.preventDefault(); form.post('/leave', { preserveScroll: true, onSuccess: onClose }); }} style={{ display: 'grid', gap: 12 }}>
        <Field label="Type">
          <select className="input" value={form.data.type} onChange={(e) => form.setData('type', e.target.value)}>
            <option value="annual">Annual Leave</option><option value="permit">Excused</option><option value="sick">Sick</option>
          </select>
        </Field>
        <div className="form-grid two">
          <Field label="Start Date"><input type="date" className="input" value={form.data.startDate} required
            onChange={(e) => form.setData('startDate', e.target.value)} /></Field>
          <Field label="End Date"><input type="date" className="input" value={form.data.endDate} required
            onChange={(e) => form.setData('endDate', e.target.value)} /></Field>
        </div>
        <Field label="Reason"><textarea className="input" rows={3} value={form.data.reason}
          onChange={(e) => form.setData('reason', e.target.value)} /></Field>
        <button className="btn btn-ink" style={{ width: '100%' }} disabled={form.processing}>Submit Request</button>
      </form>
    </Modal>
  );
}

function OvertimePage({ props, data }) {
  const isAdmin = props.user.role === 'admin';
  const [formRow, setFormRow] = useState(undefined);
  const [delRow, setDelRow] = useState(null);
  const status = data.filters.status;
  const approvedPay = data.approvedPay ?? 0;
  const setStatus = (s) => router.visit('/overtime' + qs({ status: s, month: data.filters.month }), { preserveScroll: true, preserveState: true });
  return (
    <>
      {isAdmin ? (
        <>
          <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', alignItems: 'center' }}>
            <div className="tabs">{[['', 'All'], ['pending', 'Pending'], ['approved', 'Approved'], ['rejected', 'Rejected']].map(([v, l]) => (
              <button key={v} className={`tab${status === v ? ' active' : ''}`} onClick={() => setStatus(v)}>{l}</button>
            ))}</div>
            <span style={{ flex: 1 }} />
            <a className="btn btn-soft" href={'/export/overtime' + qs(data.filters)}><Download size={15} /> Export CSV</a>
            <button className="btn btn-ink" onClick={() => setFormRow(null)}><Plus size={15} /> Record Overtime</button>
          </div>
          <div className="grid-gap desk-3">
            <section className="card card-yellow">
              <CardTitle icon={Zap} title="Overtime Rate" />
              <div className="num" style={{ fontSize: 30, fontWeight: 800, marginTop: 8 }}>{rp(data.rate)}<span style={{ fontSize: 14, fontWeight: 700 }}>/hour</span></div>
              <p style={{ fontSize: 12, opacity: .75, margin: '4px 0 0' }}>Set in Settings, applied to every approved hour.</p>
            </section>
            <section className="card card-blue">
              <CardTitle icon={Wallet} title="Approved Overtime Pay" />
              <div className="num" style={{ fontSize: 30, fontWeight: 800, marginTop: 8 }}>{rp(approvedPay)}</div>
              <p style={{ fontSize: 12, opacity: .75, margin: '4px 0 0' }}>From the records shown below.</p>
            </section>
            <section className="card" style={{ padding: '16px 20px' }}>
              <Field label="Filter by Month">
                <input type="month" className="input" value={data.filters.month}
                  onChange={(e) => router.visit('/overtime' + qs({ status, month: e.target.value }), { preserveScroll: true, preserveState: true })} />
              </Field>
              <button className="btn btn-ghost btn-sm" onClick={() => router.visit('/overtime' + qs({ status }))}>All months</button>
            </section>
          </div>
        </>
      ) : (
        <div className="grid-gap desk-2">
          <section className="card card-yellow">
            <CardTitle icon={Zap} title="Approved Overtime Pay"
              action={<span className="pill pill-white">{rp(data.rate)}/hour</span>} />
            <div className="num" style={{ fontSize: 36, fontWeight: 800, marginTop: 8 }}>{rp(approvedPay)}</div>
            <p style={{ fontSize: 12, opacity: .75, margin: '4px 0 0' }}>Approved overtime is added to your payroll.</p>
          </section>
          <section className="card">
            <CardTitle icon={Plus} title="Record Overtime" />
            <p style={{ fontSize: 14, color: 'var(--dim)', margin: '10px 0 14px' }}>New records wait for HR approval.</p>
            <button className="btn btn-ink" onClick={() => setFormRow(null)}><Plus size={15} /> Request Overtime</button>
          </section>
        </div>
      )}
      <section className="card">
        <CardTitle icon={Zap} title={`Overtime Records (${data.total})`} />
        {data.rows.length === 0 ? <div className="empty">No overtime records found.</div> : isAdmin ? (
          <>
            <div className="desk-only table-wrap" style={{ marginTop: 10 }}>
              <table className="tbl"><thead><tr><th>Date</th><th>Employee</th><th>Hours</th><th>Pay</th><th>Note</th><th>Status</th><th>Actions</th></tr></thead>
              <tbody>{data.rows.map((o) => (
                <tr key={o.id}>
                  <td className="num">{fmtDate(o.date)}</td>
                  <td><div style={{ display: 'flex', alignItems: 'center', gap: 10 }}><Avatar name={o.employeeName} size={32} />
                    <span><b>{o.employeeName}</b><span style={{ display: 'block', fontSize: 12, color: 'var(--dim)' }}>{o.departmentName || '-'}</span></span></div></td>
                  <td className="num">{o.hours} h</td><td className="num"><b>{rp(o.pay)}</b></td>
                  <td style={{ color: 'var(--dim)' }}>{o.note || '-'}</td><td><Pill status={o.status} /></td>
                  <td><div style={{ display: 'flex', gap: 6 }}>
                    {o.status === 'pending' ? <>
                      <button className="btn btn-lime btn-sm" aria-label="Approve" onClick={() => post(`/overtime/${o.id}/decide`, { decision: 'approved' })}><Check size={14} /></button>
                      <button className="btn btn-danger btn-sm" aria-label="Reject" onClick={() => post(`/overtime/${o.id}/decide`, { decision: 'rejected' })}><X size={14} /></button>
                    </> : null}
                    <button className="btn btn-soft btn-sm" onClick={() => setFormRow(o)} aria-label="Edit"><Pencil size={14} /></button>
                    <button className="btn btn-danger btn-sm" onClick={() => setDelRow(o)} aria-label="Delete"><Trash2 size={14} /></button>
                  </div></td>
                </tr>
              ))}</tbody></table>
            </div>
            <div className="mobile-only" style={{ display: 'grid', gap: 12, marginTop: 14 }}>
              {data.rows.map((o) => (
                <div key={o.id} className="row-card">
                  <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                    <Avatar name={o.employeeName} size={40} />
                    <div style={{ flex: 1, minWidth: 0 }}>
                      <b style={{ display: 'block', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{o.employeeName}</b>
                      <span style={{ fontSize: 12, color: 'var(--dim)' }}>{fmtDate(o.date)} · {o.departmentName || '-'}</span>
                    </div>
                    <Pill status={o.status} />
                  </div>
                  <div style={{ fontSize: 14, marginTop: 10 }}><b className="num">{o.hours} hours · {rp(o.pay)}</b>
                    {o.note ? <span style={{ display: 'block', color: 'var(--dim)', marginTop: 2 }}>{o.note}</span> : null}</div>
                  <div style={{ display: 'flex', gap: 8, marginTop: 12 }}>
                    {o.status === 'pending' ? <>
                      <button className="btn btn-lime btn-sm" style={{ flex: 1 }} onClick={() => post(`/overtime/${o.id}/decide`, { decision: 'approved' })}><Check size={14} /> Approve</button>
                      <button className="btn btn-danger btn-sm" style={{ flex: 1 }} onClick={() => post(`/overtime/${o.id}/decide`, { decision: 'rejected' })}><X size={14} /> Reject</button>
                    </> : null}
                    <button className="btn btn-soft btn-sm" onClick={() => setFormRow(o)} aria-label="Edit"><Pencil size={14} /></button>
                    <button className="btn btn-danger btn-sm" onClick={() => setDelRow(o)} aria-label="Delete"><Trash2 size={14} /></button>
                  </div>
                </div>
              ))}
            </div>
          </>
        ) : (
          <div style={{ marginTop: 8 }}>{data.rows.map((o, i) => (
            <div key={o.id} style={{ display: 'flex', alignItems: 'center', gap: 12, padding: '10px 0', borderBottom: i < data.rows.length - 1 ? '1px solid var(--border)' : 'none' }}>
              <span style={{ width: 44, height: 44, borderRadius: 16, background: 'var(--yellow-soft)', display: 'grid', placeItems: 'center', flexShrink: 0 }}><Zap size={18} /></span>
              <div style={{ flex: 1, minWidth: 0 }}>
                <b style={{ fontSize: 14 }}>{fmtDate(o.date)} · {o.hours} hours · {rp(o.pay)}</b>
                {o.note ? <div style={{ fontSize: 12, color: 'var(--dim)' }}>{o.note}</div> : null}
              </div>
              <Pill status={o.status} />
              {o.status === 'pending' ? <>
                <button className="btn btn-soft btn-sm" onClick={() => setFormRow(o)} aria-label="Edit"><Pencil size={14} /></button>
                <button className="btn btn-danger btn-sm" onClick={() => setDelRow(o)} aria-label="Delete"><Trash2 size={14} /></button>
              </> : null}
            </div>
          ))}</div>
        )}
        <Pager data={data} path="/overtime" filters={data.filters} />
      </section>
      {formRow !== undefined ? <OvertimeForm props={props} data={data} row={formRow} onClose={() => setFormRow(undefined)} /> : null}
      {delRow ? <Confirm title="Delete Overtime" text={`Delete the overtime record for ${delRow.employeeName} on ${fmtDate(delRow.date)}?`}
        onClose={() => setDelRow(null)} onConfirm={() => del('/overtime/' + delRow.id, () => setDelRow(null))} /> : null}
    </>
  );
}
function OvertimeForm({ props, data, row, onClose }) {
  const isAdmin = props.user.role === 'admin';
  const form = useForm(row ? { id: row.id, employeeId: row.employeeId, date: row.date, hours: row.hours, note: row.note || '', status: row.status }
    : { id: null, employeeId: data.employees?.[0]?.id || '', date: new Date().toISOString().slice(0, 10), hours: 1, note: '', status: 'approved' });
  return (
    <Modal title={row ? 'Edit Overtime' : 'Record Overtime'} onClose={onClose}>
      <form onSubmit={(e) => { e.preventDefault(); form.post('/overtime', { preserveScroll: true, onSuccess: onClose }); }} className="form-grid two">
        {isAdmin ? (
          <Field label="Employee">
            <select className="input" value={form.data.employeeId} onChange={(e) => form.setData('employeeId', e.target.value)} required>
              {data.employees.map((e) => <option key={e.id} value={e.id}>{e.name}</option>)}
            </select>
          </Field>
        ) : null}
        <Field label="Date"><input type="date" className="input" value={form.data.date} required
          onChange={(e) => form.setData('date', e.target.value)} /></Field>
        <Field label="Hours"><input type="number" step="0.5" min="0.5" className="input" value={form.data.hours} required
          onChange={(e) => form.setData('hours', e.target.value)} /></Field>
        {isAdmin ? (
          <Field label="Status">
            <select className="input" value={form.data.status} onChange={(e) => form.setData('status', e.target.value)}>
              <option value="pending">Pending</option><option value="approved">Approved</option><option value="rejected">Rejected</option>
            </select>
          </Field>
        ) : null}
        <div style={{ gridColumn: '1 / -1' }}>
          <Field label="Note"><input className="input" value={form.data.note}
            onChange={(e) => form.setData('note', e.target.value)} /></Field>
        </div>
        <div style={{ display: 'flex', gap: 8, gridColumn: '1 / -1' }}>
          <button className="btn btn-ink" style={{ flex: 1 }} disabled={form.processing}>Save</button>
          <button type="button" className="btn btn-soft" style={{ flex: 1 }} onClick={onClose}>Cancel</button>
        </div>
      </form>
    </Modal>
  );
}

function PayslipModal({ item, monthLabel, status, companyName, onClose }) {
  const rows = [['Base Salary', rp(item.baseSalary)], ['Allowance', rp(item.allowance)],
    [`Overtime Pay (${item.overtimeHours} hours)`, rp(item.overtimePay)], ['Deduction', '- ' + rp(item.deduction)]];
  return (
    <Modal title={`Payslip ${monthLabel}`} onClose={onClose}>
      <div className="slip-box" style={{ border: '1px solid var(--border)', borderRadius: 24, padding: 20 }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', gap: 12, paddingBottom: 14, borderBottom: '1px dashed var(--border)' }}>
          <div>
            <div style={{ fontSize: 18, fontWeight: 800 }}>{companyName}</div>
            <div style={{ fontSize: 14, color: 'var(--dim)' }}>Payslip · {monthLabel}</div>
          </div>
          <Pill status={status} />
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: 12, padding: '14px 0' }}>
          <Avatar name={item.employeeName} size={48} />
          <div style={{ minWidth: 0 }}>
            <div style={{ fontWeight: 800 }}>{item.employeeName}</div>
            <div style={{ fontSize: 14, color: 'var(--dim)' }}>{item.nik} · {item.position} · {item.departmentName || '-'}</div>
          </div>
        </div>
        <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 14 }}>
          <tbody>
            {rows.map(([l, v]) => (
              <tr key={l}><td style={{ padding: '10px 0', borderBottom: '1px solid var(--border)' }}>{l}</td>
              <td className="num" style={{ padding: '10px 0', borderBottom: '1px solid var(--border)', textAlign: 'right', fontWeight: 600 }}>{v}</td></tr>
            ))}
            <tr><td style={{ padding: '12px 0', fontWeight: 800 }}>Net Pay</td>
            <td className="num" style={{ padding: '12px 0', textAlign: 'right', fontSize: 18, fontWeight: 800 }}>{rp(item.net)}</td></tr>
          </tbody>
        </table>
        <p style={{ fontSize: 12, color: 'var(--dim)', margin: '6px 0 0' }}>Base salary + allowance + approved overtime − deduction.</p>
      </div>
      <div className="no-print" style={{ display: 'flex', gap: 8, marginTop: 14 }}>
        <button className="btn btn-ink" style={{ flex: 1 }} onClick={() => window.print()}><Printer size={15} /> Print Payslip</button>
        <button className="btn btn-soft" style={{ flex: 1 }} onClick={onClose}>Close</button>
      </div>
    </Modal>
  );
}
function DeductionEditor({ item }) {
  const [val, setVal] = useState(item.deduction);
  useEffect(() => setVal(item.deduction), [item.deduction]);
  return (
    <span style={{ display: 'inline-flex', gap: 6, alignItems: 'center' }}>
      <input className="input num" type="number" min="0" value={val} style={{ width: 128 }}
        onChange={(e) => setVal(e.target.value)} aria-label="Deduction" />
      <button className="btn btn-soft btn-sm" onClick={() => put('/payroll-items/' + item.id, { deduction: Number(val) || 0 })}>Save</button>
    </span>
  );
}
function PayrollPage({ props, data }) {
  const [month, setMonth] = useState(new Date().toISOString().slice(0, 7));
  const [slip, setSlip] = useState(null);
  const [delPeriod, setDelPeriod] = useState(null);
  const sel = data.selected;
  return (
    <>
      <section className="card card-blue">
        <div style={{ display: 'flex', gap: 16, flexWrap: 'wrap', alignItems: 'center' }}>
          <div style={{ flex: 1, minWidth: 240, maxWidth: 448 }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 8, fontWeight: 800 }}><Wallet size={19} /> Create Payroll Period</div>
            <p style={{ fontSize: 14, opacity: .8, margin: '6px 0 0' }}>
              Net pay = base salary + allowance + approved overtime − deduction, for every active employee.
            </p>
          </div>
          <div style={{ display: 'flex', gap: 8, alignItems: 'flex-end', flexWrap: 'wrap' }}>
            <Field label="Month"><input type="month" className="input" value={month} onChange={(e) => setMonth(e.target.value)} /></Field>
            <button className="btn btn-ink" onClick={() => post('/payroll', { month })}>Create Period</button>
          </div>
        </div>
      </section>
      {data.periods.length === 0 ? (
        <section className="card"><div className="empty">No payroll periods yet. Create the first period above.</div></section>
      ) : (
        <div className="grid-gap desk-3">
          {data.periods.map((p) => (
            <button key={p.id} onClick={() => router.visit('/payroll?period=' + p.id, { preserveScroll: true })}
              className={`card ${sel?.id === p.id ? 'card-lime' : ''}`}
              style={{ textAlign: 'left', cursor: 'pointer', color: 'inherit' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', gap: 8, alignItems: 'center' }}>
                <b>{p.monthLabel}</b><Pill status={p.status} />
              </div>
              <div className="num" style={{ fontSize: 24, fontWeight: 800, marginTop: 8 }}>{rp(p.totalNet)}</div>
              <div style={{ fontSize: 12, opacity: .75 }}>{p.itemCount} employees</div>
            </button>
          ))}
        </div>
      )}
      {sel ? (
        <section className="card">
          <CardTitle icon={FileText} title={`Payroll ${sel.monthLabel}`} action={
            <span style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
              <a className="btn btn-soft btn-sm" href={'/export/payroll?periodId=' + sel.id}><Download size={14} /> CSV</a>
              {sel.status === 'draft' ? (
                <button className="btn btn-soft btn-sm" onClick={() => post(`/payroll/${sel.id}/recalculate`, {})}><RefreshCw size={14} /> Recalculate</button>
              ) : null}
              {sel.status === 'draft' ? (
                <button className="btn btn-lime btn-sm" onClick={() => post(`/payroll/${sel.id}/status`, { status: 'paid' })}><Check size={14} /> Mark as Paid</button>
              ) : (
                <button className="btn btn-soft btn-sm" onClick={() => post(`/payroll/${sel.id}/status`, { status: 'draft' })}>Back to Draft</button>
              )}
              <button className="btn btn-danger btn-sm" onClick={() => setDelPeriod(sel)}>Delete</button>
            </span>} />
          <p style={{ fontSize: 14, color: 'var(--dim)', margin: '6px 0 0' }}>Total {rp(sel.totalNet)} · {sel.itemCount} employees</p>
          {data.items.length === 0 ? <div className="empty">No active employees in this period.</div> : <>
            <div className="desk-only table-wrap" style={{ marginTop: 10 }}>
              <table className="tbl"><thead><tr><th>Employee</th><th>Base Salary</th><th>Allowance</th><th>Overtime</th><th>Deduction</th><th>Net Pay</th><th>Payslip</th></tr></thead>
              <tbody>{data.items.map((i) => (
                <tr key={i.id}>
                  <td><div style={{ display: 'flex', alignItems: 'center', gap: 10 }}><Avatar name={i.employeeName} size={32} />
                    <span><b>{i.employeeName}</b><span style={{ display: 'block', fontSize: 12, color: 'var(--dim)' }}>{i.position} · {i.departmentName || '-'}</span></span></div></td>
                  <td className="num">{rp(i.baseSalary)}</td><td className="num">{rp(i.allowance)}</td>
                  <td className="num">{rp(i.overtimePay)}<span style={{ display: 'block', fontSize: 12, color: 'var(--dim)' }}>{i.overtimeHours} hours</span></td>
                  <td><DeductionEditor item={i} /></td>
                  <td className="num"><b>{rp(i.net)}</b></td>
                  <td><button className="btn btn-soft btn-sm" onClick={() => setSlip(i)}>Payslip</button></td>
                </tr>
              ))}</tbody></table>
            </div>
            <div className="mobile-only" style={{ display: 'grid', gap: 12, marginTop: 14 }}>
              {data.items.map((i) => (
                <div key={i.id} className="row-card">
                  <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                    <Avatar name={i.employeeName} size={40} />
                    <div style={{ flex: 1, minWidth: 0 }}>
                      <b style={{ display: 'block', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{i.employeeName}</b>
                      <span style={{ fontSize: 12, color: 'var(--dim)' }}>{i.position} · {i.departmentName || '-'}</span>
                    </div>
                    <b className="num">{rp(i.net)}</b>
                  </div>
                  <dl style={{ margin: '12px 0 0', display: 'grid', gap: 4, fontSize: 14 }}>
                    {[['Base Salary', rp(i.baseSalary)], ['Allowance', rp(i.allowance)],
                      [`Overtime (${i.overtimeHours} hours)`, rp(i.overtimePay)]].map(([l, v]) => (
                      <div key={l} style={{ display: 'flex', justifyContent: 'space-between', gap: 12 }}>
                        <dt style={{ color: 'var(--dim)' }}>{l}</dt><dd className="num" style={{ margin: 0, fontWeight: 600 }}>{v}</dd>
                      </div>
                    ))}
                  </dl>
                  <div style={{ display: 'flex', gap: 8, alignItems: 'center', marginTop: 12, flexWrap: 'wrap' }}>
                    <span style={{ fontSize: 14, color: 'var(--dim)' }}>Deduction</span>
                    <DeductionEditor item={i} />
                    <button className="btn btn-lime btn-sm" onClick={() => setSlip(i)}>Payslip</button>
                  </div>
                </div>
              ))}
            </div>
          </>}
        </section>
      ) : null}
      {slip ? <PayslipModal item={slip} monthLabel={sel.monthLabel} status={sel.status}
        companyName={props.settings.companyName} onClose={() => setSlip(null)} /> : null}
      {delPeriod ? <Confirm title="Delete Payroll Period"
        text={`Delete the ${delPeriod.monthLabel} payroll period with all its payslips?`}
        onClose={() => setDelPeriod(null)}
        onConfirm={() => del('/payroll/' + delPeriod.id, () => setDelPeriod(null))} /> : null}
    </>
  );
}

function ReportsPage({ data }) {
  const maxDept = Math.max(1, ...data.salaryByDepartment.map((d) => d.totalNet));
  const maxMonth = Math.max(1, ...data.salaryByMonth.map((m) => m.totalNet));
  const empCount = data.salaryByMonth.find((m) => m.month === data.month)?.employees || 0;
  return (
    <>
      <section className="card" style={{ padding: '16px 20px' }}>
        <div style={{ display: 'flex', gap: 12, flexWrap: 'wrap', alignItems: 'center' }}>
          <div style={{ flex: 1, minWidth: 200 }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 8, fontWeight: 800 }}><BarChart3 size={19} /> Reports {data.monthLabel}</div>
            <p style={{ fontSize: 14, color: 'var(--dim)', margin: '4px 0 0' }}>Payroll and attendance recap for the selected month.</p>
          </div>
          <div className="reports-actions">
            <Field label="Month">
              <input type="month" className="input" value={data.month}
                onChange={(e) => router.visit('/reports?month=' + e.target.value, { preserveScroll: true })} />
            </Field>
            <button className="btn btn-soft no-print" onClick={() => window.print()}><Printer size={15} /> Print</button>
          </div>
        </div>
      </section>
      <div className="grid-gap desk-2">
        <section className="card card-lime">
          <CardTitle icon={Wallet} title="Total Net Payroll"
            action={<span className="pill pill-white">{data.monthLabel}</span>} />
          <div className="num" style={{ fontSize: 36, fontWeight: 800, marginTop: 8 }}>{rp(data.payrollTotal)}</div>
          <p style={{ fontSize: 14, opacity: .8, margin: '4px 0 12px' }}>{empCount} employees</p>
          <a className="btn btn-soft btn-sm" href={'/export/report-salary?month=' + data.month}><Download size={14} /> CSV by Department</a>
        </section>
        <section className="card">
          <CardTitle icon={Building2} title="Payroll by Department" />
          {data.salaryByDepartment.length === 0 ? <div className="empty">No payroll period for this month.</div> : (
            <div style={{ display: 'grid', gap: 14, marginTop: 14 }}>
              {data.salaryByDepartment.map((d, i) => (
                <div key={d.department}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', gap: 8, fontSize: 14, marginBottom: 6 }}>
                    <span style={{ fontWeight: 600, minWidth: 0 }}>{d.department} <span style={{ color: 'var(--dim)' }}>({d.employees} people)</span></span>
                    <b className="num" style={{ whiteSpace: 'nowrap' }}>{rp(d.totalNet)}</b>
                  </div>
                  <div className="bar-track"><div className="bar-fill" style={{ width: `${(d.totalNet / maxDept) * 100}%`, background: PASTELS[i % 4] }} /></div>
                </div>
              ))}
            </div>
          )}
        </section>
      </div>
      <section className="card">
        <CardTitle icon={BarChart3} title="Payroll by Month" />
        {data.salaryByMonth.length === 0 ? <div className="empty">No payroll periods yet.</div> : (
          <div style={{ display: 'grid', gap: 14, marginTop: 14 }}>
            {data.salaryByMonth.map((m) => (
              <div key={m.month}>
                <div className="desk-flex" style={{ alignItems: 'center', gap: 12 }}>
                  <span style={{ width: 128, flexShrink: 0, fontSize: 14, fontWeight: 600 }}>{m.monthLabel}</span>
                  <div className="bar-track" style={{ flex: 1, height: 12 }}>
                    <div className="bar-fill" style={{ width: `${(m.totalNet / maxMonth) * 100}%`, background: 'var(--lime)' }} />
                  </div>
                  <b className="num" style={{ width: 128, textAlign: 'right', whiteSpace: 'nowrap' }}>{rp(m.totalNet)}</b>
                  <Pill status={m.status} />
                </div>
                <div className="mobile-only">
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8, marginBottom: 6 }}>
                    <span style={{ fontSize: 14, fontWeight: 600 }}>{m.monthLabel}</span>
                    <Pill status={m.status} />
                  </div>
                  <div className="bar-track" style={{ height: 12 }}>
                    <div className="bar-fill" style={{ width: `${(m.totalNet / maxMonth) * 100}%`, background: 'var(--lime)' }} />
                  </div>
                  <b className="num" style={{ display: 'block', marginTop: 6, whiteSpace: 'nowrap' }}>{rp(m.totalNet)}</b>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>
      <section className="card">
        <CardTitle icon={Clock} title={`Attendance Recap ${data.monthLabel}`}
          action={<a className="btn btn-soft btn-sm" href={'/export/report-attendance?month=' + data.month}><Download size={14} /> Attendance CSV</a>} />
        <div className="desk-only table-wrap" style={{ marginTop: 10 }}>
          <table className="tbl"><thead><tr><th>Employee</th><th>Department</th><th>Present</th><th>Late</th><th>Excused</th><th>Sick</th><th>On Leave</th><th>Absent</th></tr></thead>
          <tbody>{data.attendanceRecap.map((r) => (
            <tr key={r.employeeId}><td><b>{r.employeeName}</b></td><td>{r.departmentName || '-'}</td>
            <td className="num">{r.present}</td><td className="num">{r.late}</td><td className="num">{r.permit}</td>
            <td className="num">{r.sick}</td><td className="num">{r.leave}</td><td className="num">{r.absent}</td></tr>
          ))}</tbody></table>
        </div>
        <div className="mobile-only" style={{ display: 'grid', gap: 12, marginTop: 14 }}>
          {data.attendanceRecap.map((r) => (
            <div key={r.employeeId} className="row-card">
              <b>{r.employeeName}</b>
              <div style={{ fontSize: 12, color: 'var(--dim)', marginBottom: 10 }}>{r.departmentName || '-'}</div>
              <RecapTiles r={r} />
            </div>
          ))}
        </div>
      </section>
    </>
  );
}

function PasswordCard() {
  const form = useForm({ currentPassword: '', newPassword: '', confirm: '' });
  const [err, setErr] = useState('');
  const submit = (e) => {
    e.preventDefault();
    if (form.data.newPassword !== form.data.confirm) { setErr('New password and confirmation do not match.'); return; }
    setErr('');
    form.put('/password', { preserveScroll: true, onSuccess: () => form.reset() });
  };
  return (
    <section className="card">
      <CardTitle icon={Settings} title="Change Password" />
      <form onSubmit={submit} style={{ display: 'grid', gap: 12, marginTop: 14 }}>
        <Field label="Current Password"><input type="password" className="input" autoComplete="current-password"
          value={form.data.currentPassword} onChange={(e) => form.setData('currentPassword', e.target.value)} required /></Field>
        <Field label="New Password"><input type="password" className="input" autoComplete="new-password"
          value={form.data.newPassword} onChange={(e) => form.setData('newPassword', e.target.value)} required /></Field>
        <Field label="Confirm New Password"><input type="password" className="input" autoComplete="new-password"
          value={form.data.confirm} onChange={(e) => form.setData('confirm', e.target.value)} required /></Field>
        {err ? <p className="error-alert" style={{ margin: 0 }}>{err}</p> : null}
        <button className="btn btn-ink" style={{ width: '100%' }} disabled={form.processing}>Change Password</button>
      </form>
    </section>
  );
}
function SettingsPage({ props, data }) {
  const s = props.settings;
  const form = useForm({ companyName: s.companyName, workStartTime: s.workStartTime,
    overtimeRate: s.overtimeRate, annualLeaveDays: s.annualLeaveDays });
  const [create, setCreate] = useState(false);
  const [delUser, setDelUser] = useState(null);
  return (
    <div className="grid-gap desk-2" style={{ alignItems: 'start' }}>
      <section className="card">
        <CardTitle icon={Building2} title="Company Settings" />
        <form onSubmit={(e) => { e.preventDefault(); form.put('/settings', { preserveScroll: true }); }}
          style={{ display: 'grid', gap: 12, marginTop: 14 }}>
          <Field label="Company Name"><input className="input" value={form.data.companyName} required
            onChange={(e) => form.setData('companyName', e.target.value)} /></Field>
          <div className="form-grid two">
            <Field label="Work Start Time"><input type="time" className="input" value={form.data.workStartTime} required
              onChange={(e) => form.setData('workStartTime', e.target.value)} /></Field>
            <Field label="Annual Leave Days"><input type="number" min="0" className="input" value={form.data.annualLeaveDays} required
              onChange={(e) => form.setData('annualLeaveDays', e.target.value)} /></Field>
          </div>
          <Field label="Overtime Rate per Hour (Rp)"><input type="number" min="0" className="input" value={form.data.overtimeRate} required
            onChange={(e) => form.setData('overtimeRate', e.target.value)} /></Field>
          <p style={{ fontSize: 12, color: 'var(--dim)', margin: 0 }}>
            Check-ins after the work start time are marked late. The overtime rate applies to approved overtime in payroll.
          </p>
          <button className="btn btn-ink" style={{ width: '100%' }} disabled={form.processing}>Save Settings</button>
        </form>
      </section>
      <div style={{ display: 'grid', gap: 16 }}>
        <section className="card">
          <CardTitle icon={Users} title="Manage Accounts"
            action={<button className="btn btn-ink btn-sm" onClick={() => setCreate(true)}><Plus size={14} /> Create Account</button>} />
          <p style={{ fontSize: 12, color: 'var(--dim)', margin: '8px 0 0' }}>
            Admins create and delete accounts. Nobody can change another account's password — each person changes their own.
          </p>
          <div style={{ marginTop: 8 }}>
            {data.users.map((u, i) => (
              <div key={u.id} style={{ display: 'flex', alignItems: 'center', gap: 12, padding: '10px 0', borderBottom: i < data.users.length - 1 ? '1px solid var(--border)' : 'none' }}>
                <Avatar name={u.employeeName || u.username} size={36} />
                <div style={{ flex: 1, minWidth: 0 }}>
                  <span style={{ display: 'flex', gap: 6, alignItems: 'center' }}>
                    <b style={{ fontSize: 14 }}>{u.username}</b>
                    {u.id === props.user.id ? <span className="pill pill-blue">You</span> : null}
                  </span>
                  <span style={{ display: 'block', fontSize: 12, color: 'var(--dim)' }}>
                    {u.role === 'admin' ? 'HR Admin' : 'Employee'}{u.employeeName ? ' · ' + u.employeeName : ''}
                  </span>
                </div>
                {u.id !== props.user.id ? (
                  <button className="btn btn-danger btn-sm" onClick={() => setDelUser(u)} aria-label="Delete account"><Trash2 size={14} /></button>
                ) : null}
              </div>
            ))}
          </div>
        </section>
        <PasswordCard />
      </div>
      {create ? <CreateAccountModal data={data} onClose={() => setCreate(false)} /> : null}
      {delUser ? <Confirm title="Delete Account" text={`Delete the login account ${delUser.username}?`}
        onClose={() => setDelUser(null)} onConfirm={() => del('/accounts/' + delUser.id, () => setDelUser(null))} /> : null}
    </div>
  );
}
function CreateAccountModal({ data, onClose }) {
  const form = useForm({ role: 'employee', employeeId: '', username: '', password: '' });
  return (
    <Modal title="Create Account" onClose={onClose}>
      <form onSubmit={(e) => { e.preventDefault(); form.post('/accounts', { preserveScroll: true, onSuccess: onClose }); }}
        style={{ display: 'grid', gap: 12 }}>
        <Field label="Role">
          <select className="input" value={form.data.role} onChange={(e) => form.setData('role', e.target.value)}>
            <option value="employee">Employee</option><option value="admin">HR Admin</option>
          </select>
        </Field>
        <Field label="Linked Employee">
          <select className="input" value={form.data.employeeId} onChange={(e) => form.setData('employeeId', e.target.value)}>
            <option value="">Not linked</option>
            {data.employees.map((e) => <option key={e.id} value={e.id}>{e.name} ({e.nik})</option>)}
          </select>
        </Field>
        <Field label="Username"><input className="input" value={form.data.username} required autoComplete="off"
          onChange={(e) => form.setData('username', e.target.value)} /></Field>
        <Field label="Initial Password"><input className="input" value={form.data.password} required autoComplete="off"
          onChange={(e) => form.setData('password', e.target.value)} /></Field>
        <button className="btn btn-ink" style={{ width: '100%' }} disabled={form.processing}>Create Account</button>
      </form>
    </Modal>
  );
}

function useClock() {
  const [now, setNow] = useState(new Date());
  useEffect(() => { const t = setInterval(() => setNow(new Date()), 1000); return () => clearInterval(t); }, []);
  return now.toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit', second: '2-digit', timeZone: 'Asia/Jakarta' });
}
function MyHome({ props, data }) {
  const clock = useClock();
  const [slip, setSlip] = useState(false);
  const p = data.profile;
  if (!p) return <section className="card"><div className="empty">Your account is not linked to an employee yet. Ask your HR admin to link it in Settings.</div></section>;
  const today = data.today;
  const recap = data.monthRecap;
  return (
    <>
      <section className="card">
        <div style={{ display: 'flex', alignItems: 'center', gap: 16, flexWrap: 'wrap' }}>
          <span style={{ borderRadius: '50%', boxShadow: '0 0 0 3px var(--lime)', display: 'inline-flex' }}>
            <Avatar name={p.name} size={58} />
          </span>
          <div style={{ flex: 1, minWidth: 180 }}>
            <div style={{ fontSize: 14, color: 'var(--dim)' }}>Hello,</div>
            <div style={{ fontSize: 24, fontWeight: 800 }}>{p.name}</div>
            <div style={{ fontSize: 14, color: 'var(--dim)' }}>{p.position} · {p.departmentName || '-'}</div>
          </div>
        </div>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3,1fr)', background: 'var(--surface-2)', borderRadius: 24, padding: '16px 8px', marginTop: 16, textAlign: 'center' }}>
          {[['Leave Balance', p.leaveBalance], ['Present This Month', recap.present + recap.late],
            ['Work Start', props.settings.workStartTime]].map(([l, v]) => (
            <div key={l}><div style={{ fontSize: 12, fontWeight: 700, color: 'var(--dim)' }}>{l}</div>
            <div className="num" style={{ fontSize: 20, fontWeight: 800 }}>{v}</div></div>
          ))}
        </div>
      </section>
      <div className="grid-gap desk-3">
        <section className="card card-lime">
          <CardTitle icon={Clock} title="Attendance Today"
            action={<span className="pill pill-white">{fmtDate(new Date().toISOString().slice(0, 10))}</span>} />
          <div className="num" style={{ fontSize: 48, fontWeight: 800, lineHeight: 1.1, marginTop: 8 }}>{clock}</div>
          <p style={{ fontSize: 14, opacity: .8, margin: '6px 0 10px' }}>
            {today ? `Checked in at ${today.checkIn || '-'}${today.checkOut ? ' · out at ' + today.checkOut : ''}` : 'You have not checked in today.'}
          </p>
          {today ? <span style={{ marginRight: 8 }}><Pill status={today.status} /></span> : null}
          {!today ? (
            <button className="btn btn-ink" style={{ width: '100%', padding: '12px 16px', marginTop: 8 }}
              onClick={() => post('/attendance/check-in', {})}>Check In Now</button>
          ) : !today.checkOut ? (
            <button className="btn btn-ink" style={{ width: '100%', padding: '12px 16px', marginTop: 8 }}
              onClick={() => post('/attendance/check-out', {})}>Check Out Now</button>
          ) : (
            <span className="pill pill-white" style={{ marginTop: 8, padding: '10px 16px', fontSize: 13 }}>Done for today</span>
          )}
        </section>
        <section className="card card-blue">
          <CardTitle icon={CalendarDays} title="Leave Balance" action={<MoreHorizontal size={18} />} />
          <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginTop: 8 }}>
            <span className="num" style={{ fontSize: 48, fontWeight: 800, lineHeight: 1 }}>{p.leaveBalance}</span>
            <span className="pill pill-white">days left</span>
          </div>
          <p style={{ fontSize: 14, opacity: .8, margin: '8px 0 12px' }}>
            {data.pendingLeave > 0 ? `${data.pendingLeave} request waiting for a decision.` : 'No pending leave requests.'}
          </p>
          <Link href="/leave" className="btn btn-soft btn-sm" style={{ textDecoration: 'none' }}>Request Leave <ArrowRight size={15} /></Link>
        </section>
        <section className="card card-yellow">
          <CardTitle icon={Wallet} title="Latest Payslip"
            action={data.latestPayslip ? <Pill status={data.latestPayslip.status} /> : null} />
          {data.latestPayslip ? <>
            <div className="num" style={{ fontSize: 30, fontWeight: 800, marginTop: 8 }}>{rp(data.latestPayslip.net)}</div>
            <p style={{ fontSize: 14, opacity: .8, margin: '4px 0 12px' }}>Period {data.latestPayslip.monthLabel}</p>
            <button className="btn btn-soft btn-sm" onClick={() => setSlip(true)}>View Payslip <ArrowRight size={15} /></button>
          </> : <p style={{ fontSize: 14, opacity: .8, marginTop: 12 }}>No payslip yet.</p>}
        </section>
      </div>
      <section className="card">
        <CardTitle icon={BarChart3} title="This Month Recap"
          action={<Link href="/attendance" className="btn btn-ghost btn-sm" style={{ textDecoration: 'none' }}>History</Link>} />
        <div style={{ marginTop: 14 }}><RecapTiles r={recap} /></div>
        {(data.pendingLeave > 0 || data.pendingOvertime > 0) ? (
          <p style={{ fontSize: 14, color: 'var(--dim)', margin: '14px 0 0' }}>
            Waiting for HR: {data.pendingLeave} leave · {data.pendingOvertime} overtime.
          </p>
        ) : null}
      </section>
      {slip && data.latestPayslip ? (
        <PayslipModal item={data.latestPayslip} monthLabel={data.latestPayslip.monthLabel}
          status={data.latestPayslip.status} companyName={props.settings.companyName} onClose={() => setSlip(false)} />
      ) : null}
    </>
  );
}
function PayslipsPage({ props, data }) {
  const [slip, setSlip] = useState(null);
  return (
    <>
      <section className="card">
        <CardTitle icon={Wallet} title="My Payslips" />
        {data.items.length === 0 ? <div className="empty">No payslips yet.</div> : (
          <div className="grid-gap desk-2" style={{ marginTop: 14 }}>
            {data.items.map((i, idx) => (
              <button key={i.id} onClick={() => setSlip(i)}
                className={idx === 0 ? 'card-yellow' : ''}
                style={{ background: idx === 0 ? undefined : 'var(--surface-2)', border: 0, borderRadius: 24, padding: 20, textAlign: 'left', cursor: 'pointer', color: 'inherit' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', gap: 8, alignItems: 'center' }}>
                  <b>{i.monthLabel}</b><Pill status={i.status} />
                </div>
                <div className="num" style={{ fontSize: 30, fontWeight: 800, marginTop: 8 }}>{rp(i.net)}</div>
                <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6, fontSize: 14, fontWeight: 700, marginTop: 8 }}>
                  View details <ArrowRight size={15} />
                </span>
              </button>
            ))}
          </div>
        )}
      </section>
      {slip ? <PayslipModal item={slip} monthLabel={slip.monthLabel} status={slip.status}
        companyName={props.settings.companyName} onClose={() => setSlip(null)} /> : null}
    </>
  );
}
function ProfilePage({ props, data }) {
  const p = data.profile;
  if (!p) return <section className="card"><div className="empty">Your account is not linked to an employee yet.</div></section>;
  const rows = [['Employee ID', p.nik], ['Username', props.user.username], ['Joined', fmtDate(p.joinDate)],
    ['Base Salary', rp(p.baseSalary)], ['Allowance', rp(p.allowance)], ['Leave Balance', p.leaveBalance + ' days']];
  return (
    <div className="grid-gap desk-2" style={{ alignItems: 'start' }}>
      <section className="card">
        <CardTitle icon={User} title="My Profile" />
        <div style={{ display: 'flex', alignItems: 'center', gap: 14, marginTop: 14 }}>
          <span style={{ borderRadius: '50%', boxShadow: '0 0 0 3px var(--lime)', display: 'inline-flex' }}>
            <Avatar name={p.name} size={58} />
          </span>
          <div style={{ minWidth: 0 }}>
            <div style={{ fontSize: 20, fontWeight: 800 }}>{p.name}</div>
            <div style={{ fontSize: 14, color: 'var(--dim)' }}>{p.position} · {p.departmentName || '-'}</div>
            <span style={{ display: 'inline-block', marginTop: 6 }}><Pill status={p.status} /></span>
          </div>
        </div>
        <dl style={{ margin: '16px 0 0' }}>
          {rows.map(([l, v]) => (
            <div key={l} style={{ display: 'flex', justifyContent: 'space-between', gap: 12, padding: '10px 0', borderBottom: '1px solid var(--border)', fontSize: 14 }}>
              <dt style={{ color: 'var(--dim)' }}>{l}</dt><dd className="num" style={{ margin: 0, fontWeight: 700 }}>{v}</dd>
            </div>
          ))}
        </dl>
        <p style={{ fontSize: 12, color: 'var(--dim)', margin: '12px 0 0' }}>
          Salary and leave data are managed by HR. Contact your HR admin if something looks wrong.
        </p>
      </section>
      <PasswordCard />
    </div>
  );
}

export default function App(props) {
  const { page, data } = props;
  return (
    <Shell props={props}>
      {page === 'dashboard' ? <Dashboard data={data} /> : null}
      {page === 'myhome' ? <MyHome props={props} data={data} /> : null}
      {page === 'employees' ? <Employees data={data} /> : null}
      {page === 'attendance' ? <AttendancePage props={props} data={data} /> : null}
      {page === 'leave' ? <LeavePage props={props} data={data} /> : null}
      {page === 'overtime' ? <OvertimePage props={props} data={data} /> : null}
      {page === 'payroll' ? <PayrollPage props={props} data={data} /> : null}
      {page === 'payslips' ? <PayslipsPage props={props} data={data} /> : null}
      {page === 'profile' ? <ProfilePage props={props} data={data} /> : null}
      {page === 'reports' ? <ReportsPage data={data} /> : null}
      {page === 'settings' ? <SettingsPage props={props} data={data} /> : null}
    </Shell>
  );
}
