const { contextBridge, ipcRenderer } = require('electron');
contextBridge.exposeInMainWorld('tillpos', {
  // new: direct ESC/POS printing (exact length, auto cut) and cash drawer through the receipt printer
  raw: (printer, b64) => ipcRenderer.invoke('print:raw', printer, b64),
  printHtml: (html, printer, css) => ipcRenderer.invoke('print:html2', html, printer, css),
  printers: () => ipcRenderer.invoke('printers:full'),
  drawer: (printer, pin) => ipcRenderer.invoke('drawer:kick', printer, pin),
  fullscreen: () => ipcRenderer.invoke('app:fullscreen'),
  autostart: (on) => ipcRenderer.invoke('app:autostart', on),
  version: () => ipcRenderer.invoke('app:version'),
  gfx: (mode) => ipcRenderer.invoke('app:gfx', mode), relaunch: () => ipcRenderer.invoke('app:relaunch'),
  // dual screen: customer display window on the second monitor
  dualOpen: () => ipcRenderer.invoke('dual:open'), dualClose: () => ipcRenderer.invoke('dual:close'),
  dualSend: (m) => ipcRenderer.send('dual:send', m), dualOn: (fn) => ipcRenderer.on('dual:msg', (_e, m) => fn(m)),
  displays: () => ipcRenderer.invoke('dual:displays'),
  // kept from the previous version so older pages keep working
  print: (html) => ipcRenderer.invoke('print:html', html),
  listPrinters: () => ipcRenderer.invoke('printers:list'),
  openDrawer: () => ipcRenderer.invoke('drawer:open')
});
