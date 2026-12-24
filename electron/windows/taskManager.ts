import si from 'systeminformation';
import os from 'os';

export type ProcessInfo = {
  pid: number;
  name: string;
  cpu: number;
  mem: number;
  memRssMb: number;
  status: string;
  user?: string;
  started?: string;
};

export type PerfPoint = {
  t: number;
  cpu: number;
  mem: number;
  diskRead: number;
  diskWrite: number;
  netRx: number;
  netTx: number;
};

const HISTORY = 60;
const history: PerfPoint[] = [];
let lastDisk: { r: number; w: number; t: number } | null = null;
let lastNet: { rx: number; tx: number; t: number } | null = null;

function pushHistory(point: PerfPoint) {
  history.push(point);
  if (history.length > HISTORY) history.shift();
}

export async function getPerformanceSnapshot(): Promise<{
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
  history: PerfPoint[];
}> {
  const now = Date.now();
  const [cpuLoad, mem, disks, nets] = await Promise.all([
    si.currentLoad(),
    si.mem(),
    si.fsStats(),
    si.networkStats(),
  ]);

  const cpu = Math.round(cpuLoad.currentLoad || 0);
  const cpuCores = (cpuLoad.cpus || []).map((c) => Math.round(c.load || 0));
  const memTotalMb = Math.round(mem.total / 1024 / 1024);
  const memUsedMb = Math.round((mem.active || mem.used) / 1024 / 1024);
  const memPercent = memTotalMb > 0 ? Math.round((memUsedMb / memTotalMb) * 100) : 0;

  let diskReadKBps = 0;
  let diskWriteKBps = 0;
  if (lastDisk && disks) {
    const dt = (now - lastDisk.t) / 1000;
    if (dt > 0) {
      diskReadKBps = Math.max(0, ((disks.rx || 0) - lastDisk.r) / dt / 1024);
      diskWriteKBps = Math.max(0, ((disks.wx || 0) - lastDisk.w) / dt / 1024);
    }
  }
  if (disks) lastDisk = { r: disks.rx || 0, w: disks.wx || 0, t: now };

  let netRxKBps = 0;
  let netTxKBps = 0;
  const net = nets?.[0];
  if (lastNet && net) {
    const dt = (now - lastNet.t) / 1000;
    if (dt > 0) {
      netRxKBps = Math.max(0, ((net.rx_bytes || 0) - lastNet.rx) / dt / 1024);
      netTxKBps = Math.max(0, ((net.tx_bytes || 0) - lastNet.tx) / dt / 1024);
    }
  }
  if (net) lastNet = { rx: net.rx_bytes || 0, tx: net.tx_bytes || 0, t: now };

  const point: PerfPoint = {
    t: now,
    cpu,
    mem: memPercent,
    diskRead: Math.round(diskReadKBps),
    diskWrite: Math.round(diskWriteKBps),
    netRx: Math.round(netRxKBps),
    netTx: Math.round(netTxKBps),
  };
  pushHistory(point);

  return {
    cpu,
    cpuCores,
    memPercent,
    memUsedMb,
    memTotalMb,
    diskReadKBps: Math.round(diskReadKBps),
    diskWriteKBps: Math.round(diskWriteKBps),
    netRxKBps: Math.round(netRxKBps),
    netTxKBps: Math.round(netTxKBps),
    uptimeSec: Math.round(os.uptime()),
    history: history.slice(),
  };
}

export async function getProcessList(): Promise<ProcessInfo[]> {
  const list = await si.processes();
  const procs = (list.list || []).map((p) => ({
    pid: p.pid,
    name: p.name || 'unknown',
    cpu: Math.round((p.cpu || 0) * 10) / 10,
    mem: Math.round((p.mem || 0) * 10) / 10,
    memRssMb: Math.round((p.memRss || 0) / 1024 / 1024),
    status: p.state || '',
    user: p.user || '',
    started: p.started || '',
  }));
  return procs.sort((a, b) => b.cpu - a.cpu).slice(0, 200);
}

export async function killProcess(pid: number): Promise<{ ok: boolean; error?: string }> {
  try {
    process.kill(pid, 'SIGTERM');
    return { ok: true };
  } catch (err) {
    return { ok: false, error: err instanceof Error ? err.message : String(err) };
  }
}
