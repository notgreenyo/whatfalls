// ───────── 라이브 모래시계 ─────────
// 모든 참여자의 답을 합쳐서 업무(모래알)마다 위치를 정해요.
//   위 = still core (stays) … 목 = changing … 바닥 = replaced
// 설문을 끝낸 사람은 자기 답이 들어가면서 모래알이 움직이는 걸 봐요.
// 주소 끝에 ?live 를 붙이면 바로 이 화면만 보여요 (전시용 화면).

const Live = (() => {
  const POLL_SEC = 15;               // 몇 초마다 새 데이터를 받아 올지
  const WEIGHT = Object.fromEntries(ROUNDS.map(r => [r.key, r.weight]));
  const still = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const isMobile = () => document.documentElement.classList.contains("m");

  // 화면 모드별 크기: 데스크톱 = Figma 좌표 / 모바일 = 작은 모래알(글자 없는 블록)
  const GEOM = {
    desk: { BOX: { x: 271, y: 35, w: 898, h: 830.7 }, GW: 120, GH: 30, GAP: 4, MARGIN: 10 },
    mob:  { BOX: { x: 76, y: 132, w: 300, h: 277.5 }, GW: 22, GH: 10, GAP: 3, MARGIN: 5 },
  };
  let BOX, GW, GH, GAP, MARGIN, slots, rows, NECK, mode = null;

  // ── 1) 픽셀 선에서 모래시계 안쪽 빈 공간을 읽어서 모래알 자리(slot) 만들기 ──
  const bits = titleBits("outline");
  const t = PIXEL_TITLES.outline, half = t.cols / 2;
  const innerCells = bits.map(s => {        // 줄마다 [왼쪽 안쪽 경계 칸, 오른쪽 안쪽 경계 칸]
    let i = s.indexOf("1");
    if (i < 0 || i >= half) return null;
    let j = i; while (s[j] === "1") j++;
    if (j >= half) return null;             // 윗면/바닥면 줄
    let k = s.lastIndexOf("1"), m = k; while (s[m] === "1") m--;
    return [j, m + 1];
  });
  function buildGeom() {
    const want = isMobile() ? "mob" : "desk";
    if (want === mode) return false;
    mode = want; ({ BOX, GW, GH, GAP, MARGIN } = GEOM[mode]);
    const cw = BOX.w / t.cols, ch = BOX.h / t.rows;
    slots = []; rows = [];
    for (let y = 0; y + GH <= BOX.h; ) {
      let l = 0, r = BOX.w, ok = true;
      for (let rr = Math.floor(y / ch); rr <= Math.floor((y + GH) / ch) && rr < t.rows; rr++) {
        if (!innerCells[rr]) { ok = false; break; }
        l = Math.max(l, innerCells[rr][0] * cw); r = Math.min(r, innerCells[rr][1] * cw);
      }
      const n = ok ? Math.floor((r - l - 2 * MARGIN + GAP) / (GW + GAP)) : 0;
      if (n < 1) { y += 1; continue; }
      const row = { y: BOX.y + y + GH / 2, n, first: slots.length };
      for (let k = 0; k < n; k++) slots.push({ row: rows.length });
      rows.push(row);
      y += GH + GAP;
    }
    const neckRow = rows.reduce((a, r, i) => (r.n < rows[a].n || (r.n === rows[a].n && Math.abs(i - rows.length / 2) < Math.abs(a - rows.length / 2)) ? i : a), 0);
    NECK = { x: BOX.x + BOX.w / 2, y: rows[neckRow].y };
    return true;
  }
  buildGeom();

  // ── 2) 모래알 만들기 ──
  const grains = {};
  ALL_ITEMS.forEach(it => {
    const g = document.createElement("div");
    g.className = "grain";
    g.textContent = it.short;
    g.title = it.label;
    g.onclick = () => { if (isMobile()) pick(it.id); };
    $("sand").appendChild(g);
    grains[it.id] = { el: g, pos: null, row: null };
  });

  // ── 3) 데이터 → 점수(0~1) → 줄 배치 ──
  function score(counts) {
    let n = 0, s = 0;
    for (const k in counts) if (k in WEIGHT) { n += counts[k]; s += counts[k] * WEIGHT[k]; }
    return { n, s: n ? s / n : 0 };
  }
  function layout(totals) {
    const items = ALL_ITEMS.map((it, i) => ({ id: it.id, i, ...score((totals.perItem || {})[it.id] || {}) }))
      .sort((a, b) => a.s - b.s || a.i - b.i);
    const N = items.length, S = slots.length, R = rows.length;
    const top = rows[0].y, bottom = rows[R - 1].y;
    const placed = {}, perRow = rows.map(() => []);
    let pointer = 0;
    items.forEach((it, k) => {
      const want = top + it.s * (bottom - top);
      let best = 0; rows.forEach((r, ri) => { if (Math.abs(r.y - want) < Math.abs(rows[best].y - want)) best = ri; });
      let idx = Math.max(pointer, rows[best].first);
      idx = Math.min(idx, S - (N - k));
      pointer = idx + 1;
      const ri = slots[idx].row;
      perRow[ri].push(it.id);
      placed[it.id] = { row: ri, n: it.n };
    });
    // 줄 안에서는 가운데 정렬
    perRow.forEach((ids, ri) => {
      const w = ids.length * GW + (ids.length - 1) * GAP, x0 = BOX.x + BOX.w / 2 - w / 2 + GW / 2;
      ids.forEach((id, k) => { placed[id].x = x0 + k * (GW + GAP); placed[id].y = rows[ri].y; });
    });
    return placed;
  }

  // ── 4) 그리기 (+ 움직임) ──
  let lastT = null;
  function render(totals, animate) {
    lastT = totals;
    const placed = layout(totals);
    const resp = totals.responses || 0;
    $("live-count").textContent = resp;
    const moved = [];
    let k = 0;
    for (const id in placed) {
      const g = grains[id], p = placed[id];
      g.el.classList.toggle("faint", resp > 0 && p.n < Math.max(1, resp * 0.15));
      const to = `translate(${p.x}px, ${p.y}px)`;
      if (g.pos && (g.pos.x !== p.x || g.pos.y !== p.y)) {
        moved.push(id);
        if (animate && !still) {
          const from = `translate(${g.pos.x}px, ${g.pos.y}px)`;
          const cross = (g.pos.y - NECK.y) * (p.y - NECK.y) < 0;   // 목을 지나가면 목을 거쳐서 떨어짐
          const frames = cross
            ? [{ transform: from }, { transform: `translate(${NECK.x}px, ${NECK.y - 30}px)` }, { transform: `translate(${NECK.x}px, ${NECK.y + 30}px)` }, { transform: to }]
            : [{ transform: from }, { transform: to }];
          const nk = isMobile() ? 12 : 30;   // 모바일은 목 근처를 덜 크게 돌아감
          if (cross) { frames[1].transform = `translate(${NECK.x}px, ${NECK.y - nk}px)`; frames[2].transform = `translate(${NECK.x}px, ${NECK.y + nk}px)`; }
          g.el.animate(frames, { duration: cross ? 2200 : 1200, delay: (k++ % 12) * 90, easing: "steps(12)", fill: "backwards" });
        }
      }
      g.el.style.transform = to;
      g.pos = { x: p.x, y: p.y }; g.row = p.row;
    }
    renderList(totals);
    return moved;
  }


  // ── 4-b) 모바일: 모래시계 아래에 이름 목록 (모래알이 작아서 글자가 안 들어가니까) ──
  const BANDS = [...ROUNDS].sort((a, b) => a.weight - b.weight);   // stays → replaced
  const BAND_NAME = { stays: "stays", with_ai: "with AI", changing: "changing", fading: "fading", replaced: "replaced" };
  const byId = Object.fromEntries(ALL_ITEMS.map(it => [it.id, it]));
  function pick(id) {
    $("grain-label").textContent = "▸ " + byId[id].label;
    document.querySelectorAll(".m-list .on").forEach(e => e.classList.remove("on"));
    const li = document.querySelector(`.m-list [data-id="${id}"]`);
    if (li) li.classList.add("on");
    const g = grains[id].el; g.classList.remove("ping"); void g.offsetWidth; g.classList.add("ping");
  }
  function renderList(totals) {
    const box = $("m-list"); if (!box) return;
    const resp = totals.responses || 0;
    const groups = BANDS.map(b => ({ b, items: [] })), none = [];
    ALL_ITEMS.forEach((it, i) => {
      const sc = score((totals.perItem || {})[it.id] || {});
      if (!sc.n) { none.push(it); return; }
      let bi = 0; BANDS.forEach((b, k) => { if (Math.abs(b.weight - sc.s) < Math.abs(BANDS[bi].weight - sc.s)) bi = k; });
      groups[bi].items.push({ it, s: sc.s, few: resp > 0 && sc.n < Math.max(1, resp * 0.15) });
    });
    const mineCls = id => grains[id].el.classList.contains("mine") ? " mine" : "";
    let html = "";
    groups.forEach(({ b, items }) => {
      items.sort((x, y) => x.s - y.s);
      html += `<p class="m-head">◀ ${BAND_NAME[b.key] || b.key} <span>${items.length}</span></p><p class="m-names">` +
        (items.length ? items.map(x => `<span data-id="${x.it.id}" class="${x.few ? "few" : ""}${mineCls(x.it.id)}">${x.it.short}</span>`).join(" · ") : "—") + "</p>";
    });
    if (none.length) html += `<p class="m-head">no votes yet <span>${none.length}</span></p><p class="m-names few">` +
      none.map(it => `<span data-id="${it.id}">${it.short}</span>`).join(" · ") + "</p>";
    box.innerHTML = html;
  }
  document.addEventListener("click", e => {
    const s = e.target.closest && e.target.closest(".m-list [data-id]");
    if (s) pick(s.dataset.id);
  });

  // ── 5) 데이터 받아오기 ──
  let demo = null;                      // API가 없을 때 쓰는 연습용 가짜 데이터
  function rnd(seed) { return () => (seed = (seed * 16807) % 2147483647) / 2147483647; }
  const BIAS = { briefing: [0, .2, .1, .3, .4], research: [.05, .35, .1, .25, .25], sketch: [0, .1, .05, .2, .65],
    image: [.3, .35, .15, .15, .05], type: [.1, .3, .15, .25, .2], deliverables: [0, .15, .05, .3, .5], digital: [.1, .3, .15, .3, .15] };
  function addFake(rand, n) {
    for (let p = 0; p < n; p++) {
      demo.responses++;
      ALL_ITEMS.forEach(it => {
        if (rand() < .45) return;                       // 안 누른 칸
        const b = BIAS[it.id.split("_")[0]]; let x = rand(), k = 0;
        while (k < 4 && (x -= b[k]) > 0) k++;
        const key = ROUNDS[[0, 1, 2, 3, 4][k]].key;
        const c = demo.perItem[it.id] = demo.perItem[it.id] || {};
        c[key] = (c[key] || 0) + 1;
      });
    }
  }
  const demoRand = rnd(42);
  async function fetchTotals() {
    if (API) {
      try { const r = await fetch(API); return await r.json(); }
      catch (e) { return { responses: 0, perItem: {} }; }
    }
    if (!demo) { demo = { responses: 0, perItem: {} }; addFake(demoRand, 36); }
    return JSON.parse(JSON.stringify(demo));
  }

  // ── 6) 실시간 업데이트 ──
  let timer = null, last = -1;
  function startPolling() {
    if (timer) return;
    timer = setInterval(async () => {
      if (!API && demo) addFake(demoRand, 1);          // 연습 모드: 15초마다 가짜 참여자 1명
      const t = await fetchTotals();
      if (t.responses !== last) { last = t.responses; render(t, true); }
    }, POLL_SEC * 1000);
  }

  // ── 7) 설문을 끝낸 사람: 내 답이 모래시계를 어떻게 바꾸는지 보여 주기 ──
  async function playMine(before, mine) {
    render(before, false);
    last = before.responses;
    $("you-moved").textContent = "";
    $("done-box").hidden = false;        // 끝났다는 표시: ✓ SENT + 감사 문구
    for (const id in mine) grains[id].el.classList.add("mine", "flash");
    renderList(before);
    await new Promise(r => setTimeout(r, 2200));
    const after = JSON.parse(JSON.stringify(before));
    after.responses = (after.responses || 0) + 1;
    after.perItem = after.perItem || {};
    for (const id in mine) {
      const c = after.perItem[id] = after.perItem[id] || {};
      c[mine[id]] = (c[mine[id]] || 0) + 1;
    }
    if (!API && demo) { demo = JSON.parse(JSON.stringify(after)); }
    const moved = render(after, true).filter(id => id in mine).length;
    last = after.responses;
    setTimeout(() => {
      $("you-moved").textContent = moved ? `You moved ${moved} task${moved > 1 ? "s" : ""}.` : "";
      $("close-note").hidden = false;
    }, still ? 0 : 2600);
    startPolling();
  }

  // ── 전시용: 주소에 ?live 가 있으면 바로 라이브 화면 ──
  async function showLiveOnly() {
    go("live");
    const t = await fetchTotals(); last = t.responses;
    render(t, false);
    startPolling();
  }
  if (/[?&]live\b/.test(location.search)) showLiveOnly();

  // ── 레이첼 전용: 주소에 ?mine=코드 → 그 사람 한 명의 답으로만 모래시계 ──
  async function showOne(code) {
    go("live");
    $("live-label").textContent = "loading…";
    let d = null;
    try { const r = await fetch(API + "?code=" + encodeURIComponent(code)); d = await r.json(); } catch (e) {}
    if (!d || !d.answers) { $("live-label").textContent = "no answers for this code yet"; return; }
    const one = { responses: 1, perItem: {} };
    for (const id in d.answers) one.perItem[id] = { [d.answers[id]]: 1 };
    render(one, false);
    $("live-count").textContent = d.credit || code;
    $("live-label").textContent = (d.role ? d.role + " · " : "") + Object.keys(d.answers).length + " tasks";
    document.querySelector(".live-tag").hidden = true;
  }
  const mineCode = new URLSearchParams(location.search).get("mine");
  if (mineCode && API) showOne(mineCode);

  // 화면 모드(데스크톱 ↔ 폰)가 바뀌면 모래알 자리를 다시 계산
  function relayout() {
    if (!buildGeom() || !lastT) return;
    for (const id in grains) grains[id].pos = null;
    render(lastT, false);
  }

  return { fetchTotals, playMine, render, relayout, slotsCount: () => slots.length };
})();
