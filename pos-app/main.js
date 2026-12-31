// Counter POS — Electron main process
const { app, BrowserWindow, ipcMain, Menu, shell, screen } = require('electron');
const path = require('path'), fs = require('fs');
const { spawn } = require('child_process');

// Graphics. "safe" (default) avoids the driver tricks that caused coloured stripes near the Windows taskbar
// on some Intel/AMD POS terminals. "fast" forces the GPU; "cpu" turns GPU off for very old drivers.
const GFX_FILE = () => path.join(app.getPath('userData'), 'graphics.json');
let GFX = 'safe'; try { GFX = JSON.parse(fs.readFileSync(GFX_FILE(), 'utf8')).mode || 'safe'; } catch (e) {}
app.commandLine.appendSwitch('disable-features', 'CalculateNativeWinOcclusion');   // no repaint glitches where the taskbar overlaps
app.commandLine.appendSwitch('disable-renderer-backgrounding');
if (GFX === 'fast') { app.commandLine.appendSwitch('ignore-gpu-blocklist'); app.commandLine.appendSwitch('enable-gpu-rasterization'); }
if (GFX === 'cpu') app.disableHardwareAcceleration();
app.commandLine.appendSwitch('autoplay-policy', 'no-user-gesture-required');

const DEFAULT_PRINTER = 'POS Receipt';
let win, cust;

if (!app.requestSingleInstanceLock()) app.quit();
else {
  app.on('second-instance', () => { if (win) { if (win.isMinimized()) win.restore(); win.focus(); } });
  app.whenReady().then(() => {
    Menu.setApplicationMenu(null);
    win = new BrowserWindow({
      width: 1366, height: 820, minWidth: 1000, minHeight: 640, backgroundColor: '#050b18', show: false,
      title: 'Counter POS', icon: path.join(__dirname, 'build', 'icon.ico'), autoHideMenuBar: true,
      webPreferences: { preload: path.join(__dirname, 'preload.js'), contextIsolation: true, nodeIntegration: false, sandbox: true, backgroundThrottling: false, spellcheck: false }
    });
    win.once('ready-to-show', () => { win.maximize(); win.show(); });
    // keep the page exactly inside the visible work area (above the taskbar) when not full screen
    const fit = () => { if (win.isDestroyed() || win.isFullScreen()) return; win.webContents.invalidate(); };
    ['maximize', 'unmaximize', 'resize', 'restore', 'leave-full-screen'].forEach(ev => win.on(ev, fit));
    win.loadFile(path.join(__dirname, 'app', 'index.html'));
    win.webContents.setWindowOpenHandler(({ url }) => { shell.openExternal(url); return { action: 'deny' }; });
    win.webContents.on('before-input-event', (e, i) => {
      if (i.type !== 'keyDown') return;
      if (i.key === 'F11') { win.setFullScreen(!win.isFullScreen()); e.preventDefault(); }
      if (i.control && i.shift && i.key.toLowerCase() === 'i') win.webContents.toggleDevTools();
    });
    Raw.start();
  });
  app.on('window-all-closed', () => app.quit());
  app.on('before-quit', () => Raw.stop());
}

/* ---------- RAW printing helper: one PowerShell process kept open, talks to the Windows spooler (winspool) ---------- */
const PS = String.raw`$ErrorActionPreference = 'Stop'
Add-Type -TypeDefinition @"
using System; using System.Runtime.InteropServices;
public static class DgRaw {
  [StructLayout(LayoutKind.Sequential, CharSet=CharSet.Unicode)]
  public class DOCINFO { [MarshalAs(UnmanagedType.LPWStr)] public string pDocName; [MarshalAs(UnmanagedType.LPWStr)] public string pOutputFile; [MarshalAs(UnmanagedType.LPWStr)] public string pDataType; }
  [DllImport("winspool.drv", EntryPoint="OpenPrinterW", SetLastError=true, CharSet=CharSet.Unicode)] public static extern bool OpenPrinter(string n, out IntPtr h, IntPtr d);
  [DllImport("winspool.drv", SetLastError=true)] public static extern bool ClosePrinter(IntPtr h);
  [DllImport("winspool.drv", EntryPoint="StartDocPrinterW", SetLastError=true, CharSet=CharSet.Unicode)] public static extern int StartDocPrinter(IntPtr h, int level, [In, MarshalAs(UnmanagedType.LPStruct)] DOCINFO di);
  [DllImport("winspool.drv", SetLastError=true)] public static extern bool EndDocPrinter(IntPtr h);
  [DllImport("winspool.drv", SetLastError=true)] public static extern bool StartPagePrinter(IntPtr h);
  [DllImport("winspool.drv", SetLastError=true)] public static extern bool EndPagePrinter(IntPtr h);
  [DllImport("winspool.drv", SetLastError=true)] public static extern bool WritePrinter(IntPtr h, byte[] b, int c, out int w);
  public static string Send(string printer, byte[] data, string doc) {
    IntPtr h;
    if (!OpenPrinter(printer, out h, IntPtr.Zero)) return "printer not found (error " + Marshal.GetLastWin32Error() + ")";
    try {
      DOCINFO di = new DOCINFO(); di.pDocName = doc; di.pDataType = "RAW";
      if (StartDocPrinter(h, 1, di) == 0) return "could not start job (error " + Marshal.GetLastWin32Error() + ")";
      try {
        StartPagePrinter(h); int w; bool ok = WritePrinter(h, data, data.Length, out w); EndPagePrinter(h);
        if (!ok || w != data.Length) return "write failed (error " + Marshal.GetLastWin32Error() + ")";
      } finally { EndDocPrinter(h); }
    } finally { ClosePrinter(h); }
    return null;
  }
}
"@
[Console]::Out.WriteLine('READY'); [Console]::Out.Flush()
while ($true) {
  $line = [Console]::In.ReadLine()
  if ($line -eq $null) { break }
  if ($line.Trim() -eq '') { continue }
  $id = '0'
  try {
    $j = $line | ConvertFrom-Json; $id = $j.id
    $e = [DgRaw]::Send([string]$j.p, [Convert]::FromBase64String($j.b), [string]$j.d)
    if ($e) { [Console]::Out.WriteLine("ERR $id $e") } else { [Console]::Out.WriteLine("OK $id") }
  } catch { [Console]::Out.WriteLine("ERR $id " + ($_.Exception.Message -replace '[\r\n]+',' ')) }
  [Console]::Out.Flush()
}
`;
const Raw = {
  p: null, ready: false, buf: '', n: 0, wait: new Map(), queue: [],
  start() {
    if (process.platform !== 'win32' || this.p) return;
    try {
      const f = path.join(app.getPath('userData'), 'dgraw.ps1'); fs.writeFileSync(f, '﻿' + PS, 'utf8');
      this.p = spawn('powershell.exe', ['-NoLogo', '-NoProfile', '-NonInteractive', '-ExecutionPolicy', 'Bypass', '-File', f], { windowsHide: true });
      this.p.stdout.setEncoding('utf8');
      this.p.stdout.on('data', d => { this.buf += d; let i; while ((i = this.buf.indexOf('\n')) >= 0) { const l = this.buf.slice(0, i).trim(); this.buf = this.buf.slice(i + 1); this.line(l); } });
      this.p.on('exit', () => { this.p = null; this.ready = false; for (const [, w] of this.wait) w({ ok: false, err: 'print helper stopped' }); this.wait.clear(); });
      this.p.on('error', () => { this.p = null; this.ready = false; });
    } catch (e) { this.p = null; }
  },
  stop() { try { this.p && this.p.kill(); } catch (e) {} },
  line(l) {
    if (l === 'READY') { this.ready = true; this.queue.splice(0).forEach(x => this.p.stdin.write(x)); return; }
    const m = /^(OK|ERR) (\S+) ?(.*)$/.exec(l); if (!m) return; const w = this.wait.get(m[2]); if (!w) return; this.wait.delete(m[2]);
    w(m[1] === 'OK' ? { ok: true } : { ok: false, err: m[3] || 'error' });
  },
  send(printer, b64, doc) {
    return new Promise(res => {
      if (process.platform !== 'win32') return res({ ok: false, err: 'raw printing needs Windows' });
      if (!this.p) this.start(); if (!this.p) return res({ ok: false, err: 'PowerShell not available' });
      const id = String(++this.n), msg = JSON.stringify({ id, p: printer || DEFAULT_PRINTER, b: b64, d: doc || 'Counter POS' }) + '\n';
      const t = setTimeout(() => { if (this.wait.has(id)) { this.wait.delete(id); res({ ok: false, err: 'printer timeout' }); } }, 20000);
      this.wait.set(id, r => { clearTimeout(t); res(r); });
      if (this.ready) this.p.stdin.write(msg); else this.queue.push(msg);
    });
  }
};

/* ---------- IPC ---------- */
ipcMain.handle('print:raw', (_e, printer, b64) => Raw.send(printer, b64, 'Counter POS'));
ipcMain.handle('drawer:kick', (_e, printer, pin) => Raw.send(printer, Buffer.from([0x1b, 0x70, pin ? 1 : 0, 0x19, 0xfa]).toString('base64'), 'Cash drawer'));
ipcMain.handle('printers:full', async () => (await win.webContents.getPrintersAsync()).map(p => ({ name: p.name, isDefault: p.isDefault, status: p.status })));
ipcMain.handle('printers:list', async () => (await win.webContents.getPrintersAsync()).map(p => p.name));
ipcMain.handle('app:fullscreen', () => { win.setFullScreen(!win.isFullScreen()); return win.isFullScreen(); });
ipcMain.handle('app:autostart', (_e, on) => { if (on != null) app.setLoginItemSettings({ openAtLogin: !!on }); return app.getLoginItemSettings().openAtLogin; });
ipcMain.handle('app:version', () => app.getVersion());
ipcMain.handle('app:gfx', (_e, mode) => { if (mode) { try { fs.writeFileSync(GFX_FILE(), JSON.stringify({ mode })); } catch (e) {} } return GFX; });
ipcMain.handle('app:relaunch', () => { app.relaunch(); app.exit(0); });

// HTML fallback: page height is measured so the slip is exactly as long as the content (no 297 mm pages)
const CSS0 = `@page{size:80mm auto;margin:0}html,body{margin:0;background:#fff}.t{width:72mm;padding:2mm 3mm;font:12px/1.35 Consolas,'Courier New',monospace;color:#000}.r{display:flex;justify-content:space-between}.c{text-align:center}hr{border:0;border-top:1px dashed #000}`;
async function printHtml(html, printer, css) {
  const names = (await win.webContents.getPrintersAsync()).map(p => p.name), want = printer || DEFAULT_PRINTER, found = names.includes(want);
  const w = new BrowserWindow({ show: false, width: 302, height: 600, webPreferences: { sandbox: true } });
  try {
    await w.loadURL('data:text/html;charset=utf-8,' + encodeURIComponent(`<html><head><meta charset="utf-8"><style>${css || CSS0}</style></head><body>${html}</body></html>`));
    const px = await w.webContents.executeJavaScript('Math.ceil(document.documentElement.scrollHeight)');
    const h = Math.max(30000, Math.ceil(px * 264.5833) + 6000);
    return await new Promise(res => w.webContents.print({ silent: found, deviceName: found ? want : undefined, printBackground: true, margins: { marginType: 'none' }, pageSize: { width: 80000, height: h } },
      (ok, err) => res({ ok, err, printer: found ? want : 'dialog' })));
  } finally { setTimeout(() => { try { w.close(); } catch (e) {} }, 500); }
}
ipcMain.handle('print:html2', (_e, html, printer, css) => printHtml(html, printer, css));
ipcMain.handle('print:html', (_e, html) => printHtml(html, DEFAULT_PRINTER));
ipcMain.handle('drawer:open', async () => (await Raw.send(DEFAULT_PRINTER, Buffer.from([0x1b, 0x70, 0x00, 0x19, 0xfa]).toString('base64'), 'Cash drawer')).ok);

/* ---------- dual screen: customer display on the second monitor ---------- */
function openCustomer() {
  if (cust && !cust.isDestroyed()) { cust.show(); return true; }
  const ds = screen.getAllDisplays(), main = screen.getDisplayNearestPoint(win.getBounds()), other = ds.find(d => d.id !== main.id);
  const b = other ? other.bounds : { x: 60, y: 60, width: 1024, height: 640 };
  cust = new BrowserWindow({ x: b.x, y: b.y, width: other ? b.width : 1024, height: other ? b.height : 640, frame: !other, fullscreen: !!other, backgroundColor: '#050b18', title: 'Counter · Customer display', autoHideMenuBar: true,
    icon: path.join(__dirname, 'build', 'icon.ico'), webPreferences: { preload: path.join(__dirname, 'preload.js'), contextIsolation: true, sandbox: true, backgroundThrottling: false } });
  cust.loadFile(path.join(__dirname, 'app', 'index.html'), { hash: 'customer' });
  cust.on('closed', () => { cust = null; });
  return !!other;
}
ipcMain.handle('dual:open', () => openCustomer());
ipcMain.handle('dual:close', () => { if (cust && !cust.isDestroyed()) cust.close(); return true; });
ipcMain.handle('dual:displays', () => screen.getAllDisplays().length);
ipcMain.on('dual:send', (e, m) => {
  const to = (cust && e.sender === cust.webContents) ? win : cust;
  if (to && !to.isDestroyed()) to.webContents.send('dual:msg', m);
});
