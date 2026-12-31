/** Counter POS → Google Sheet. Paste into Extensions › Apps Script, then Deploy as Web app (Anyone). */
const TABS = { orders: 'Orders', items: 'Order items', shift: 'Shifts', cash: 'Cash in-out', drawer: 'Cash drawer', customers: 'Customers' };
function doPost(e) {
  const lock = LockService.getScriptLock(); lock.waitLock(20000);
  try {
    const body = JSON.parse(e.postData.contents), rows = body.rows || [body], ss = SpreadsheetApp.getActiveSpreadsheet(), cache = {};
    rows.forEach(r => {
      const name = TABS[r.kind] || r.kind; let sh = cache[name] || ss.getSheetByName(name) || ss.insertSheet(name); cache[name] = sh;
      const row = r.row || {}; let head = sh.getLastColumn() ? sh.getRange(1, 1, 1, sh.getLastColumn()).getValues()[0] : [];
      const add = Object.keys(row).filter(k => head.indexOf(k) < 0);
      if (add.length) { head = head.concat(add); sh.getRange(1, 1, 1, head.length).setValues([head]).setFontWeight('bold'); sh.setFrozenRows(1); }
      sh.appendRow(head.map(k => row[k] === undefined ? '' : row[k]));
    });
    return ContentService.createTextOutput('ok');
  } finally { lock.releaseLock(); }
}
function doGet() { return ContentService.createTextOutput('Counter POS sheet endpoint is running'); }
