import { useEffect, useRef, useState, useCallback } from 'react';
import { Activity, Cpu, MemoryStick, HardDrive, Wifi, Search, X, RefreshCw } from 'lucide-react';
import styles from './TaskManagerPage.module.css';

type Perf = {
  cpu: number;
  cpuCores: number[];
  memPercent: number;
  memUsedMb: number;
  memTotalMb: number;
  diskReadKBps: number;
  diskWriteKBps: number;
  netRxKBps: number;
  netTxKBps: number;
  uptimeSec: number;
  history: { t: number; cpu: number; mem: number; diskRead: number; diskWrite: number; netRx: number; netTx: number }[];
};

type Proc = {
  pid: number;
  name: string;
  cpu: number;
  mem: number;
  memRssMb: number;
  status: string;
  user?: string;
};

type Tab = 'processes' | 'performance';

function fmtUptime(sec: number) {
  const d = Math.floor(sec / 86400);
  const h = Math.floor((sec % 86400) / 3600);
  const m = Math.floor((sec % 3600) / 60);
  if (d > 0) return `${d}d ${h}h ${m}m`;
  return `${h}h ${m}m`;
}

function fmtKB(kb: number) {
  if (kb >= 1024) return `${(kb / 1024).toFixed(1)} MB/s`;
  return `${kb} KB/s`;
}

function drawGraph(
  canvas: HTMLCanvasElement,
  data: number[],
  color: string,
  max: number = 100
) {
  const ctx = canvas.getContext('2d');
  if (!ctx) return;
  const w = canvas.width;
  const h = canvas.height;
  ctx.clearRect(0, 0, w, h);
  if (data.length < 2) return;

  ctx.beginPath();
  ctx.strokeStyle = color;
  ctx.lineWidth = 1.5;
  ctx.lineJoin = 'round';
  const step = w / (data.length - 1);
  data.forEach((v, i) => {
    const x = i * step;
    const y = h - (Math.min(max, Math.max(0, v)) / max) * (h - 4) - 2;
    if (i === 0) ctx.moveTo(x, y);
    else ctx.lineTo(x, y);
  });
  ctx.stroke();

  ctx.lineTo((data.length - 1) * step, h);
  ctx.lineTo(0, h);
  ctx.closePath();
  const grad = ctx.createLinearGradient(0, 0, 0, h);
  grad.addColorStop(0, color + '33');
  grad.addColorStop(1, color + '00');
  ctx.fillStyle = grad;
  ctx.fill();
}

export function TaskManagerPage() {
  const [tab, setTab] = useState<Tab>('performance');
  const [perf, setPerf] = useState<Perf | null>(null);
  const [procs, setProcs] = useState<Proc[]>([]);
  const [filter, setFilter] = useState('');
  const [sort, setSort] = useState<'cpu' | 'mem' | 'name'>('cpu');
  const [killing, setKilling] = useState<number | null>(null);

  const cpuCanvas = useRef<HTMLCanvasElement>(null);
  const memCanvas = useRef<HTMLCanvasElement>(null);
  const diskCanvas = useRef<HTMLCanvasElement>(null);
  const netCanvas = useRef<HTMLCanvasElement>(null);

  const loadPerf = useCallback(async () => {
    if (!window.forma?.getPerformance) return;
    try {
      const p = (await window.forma.getPerformance()) as Perf;
      if (p) setPerf(p);
    } catch {
      /* ignore */
    }
  }, []);

  const loadProcs = useCallback(async () => {
    if (!window.forma?.getProcesses) return;
    try {
      const list = (await window.forma.getProcesses()) as Proc[];
      if (Array.isArray(list)) setProcs(list);
    } catch {
      /* ignore */
    }
  }, []);

  useEffect(() => {
    loadPerf();
    const id = setInterval(loadPerf, 1000);
    return () => clearInterval(id);
  }, [loadPerf]);

  useEffect(() => {
    if (tab !== 'processes') return;
    loadProcs();
    const id = setInterval(loadProcs, 2500);
    return () => clearInterval(id);
  }, [tab, loadProcs]);

  useEffect(() => {
    if (!perf) return;
    const hist = perf.history || [];
    if (cpuCanvas.current) drawGraph(cpuCanvas.current, hist.map((h) => h.cpu), '#3d6b8c');
    if (memCanvas.current) drawGraph(memCanvas.current, hist.map((h) => h.mem), '#6b5b8c');
    if (diskCanvas.current) {
      const max = Math.max(100, ...hist.map((h) => Math.max(h.diskRead, h.diskWrite)));
      drawGraph(diskCanvas.current, hist.map((h) => h.diskRead), '#8c6b3d', max);
    }
    if (netCanvas.current) {
      const max = Math.max(100, ...hist.map((h) => Math.max(h.netRx, h.netTx)));
      drawGraph(netCanvas.current, hist.map((h) => h.netRx), '#3d8c6b', max);
    }
  }, [perf]);

  const kill = async (pid: number) => {
    if (!window.forma?.killProcess) return;
    setKilling(pid);
    try {
      await window.forma.killProcess(pid);
      setTimeout(loadProcs, 400);
    } finally {
      setKilling(null);
    }
  };

  const filtered = procs
    .filter((p) => !filter || p.name.toLowerCase().includes(filter.toLowerCase()) || String(p.pid).includes(filter))
    .sort((a, b) => {
      if (sort === 'name') return a.name.localeCompare(b.name);
      if (sort === 'mem') return b.mem - a.mem;
      return b.cpu - a.cpu;
    });

  return (
    <div className={styles.page}>
      <header className={styles.header}>
        <div className={styles.titleRow}>
          <Activity size={20} />
          <h1>Task Manager</h1>
          {perf && <span className={styles.uptime}>Uptime {fmtUptime(perf.uptimeSec)}</span>}
        </div>
        <div className={styles.tabs}>
          <button className={tab === 'performance' ? styles.active : ''} onClick={() => setTab('performance')}>
            Performance
          </button>
          <button className={tab === 'processes' ? styles.active : ''} onClick={() => setTab('processes')}>
            Processes
          </button>
        </div>
      </header>

      {tab === 'performance' && perf && (
        <div className={styles.perfGrid}>
          <section className={styles.card}>
            <div className={styles.cardHead}>
              <Cpu size={16} />
              <span>CPU</span>
              <strong>{perf.cpu}%</strong>
            </div>
            <canvas ref={cpuCanvas} width={360} height={80} className={styles.graph} />
            <div className={styles.cores}>
              {perf.cpuCores.slice(0, 8).map((c, i) => (
                <div key={i} className={styles.core}>
                  <span>Core {i}</span>
                  <div className={styles.coreBar}>
                    <div style={{ width: `${c}%` }} />
                  </div>
                  <span>{c}%</span>
                </div>
              ))}
            </div>
          </section>

          <section className={styles.card}>
            <div className={styles.cardHead}>
              <MemoryStick size={16} />
              <span>Memory</span>
              <strong>{perf.memPercent}%</strong>
            </div>
            <canvas ref={memCanvas} width={360} height={80} className={styles.graph} />
            <div className={styles.meta}>
              {perf.memUsedMb} / {perf.memTotalMb} MB
            </div>
          </section>

          <section className={styles.card}>
            <div className={styles.cardHead}>
              <HardDrive size={16} />
              <span>Disk</span>
              <strong>{fmtKB(perf.diskReadKBps)}</strong>
            </div>
            <canvas ref={diskCanvas} width={360} height={80} className={styles.graph} />
            <div className={styles.meta}>
              R {fmtKB(perf.diskReadKBps)} · W {fmtKB(perf.diskWriteKBps)}
            </div>
          </section>

          <section className={styles.card}>
            <div className={styles.cardHead}>
              <Wifi size={16} />
              <span>Network</span>
              <strong>{fmtKB(perf.netRxKBps)}</strong>
            </div>
            <canvas ref={netCanvas} width={360} height={80} className={styles.graph} />
            <div className={styles.meta}>
              ↓ {fmtKB(perf.netRxKBps)} · ↑ {fmtKB(perf.netTxKBps)}
            </div>
          </section>
        </div>
      )}

      {tab === 'processes' && (
        <div className={styles.procPanel}>
          <div className={styles.toolbar}>
            <div className={styles.search}>
              <Search size={14} />
              <input
                value={filter}
                onChange={(e) => setFilter(e.target.value)}
                placeholder="Filter by name or PID"
              />
            </div>
            <button onClick={loadProcs} title="Refresh">
              <RefreshCw size={14} />
            </button>
            <select value={sort} onChange={(e) => setSort(e.target.value as 'cpu' | 'mem' | 'name')}>
              <option value="cpu">CPU</option>
              <option value="mem">Memory</option>
              <option value="name">Name</option>
            </select>
          </div>
          <div className={styles.tableWrap}>
            <table className={styles.table}>
              <thead>
                <tr>
                  <th>Name</th>
                  <th>PID</th>
                  <th>CPU</th>
                  <th>Memory</th>
                  <th>Status</th>
                  <th></th>
                </tr>
              </thead>
              <tbody>
                {filtered.map((p) => (
                  <tr key={p.pid}>
                    <td className={styles.name}>{p.name}</td>
                    <td>{p.pid}</td>
                    <td>{p.cpu.toFixed(1)}%</td>
                    <td>
                      {p.mem.toFixed(1)}% <span className={styles.muted}>{p.memRssMb} MB</span>
                    </td>
                    <td>{p.status}</td>
                    <td>
                      <button
                        className={styles.kill}
                        disabled={killing === p.pid}
                        onClick={() => kill(p.pid)}
                        title="End process"
                      >
                        <X size={12} />
                      </button>
                    </td>
                  </tr>
                ))}
                {filtered.length === 0 && (
                  <tr>
                    <td colSpan={6} className={styles.empty}>
                      No processes
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}
