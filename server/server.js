import express from 'express';
import cors from 'cors';
import multer from 'multer';
import fs from 'fs';
import path from 'path';

const DATA = 'C:/Nissan-Island-ERP-Data';
const UPLOADS = path.join(DATA, 'worker-uploads');
const DB = path.join(DATA, 'worker-reports.json');
fs.mkdirSync(UPLOADS, { recursive: true });
if (!fs.existsSync(DB)) fs.writeFileSync(DB, '[]');

const users = [
  { id: 'W001', pin: '1111', name: 'Nissan Worker Demo', department: 'Nissan' },
  { id: 'W002', pin: '2222', name: 'Island Worker Demo', department: 'Island Furniture' },
  { id: 'W003', pin: '3333', name: 'Warehouse Worker Demo', department: 'Island Furniture' },
];
const app = express();
app.use(cors()); app.use(express.json());
const upload = multer({ dest: UPLOADS });

app.get('/api/health', (_, res) => res.json({ ok:true, app:'worker-backend' }));
app.post('/api/worker-login', (req,res)=>{
  const { id, pin } = req.body || {};
  const user = users.find(u => u.id.toLowerCase() === String(id||'').toLowerCase() && u.pin === String(pin||''));
  if (!user) return res.status(401).json({ error:'Invalid login' });
  const { pin:_, ...worker } = user;
  res.json({ worker });
});
app.get('/api/worker-reports', (_,res)=>res.json(JSON.parse(fs.readFileSync(DB,'utf8'))));
app.post('/api/worker-reports', upload.single('file'), (req,res)=>{
  const report = JSON.parse(req.body.report || '{}');
  report.id = report.id || `WR-${Date.now()}`;
  if (req.file) report.file = { storedName:req.file.filename, originalName:req.file.originalname, path:req.file.path };
  const rows = JSON.parse(fs.readFileSync(DB,'utf8'));
  rows.unshift(report);
  fs.writeFileSync(DB, JSON.stringify(rows, null, 2));
  res.json({ ok:true, id:report.id });
});

app.listen(8787, '0.0.0.0', () => console.log('Worker backend running on http://0.0.0.0:8787'));
