/* =========================================================
   官网 v5 · Fable 光学层与自学习脚本引擎板块
   依赖 app.js 暴露的 window.__v5（数据、四语、提示条）；零外链、零依赖
   ========================================================= */
(() => {
  "use strict";
  const V = window.__v5; if (!V) return;
  const { S, T, esc, lite, SHOT } = V;
  const $ = (s, el = document) => el.querySelector(s);
  const $$ = (s, el = document) => [...el.querySelectorAll(s)];
  const root = document.documentElement, E = S.e79;
  const NS = "http://www.w3.org/2000/svg";
  const still = () => lite() || Boolean(SHOT);
  const once = (el, fn, th = .35) => { if (!el) return; const io = new IntersectionObserver(([e]) => { if (e.isIntersecting) { io.disconnect(); fn(); } }, { threshold: th }); io.observe(el); };
  const mmss = (sec) => `${String(Math.floor(sec / 60)).padStart(2, "0")}:${String(Math.floor(sec % 60)).padStart(2, "0")}`;

  /* ---------- 导航：阅读进度 + 当前章节 + 收拢 ---------- */
  const nav = $("#nav"), prog = $("#navProg"), links = $$(".nav__links a");
  const secs = links.map((a) => $(a.getAttribute("href"))).filter(Boolean);
  let ticking = false;
  function onScroll() {
    ticking = false;
    const y = scrollY, max = document.documentElement.scrollHeight - innerHeight;
    prog.style.transform = `scaleX(${max > 0 ? Math.min(1, y / max) : 0})`;
    nav.classList.toggle("is-scrolled", y > 40);
    let cur = -1; secs.forEach((s, i) => { if (s.getBoundingClientRect().top < innerHeight * .4) cur = i; });
    links.forEach((a, i) => a.classList.toggle("is-cur", i === cur));
  }
  addEventListener("scroll", () => { if (!ticking) { ticking = true; requestAnimationFrame(onScroll); } }, { passive: true });
  onScroll();

  /* ---------- 首屏：暗房追光 / 时间码 / 内核走马灯 ---------- */
  const hero = $("#act01");
  hero.addEventListener("pointermove", (e) => {
    if (lite() || e.pointerType !== "mouse") return;
    const r = hero.getBoundingClientRect();
    hero.style.setProperty("--mx", ((e.clientX - r.left) / r.width * 100).toFixed(2) + "%");
    hero.style.setProperty("--my", ((e.clientY - r.top) / r.height * 100).toFixed(2) + "%");
  });
  const tc = $("#heroTc"); let tcVisible = true;
  new IntersectionObserver(([e]) => (tcVisible = e.isIntersecting)).observe(hero);
  if (tc && !SHOT) setInterval(() => {
    if (lite() || !tcVisible || document.hidden) return;
    const f = Math.floor(performance.now() / 1000 * 24), p = (n) => String(n).padStart(2, "0");
    tc.textContent = `${p(Math.floor(f / 86400) % 24)}:${p(Math.floor(f / 1440) % 60)}:${p(Math.floor(f / 24) % 60)}:${p(f % 24)}`;
  }, 125);
  const ticker = $("#ticker");
  if (ticker) { const one = S.engines.map((n) => `<span>${esc(n)}</span><i></i>`).join("") + `<span>20+ ENGINES · HOT-SWAP</span><i></i>`; ticker.innerHTML = one + one; }

  // 中性版：把全息矩阵重排成「光学实验台刻度盘」——内核沿左弧排布，探针逐个锁定
  const hn = $("#holoNodes");
  if (hn) {
    hn.innerHTML = "";
    const ticks = document.createElementNS(NS, "g"); ticks.setAttribute("class", "dial__ticks");
    for (let i = 0; i < 180; i++) {
      const a = (i / 180) * Math.PI * 2, long = i % 15 === 0, mid = i % 5 === 0, r1 = 286, r2 = long ? 268 : mid ? 276 : 280, l = document.createElementNS(NS, "line");
      l.setAttribute("x1", 300 + Math.cos(a) * r1); l.setAttribute("y1", 300 + Math.sin(a) * r1); l.setAttribute("x2", 300 + Math.cos(a) * r2); l.setAttribute("y2", 300 + Math.sin(a) * r2);
      if (!long) l.setAttribute("opacity", mid ? ".6" : ".3"); ticks.appendChild(l);
    }
    hn.appendChild(ticks);
    const list = S.engines.slice(0, 12), angs = [];
    list.forEach((n, i) => {
      const deg = 121 + (i / (list.length - 1)) * 118, a = deg * Math.PI / 180; angs.push(deg);
      const x1 = 300 + Math.cos(a) * 262, y1 = 300 + Math.sin(a) * 262, x2 = 300 + Math.cos(a) * 214, y2 = 300 + Math.sin(a) * 214;
      const g = document.createElementNS(NS, "g"); g.setAttribute("class", "dial__eng"); g.dataset.i = i;
      g.innerHTML = `<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}"/><circle cx="${x2}" cy="${y2}" r="3"/><text x="${300 + Math.cos(a) * 204}" y="${300 + Math.sin(a) * 204 + 4}" text-anchor="end">${esc(n)}</text>`;
      hn.appendChild(g);
    });
    const needle = document.createElementNS(NS, "g"); needle.setAttribute("class", "dial__needle");
    needle.innerHTML = `<line x1="300" y1="300" x2="560" y2="300"/><circle cx="560" cy="300" r="5"/>`; hn.appendChild(needle);
    let k = 0; const lock = () => { needle.style.transform = `rotate(${angs[k]}deg)`; $$(".dial__eng", hn).forEach((g, i) => g.classList.toggle("is-on", i === k)); const t = $(".holo__t2"); if (t) t.textContent = "LOCK · " + list[k].toUpperCase(); k = (k + 1) % list.length; };
    lock(); if (!SHOT) setInterval(() => { if (!lite() && tcVisible && !document.hidden) lock(); }, 1700);
  }

  /* ================= ① 真机实测对比台 ================= */
  const benchEl = $("#bench"), laneA = $("#laneA"), laneB = $("#laneB"), benchX = $("#benchX");
  let bench = E.benches[0], benchRun = 0;
  const CALC_KEYS = ["7", "8", "9", "÷", "4", "5", "6", "×", "1", "2", "3", "−", "0", ".", "=", "+"];
  const CALC_SEQ = ["1", "2", "×", "3", "4", "+", "5", "6", "−", "7", "8", "÷", "2", "="]; // 逐步执行：((12×34)+56−78)÷2 = 193
  const FILES = [["封面", ".png", 0], ["合同", ".docx", 1], ["报价", ".xlsx", 2], ["截图", ".png", 0], ["纪要", ".docx", 1], ["排期", ".xlsx", 2]];
  function calcHtml() { return `<div class="calc"><div class="calc__disp"><small></small><span>0</span></div><div class="calc__keys">${CALC_KEYS.map((k) => `<b data-k="${k}">${k}</b>`).join("")}</div></div><i class="cur"></i>`; }
  function filesHtml() {
    return `<div class="fx"><ul class="fx__list">${FILES.map(([n, x, f], i) => `<li data-i="${i}" data-f="${f}"><i class="fx__ico fx__ico--${f}"></i>${n}<small>${x}</small></li>`).join("")}</ul>
      <ul class="fx__dirs">${E.folders.map((f, i) => `<li data-f="${i}"><i></i><b>${T(f)}</b><em>0</em></li>`).join("")}</ul></div><i class="cur"></i>`;
  }
  function calcState(scr, n) { // 第 n 步完成后的画面
    let acc = 0, cur = "", op = null, shown = "0";
    const apply = () => { const v = parseFloat(cur || "0"); acc = op === "×" ? acc * v : op === "÷" ? acc / v : op === "−" ? acc - v : op === "+" ? acc + v : v; cur = ""; };
    for (let i = 0; i < n; i++) { const k = CALC_SEQ[i]; if (/\d/.test(k)) { cur += k; shown = cur; } else { apply(); op = k === "=" ? null : k; shown = String(acc); } }
    $(".calc__disp span", scr).textContent = shown; $(".calc__disp small", scr).textContent = CALC_SEQ.slice(0, n).join(" ");
  }
  function filesState(scr, n) {
    const cnt = [0, 0, 0];
    $$(".fx__list li", scr).forEach((li, i) => { const done = i < n; li.classList.toggle("is-gone", done); if (done) cnt[+li.dataset.f]++; });
    $$(".fx__dirs li", scr).forEach((li, i) => { $("em", li).textContent = cnt[i]; li.classList.toggle("is-hit", n > 0 && +FILES[n - 1][2] === i); });
  }
  function moveCur(scr, el) {
    const c = $(".cur", scr); if (!c || !el) return;
    const a = scr.getBoundingClientRect(), b = el.getBoundingClientRect();
    c.style.transform = `translate(${b.left - a.left + b.width / 2}px, ${b.top - a.top + b.height / 2}px)`;
  }
  function paintLane(lane, n, phase, slow) {
    const scr = $(".lane__scr", lane), steps = bench.steps;
    if (bench.kind === "calc") {
      calcState(scr, n);
      $$(".calc__keys b", scr).forEach((b) => b.classList.remove("is-press"));
      const key = n < steps ? $(`.calc__keys [data-k="${CALC_SEQ[n]}"]`, scr) : $(`.calc__keys [data-k="="]`, scr);
      moveCur(scr, key); if (n < steps && phase === 2) key.classList.add("is-press");
    } else {
      filesState(scr, n);
      const li = n < steps ? $(`.fx__list [data-i="${n}"]`, scr) : null, dir = n < steps ? $(`.fx__dirs [data-f="${FILES[n][2]}"]`, scr) : $(`.fx__dirs [data-f="${FILES[steps - 1][2]}"]`, scr);
      $$(".fx__list li", scr).forEach((x) => x.classList.remove("is-drag"));
      if (li && phase === 2) { li.classList.add("is-drag"); moveCur(scr, dir); } else moveCur(scr, li || dir);
    }
    const ph = $(".lane__ph", lane);
    if (ph) ph.innerHTML = slow ? E.phases.map((p, i) => `<span class="${n < steps && i === phase ? "is-on" : ""}">${T(p)}</span>`).join("") : `<span class="is-on">${T(E.scriptRun)}</span>`;
    $(".lane__step", lane).textContent = `${Math.min(n, steps)} / ${steps}`;
  }
  function setLaneTime(lane, sec, done) { $(".lane__t", lane).textContent = mmss(sec); $(".lane__bar i", lane).style.transform = `scaleX(${done ? 1 : Math.min(1, sec / (lane === laneA ? bench.slow : bench.fast))})`; lane.classList.toggle("is-done", done); }
  const setX = (v) => { const h = v + "<i>×</i>"; if (benchX.innerHTML !== h) benchX.innerHTML = h; };
  function buildBench() {
    $("#benchTabs").innerHTML = E.benches.map((b) => `<button type="button" role="tab" data-bench="${b.id}" aria-selected="${b === bench}" class="${b === bench ? "is-on" : ""}">${T(b.tab)}</button>`).join("");
    $("#benchFacts").innerHTML = bench.facts.map((f) => `<li>${T(f)}</li>`).join("");
    [laneA, laneB].forEach((lane, i) => {
      $(".lane__scr", lane).innerHTML = (bench.kind === "calc" ? calcHtml() : filesHtml()) + `<p class="lane__ph"></p><span class="lane__step"></span>`;
      $(".lane__calls", lane).innerHTML = T(E.calls).replace("{n}", i ? "0" : "1");
    });
    setX(bench.x); benchEl.dataset.kind = bench.kind;
  }
  function finalBench() { paintLane(laneA, bench.steps, 0, true); paintLane(laneB, bench.steps, 0, false); setLaneTime(laneA, bench.slow, true); setLaneTime(laneB, bench.fast, true); setX(bench.x); benchEl.classList.add("is-final"); }
  function playBench() {
    const id = ++benchRun, K = 10, t0 = performance.now(); // 10 倍速回放
    benchEl.classList.remove("is-final"); setX("1.0");
    let lastA = "", lastB = "";
    (function frame() {
      if (id !== benchRun) return;
      const el = (performance.now() - t0) / 1000 * K, steps = bench.steps;
      const lane = (L, total, slow, last) => {
        const done = el >= total, p = Math.min(1, el / total) * steps, n = Math.min(steps, Math.floor(p)), fr = p - n, phase = slow ? (fr < .34 ? 0 : fr < .76 ? 1 : 2) : (fr < .45 ? 0 : 2);
        const key = n + ":" + phase + ":" + done; if (key !== last) paintLane(L, done ? steps : n, phase, slow);
        setLaneTime(L, Math.min(total, el), done); return key;
      };
      lastA = lane(laneA, bench.slow, true, lastA); lastB = lane(laneB, bench.fast, false, lastB);
      setX(el >= bench.fast ? Math.min(+bench.x, Math.max(1, el / bench.fast)).toFixed(1) : "1.0");
      if (el >= bench.slow) { finalBench(); return; }
      requestAnimationFrame(frame);
    })();
  }
  $("#benchTabs").addEventListener("click", (e) => { const b = e.target.closest("[data-bench]"); if (!b) return; bench = E.benches.find((x) => x.id === b.dataset.bench); buildBench(); lite() ? (benchRun++, finalBench()) : playBench(); });
  $("#benchReplay").addEventListener("click", playBench);
  V.onLang(() => { benchRun++; buildBench(); finalBench(); });
  if (!still()) once(benchEl, playBench, .45);

  /* ================= ② 类 Python 脚本 + 遇变在线自学习 ================= */
  const codeEl = $("#engCode"), stateEl = $("#engState"), flowEl = $("#engFlow"), engBox = $("#eng");
  let patched = false, engRun = 0;
  const hl = (src) => src.replace(/("[^"]*")|\b(def|for|in|if|elif|else|return)\b|\b(\d+)\b|([A-Za-z_]\w*)(?=\()|([^"A-Za-z0-9_]+|[A-Za-z_]\w*)/g, (m, str, kw, num, fn) =>
    str ? `<s>${esc(str)}</s>` : kw ? `<b>${kw}</b>` : num ? `<u>${num}</u>` : fn ? `<i>${fn}</i>` : esc(m));
  function lines() { const base = E.code.map((l, i) => ({ l, id: "c" + i })); if (patched) base.splice(E.patchAt, 0, ...E.patch.map((l, i) => ({ l, id: "p" + i, patch: true }))); return base; }
  function paintCode() {
    codeEl.innerHTML = lines().map(({ l, id, patch }, n) => `<span class="ln${patch ? " ln--patch" : ""}" data-id="${id}" data-f="${l[2]}"><i>${String(n + 1).padStart(2, "0")}</i><code>${hl(l[0])}${l[1] ? `${l[0] ? "  " : ""}<em>${esc(T(l[1]))}</em>` : ""}</code></span>`).join("");
    $("#engFile").textContent = T(E.file);
  }
  function setState(k) { stateEl.textContent = T(E.states[k]); engBox.dataset.state = k; }
  function paintFlow(n) { flowEl.innerHTML = E.flow.map((f, i) => `<li class="${i < n ? "is-on" : ""}"><i>${i + 1}</i><span>${T(f)}</span></li>`).join(""); }
  const mark = (id, cls = "is-run") => { $$(".ln", codeEl).forEach((x) => x.classList.remove("is-run", "is-halt")); const el = $(`.ln[data-id="${id}"]`, codeEl); if (el) { el.classList.add(cls); const top = el.offsetTop - codeEl.clientHeight / 2; if (codeEl.scrollHeight > codeEl.clientHeight) codeEl.scrollTop = Math.max(0, top); } };
  const wait = (ms) => new Promise((r) => setTimeout(r, ms));
  const ORDER = ["c1", "c2", "c11", "c12", "c4", "c5", "c6", "c7", "c8", "c11", "c12", "c4", "c5", "c6", "c7", "c8", "c14"];
  async function runEngine(surprise) {
    const id = ++engRun, alive = () => id === engRun;
    if (surprise) patched = false;
    paintCode(); paintFlow(0); setState("run"); engBox.classList.remove("has-pop");
    for (const ln of ORDER) { mark(ln); await wait(150); if (!alive()) return; }
    if (surprise) {
      mark("c14", "is-halt"); setState("halt"); engBox.classList.add("has-pop"); paintFlow(1); await wait(1300); if (!alive()) return;
      paintFlow(2); await wait(1300); if (!alive()) return;
      setState("patch"); patched = true; paintCode(); mark("p0"); paintFlow(3); await wait(1500); if (!alive()) return;
      engBox.classList.remove("has-pop"); setState("run"); paintFlow(4);
    }
    for (const ln of (patched ? ["p0", "p1", "c18", "c19"] : ["c16", "c18", "c19"])) { mark(ln); await wait(260); if (!alive()) return; }
    $$(".ln", codeEl).forEach((x) => x.classList.remove("is-run")); setState("done");
  }
  function finalEngine() { engRun++; patched = true; paintCode(); paintFlow(4); setState("done"); engBox.classList.remove("has-pop"); }
  $("#engRun").addEventListener("click", () => runEngine(false));
  $("#engPop").addEventListener("click", () => runEngine(true));
  function paintFeats() { $("#engFeats").innerHTML = E.feats.map((f) => `<li data-f="${f.id}" tabindex="0"><b>${T(f.n)}</b><span>${T(f.d)}</span></li>`).join(""); $(".eng__pop b", engBox) && ($(".eng__pop b", engBox).textContent = T(E.popup)); }
  const focusFeat = (f) => { $$(".ln", codeEl).forEach((x) => x.classList.toggle("is-dim", Boolean(f) && f !== "safe" && x.dataset.f !== f)); $$("#engFeats li").forEach((li) => li.classList.toggle("is-on", li.dataset.f === f)); };
  $("#engFeats").addEventListener("pointerover", (e) => { const li = e.target.closest("[data-f]"); if (li) focusFeat(li.dataset.f); });
  $("#engFeats").addEventListener("pointerleave", () => focusFeat(""));
  $("#engFeats").addEventListener("focusin", (e) => { const li = e.target.closest("[data-f]"); if (li) focusFeat(li.dataset.f); });
  $("#engFeats").addEventListener("focusout", () => focusFeat(""));
  engBox.insertAdjacentHTML("beforeend", `<p class="eng__pop" aria-hidden="true"><i>!</i><b></b></p>`);
  V.onLang(() => { paintFeats(); if (engBox.dataset.state === "done" || still()) finalEngine(); else { paintCode(); setState(engBox.dataset.state || "ready"); paintFlow($$("li.is-on", flowEl).length); } });
  if (still()) finalEngine(); else { paintCode(); paintFlow(0); setState("ready"); once(engBox, () => runEngine(true), .5); }

  /* ================= ③ 9 通道感知 ================= */
  const chEl = $("#senseCh"), senseEl = $("#sense"); let senseMode = 0, senseVis = false;
  function paintSense() {
    const vals = E.channels.map((c) => c[1 + senseMode]);
    if (!chEl.children.length) chEl.innerHTML = E.channels.map((c, i) => `<li><i>${String(i + 1).padStart(2, "0")}</i><b></b><span><u></u></span><em></em></li>`).join("");
    $$("li", chEl).forEach((li, i) => { $("b", li).textContent = T(E.channels[i][0]); $("u", li).style.transform = `scaleX(${vals[i]})`; $("em", li).textContent = vals[i].toFixed(2); li.classList.toggle("is-low", vals[i] < .6); });
    const sum = vals.reduce((a, b) => a + b, 0) / vals.length;
    $("#senseSum").textContent = sum.toFixed(2); $("#senseVerdict").textContent = T(E.verdict[senseMode]); senseEl.dataset.mode = senseMode ? "unsure" : "ok";
  }
  V.onLang(paintSense);
  new IntersectionObserver(([e]) => (senseVis = e.isIntersecting), { threshold: .3 }).observe(senseEl);
  if (!SHOT) setInterval(() => { if (lite() || !senseVis || document.hidden) return; senseMode = 1 - senseMode; paintSense(); }, 3400);
  $(".sense__panel").addEventListener("click", () => { senseMode = 1 - senseMode; paintSense(); });

  /* ================= ④ 同版本一起到来 ================= */
  const ART = {
    clip: `<div class="art art--clip"><span class="art__wide"><i>01:22</i><b>00:15</b><u></u><em>●●●●●●</em></span><span class="art__tall"><i>01:22</i><b>00:15</b></span></div>`,
    watch: `<div class="art art--watch"><span class="art__win"><i></i><i></i><i></i><u></u></span><span class="art__cpu"><b>CPU</b><i><u></u></i><em>&lt; 1%</em></span></div>`,
    melo: `<div class="art art--melo">${"<i></i>".repeat(28)}<p><b>P·R</b><b>A·P·I</b><b>P·D·F</b></p></div>`,
    office: `<div class="art art--office"><p>${["PDF", "Word", "Excel", "PPT", "EPUB", "CSV"].map((x) => `<span>${x}</span>`).join("")}</p><i></i><p>${["docx", "xlsx", "pptx", "pdf"].map((x) => `<span>${x}</span>`).join("")}</p></div>`,
    pet: `<div class="art art--pet"><span></span><i></i><b></b><i></i><span></span></div>`,
    free: "",
  };
  V.onLang(() => { $("#more79").innerHTML = E.more.map((m) => `<article class="m79 m79--${m.id}">${ART[m.id]}<div class="m79__txt"><p class="m79__tag">${esc(m.tag)}</p><h4>${T(m.n)}</h4><p>${T(m.d)}</p></div></article>`).join(""); });

  // 「观看 84 秒旗舰宣传片」：切到剧场第二部（仅品牌站有此按钮）
  $("#watch79")?.addEventListener("click", () => {
    V.pickFilm?.(1);
    $("#act02").scrollIntoView({ behavior: lite() ? "auto" : "smooth" });
  });

  /* ---------- 卡片追光（仅炫彩模式、鼠标设备） ---------- */
  document.addEventListener("pointermove", (e) => {
    if (lite() || e.pointerType !== "mouse") return;
    const c = e.target.closest?.(".m79, .dcard--hero, .bench, .eng__code, .sense__panel, .tcs, .panbox"); if (!c) return;
    const r = c.getBoundingClientRect(); c.style.setProperty("--px", e.clientX - r.left + "px"); c.style.setProperty("--py", e.clientY - r.top + "px");
  }, { passive: true });

  window.__fable = { playBench, runEngine, finalBench, finalEngine, setBench: (id) => { bench = E.benches.find((x) => x.id === id) || bench; buildBench(); finalBench(); } };
})();
