import React, { useEffect, useMemo, useState } from 'react';
import { createRoot } from 'react-dom/client';
import './styles.css';

const DEFAULT_API = localStorage.getItem('workerApiUrl') || 'http://100.96.2.89:8787';
const fallbackUsers = [
  { id: 'W001', pin: '1111', name: 'Nissan Worker Demo', department: 'Nissan' },
  { id: 'W002', pin: '2222', name: 'Island Worker Demo', department: 'Island Furniture' },
  { id: 'W003', pin: '3333', name: 'Warehouse Worker Demo', department: 'Island Furniture' },
];

function App() {
  const [apiUrl, setApiUrl] = useState(DEFAULT_API);
  const [worker, setWorker] = useState(() => JSON.parse(localStorage.getItem('workerSession') || 'null'));
  const [online, setOnline] = useState(false);

  useEffect(() => {
    localStorage.setItem('workerApiUrl', apiUrl);
    fetch(`${apiUrl}/api/health`).then(() => setOnline(true)).catch(() => setOnline(false));
  }, [apiUrl]);

  if (!worker) return <Login apiUrl={apiUrl} setApiUrl={setApiUrl} setWorker={setWorker} online={online} />;
  return <Portal apiUrl={apiUrl} setWorker={setWorker} worker={worker} online={online} />;
}

function Login({ apiUrl, setApiUrl, setWorker, online }) {
  const [id, setId] = useState('W001');
  const [pin, setPin] = useState('1111');
  const [msg, setMsg] = useState('');

  async function login(e) {
    e.preventDefault();
    setMsg('');
    try {
      const res = await fetch(`${apiUrl}/api/worker-login`, {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ id: id.trim(), pin: pin.trim() })
      });
      if (res.ok) {
        const data = await res.json();
        localStorage.setItem('workerSession', JSON.stringify(data.worker));
        setWorker(data.worker);
        return;
      }
    } catch {}
    const local = fallbackUsers.find(u => u.id.toLowerCase() === id.trim().toLowerCase() && u.pin === pin.trim());
    if (local) {
      localStorage.setItem('workerSession', JSON.stringify(local));
      setWorker(local);
    } else setMsg('Invalid Worker ID or PIN');
  }

  return <main className="screen login-screen">
    <section className="card login-card">
      <div className="brand">Nissan Island</div>
      <h1>Worker Login</h1>
      <p className="muted">Worker-only app for daily reports, photos and documents.</p>
      <div className={online ? 'status ok' : 'status warn'}>{online ? 'Backend connected' : 'Offline/demo mode'}</div>
      <form onSubmit={login}>
        <label>Worker ID<input value={id} onChange={e=>setId(e.target.value)} placeholder="W001" autoCapitalize="characters" /></label>
        <label>PIN<input value={pin} onChange={e=>setPin(e.target.value)} placeholder="1111" inputMode="numeric" type="password" /></label>
        <button className="primary">Login</button>
      </form>
      {msg && <p className="error">{msg}</p>}
      <details>
        <summary>Server setting</summary>
        <label>Backend URL<input value={apiUrl} onChange={e=>setApiUrl(e.target.value)} /></label>
      </details>
      <div className="demo">Demo: W001/1111 Nissan · W002/2222 Island · W003/3333 Warehouse</div>
    </section>
  </main>
}

function Portal({ apiUrl, worker, setWorker, online }) {
  const [form, setForm] = useState({ jobNumber: '', reportType: 'Daily Work', status: 'Submitted', notes: '' });
  const [file, setFile] = useState(null);
  const [reports, setReports] = useState(() => JSON.parse(localStorage.getItem('myWorkerReports') || '[]'));
  const [saving, setSaving] = useState(false);
  const timestamp = useMemo(() => new Date().toLocaleString(), [reports.length]);

  function logout() { localStorage.removeItem('workerSession'); setWorker(null); }

  async function submit(e) {
    e.preventDefault();
    setSaving(true);
    const report = {
      id: `WR-${Date.now()}`,
      workerId: worker.id,
      workerName: worker.name,
      department: worker.department,
      ...form,
      timestamp: new Date().toISOString(),
      fileName: file?.name || ''
    };
    try {
      const fd = new FormData();
      fd.append('report', JSON.stringify(report));
      if (file) fd.append('file', file);
      const res = await fetch(`${apiUrl}/api/worker-reports`, { method: 'POST', body: fd });
      if (!res.ok) throw new Error('backend failed');
      const data = await res.json();
      report.id = data.id || report.id;
    } catch {}
    const next = [report, ...reports].slice(0, 20);
    setReports(next); localStorage.setItem('myWorkerReports', JSON.stringify(next));
    setForm({ jobNumber: '', reportType: 'Daily Work', status: 'Submitted', notes: '' });
    setFile(null); setSaving(false);
    alert('Report submitted to CEO');
  }

  return <main className="screen">
    <header className="top">
      <div><div className="eyebrow">WORKER MOBILE MODE</div><h1>My Daily Report</h1><p>Logged in as <b>{worker.name}</b> · {worker.department}</p></div>
      <button className="ghost" onClick={logout}>Logout</button>
    </header>
    <div className={online ? 'status ok' : 'status warn'}>{online ? 'Shared backend connected' : 'Backend offline — will save locally'}</div>
    <form className="card report-card" onSubmit={submit}>
      <label>Job Number / Ticket ID<input value={form.jobNumber} onChange={e=>setForm({...form, jobNumber:e.target.value})} placeholder="e.g. JOB-1001" required /></label>
      <div className="grid2">
        <label>Report Type<select value={form.reportType} onChange={e=>setForm({...form, reportType:e.target.value})}><option>Daily Work</option><option>Site Visit</option><option>Delivery</option><option>Production</option><option>Issue / Delay</option></select></label>
        <label>Status<select value={form.status} onChange={e=>setForm({...form, status:e.target.value})}><option>Submitted</option><option>In Progress</option><option>Completed</option><option>Blocked</option></select></label>
      </div>
      <div className="timestamp"><span>Automatic Timestamp</span><b>{timestamp}</b></div>
      <label className="file">Take photo / attach document<input type="file" accept="image/*,.pdf,.doc,.docx,.xls,.xlsx" capture="environment" onChange={e=>setFile(e.target.files?.[0] || null)} />{file && <em>{file.name}</em>}</label>
      <textarea value={form.notes} onChange={e=>setForm({...form, notes:e.target.value})} placeholder="Write today's work report..." required />
      <button className="primary big" disabled={saving}>{saving ? 'Submitting...' : 'Submit to CEO'}</button>
    </form>
    <section><h2>My recent reports</h2>{reports.length===0 ? <p className="muted">No reports yet.</p> : reports.map(r=><div className="mini" key={r.id}><b>{r.jobNumber}</b><span>{r.department}</span><small>{new Date(r.timestamp).toLocaleString()}</small></div>)}</section>
  </main>
}

createRoot(document.getElementById('root')).render(<App />);
