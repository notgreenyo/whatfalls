/* 회전하는 픽셀 모래시계
   사용법: <div data-hourglass='{"ink":"#ffffff"}'></div>  (설정은 아래 DEFAULTS와 같은 이름) */
(function () {
  const DEFAULTS = {
    el: "#hourglass-spin",  // 모래시계가 들어갈 자리
    ink: "#000000",         // 검정 (선, 받침, 기둥, 모래)
    paper: "transparent",   // 유리 안쪽, 모래 사이 점. "transparent"면 투명, "#ffffff"면 흰색
    res: 104,               // 정사각형 한 변의 픽셀 수. 작을수록 픽셀이 커져요 (64 아주 굵게 ~ 180 곱게)
    fps: 12,                // 초당 프레임. 낮을수록 스톱모션 느낌 (8~24)
    sandDither: true,       // 모래를 바둑판 점으로(회색 느낌). false면 꽉 찬 검정
    spinSec: 10,            // 턴테이블처럼 한 바퀴 도는 시간(초). 0이면 안 돎
    drainSec: 6,            // 모래가 다 떨어지는 시간(초)
    flipSec: 1.4,           // 뒤집히는 시간(초). 0이면 안 뒤집힘
    posts: 3,               // 기둥 개수
  };

  function create(box, over) {
  const OPT = Object.assign({}, DEFAULTS, over || {});

  // 그림 좌표: 가로 -110~110, 세로 -170~170
  const VW = 360, VH = 360;   // 정사각형: 돌아가도 잘리지 않게
  const W = OPT.res, H = Math.round(OPT.res * VH / VW), S = W / VW;
  const cv = document.createElement("canvas");
  cv.width = W; cv.height = H;
  cv.setAttribute("role", "img"); cv.setAttribute("aria-label", "회전하는 모래시계");
  cv.style.cssText = "width:100%;height:auto;display:block;image-rendering:pixelated;image-rendering:crisp-edges";
  box.innerHTML = ""; box.appendChild(cv);
  const out = cv.getContext("2d");
  const work = document.createElement("canvas"); work.width = W; work.height = H;
  const g = work.getContext("2d", { willReadFrequently: true });

  const GLASS = new Path2D("M-60,-122 C-60,-60 -8,-20 -6,0 C-8,20 -60,60 -60,122 L60,122 C60,60 8,20 6,0 C8,-20 60,-60 60,-122 Z");
  const hex = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16));
  const INK = hex(OPT.ink), CLEAR = OPT.paper === "transparent", PAPER = CLEAR ? [0, 0, 0] : hex(OPT.paper);
  // 작업용 색 코드 (화면에는 안 나옴): 검정=선, 빨강=모래, 회색=뒤쪽 기둥, 흰색=유리 안
  const C_INK = "#000", C_SAND = "#f00", C_BACK = "#888", C_GLASS = "#fff";

  function cap(y) {
    g.fillStyle = C_INK;
    g.fillRect(-82, y, 164, 12);
    g.beginPath(); g.ellipse(0, y + 12, 82, 10, 0, 0, Math.PI * 2); g.fill();
    g.beginPath(); g.ellipse(0, y, 82, 10, 0, 0, Math.PI * 2); g.fill();
  }
  function post(x, color) {
    g.fillStyle = color; g.beginPath(); g.roundRect(x - 4, -124, 8, 248, 3); g.fill();
  }

  function draw(rot, d, flowing, t, theta) {
    g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, W, H);
    g.setTransform(S, 0, 0, S, W / 2, H / 2); g.rotate(rot * Math.PI / 180);

    // 기둥 위치 (앞/뒤)
    const front = [], back = [];
    for (let i = 0; i < OPT.posts; i++) {
      const a = theta + (i * 2 * Math.PI) / OPT.posts;
      (Math.cos(a) > 0 ? front : back).push(74 * Math.sin(a));
    }
    back.forEach(x => post(x, C_BACK));

    // 유리 안, 모래
    g.fillStyle = C_GLASS; g.fill(GLASS);
    g.save(); g.clip(GLASS);
    g.fillStyle = C_SAND;
    const yTop = -100 + d * 100;
    if (yTop < 0) g.fillRect(-70, yTop, 140, -yTop);
    const yB = 122 - d * 92, h = 16 * Math.min(1, d * 4);
    if (d > 0) { g.beginPath(); g.moveTo(-70, 130); g.lineTo(-70, yB); g.lineTo(0, yB - h); g.lineTo(70, yB); g.lineTo(70, 130); g.fill(); }
    if (flowing) {
      g.fillStyle = C_INK;
      const step = 9, off = (t * 70) % step;
      for (let y = -2 + off; y < yB - h; y += step) g.fillRect(-2, y, 4 / S > 4 ? 4 : 4, 4);
    }
    g.restore();

    // 유리 테두리, 받침, 앞쪽 기둥
    g.strokeStyle = C_INK; g.lineWidth = Math.max(3, 1.1 / S); g.stroke(GLASS);
    cap(-136); cap(124);
    front.forEach(x => post(x, C_INK));

    // 1비트로 바꾸기: 색 코드를 보고 검정 / 흰색 / 점무늬 / 투명으로
    const img = g.getImageData(0, 0, W, H), p = img.data;
    for (let i = 0; i < p.length; i += 4) {
      const a = p[i + 3];
      if (a < 110) { p[i + 3] = 0; continue; }
      const r = p[i], gg = p[i + 1], b = p[i + 2], x = (i / 4) % W, y = (i / 4 / W) | 0;
      let ink;
      if (r > 150 && gg < 110) ink = OPT.sandDither ? (x + y) % 2 === 0 : true;      // 모래
      else if (r > 90 && r < 180 && Math.abs(r - gg) < 30 && Math.abs(r - b) < 30)   // 뒤쪽 기둥
        ink = x % 2 === 0 && y % 2 === 0;
      else ink = r + gg + b < 384;                                                     // 선 / 유리
      const c = ink ? INK : PAPER;
      p[i] = c[0]; p[i + 1] = c[1]; p[i + 2] = c[2]; p[i + 3] = (!ink && CLEAR) ? 0 : 255;
    }
    out.clearRect(0, 0, W, H); out.putImageData(img, 0, 0);
  }

  const ease = x => (x < .5 ? 2 * x * x : 1 - Math.pow(-2 * x + 2, 2) / 2);
  const cycle = OPT.drainSec + OPT.flipSec;
  const t0 = performance.now();
  let last = -1;

  function frame(now) {
    const t = (now - t0) / 1000, f = Math.floor(t * OPT.fps);
    if (f !== last) {
      last = f;
      const tq = f / OPT.fps;                               // 프레임 단위로 끊어서 스톱모션처럼
      const theta = OPT.spinSec ? (tq / OPT.spinSec) * 2 * Math.PI : 0;
      const c = tq % cycle;
      let rot = 0, d, flowing;
      if (c < OPT.drainSec) { d = c / OPT.drainSec; flowing = d > 0.01 && d < 0.99; }
      else {
        const ang = 180 * ease((c - OPT.drainSec) / OPT.flipSec); flowing = false;
        if (ang < 90) { d = 1; rot = ang; } else { d = 0; rot = ang - 180; }
      }
      draw(rot, d, flowing, tq, theta);
    }
    requestAnimationFrame(frame);
  }

  // 움직임 줄이기 설정이면 멈춘 그림 한 장만
  if (matchMedia("(prefers-reduced-motion: reduce)").matches) draw(0, 0.4, false, 0, 0.5);
  else requestAnimationFrame(frame);
  }
  window.HourglassSpin = create;
  document.querySelectorAll("[data-hourglass]").forEach(el => create(el, JSON.parse(el.dataset.hourglass || "{}")));
})();
