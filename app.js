// ───────── 설정 ─────────
// Google Apps Script 웹 앱 주소 (README 참고). 비워 두면 저장하지 않고, 마지막 화면은 연습용 가짜 데이터로 움직여요.
const API = "https://script.google.com/macros/s/AKfycbxk8JRo3SQF6kAtWj6KFk79GZowMfTqlcgLUock_mvwcX3Z3CvlakTKIIz8KC5aGtunlA/exec";

// 서면 인터뷰어 전용 링크: 주소 끝 ?i=코드 (예: ?i=kh-7f3a) → 응답에 코드가 같이 저장돼요
const CODE = (new URLSearchParams(location.search).get("i") || "").replace(/[^\w-]/g, "").slice(0, 40);

const answers = {};      // { briefing_01: "replaced", type_03: "stays", … }
let round = 0;
let fallen = [];         // 이번 라운드에 떨어진 캡슐 id
let sent = false;
const $ = id => document.getElementById(id);

// ───────── 무대를 화면에 맞추기 ─────────
// 데스크톱: 1440 × 900 Figma 프레임을 통째로 확대/축소
// 폰(세로): 390px 너비 모바일 레이아웃 (style.css 의 .m 규칙)
function fitStage() {
  const stage = $("stage");
  const mobile = innerWidth < 760 && innerHeight > innerWidth;
  document.documentElement.classList.toggle("m", mobile);
  if (mobile) {
    const s = innerWidth / 390, H = innerHeight / s;
    stage.style.height = H + "px";
    stage.style.transform = `scale(${s})`;
  } else {
    stage.style.height = "";
    const s = Math.min(innerWidth / 1440, innerHeight / 900);
    stage.style.transform = `translate(-50%, -50%) scale(${s})`;
  }
  if (typeof Live !== "undefined") Live.relayout();
}
addEventListener("resize", fitStage);
fitStage();

// ───────── 화면 전환 ─────────
function go(id) {
  document.querySelectorAll(".screen").forEach(s => s.classList.toggle("active", s.id === id));
  document.documentElement.classList.toggle("dark", id === "live");   // 라이브 모래시계만 어두운 버전
}

// ───────── Datenschutz 화면 열고 닫기 ─────────
function openPrivacy() { go("privacy"); }
function closePrivacy() { go("about"); }

// ───────── 참여자 정보 → 라운드 시작 ─────────
function startRounds() {
  if (!$("agree").checked) { $("about-error").textContent = "please tick the box below first."; return; }
  $("about-error").textContent = "";
  round = 0; showRound(); go("round");
}
$("agree").addEventListener("change", () => { $("about-error").textContent = ""; });


// ───────── 캡슐 그리기 (Figma 좌표) ─────────
// 왼쪽 열: 줄이 덜 차면 왼쪽 정렬 / 오른쪽 열: 오른쪽 정렬
const COLS = { left: [52, 237, 422], right: [859, 1039, 1219] };
const LAYOUT = {            // 카테고리 제목 top, 첫 캡슐 줄 top
  briefing: [92, 125], research: [238, 269], sketch: [389, 417], image: [532, 567],
  type: [86, 125], deliverables: [365, 399], digital: [579, 615],
};
const ROW = 64;
CATEGORIES.forEach(cat => {
  const xs = COLS[cat.side], [tTop, cTop] = LAYOUT[cat.id];
  const t = document.createElement("p");
  t.className = "cat " + cat.side;
  t.textContent = cat.title;
  t.style.top = tTop + "px";
  t.style.left = (cat.side === "right" ? 1387 - 538 : xs[0]) + "px";
  $("caps").appendChild(t);
  const n = cat.items.length;
  cat.items.forEach((item, i) => {
    const r = Math.floor(i / 3), inRow = Math.min(3, n - r * 3), c = i % 3;
    const x = cat.side === "right" ? xs[3 - inRow + c] : xs[c];
    const b = document.createElement("button");
    b.className = "capsule";
    b.textContent = item.label;
    b.dataset.id = item.id;
    b.style.left = x + "px";
    b.style.top = (cTop + r * ROW) + "px";
    b.onclick = () => drop(b, item);
    $("caps").appendChild(b);
  });
});

// ───────── 캡슐 떨어뜨리기: 모래시계 쪽으로 떨어지며 사라짐 ─────────
function drop(el, item) {
  if (answers[item.id]) return;
  answers[item.id] = ROUNDS[round].key;
  fallen.push(item.id);

  const scale = $("stage").getBoundingClientRect().width / (document.documentElement.classList.contains("m") ? 390 : 1440);
  const a = el.getBoundingClientRect(), h = $("round-hg").getBoundingClientRect();
  const dx = (h.left + h.width / 2 - (a.left + a.width / 2)) / scale;
  const dy = (h.top + h.height * 0.75 - (a.top + a.height / 2)) / scale;
  const still = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const anim = el.animate(
    [{ transform: "none", opacity: 1 }, { transform: `translate(${dx}px, ${dy}px) scale(.15) rotate(${dx > 0 ? 25 : -25}deg)`, opacity: 0 }],
    { duration: still ? 1 : 650, easing: "cubic-bezier(.55,0,.8,.3)" });
  anim.onfinish = () => el.classList.add("gone");
  renderUndo();
}

// ───────── 되돌리기: 이번 라운드에 마지막으로 떨어진 캡슐을 다시 올리기 ─────────
function undo() {
  const id = fallen.pop();
  if (!id) return;
  delete answers[id];
  const el = document.querySelector(`.capsule[data-id="${id}"]`);
  el.getAnimations().forEach(a => a.cancel());
  el.classList.remove("gone");
  renderUndo();
}
function renderUndo() {
  $("undo").textContent = `← undo (${fallen.length})`;
  $("undo").style.visibility = fallen.length ? "visible" : "hidden";
}

// ───────── 라운드 진행 ─────────
function showRound() {
  fallen = []; renderUndo();
  $("round-q").innerHTML = `[${round + 1}] ` + ROUNDS[round].q.replace(/[<>&]/g, "");
  $("round-n").textContent = `Round ${round + 1}`;
  document.querySelectorAll(".dots i").forEach((d, i) => d.classList.toggle("on", i <= round));
}
function nextRound() {
  if (round < ROUNDS.length - 1) { round++; showRound(); }
  else { showResult(); go("result"); }
}

// ───────── 결과 ─────────
function showResult() {
  const count = k => Object.values(answers).filter(v => v === k).length;
  const rows = ROUNDS.map(r => [r.result, count(r.key)]);
  rows.push(["left untouched", ALL_ITEMS.length - Object.keys(answers).length]);
  $("counts").innerHTML = rows.map(([l, n]) => `<li>${l} — <b>${n}</b></li>`).join("");
}

// ───────── Step 2 ─────────
$("step2-list").innerHTML = STEP2.map((q, i) =>
  `<div><label for="s2-${i}">${i + 1}. ${q}</label><textarea id="s2-${i}"></textarea></div>`).join("")
  + `<div><label for="credit">If I quote you in the publication, how should I credit you? (optional — a nickname is fine, or leave empty to stay anonymous)</label><input id="credit" maxlength="40" autocomplete="off"></div>`;

// ───────── 보내기 → 라이브 모래시계 ─────────
async function finish() {
  if (sent) return;
  sent = true;
  document.querySelectorAll(".s2-send, .btn-finish, .btn-step2").forEach(b => { b.disabled = true; });
  document.querySelectorAll(".s2-send, .btn-finish").forEach(b => { b.textContent = "SENDING…"; });
  const before = await Live.fetchTotals();          // 내 답이 들어가기 전 상태
  if (API) {
    const step2 = {};
    STEP2.forEach((q, i) => { const v = $("s2-" + i).value.trim(); if (v) step2[q] = v; });
    const data = { role: $("role").value.trim(), country: $("based").value.trim(), feeling: $("feeling").value.trim(),
      answers, step2, credit: $("credit").value.trim(), code: CODE };
    try { await fetch(API, { method: "POST", body: JSON.stringify(data) }); }   // ⚠ headers 넣지 말기
    catch (e) {
      sent = false;
      document.querySelectorAll(".s2-send, .btn-finish, .btn-step2").forEach(b => { b.disabled = false; });
      $("step2").querySelector(".s2-send").textContent = "SEND ▶"; document.querySelector(".btn-finish").textContent = "NO, FINISH";
      alert("Couldn't send your answers. Please check your internet and try again."); return;
    }
  }
  go("live");
  Live.playMine(before, answers);
}
