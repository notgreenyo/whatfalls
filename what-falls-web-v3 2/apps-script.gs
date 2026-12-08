// Google Sheets → 확장 프로그램 → Apps Script 에 붙여 넣는 코드 (웹사이트에는 필요 없어요)
// 시트 탭 이름: responses
// 첫 줄 머리글: time | role | country | feeling | answers | step2 | credit

function sheet() { return SpreadsheetApp.getActiveSpreadsheet().getSheetByName("responses"); }

function doPost(e) {
  const lock = LockService.getScriptLock();   // 여러 명이 동시에 보내도 줄이 섞이지 않게
  lock.waitLock(10000);
  try {
    const d = JSON.parse(e.postData.contents);
    const cut = (v, n) => String(v || "").slice(0, n);
    sheet().appendRow([new Date(), cut(d.role, 100), cut(d.country, 60), cut(d.feeling, 300),
      JSON.stringify(d.answers || {}), JSON.stringify(d.step2 || {}).slice(0, 5000), cut(d.credit, 60)]);
    return out({ ok: true });
  } finally { lock.releaseLock(); }
}

// 전체 집계 → 웹사이트 마지막 화면(라이브 모래시계)이 15초마다 읽어 가요
function doGet() {
  const rows = sheet().getDataRange().getValues().slice(1);
  const total = { replaced: 0, with_ai: 0, fading: 0, changing: 0, stays: 0 };
  const perItem = {};
  rows.forEach(r => {
    const a = JSON.parse(r[4] || "{}");
    for (const id in a) {
      const k = a[id]; if (!(k in total)) continue;
      total[k]++;
      perItem[id] = perItem[id] || { replaced: 0, with_ai: 0, fading: 0, changing: 0, stays: 0 };
      perItem[id][k]++;
    }
  });
  return out({ total, perItem, responses: rows.length });
}

function out(o) { return ContentService.createTextOutput(JSON.stringify(o)).setMimeType(ContentService.MimeType.JSON); }
