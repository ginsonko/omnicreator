/* =========================================================
   官网 v5 · 交互脚本（两套站点共用，零依赖、零外链）
   数据与四语文案来自 assets/js/data.js（window.SITE）
   ========================================================= */
(() => {
  "use strict";
  const S = window.SITE;
  const $ = (s, el = document) => el.querySelector(s);
  const $$ = (s, el = document) => [...el.querySelectorAll(s)];
  const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
  const root = document.documentElement;
  const params = new URLSearchParams(location.search);
  const SHOT = params.get("shot");
  const LMAP = { "zh-CN": "zh", "zh-TW": "tw", en: "en", ja: "ja" };
  let lang = "zh";
  const T = (o) => (o == null ? "" : typeof o === "string" ? o : o[lang] ?? o.zh ?? "");
  const U = (k, vars = {}) => T(S.ui[k] ?? S.dl?.[k]).replace(/\{(\w+)\}/g, (_, v) => vars[v] ?? "");
  const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
  const lite = () => root.classList.contains("fx-lite");
  const renderers = []; // 切语言时重绘
  const onLang = (fn) => (renderers.push(fn), fn());
  // 供 fable.js（新版光学层与脚本引擎板块）复用的句柄
  window.__v5 = { S, T, U: (k, v) => U(k, v), esc, lite, onLang, SHOT, copy: (t) => copy(t), toast: (h) => toast(h), get lang() { return lang; } };

  /* ---------- Toast & 复制 ---------- */
  const toastEl = $("#toast"); let toastTimer;
  function toast(html) { toastEl.innerHTML = html; toastEl.classList.add("is-on"); clearTimeout(toastTimer); toastTimer = setTimeout(() => toastEl.classList.remove("is-on"), 3000); }
  async function copy(text) {
    try { await navigator.clipboard.writeText(text); return true; } catch {
      const t = document.createElement("textarea"); t.value = text; t.style.cssText = "position:fixed;opacity:0"; document.body.appendChild(t); t.select();
      let ok = false; try { ok = document.execCommand("copy"); } catch {} t.remove(); return ok;
    }
  }

  /* ---------- 弹层（视频 / 音频 / 长图） ---------- */
  const modal = $("#modal"), mBody = $("#modalBody"), mNote = $("#modalNote");
  function openModal(html, note = "", cls = "") {
    mBody.className = "modal__body " + cls; mBody.innerHTML = html; mNote.textContent = note; modal.hidden = false;
    const v = $("video,audio", mBody); if (v) v.play().catch(() => {});
    return mBody;
  }
  const closeModal = () => { modal.hidden = true; mBody.innerHTML = ""; };
  modal.addEventListener("click", (e) => { if (e.target === modal || e.target.closest(".modal__x")) closeModal(); });
  addEventListener("keydown", (e) => e.key === "Escape" && !modal.hidden && closeModal());

  /* ---------- ✨ 炫彩 / ⚡ 流畅 ---------- */
  const Dust = (() => {
    const cv = $("#dust"), ctx = cv.getContext("2d"); let parts = [], raf = 0, on = false, vis = true;
    const color = getComputedStyle(root).getPropertyValue("--pt").trim() || "#D8B376";
    const rgb = color.match(/\w\w/g)?.map((h) => parseInt(h, 16)).join(",") || "216,179,118";
    function resize() {
      const r = cv.getBoundingClientRect(), d = Math.min(devicePixelRatio || 1, 2);
      cv.width = r.width * d; cv.height = r.height * d; ctx.setTransform(d, 0, 0, d, 0, 0);
      parts = Array.from({ length: r.width < 760 ? 26 : 64 }, () => ({ x: Math.random() * r.width, y: Math.random() * r.height, r: Math.random() * 1.3 + .3, v: Math.random() * .25 + .06, a: Math.random() * .5 + .15, p: Math.random() * 6.28 }));
    }
    function tick() {
      const w = cv.clientWidth, h = cv.clientHeight; ctx.clearRect(0, 0, w, h);
      for (const p of parts) { p.y -= p.v; p.p += .01; p.x += Math.sin(p.p) * .15; if (p.y < -4) { p.y = h + 4; p.x = Math.random() * w; }
        ctx.beginPath(); ctx.arc(p.x, p.y, p.r, 0, 6.283); ctx.fillStyle = `rgba(${rgb},${p.a * (.6 + .4 * Math.sin(p.p * 3))})`; ctx.fill(); }
      raf = on && vis ? requestAnimationFrame(tick) : 0;
    }
    new IntersectionObserver(([e]) => { vis = e.isIntersecting; if (vis && on && !raf) tick(); }).observe(cv);
    addEventListener("resize", () => on && resize());
    return { start() { if (on) return; on = true; resize(); tick(); }, stop() { on = false; cancelAnimationFrame(raf); raf = 0; ctx.clearRect(0, 0, cv.width, cv.height); } };
  })();
  function setFx(mode) {
    root.classList.toggle("fx-rich", mode === "rich"); root.classList.toggle("fx-lite", mode === "lite");
    $$("[data-fx]").forEach((b) => b.classList.toggle("is-on", b.dataset.fx === mode));
    try { localStorage.setItem("v5-fx", mode); } catch {}
    mode === "rich" ? Dust.start() : Dust.stop();
    // 若用户未手动锁定剧场画质且尚未开始播放，流畅模式自动联动 720p 低配流
    if (typeof syncAutoPromoQual === "function") syncAutoPromoQual();
  }
  function autoFx() {
    let s = null; try { s = localStorage.getItem("v5-fx"); } catch {} if (s) return s;
    const weak = (navigator.hardwareConcurrency || 8) <= 4 || (navigator.deviceMemory || 8) <= 4;
    return weak || matchMedia("(prefers-reduced-motion: reduce)").matches ? "lite" : "rich";
  }

  /* ---------- 深浅主题（中性版） ---------- */
  const themeBtn = $("#themeBtn");
  function setTheme(t) { root.dataset.theme = t; try { localStorage.setItem("v5-theme", t); } catch {} }
  if (themeBtn) {
    let t = params.get("theme"); try { t = t || localStorage.getItem("v5-theme"); } catch {}
    setTheme(t || "dark");
    themeBtn.addEventListener("click", () => setTheme(root.dataset.theme === "dark" ? "light" : "dark"));
  }

  /* ---------- 四语切换 ---------- */
  function setLang(code) {
    lang = LMAP[code] || "zh";
    const dict = S.i18n[lang];
    $$("[data-i18n]").forEach((el) => { const v = dict[el.dataset.i18n]; if (v != null) el.innerHTML = v; });
    document.title = dict["meta.title"] || document.title;
    root.lang = code; root.classList.toggle("is-latin", lang === "en");
    $$("[data-lang]").forEach((b) => b.classList.toggle("is-on", b.dataset.lang === code));
    try { localStorage.setItem("v5-lang", code); } catch {}
    renderers.forEach((fn) => fn());
  }

  /* ---------- 发布数据：统一从 data/omni-release.json 读取，兼容中性站 config.json 补充字段 ---------- */
  let REL = null;
  // 视频外链解耦：所有 .mp4 地址都经发布数据里的 media.map / media.base 解析。
  // 默认指向本地 media/…（离线审看）；上线时只改 JSON 即可整体切到 R2 零流直链或 GitHub Release media 直链，不动代码。
  // 优先读取 check-site.mjs --sync 生成的 __OC_CONFIG_FALLBACK__，兼容 file:// 离线打开与后续发版自动更新
  const getFallbackRelease = () => window.__OC_CONFIG_FALLBACK__ || window.OMNI_RELEASE || S.releaseFallback;
  let MEDIA = getFallbackRelease()?.media || {};
  const MU = (src) => {
    if (!src || !/\.mp4(\?|$)/i.test(src)) return src;
    if (MEDIA.map && MEDIA.map[src]) return MEDIA.map[src];
    if (MEDIA.base && !/^(https?:)?\/\//.test(src) && !src.startsWith("/")) return MEDIA.base.replace(/\/$/, "") + "/" + src.replace(/^media\//, "");
    return src;
  };
  function normalize(j) {
    const std = Boolean(j.files); // omni-release/1 标准结构；否则为中性站 config.json
    const film = (p) => ({
      id: p.id || "promo",
      src: (std ? p.src : p.url) || "", src720: (std ? p.src_720p : p.url_720p) || "", srcEn: (std ? p.src_en : p.url_en) || "", srcEn720: (std ? p.src_en_720p : p.url_en_720p) || "",
      poster: p.poster || "", posterEn: p.poster_en || p.poster || "",
      title: p.title || "", titleEn: p.title_en || p.title || "",
      desc: p.desc || "", descEn: p.desc_en || p.desc || "",
      dur: p.duration || "", durEn: p.duration_en || p.duration || "",
      note: p.interview_note || "", noteEn: p.interview_note_en || "",
      titleTw: p.title_tw || "", titleJa: p.title_ja || "", descTw: p.desc_tw || "", descJa: p.desc_ja || "", durJa: p.duration_ja || "",
    });
    
    const vids = j.videos || [], t = vids.find((v) => v.id === "tutorial") || {};
    // 片单：所有 id 以 promo 开头的条目按顺序进入剧场；视频地址只来自发布数据，上线时改 JSON 即可切到 R2 / Release 直链
    const films = vids.filter((v) => /^promo/.test(v.id || "")).map(film);
    const base = { films, promo: films[0] || film({}), tutorial: { src: std ? t.src : t.url, poster: t.poster, title: t.title, dur: t.duration }, pan: j.pan || {} };
    if (std) {
      const f = j.files, map = (k, id) => f[k] && { id, os: f[k].os, arch: f[k].arch, label: f[k].label, note: f[k].note, size: f[k].size, sha: f[k].sha256, url: f[k].url, mirror: f[k].mirror, name: f[k].name };
      return { ...base, version: j.version, date: j.date, license: j.license_note, qq: j.qq_group,
        files: [map("setup", "win-setup"), map("portable", "win-portable"), map("mac_arm64", "mac-arm"), map("mac_x64", "mac-intel")].filter(Boolean), page: j.release_page, feedback: j.feedback };
    }
    const r = j.release || {}, a = r.assets || {};
    const map = (k, id) => a[k] && { id, os: a[k].os === "windows" ? "win" : a[k].os, arch: a[k].arch, label: a[k].label, note: a[k].note, size: a[k].size, sha: a[k].sha256, url: a[k].url, mirror: a[k].mirror, name: a[k].file };
    return { ...base, version: r.version, date: r.date, license: j.community?.license_contact ? U("licenseNeu", { c: j.community.license_contact }) : "", qq: j.community?.qq_group,
      files: [map("win_setup", "win-setup"), map("win_portable", "win-portable"), map("mac_arm64", "mac-arm"), map("mac_x64", "mac-intel")].filter(Boolean), page: r.release_page, feedback: j.product?.issues };
  }
  function renderPartner(raw) {
    // 合作站点贴牌支持：当 config.json 中 partner.enabled 为 true 时展示顶部合作横条，默认 false 保持完全隐藏
    const bar = $("#partner-bar");
    if (!bar) return;
    const pa = raw && raw.partner;
    if (!pa || !pa.enabled || !pa.name) {
      bar.hidden = true;
      bar.innerHTML = "";
      return;
    }
    const regUrl = pa.register_url || pa.url || "";
    const homeUrl = pa.url || regUrl;
    const logoHtml = pa.logo ? `<img src="${esc(pa.logo)}" alt="">` : "";
    const links = [];
    if (homeUrl) links.push(`<a href="${esc(homeUrl)}" target="_blank" rel="noopener">${esc(pa.name)}</a>`);
    if (regUrl) links.push(`<a href="${esc(regUrl)}" target="_blank" rel="noopener">注册账号 ↗</a>`);
    if (pa.token_page_url) links.push(`<a href="${esc(pa.token_page_url)}" target="_blank" rel="noopener">获取 API Key ↗</a>`);
    if (pa.contact) links.push(`<span>${esc(pa.contact)}</span>`);
    bar.innerHTML = `<div class="pbar__in"><span class="pbar__brand">${logoHtml}<b>${esc(pa.name)}</b></span>`
      + (pa.notice ? `<span class="pbar__notice">${esc(pa.notice)}</span>` : "")
      + `<span class="pbar__acts">${links.join(" · ")}</span></div>`;
    bar.hidden = false;
  }
  function applyReleaseDom() {
    if (!REL) return;
    // 统一更新全站所有带 data-rel 标记的版本号、日期、安装包大小与授权说明（含四语切换后重刷）
    $$('[data-rel="version"]').forEach((e) => (e.textContent = "v" + REL.version));
    $$('[data-rel="ver-num"]').forEach((e) => (e.textContent = REL.version));
    $$('[data-rel="date"]').forEach((e) => (e.textContent = REL.date));
    $$('[data-rel="license"]').forEach((e) => (e.textContent = REL.license || ""));
    const setup = REL.files.find((f) => f.id === "win-setup");
    $$('[data-rel="setup-size"]').forEach((e) => (e.textContent = setup?.size || ""));
    if (REL.qq) $("#qqNum").textContent = REL.qq;
    $$("[data-cfg-href]").forEach((a) => REL.page && (a.href = REL.page));
  }
  let RAW = null;
  async function loadRelease() {
    // file:// 离线双击预览模式下浏览器禁止 fetch 本地 JSON，直接使用同步生成的 fallback 对象避免触发 CORS 控制台报错
    if (location.protocol === "file:") {
      RAW = getFallbackRelease();
    } else {
      try { const r = await fetch(S.releaseUrl, { cache: "no-cache" }); if (!r.ok) throw 0; RAW = await r.json(); }
      catch { RAW = getFallbackRelease(); }
    }
    const mediaBefore = JSON.stringify(MEDIA); MEDIA = RAW.media || {};
    if (JSON.stringify(MEDIA) !== mediaBefore) { fillScene(curScene); dstage.dataset.kind = ""; renderDomain(); } // 线上 JSON 改了视频地址：已渲染的演示位立即跟着换
    REL = normalize(RAW);
    applyReleaseDom(); renderPartner(RAW);
    renderDownloads(); renderPromo();
  }
  renderers.push(() => { if (RAW) REL = normalize(RAW); });
  renderers.push(applyReleaseDom);

  /* ---------- 系统识别 ---------- */
  const isMac = /Mac|iPhone|iPad/.test(navigator.platform || navigator.userAgent);

  /* ================= ACT 01 · 首屏 ================= */
  const muse = $("#muse"), bubble = $("#bubble"), lens = $(".lens"), holo = $("#holo");
  let gi = 0, bubbleTimer;
  function greet(i) {
    if (!bubble || !S.greet.length) return;
    const [img, text] = S.greet[i % S.greet.length];
    $("img", bubble).src = "assets/img/" + img; $("p", bubble).textContent = T(text);
    bubble.classList.add("is-on"); clearTimeout(bubbleTimer);
    if (!SHOT) bubbleTimer = setTimeout(() => bubble.classList.remove("is-on"), 3400);
  }
  muse?.addEventListener("click", () => greet(++gi));
  const hero = $("#act01");
  hero.addEventListener("pointermove", (e) => {
    if (lite() || e.pointerType !== "mouse") return;
    const r = hero.getBoundingClientRect(), x = (e.clientX - r.left) / r.width - .5, y = (e.clientY - r.top) / r.height - .5;
    if (muse) muse.style.transform = `translate3d(${x * -14}px, ${y * -8}px, 0)`;
    if (lens) lens.style.transform = `translate3d(${x * 22}px, ${y * 14}px, 0)`;
    if (holo) holo.style.transform = `translate3d(${x * 20}px, ${y * 12}px, 0)`;
  });
  const NS = "http://www.w3.org/2000/svg";
  const ticks = $(".lens__ticks");
  if (ticks) for (let i = 0; i < 120; i++) {
    const a = (i / 120) * Math.PI * 2, long = i % 10 === 0, l = document.createElementNS(NS, "line");
    l.setAttribute("x1", 300 + Math.cos(a) * 282); l.setAttribute("y1", 300 + Math.sin(a) * 282);
    l.setAttribute("x2", 300 + Math.cos(a) * (long ? 266 : 275)); l.setAttribute("y2", 300 + Math.sin(a) * (long ? 266 : 275));
    if (!long) l.setAttribute("opacity", ".45"); ticks.appendChild(l);
  }
  const hn = $("#holoNodes");
  if (hn) S.engines.slice(0, 12).forEach((n, i, arr) => {
    // 内核节点沿左半弧排布（右半被指挥台遮住）
    const a = Math.PI * (0.58 + (i / (arr.length - 1)) * 0.84), r = i % 2 ? 190 : 236, x = 300 + Math.cos(a) * r, y = 300 + Math.sin(a) * r;
    const g = document.createElementNS(NS, "g"); g.setAttribute("class", "holo__node"); g.style.animationDelay = -i * .7 + "s";
    const w = n.length * 7.6 + 18;
    g.innerHTML = `<line x1="300" y1="300" x2="${x}" y2="${y}" stroke="var(--holo-line)"/><rect x="${x - w / 2}" y="${y - 12}" width="${w}" height="24" rx="12"/><text x="${x}" y="${y + 4}" text-anchor="middle">${n}</text>`;
    hn.appendChild(g);
  });

  /* ---------- ★ 一句话系统指挥台 ---------- */
  const chips = $$(".chips button"), sayText = $("#sayText"), planList = $("#planList"), planState = $("#planState");
  const handoff = $("#handoff"), result = $("#result");
  let runId = 0, userPicked = false, curScene = "manju", sceneDone = false;
  const avatar = { manju: "face-gentle-120.webp", rig: "face-smirk-120.webp", game: "face-laughing-120.webp", song: "face-wink-120.webp", team: "face-laughing-120.webp" };
  function sceneMedia(sc) {
    const m = sc.media;
    if (m.kind === "img") return `<img src="${m.src}" alt="">${m.eq ? `<span class="eq">${"<i></i>".repeat(14)}</span>` : ""}`;
    if (m.kind === "rig") return `<video src="${MU(m.src)}" poster="${m.poster}" autoplay loop muted playsinline></video><span class="hud"><span class="hud__scan"></span><span class="hud__tag">RIG · AUTO-SKIN · <i>59K TRIS</i></span></span>`;
    if (m.kind === "game") return `<canvas data-minigame></canvas>`;
    return `<div class="team-mini">${[["#E13B2F", "策划|Planner|企画"], ["#D8B376", "文案|Copy|コピー"], ["#4C6BFF", "剪辑|Editor|編集"]].map(([c, n]) => { const [zh, en, ja] = n.split("|"); return `<span><i style="background:${c}"></i>${T({ zh, tw: zh, en, ja })}</span>`; }).join("")}</div>`;
  }
  function paintPlan(sc, st) { planList.innerHTML = sc.plan.map((t, i) => `<li class="${st[i] || ""}"><i></i><span>${T(t)}</span><small>${T(sc.tags[i])}</small></li>`).join(""); }
  function fillScene(key) {
    const sc = S.scenes[key];
    $("#handoffName").textContent = T(sc.who); $("#handoffNote").textContent = T(sc.note);
    $("#handoffAv").innerHTML = S.brand === "ll" ? `<img src="assets/img/${avatar[key]}" alt="">` : (key === "team" ? "AI" : T(sc.who).slice(0, 1));
    $("#resultMedia").innerHTML = sceneMedia(sc); $("#resultTitle").textContent = T(sc.title); $("#resultMeta").textContent = T(sc.meta);
    const cv = $("[data-minigame]"); if (cv) miniGame(cv);
  }
  async function play(key, instant = false) {
    const id = ++runId, sc = S.scenes[key], alive = () => id === runId; curScene = key; sceneDone = false;
    chips.forEach((c) => c.classList.toggle("is-on", c.dataset.sc === key));
    fillScene(key);
    if (instant) { sayText.textContent = T(sc.say); paintPlan(sc, sc.plan.map(() => "done")); planState.textContent = U("planDone"); handoff.classList.add("is-on"); result.classList.add("is-on"); sceneDone = true; return; }
    handoff.classList.remove("is-on"); result.classList.remove("is-on"); paintPlan(sc, []); planState.textContent = U("planListen"); sayText.textContent = "";
    for (const ch of T(sc.say)) { if (!alive()) return; sayText.textContent += ch; await sleep(24); }
    await sleep(240); if (!alive()) return;
    const st = sc.plan.map(() => ""); planState.textContent = U("planRun");
    for (let i = 0; i < st.length; i++) { st[i] = "run"; paintPlan(sc, st); if (i === 0) handoff.classList.add("is-on"); await sleep(520); if (!alive()) return; st[i] = "done"; paintPlan(sc, st); }
    planState.textContent = U("planDone"); result.classList.add("is-on"); sceneDone = true;
    await sleep(3800); if (!alive() || userPicked) return;
    const keys = Object.keys(S.scenes); play(keys[(keys.indexOf(key) + 1) % keys.length]);
  }
  chips.forEach((c) => c.addEventListener("click", () => { userPicked = true; play(c.dataset.sc); }));
  renderers.push(() => { if (sceneDone) play(curScene, true); });
  // 成品卡里的迷你游戏动画（纯展示）
  function miniGame(cv) {
    const ctx = cv.getContext("2d"), W = 300, H = 170; cv.width = W; cv.height = H; let t = 0;
    const pt = getComputedStyle(root).getPropertyValue("--pt").trim(), ac = getComputedStyle(root).getPropertyValue("--accent").trim();
    (function f() { if (!cv.isConnected) return; t += 1; ctx.fillStyle = "#06070A"; ctx.fillRect(0, 0, W, H);
      ctx.strokeStyle = "rgba(255,255,255,.08)"; for (let x = 0; x < W; x += 30) { ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, H); ctx.stroke(); }
      ctx.fillStyle = pt; for (let i = 0; i < 4; i++) { const y = (t * 2 + i * 60) % (H + 40) - 20; ctx.fillRect(30 + ((i * 73) % 230), y, 26, 12); }
      const x = W / 2 + Math.sin(t / 20) * 70; ctx.fillStyle = ac; ctx.beginPath(); ctx.moveTo(x, H - 34); ctx.lineTo(x + 14, H - 12); ctx.lineTo(x - 14, H - 12); ctx.fill();
      ctx.fillStyle = "#ECEAE4"; ctx.font = "600 12px Consolas"; ctx.fillText("SCORE " + String(870 + Math.floor(t / 5)).padStart(5, "0"), 10, 18);
      if (!lite()) requestAnimationFrame(f); })();
  }

  /* ================= ACT 02 · 剧场（v7.1 中英切换 + 1080p/720p 自适应 + 点击才加载 + 中性站占位） ================= */
  const screen = $("#screen"), pv = $("#promoVideo"), promoCap = $("#promoCap"), promoCtrls = $("#promoCtrls"), promoLangSeg = $("#promoLangSeg"), promoQualSeg = $("#promoQualSeg");
  const promoPlayBtn = $("#promoPlay"), promoUpcoming = $("#promoUpcoming"), promoNote = $("#promoNote");
  const isSlowNet = () => {
    const c = navigator.connection || navigator.mozConnection || navigator.webkitConnection;
    return Boolean(c && (c.saveData || /2g|3g/i.test(c.effectiveType || "")));
  };
  let promoLang = "zh"; // 默认中文音轨与画面
  let promoQualUserSet = false;
  let promoQual = lite() || isSlowNet() ? "720p" : "1080p";
  let promoStarted = false;
  let promoIdx = 0;
  const filmTabs = $("#filmTabs");
  function pickFilm(i, autoplay = false) {
    if (!REL || !REL.films[i]) return;
    if (i !== promoIdx) { // 换片：停掉当前流，回到海报帧，绝不后台预下载
      promoIdx = i; promoStarted = false; pv.pause(); pv.removeAttribute("src"); pv.load(); screen.classList.remove("is-playing");
      if (!REL.films[i].srcEn) promoLang = "zh";
    }
    renderPromo();
    if (autoplay) promoPlayBtn?.click();
  }
  // 影片的标题 / 简介 / 时长按站点当前语言取（全部来自发布 JSON，换片或加片不用改页面）
  const fl = (f, k) => (lang === "en" ? f[k + "En"] : lang === "ja" ? f[k + "Ja"] : lang === "tw" ? f[k + "Tw"] : "") || f[k] || "";
  filmTabs?.addEventListener("click", (e) => { const b = e.target.closest("[data-film]"); if (b) pickFilm(+b.dataset.film); });

  function syncAutoPromoQual() {
    if (promoQualUserSet || promoStarted) return;
    promoQual = lite() || isSlowNet() ? "720p" : "1080p";
    renderPromo();
  }

  function resolvePromoSrc(p) {
    if (!p || !p.src) return "";
    const useEn = promoLang === "en" && Boolean(p.srcEn);
    if (useEn) return promoQual === "720p" && p.srcEn720 ? p.srcEn720 : p.srcEn;
    return promoQual === "720p" && p.src720 ? p.src720 : p.src;
  }

  function renderPromo() {
    if (!REL) return;
    const p = REL.films[promoIdx] || REL.promo || {};
    if (filmTabs) {
      filmTabs.hidden = REL.films.length < 2;
      filmTabs.innerHTML = REL.films.map((f, i) => `<button type="button" role="tab" data-film="${i}" aria-selected="${i === promoIdx}" class="${i === promoIdx ? "is-on" : ""}"><i>${String(i + 1).padStart(2, "0")}</i><span><b>${esc(fl(f, "title"))}</b><small>${esc(fl(f, "dur"))}</small></span></button>`).join("");
    }
    screen.dataset.film = p.id || "";
    const slotT = $("#slotT");
    if (slotT) { // 右侧说明卡跟着当前影片走：第 1 部用站内文案，其余影片直接读发布 JSON
      const dict = S.i18n[lang], no = String(promoIdx + 1).padStart(2, "0");
      $("#slotK").innerHTML = promoIdx === 0 ? dict["a2.slot.k"] : `FLAGSHIP FILM · ${no}`;
      slotT.innerHTML = promoIdx === 0 ? dict["a2.slot.t"] : `${esc(fl(p, "title"))} · ${esc(fl(p, "dur"))}`;
      $("#slotD").innerHTML = promoIdx === 0 ? dict["a2.slot.d"] : esc(fl(p, "desc"));
    }
    const w79 = $("#watch79"); if (w79) w79.hidden = REL.films.length < 2;
    const hasVideo = Boolean(p.src && p.src.trim());
    const useEn = promoLang === "en" && Boolean(p.srcEn || p.noteEn);
    const poster = S.promoPoster || (useEn ? (p.posterEn || p.poster) : p.poster) || "";
    if (poster) screen.style.backgroundImage = `url("${poster.replace(/^\//, "")}")`;

    if (!hasVideo) {
      // 尚未配置 mp4 源（如中性站当前状态）：展示高定海报 +「宣传片即将上线」占位，放入 mp4 改一行配置即自动解锁
      screen.classList.add("is-upcoming");
      screen.classList.remove("is-playing");
      if (promoPlayBtn) promoPlayBtn.hidden = true;
      if (promoCap) promoCap.hidden = true;
      if (promoCtrls) promoCtrls.hidden = true;
      if (promoUpcoming) promoUpcoming.hidden = false;
      if (promoNote) promoNote.hidden = true;
      screen.dataset.src = "";
      return;
    }

    screen.classList.remove("is-upcoming");
    if (promoUpcoming) promoUpcoming.hidden = true;
    if (promoPlayBtn) promoPlayBtn.hidden = false;
    if (promoCap) promoCap.hidden = false;

    const hasEn = Boolean(p.srcEn);
    const has720 = Boolean(p.src720 || p.srcEn720);
    if (promoCtrls) promoCtrls.hidden = !(hasEn || has720);
    if (promoLangSeg) {
      promoLangSeg.hidden = !hasEn;
      $$("[data-plang]", promoLangSeg).forEach((b) => b.classList.toggle("is-on", b.dataset.plang === promoLang));
    }
    if (promoQualSeg) {
      promoQualSeg.hidden = !has720;
      $$("[data-pqual]", promoQualSeg).forEach((b) => b.classList.toggle("is-on", b.dataset.pqual === promoQual));
    }

    const title = useEn ? (p.titleEn || p.title) : p.title;
    const dur = useEn ? (p.durEn || p.dur) : p.dur;
    const desc = useEn ? (p.descEn || p.desc) : p.desc;
    $("#promoTitle").textContent = title || "";
    const durEl = $("#promoDur");
    if (durEl) {
      durEl.textContent = dur || "";
      durEl.hidden = !dur;
    }
    $("#promoMeta").textContent = desc || "";
    if (promoPlayBtn && title) promoPlayBtn.setAttribute("aria-label", title);

    // 播放器下方访谈演绎说明：随剧场「中文 / EN」切换精确显示对应语句
    if (promoNote) {
      const noteText = promoLang === "en" ? p.noteEn : p.note;
      promoNote.textContent = noteText;
      promoNote.hidden = !noteText;
    }

    const nextSrc = MU(resolvePromoSrc(p));
    screen.dataset.src = nextSrc;

    // 关键守则：用户未点击播放前绝不给 video.src 赋值，杜绝页面加载时后台偷跑下载几十 MB 视频
    if (promoStarted && nextSrc && pv.getAttribute("src") !== nextSrc) {
      const prevTime = pv.currentTime || 0;
      const wasPaused = pv.paused;
      pv.src = nextSrc;
      // video 是 preload="none"：换源后必须主动 play() 才会开始取流，进度在拿到元数据后恢复
      pv.addEventListener("loadedmetadata", () => { if (prevTime > 0 && prevTime < pv.duration) pv.currentTime = prevTime; }, { once: true });
      if (!wasPaused) pv.play().catch(() => {});
    }
  }

  promoPlayBtn?.addEventListener("click", () => {
    const src = screen.dataset.src;
    if (!src) return;
    promoStarted = true;
    pv.src = src;
    screen.classList.add("is-playing");
    pv.play().catch(() => {});
  });
  promoLangSeg?.addEventListener("click", (e) => {
    const b = e.target.closest("[data-plang]");
    if (!b || b.dataset.plang === promoLang) return;
    promoLang = b.dataset.plang;
    renderPromo();
  });
  promoQualSeg?.addEventListener("click", (e) => {
    const b = e.target.closest("[data-pqual]");
    if (!b || b.dataset.pqual === promoQual) return;
    promoQualUserSet = true;
    promoQual = b.dataset.pqual;
    renderPromo();
  });
  renderers.push(renderPromo);
  $("#openChart").addEventListener("click", () => openModal(`<img src="media/one-chart.webp" alt="" loading="lazy">`, "", "is-chart"));

  /* ================= ACT 03 · 插槽实验台 ================= */
  let view = "easy", slot = "zhipu";
  const slotsEl = $("#slots"), lab = $("#lab"), wires = $("#wires");
  function renderSlots() {
    slotsEl.innerHTML = S.slots.map((s) => `<button type="button" class="slot${s.id === slot ? " is-on" : ""}" role="radio" aria-checked="${s.id === slot}" data-id="${s.id}">
      <span class="slot__ico">${s.ico}</span><span><b>${T(s.name)}${s.tag ? ` <small>· ${T(s.tag)}</small>` : ""}</b><small${s.free ? ' class="slot__free"' : ""}>${T(s[view])}</small></span><span class="slot__pin"></span></button>`).join("");
    $("#shops").innerHTML = S.shops.map((s) => `<li><i>${s.no}</i><b>${T(s.n)}</b><small>${T(s.s)}</small></li>`).join("");
  }
  function applySlot(animate = true) {
    const s = S.slots.find((x) => x.id === slot);
    $$(".slot", slotsEl).forEach((b) => { const on = b.dataset.id === slot; b.classList.toggle("is-on", on); b.setAttribute("aria-checked", on); });
    $("#reactorSlot").textContent = T(s.name); $("#roCost").textContent = T(s.cost); $("#roTime").textContent = T(s.time); $("#roWho").textContent = T(s.who);
    $("#coreNote").textContent = T(view === "geek" ? s.gnote : s.note); $("#coreLead").innerHTML = T(S.lead[view]);
    const re = $("#reactor"); re.classList.remove("is-pulse"); void re.offsetWidth; re.classList.add("is-pulse");
    const shops = $$("#shops li"); shops.forEach((li) => li.classList.remove("is-lit"));
    shops.forEach((li, i) => (animate ? setTimeout(() => li.classList.add("is-lit"), 180 + i * 70) : li.classList.add("is-lit")));
    drawWires();
  }
  function drawWires() {
    if (getComputedStyle(wires).display === "none") return;
    const L = lab.getBoundingClientRect(), core = $("#reactor").getBoundingClientRect();
    const cx = core.left - L.left, cy = core.top - L.top + core.height / 2, cr = core.right - L.left;
    const path = (x1, y1, x2, y2) => { const m = (x2 - x1) * .55; return `M${x1},${y1} C${x1 + m},${y1} ${x2 - m},${y2} ${x2},${y2}`; };
    let svg = "";
    $$(".slot", slotsEl).forEach((b) => { const r = b.getBoundingClientRect(), on = b.dataset.id === slot, d = path(r.right - L.left, r.top - L.top + r.height / 2, cx + 26, cy);
      svg += `<path class="wire${on ? " is-on" : ""}" d="${d}"/>` + (on ? `<path class="flow" d="${d}"/>` : ""); });
    $$("#shops li").forEach((li, i) => { const r = li.getBoundingClientRect(), d = path(cr - 26, cy, r.left - L.left, r.top - L.top + r.height / 2);
      svg += `<path class="wire-out" d="${d}"/><path class="flow flow--pt" style="animation-delay:${-i * .3}s" d="${d}"/>`; });
    wires.setAttribute("viewBox", `0 0 ${L.width} ${L.height}`); wires.innerHTML = svg;
  }
  slotsEl.addEventListener("click", (e) => { const b = e.target.closest(".slot"); if (b) { slot = b.dataset.id; applySlot(); } });
  $$(".view button").forEach((b) => b.addEventListener("click", () => {
    view = b.dataset.view; $$(".view button").forEach((x) => x.classList.toggle("is-on", x === b)); $(".view").classList.toggle("is-geek", view === "geek");
    renderSlots(); applySlot(false);
  }));
  new ResizeObserver(() => drawWires()).observe(lab);

  /* ================= ACT 04 · 工坊剧场 ================= */
  let dom = "img", dual = "make", stage3d = null, audioCtx = null;
  const dstage = $("#dstage");
  function renderTabs() { $("#dtabs").innerHTML = S.domains.map((d, i) => `<button type="button" role="tab" data-d="${d.id}" class="${d.id === dom ? "is-on" : ""}"><i>0${i + 1}</i>${T(d.tab)}</button>`).join(""); }
  $("#dtabs").addEventListener("click", (e) => { const b = e.target.closest("[data-d]"); if (b && b.dataset.d !== dom) { dom = b.dataset.d; renderTabs(); renderDomain(); } });
  function renderDual() {
    const d = S.domains.find((x) => x.id === dom), pane = $("#dualPane");
    $(".dual__seg").classList.toggle("is-conf", dual === "conf");
    $$(".dual__seg button").forEach((b) => b.classList.toggle("is-on", b.dataset.dual === dual));
    pane.innerHTML = dual === "conf"
      ? `<p><span>${T(d.conf[0])}</span><b>${T(d.conf[1])}</b></p><p><span class="dual__sync">AGENT SYNC</span><b>${lang === "en" ? "Same source as the agent" : lang === "ja" ? "エージェントと同期" : lang === "tw" ? "與 Agent 同源同步" : "与 Agent 同源同步"}</b></p>`
      : d.list.slice(0, 2).map((x) => `<p><span>${T(x)}</span></p>`).join("");
  }
  $$(".dual__seg button").forEach((b) => b.addEventListener("click", () => { dual = b.dataset.dual; renderDual(); }));
  let draftRun = 0;
  $("#runAI").addEventListener("click", async () => {
    const id = ++draftRun, d = S.domains.find((x) => x.id === dom), el = $("#draftText"), text = T(d.draft);
    el.textContent = ""; for (const ch of text) { if (id !== draftRun) return; el.textContent += ch; await sleep(14); }
    toast(U("draft"));
  });
  function renderDomain() {
    const d = S.domains.find((x) => x.id === dom);
    $("#dWho").textContent = T(d.who); $("#dTitle").textContent = T(d.title); $("#dDesc").textContent = T(d.desc);
    $("#dList").innerHTML = d.list.map((x) => `<li>${T(x)}</li>`).join("");
    $("#draftText").textContent = S.i18n[lang]["a4.ph"] || "";
    renderDual();
    if (dstage.dataset.kind === d.id && dstage.childElementCount) { relabelStage(d); return; }
    stopStage(); dstage.dataset.kind = d.id;
    const st = d.stage;
    if (st.kind === "mosaic") dstage.innerHTML = `<div class="mosaic">${st.items.map((s) => `<figure><img src="${s}" alt=""></figure>`).join("")}</div>`;
    if (st.kind === "tiles") dstage.innerHTML = `<div class="tiles">${st.items.map(([k, n]) => `<figure><img src="media/works/${k}.webp" alt=""><figcaption><i>¥0</i>${T(n)}</figcaption></figure>`).join("")}</div>`;
    if (st.kind === "videos") mountVideos(st);
    if (st.kind === "music") mountMusic(st);
    if (st.kind === "3d") mount3D(st);
    if (st.kind === "game") mountGame();
  }
  function relabelStage(d) { // 切语言时只改标签，不打断播放
    const st = d.stage;
    if (st.kind === "tiles") $$("figcaption", dstage).forEach((f, i) => (f.innerHTML = `<i>¥0</i>${T(st.items[i][1])}`));
    if (st.kind === "videos") $$(".vstage__tabs button", dstage).forEach((b, i) => (b.textContent = T(st.items[i].label)));
    if (st.kind === "3d") { const go = $(".s3d__go span", dstage); if (go) go.textContent = U("start3d"); render3DBar(st); }
    if (st.kind === "music") renderTrackMeta();
    if (st.kind === "game") gameApi?.label();
  }
  function stopStage() { $$("video,audio", dstage).forEach((m) => m.pause()); stage3d?.destroy(); stage3d = null; gameApi?.stop(); gameApi = null; musicApi?.stop(); musicApi = null; dstage.innerHTML = ""; }
  function mountVideos(st) {
    dstage.innerHTML = `<div class="vstage"><div class="vstage__main"><video muted loop playsinline autoplay preload="metadata"></video></div><div class="vstage__tabs">${st.items.map((v, i) => `<button type="button" data-i="${i}">${T(v.label)}</button>`).join("")}</div></div>`;
    const v = $("video", dstage);
    const pick = (i) => { const it = st.items[i]; v.poster = it.poster; v.src = MU(it.src); v.play().catch(() => {}); $$(".vstage__tabs button", dstage).forEach((b, j) => b.classList.toggle("is-on", i === j)); };
    $(".vstage__tabs", dstage).addEventListener("click", (e) => { const b = e.target.closest("button"); if (b) pick(+b.dataset.i); });
    v.addEventListener("click", () => { v.muted = !v.muted; });
    pick(0);
  }
  // —— 音乐：真实音轨 + WebAudio 频谱 + 同步歌词 ——
  let musicApi = null, curTrack = 0;
  function renderTrackMeta() {
    if (!musicApi) return; const k = musicApi.keys[curTrack], m = S.music[k];
    $(".mplayer__meta b", dstage).textContent = T(m.title); $(".mplayer__meta small", dstage).textContent = T(m.sub);
    $$(".mplayer__list button", dstage).forEach((b, i) => (b.textContent = T(S.music[musicApi.keys[i]].title).replace(/^.*?《|》.*$/g, "")));
  }
  function mountMusic(st) {
    const keys = st.tracks;
    dstage.innerHTML = `<div class="mplayer"><div class="mplayer__list">${keys.map((k, i) => `<button type="button" data-i="${i}"></button>`).join("")}</div>
      <div class="mplayer__mid"><div class="mplayer__spec"><canvas></canvas></div><div class="mplayer__lyrics"><ol></ol></div></div>
      <div class="mplayer__bar"><button type="button" class="mplayer__btn" aria-label="Play"><svg viewBox="0 0 24 24"><path d="M8 5.5v13l10.5-6.5z" fill="currentColor"/></svg></button>
      <div class="mplayer__meta"><b></b><small></small><div class="mplayer__prog"><i></i></div></div></div><audio preload="none" crossorigin="anonymous"></audio></div>`;
    const au = $("audio", dstage), cv = $("canvas", dstage), ctx = cv.getContext("2d"), ol = $(".mplayer__lyrics ol", dstage), btn = $(".mplayer__btn", dstage), bar = $(".mplayer__prog i", dstage);
    let analyser = null, raf = 0, data = null;
    const PLAY = '<path d="M8 5.5v13l10.5-6.5z" fill="currentColor"/>', PAUSE = '<path d="M7 5h3.5v14H7zM13.5 5H17v14h-3.5z" fill="currentColor"/>';
    function setTrack(i, autoplay) {
      curTrack = i; const k = keys[i]; au.src = `media/${k}.mp3`;
      ol.innerHTML = S.music[k].lyrics.map(([t, l]) => `<li data-t="${t}">${esc(l)}</li>`).join(""); ol.style.transform = "none";
      $$(".mplayer__list button", dstage).forEach((b, j) => b.classList.toggle("is-on", i === j)); renderTrackMeta();
      if (autoplay) start();
    }
    function start() {
      try {
        if (!audioCtx) audioCtx = new (window.AudioContext || window.webkitAudioContext)();
        if (!au._src) { au._src = audioCtx.createMediaElementSource(au); analyser = audioCtx.createAnalyser(); analyser.fftSize = 256; au._src.connect(analyser); analyser.connect(audioCtx.destination); data = new Uint8Array(analyser.frequencyBinCount); }
        audioCtx.resume();
      } catch {}
      au.play().catch(() => {});
    }
    function draw() {
      const w = cv.clientWidth, h = cv.clientHeight, d = Math.min(devicePixelRatio || 1, 2);
      if (cv.width !== w * d) { cv.width = w * d; cv.height = h * d; ctx.setTransform(d, 0, 0, d, 0, 0); }
      ctx.clearRect(0, 0, w, h);
      const n = 48, bw = w / n, ac = getComputedStyle(root).getPropertyValue("--accent").trim(), pt = getComputedStyle(root).getPropertyValue("--pt").trim();
      if (analyser && !au.paused) analyser.getByteFrequencyData(data);
      for (let i = 0; i < n; i++) {
        const v = analyser && !au.paused ? data[Math.floor(i * data.length / n * .8)] / 255 : (.12 + .1 * Math.sin(i * .5 + performance.now() / 600));
        const bh = Math.max(3, v * h * .9), g = ctx.createLinearGradient(0, h, 0, h - bh); g.addColorStop(0, pt); g.addColorStop(1, ac);
        ctx.fillStyle = g; ctx.fillRect(i * bw + 1, h - bh, bw - 3, bh);
      }
      // 同步歌词
      const t = au.currentTime, lis = $$("li", ol); let on = -1; lis.forEach((li, i) => { if (t >= +li.dataset.t) on = i; });
      lis.forEach((li, i) => li.classList.toggle("on", i === on));
      if (on >= 0) ol.style.transform = `translateY(${-lis[on].offsetTop + 120}px)`;
      bar.style.width = (au.duration ? (t / au.duration) * 100 : 0) + "%";
      raf = requestAnimationFrame(draw);
    }
    au.addEventListener("play", () => ($("svg", btn).innerHTML = PAUSE));
    au.addEventListener("pause", () => ($("svg", btn).innerHTML = PLAY));
    au.addEventListener("ended", () => setTrack((curTrack + 1) % keys.length, true));
    btn.addEventListener("click", () => (au.paused ? start() : au.pause()));
    $(".mplayer__prog", dstage).addEventListener("click", (e) => { if (au.duration) au.currentTime = (e.offsetX / e.currentTarget.clientWidth) * au.duration; });
    $(".mplayer__list", dstage).addEventListener("click", (e) => { const b = e.target.closest("button"); if (b) setTrack(+b.dataset.i, true); });
    musicApi = { keys, stop() { cancelAnimationFrame(raf); au.pause(); } };
    setTrack(curTrack, false); draw();
    musicApi.audio = au;
  }
  // —— 3D：默认播放真实绑骨视频，点击后懒加载 WebGL 舞台 ——
  let cur3d = 0, curPose = 0;
  function render3DBar(st) {
    const bar = $(".s3d__bar", dstage); if (!bar) return;
    bar.innerHTML = st.models.map((m, i) => `<button type="button" data-i="${i}" class="${stage3d && i === cur3d ? "is-on" : ""}"><img src="${m.thumb}" alt=""><span>${T(m.name)} <small>${T(m.meta)}</small></span></button>`).join("");
    const poses = $(".s3d__poses", dstage);
    if (poses) poses.innerHTML = stage3d && st.models[cur3d].rigged ? `<span>${U("pose")}</span>` + S.ui.poses.map((p, i) => `<button type="button" data-p="${i}" class="${i === curPose ? "is-on" : ""}">${T(p)}</button>`).join("") : "";
    const msg = $(".s3d__msg", dstage); if (msg && stage3d) msg.textContent = U("drag");
  }
  function mount3D(st) {
    dstage.innerHTML = `<div class="s3d"><video src="${MU(st.video)}" poster="${st.poster}" autoplay loop muted playsinline></video><span class="hud hud--lg"><span class="hud__scan"></span><span class="hud__tag">RIG · AUTO-SKIN · <i>59K TRIS</i></span></span>
      <button type="button" class="s3d__go"><svg viewBox="0 0 24 24"><path d="M12 2 3 7v10l9 5 9-5V7zm0 2.3 6.6 3.7L12 11.7 5.4 8zM5 9.7l6 3.4v6.6l-6-3.4zm8 10V13l6-3.4v6.7z" fill="currentColor"/></svg><span>${U("start3d")}</span></button>
      <div class="s3d__poses"></div><div class="s3d__bar"></div></div>`;
    const box = $(".s3d", dstage);
    $(".s3d__go", box).addEventListener("click", () => launch3D(st, box));
    $(".s3d__bar", box).addEventListener("click", async (e) => {
      const b = e.target.closest("[data-i]"); if (!b) return;
      if (!stage3d) { cur3d = +b.dataset.i; return launch3D(st, box); }
      cur3d = +b.dataset.i; curPose = 0; await loadModel(st); render3DBar(st);
    });
    $(".s3d__poses", box).addEventListener("click", (e) => { const b = e.target.closest("[data-p]"); if (!b || !stage3d) return; curPose = +b.dataset.p; stage3d.pose(curPose); render3DBar(st); });
    render3DBar(st);
  }
  async function loadModel(st) {
    const msg = $(".s3d__msg", dstage); if (msg) msg.textContent = U("loading3d");
    const info = await stage3d.load(st.models[cur3d].file, { cut: !st.models[cur3d].clean });
    window.__stage3d = { ready: true, model: st.models[cur3d].id, rigged: info.rigged, tris: stage3d.triangles };
    if (msg) msg.textContent = U("drag");
  }
  async function launch3D(st, box) {
    const go = $(".s3d__go", box); go.disabled = true; $("span", go).textContent = U("loading3d");
    try {
      const mod = await import("./stage3d.js");
      if (!mod.supported()) throw new Error("no-webgl");
      const cs = getComputedStyle(root);
      stage3d = mod.mount(box, { accent: cs.getPropertyValue("--accent").trim(), point: cs.getPropertyValue("--pt").trim() });
      const m = document.createElement("span"); m.className = "s3d__msg"; box.appendChild(m);
      $("video", box)?.remove(); $(".hud", box)?.remove(); go.remove();
      await loadModel(st); render3DBar(st); window.__v5s = stage3d;
    } catch (err) {
      console.warn("3D stage fallback:", err && err.message);
      go.remove(); toast(U("no3d")); window.__stage3d = { ready: false, fallback: true };
    }
  }
  // —— 游戏：真能玩的霓虹躲避灰盒 ——
  let gameApi = null;
  function mountGame() {
    dstage.innerHTML = `<div class="gamebox"><canvas></canvas><div class="gamebox__hud"><span>NEON OVERDRIVE · <em>GREY-BOX</em></span><span class="g-score"></span></div><div class="gamebox__tier"><span class="on">L0 WebGL</span><span>L1 Godot 4</span><span>L2 Unity</span><span>L3 UE5</span></div></div>`;
    const cv = $("canvas", dstage), ctx = cv.getContext("2d"), score = $(".g-score", dstage);
    let W = 0, H = 0, px = .5, left = false, right = false, obs = [], t = 0, pts = 0, state = "idle", raf = 0, best = 0;
    const ac = getComputedStyle(root).getPropertyValue("--accent").trim(), pt = getComputedStyle(root).getPropertyValue("--pt").trim();
    function size() { const d = Math.min(devicePixelRatio || 1, 2); W = cv.clientWidth; H = cv.clientHeight; cv.width = W * d; cv.height = H * d; ctx.setTransform(d, 0, 0, d, 0, 0); }
    function reset() { obs = []; t = 0; pts = 0; px = .5; state = "run"; }
    function label() { score.textContent = `${U("score")} ${String(pts).padStart(4, "0")} · BEST ${best}`; }
    function frame() {
      raf = requestAnimationFrame(frame); if (!W) size();
      ctx.fillStyle = "#06070A"; ctx.fillRect(0, 0, W, H);
      ctx.strokeStyle = "rgba(255,255,255,.06)"; const off = (t * 2) % 40; for (let y = -40 + off; y < H; y += 40) { ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(W, y); ctx.stroke(); }
      for (let x = 0; x < W; x += W / 6) { ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, H); ctx.stroke(); }
      const speed = 2.4 + t / 600;
      if (state === "run") {
        t++; if (left) px -= .016; if (right) px += .016; px = Math.max(.04, Math.min(.96, px));
        if (t % Math.max(14, 40 - Math.floor(t / 120)) === 0) obs.push({ x: Math.random() * .9 + .05, y: -20, w: 26 + Math.random() * 40 });
        obs.forEach((o) => (o.y += speed)); obs = obs.filter((o) => o.y < H + 30); pts = Math.floor(t / 6);
        const sx = px * W, sy = H - 40;
        if (obs.some((o) => Math.abs(o.x * W - sx) < o.w / 2 + 10 && Math.abs(o.y - sy) < 16)) { state = "over"; best = Math.max(best, pts); }
      }
      ctx.shadowBlur = 16; ctx.shadowColor = pt; ctx.fillStyle = pt; obs.forEach((o) => ctx.fillRect(o.x * W - o.w / 2, o.y - 7, o.w, 14));
      ctx.shadowColor = ac; ctx.fillStyle = ac; const sx = px * W, sy = H - 40; ctx.beginPath(); ctx.moveTo(sx, sy - 16); ctx.lineTo(sx + 14, sy + 12); ctx.lineTo(sx - 14, sy + 12); ctx.fill(); ctx.shadowBlur = 0;
      if (state !== "run") { ctx.fillStyle = "rgba(6,7,10,.6)"; ctx.fillRect(0, 0, W, H); ctx.fillStyle = "#fff"; ctx.font = "600 18px " + getComputedStyle(document.body).fontFamily; ctx.textAlign = "center";
        ctx.fillText(state === "over" ? U("gameOver") : U("gameStart"), W / 2, H / 2); ctx.font = "13px " + getComputedStyle(document.body).fontFamily; ctx.fillStyle = "#A9A7A1"; ctx.fillText(U("gameHint"), W / 2, H / 2 + 26); ctx.textAlign = "left"; }
      label();
    }
    const kd = (e) => { if (e.key === "ArrowLeft") left = true; if (e.key === "ArrowRight") right = true; if (state === "run" && (e.key === "ArrowLeft" || e.key === "ArrowRight") && dstage.getBoundingClientRect().top < innerHeight) e.preventDefault(); };
    const ku = (e) => { if (e.key === "ArrowLeft") left = false; if (e.key === "ArrowRight") right = false; };
    addEventListener("keydown", kd); addEventListener("keyup", ku);
    cv.addEventListener("pointerdown", (e) => { if (state !== "run") reset(); cv.setPointerCapture(e.pointerId); });
    cv.addEventListener("pointermove", (e) => { if (state === "run" && (e.buttons || e.pointerType !== "mouse")) px = e.offsetX / W; });
    new ResizeObserver(size).observe(cv); frame();
    gameApi = { label, stop() { cancelAnimationFrame(raf); removeEventListener("keydown", kd); removeEventListener("keyup", ku); } };
  }
  onLang(() => { renderTabs(); renderDomain(); });

  /* ================= ACT 05 · 作品墙 ================= */
  let wcat = "all", wAll = false;
  const ICON_PLAY = '<svg viewBox="0 0 24 24"><path d="M8 5.5v13l10.5-6.5z" fill="currentColor"/></svg>';
  function renderWorks() {
    const counts = {}; S.works.forEach((w) => (counts[w.cat] = (counts[w.cat] || 0) + 1));
    $("#wfilter").innerHTML = S.workCats.filter((c) => c.id === "all" || counts[c.id]).map((c) => `<button type="button" data-c="${c.id}" class="${c.id === wcat ? "is-on" : ""}">${T(c.n)} <em>${c.id === "all" ? S.works.length : counts[c.id]}</em></button>`).join("");
    const cn = $("#worksCount"); if (cn) cn.textContent = S.works.length;
    const catName = Object.fromEntries(S.workCats.map((c) => [c.id, T(c.n)]));
    const list = S.works.filter((w) => wcat === "all" || w.cat === wcat), cut = wcat === "all" && !wAll ? 14 : list.length;
    $("#wgrid").innerHTML = list.slice(0, cut).map((w, i) => {
      const media = w.kind === "audio" ? `<div class="wcard__art wcard__art--music"><span class="eq">${"<i></i>".repeat(18)}</span></div>`
        : w.kind === "game" ? `<canvas class="wcard__art wcard__art--game" data-minigame></canvas>` : `<img src="${w.thumb}" alt="" loading="lazy">`;
      const can = w.src && (w.kind === "video" || w.kind === "audio" || w.kind === "game");
      return `<article class="wcard${w.feat && wcat === "all" ? " wcard--feat" : ""}" style="animation-delay:${Math.min(i, 12) * 30}ms">
        <div class="wcard__media">${media}<span class="wcard__tag">${catName[w.cat] || ""}</span>${can || w.kind === "game" ? `<button type="button" class="wcard__play" data-play="${w.id}" aria-label="${U("play")}">${ICON_PLAY}</button>` : ""}</div>
        <div class="wcard__body"><h3 class="wcard__t">${T(w.t)}</h3><p class="wcard__s">${T(w.s)}</p><button type="button" class="wcard__copy" data-copy="${w.id}">${U("copyReq")}</button></div></article>`;
    }).join("");
    if (cut < list.length) $("#wgrid").insertAdjacentHTML("beforeend", `<button type="button" class="wmore" id="wMore">${U("moreWorks", { n: list.length })} ↓</button>`);
    $$("#wgrid [data-minigame]").forEach(miniGame);
  }
  $("#wfilter").addEventListener("click", (e) => { const b = e.target.closest("[data-c]"); if (b) { wcat = b.dataset.c; renderWorks(); } });
  $("#wgrid").addEventListener("click", async (e) => {
    if (e.target.closest("#wMore")) { wAll = true; renderWorks(); return; }
    const c = e.target.closest("[data-copy]"), p = e.target.closest("[data-play]");
    if (c) { const w = S.works.find((x) => x.id === c.dataset.copy); await copy(T(w.p)); toast(U("copiedWork")); }
    if (p) {
      const w = S.works.find((x) => x.id === p.dataset.play);
      if (w.kind === "game") { dom = "game"; renderTabs(); renderDomain(); $("#act04").scrollIntoView({ behavior: "smooth" }); return; }
      if (w.kind === "audio") return openModal(`<audio src="${w.src}" controls autoplay style="background:#111"></audio>`, T(w.t));
      openModal(`<video src="${MU(w.src)}" poster="${w.thumb}" controls playsinline autoplay></video>`, w.local ? T(w.t) : U("remoteNote"));
      const v = $("video", mBody); v && (v.onerror = () => (mNote.textContent = U("remoteNote")));
    }
  });
  onLang(renderWorks);

  /* ================= ACT 06 · 审美速测 / 桌宠 / 团队 ================= */
  let tPick = [];
  function renderTaste() {
    const step = tPick.length, grid = $("#tasteGrid"), card = $("#tcard");
    $("#tasteStep").textContent = U(step === 0 ? "tasteS1" : step === 1 ? "tasteS2" : "tasteS3");
    if (step < 2) {
      card.hidden = true; grid.hidden = false;
      grid.innerHTML = step === 0
        ? S.taste.step1.map((c, i) => `<button type="button" class="tpick" data-i="${i}" style="animation-delay:${i * 60}ms"><img src="${c.img}" alt=""><span>${T(c.name)}</span></button>`).join("")
        : S.taste.step2.map((c, i) => `<button type="button" class="tpick tpick--sw" data-i="${i}" style="animation-delay:${i * 60}ms">${c.sw.map((x) => `<i style="background:${x}"></i>`).join("")}<span>${T(c.name)}</span></button>`).join("");
      return;
    }
    const a = S.taste.step1[tPick[0]], b = S.taste.step2[tPick[1]];
    const pal = [a.pal[0], a.pal[1], a.pal[2], b.sw[0], b.sw[1], a.pal[4]];
    grid.hidden = true; card.hidden = false;
    $("#tName").textContent = `${T(a.name)} × ${T(b.name)}`; $("#tLine").textContent = T(b.line);
    $("#tSw").innerHTML = pal.map((c, i) => `<li style="animation-delay:${i * 70}ms"><i style="background:${c}"></i><span>${c.toUpperCase()}</span></li>`).join("");
    const adj = { dusk: [0, 0, 12, -6, 6], night: [4, 8, -14, 8, 0], soft: [6, -4, 4, -10, 12], pop: [-10, -6, 6, 14, -4] }[b.id];
    $("#tDims").innerHTML = S.taste.dims.map((d, i) => { const v = Math.max(20, Math.min(98, a.dims[i] + adj[i])); return `<li>${T(d)}<span><i style="width:${v}%"></i></span><em>${v}</em></li>`; }).join("");
    $("#tNo").textContent = T(a.no);
  }
  $("#tasteGrid").addEventListener("click", (e) => { const b = e.target.closest("[data-i]"); if (b) { tPick.push(+b.dataset.i); renderTaste(); } });
  $("#tAgain").addEventListener("click", () => { tPick = []; renderTaste(); });
  onLang(renderTaste);
  const petWave = $("#petWave"); petWave.innerHTML = "<i></i>".repeat(36);
  let petRun = 0;
  async function playPet() {
    const id = ++petRun, log = $("#petLog"); log.innerHTML = "";
    for (const m of S.pet) {
      if (id !== petRun) return;
      if (m.me) for (let k = 0; k < 10; k++) { $$("i", petWave).forEach((b) => (b.style.height = 15 + Math.random() * 85 + "%")); await sleep(70); }
      $$("i", petWave).forEach((b) => (b.style.height = "20%"));
      log.insertAdjacentHTML("beforeend", `<li class="${m.me ? "me" : ""}">${esc(T(m.t))}</li>`); await sleep(SHOT ? 0 : 700);
    }
    if (S.petHappy && $("#petAv")) $("#petAv").src = S.petHappy;
  }
  $("#petMic").addEventListener("click", playPet);
  let teamRun = 0;
  async function playTeam() {
    const id = ++teamRun, fl = $("#teamFlow"); fl.innerHTML = "";
    const col = { a: "#E13B2F", b: "#D8B376", c: "#4C6BFF" };
    for (const m of S.team) {
      if (id !== teamRun) return;
      const ic = m.k === "sys" ? "✓" : m.k === "gate" ? "!" : T(m.who).slice(0, 1);
      fl.insertAdjacentHTML("beforeend", `<li class="${m.k === "sys" || m.k === "gate" ? m.k : ""}"><i style="${col[m.k] ? `background:${col[m.k]}` : ""}">${esc(ic)}</i><span>${m.who ? `<b>${esc(T(m.who))}</b> ` : ""}${esc(T(m.t))}</span></li>`);
      await sleep(SHOT ? 0 : 650);
    }
  }
  $("#teamGo").addEventListener("click", playTeam);
  renderers.push(() => { if ($("#petLog").children.length) playPet(); if ($("#teamFlow").children.length) playTeam(); });

  /* ================= ACT 07 · 问老师 / 学院 ================= */
  let askDone = false;
  async function runAsk() {
    askDone = true; const inp = $("#askInput"), text = T(S.ask.polished); inp.textContent = "";
    for (const ch of text) { inp.textContent += ch; if (!SHOT) await sleep(18); }
    $("#askReply").textContent = T(S.ask.reply);
    await sleep(SHOT ? 0 : 400); spotOn();
  }
  function spotOn() {
    const win = $(".ask__win"), t = $("#spotTarget"), spot = $("#spot"), a = win.getBoundingClientRect(), b = t.getBoundingClientRect();
    Object.assign(spot.style, { left: b.left - a.left - 4 + "px", top: b.top - a.top - 4 + "px", width: b.width + 8 + "px", height: b.height + 8 + "px" }); spot.classList.add("is-on");
  }
  $("#askPolish").addEventListener("click", runAsk);
  $("#askBtn").addEventListener("click", () => { $("#spot").classList.remove("is-on"); runAsk(); });
  renderers.push(() => { if (askDone) runAsk(); });
  function renderCollege() {
    let n = 0;
    $("#path").innerHTML = S.courses.map((c) => `<li><p>${T(c.lv)}</p><ol>${c.items.map((x) => `<li><i>${String(++n).padStart(2, "0")}</i>${T(x)}</li>`).join("")}</ol></li>`).join("");
    const hues = ["#E13B2F", "#D8B376", "#4C6BFF", "#2F9E7A", "#B565D9"];
    $("#badges").innerHTML = S.badges.map((b, i) => { const c = hues[i % hues.length];
      return `<span class="badge"><svg viewBox="0 0 48 48"><polygon points="24,3 42,13 42,35 24,45 6,35 6,13" fill="${c}" opacity=".16" stroke="${c}"/><polygon points="24,9 37,16 37,32 24,39 11,32 11,16" fill="${c}"/><text x="24" y="28" text-anchor="middle" font-size="11" font-weight="700" fill="#fff" font-family="Consolas">${String(i + 1).padStart(2, "0")}</text></svg>${T(b)}</span>`; }).join("");
  }
  onLang(renderCollege);
  const cert = $("#cert");
  cert.addEventListener("pointermove", (e) => { if (lite()) return; const r = cert.getBoundingClientRect(), x = (e.clientX - r.left) / r.width, y = (e.clientY - r.top) / r.height;
    cert.style.transform = `perspective(800px) rotateY(${(x - .5) * 16}deg) rotateX(${(.5 - y) * 12}deg)`; cert.style.setProperty("--gx", x * 100 + "%"); cert.style.setProperty("--gy", y * 100 + "%"); });
  cert.addEventListener("pointerleave", () => (cert.style.transform = ""));

  /* ================= ACT 08 · 千面 ================= */
  let face = 0;
  function renderFaces() {
    const f = S.faces[face];
    $("#faceList").innerHTML = S.faces.map((x, i) => `<button type="button" role="tab" data-i="${i}" class="${i === face ? "is-on" : ""}">${T(x.name)}</button>`).join("") + "<kbd>F2 ↻</kbd>";
    $("#faceName").textContent = `${String(face + 1).padStart(2, "0")} / 10 · ${T(f.name)}`;
    $("#faceView").innerHTML = f.art === "ita" ? `<div class="face-art face-art--ita"><aside><i></i><i></i><i></i><i></i></aside><main><p>${T(f.name)}</p><img src="${f.img}" alt=""></main></div>`
      : f.art === "paper" ? `<div class="face-art face-art--paper"><aside><i></i><i></i><i></i></aside><main>${lang === "en" ? "Just say it." : lang === "ja" ? "話すだけ。" : lang === "tw" ? "想做什麼，直接說。" : "想做什么，直接说。"}<small>${T(f.name)}</small></main></div>`
      : `<img src="${f.img}" alt="" loading="lazy">`;
  }
  $("#faceList").addEventListener("click", (e) => { const b = e.target.closest("[data-i]"); if (b) { face = +b.dataset.i; renderFaces(); } });
  addEventListener("keydown", (e) => { if (e.key === "F2") { e.preventDefault(); face = (face + 1) % S.faces.length; renderFaces(); } });
  onLang(renderFaces);

  /* ================= ACT 09 · 起步路线 + 真实 8 集微教程剧场 ================= */
  let have = "none", want = "video";
  let TUTS = S.tutorialsFallback || { episodes: [] };
  const epMode = {}, epPromptIdx = {};

  function activeEpisodes() {
    if (lang === "tw" && S.tutorialsTw?.episodes?.length && TUTS === S.tutorialsFallback) {
      return S.tutorialsTw.episodes;
    }
    return TUTS?.episodes || [];
  }

  function formatSec(sec) {
    const n = Math.max(0, Math.round(Number(sec) || 0));
    return `${Math.floor(n / 60)}:${String(n % 60).padStart(2, "0")}`;
  }

  function renderStarter() {
    $("#pickHave").innerHTML = S.have.map((h) => `<button type="button" data-v="${h.v}" class="${h.v === have ? "is-on" : ""}">${T(h.n)}</button>`).join("");
    $("#pickWant").innerHTML = S.want.map((w) => `<button type="button" data-v="${w.v}" class="${w.v === want ? "is-on" : ""}">${T(w.n)}</button>`).join("");
    const h = S.have.find((x) => x.v === have), w = S.want.find((x) => x.v === want);
    const realEp = activeEpisodes().find((x) => x.episode_id === w.ep);
    const epFallback = S.eps.find((x) => x.no === w.ep);
    $("#routeTitle").textContent = T(h.title); $("#routeCost").textContent = T(h.cost); $("#routeTime").textContent = T(h.time);
    $("#routeSteps").innerHTML = [...h.s.map(T), T(S.newtask).replace("{end}", T(w.end))].map((t) => `<li><span>${t}</span></li>`).join("");
    const epTitle = (lang === "zh" || lang === "tw") && realEp ? realEp.title : (epFallback ? T(epFallback.t) : (realEp?.title || ""));
    $("#routeEpName").textContent = `${w.ep} · ${epTitle}`;
    $("#routeEp").dataset.ep = w.ep;
    $("#routePrompt").textContent = T(w.p);
  }
  $("#pickHave").addEventListener("click", (e) => { const b = e.target.closest("[data-v]"); if (b) { have = b.dataset.v; renderStarter(); } });
  $("#pickWant").addEventListener("click", (e) => { const b = e.target.closest("[data-v]"); if (b) { want = b.dataset.v; renderStarter(); } });
  $("#copyPrompt").addEventListener("click", async () => { await copy($("#routePrompt").textContent); toast(U("copiedPrompt")); });

  let epSel = "EP00";
  const ICON_P = '<svg viewBox="0 0 24 24"><path d="M8 5.5v13l10.5-6.5z" fill="currentColor"/></svg>';
  function epList() {
    const B = S.bonus;
    const bonus = { episode_id: B.no, bonus: true, title: T(B.title), tagline: T(B.tagline), cost_tag: T(B.cost), duration_sec: 0,
      quick_cards: B.cards.map((c) => ({ title: T(c.title), desc: T(c.desc), ui_path: c.path.map(T) })),
      copyable_prompts: [{ label: T(B.prompt.label), where: T(B.prompt.where), text: T(B.prompt.text) }],
      pitfall_fold: B.pits.map((x) => ({ q: T(x.q), a: T(x.a) })), video: {}, tagNew: T(B.tag) };
    return [...activeEpisodes(), bonus];
  }
  function renderEps() {
    const list = epList();
    if (list.length < 2) return;
    const e = list.find((x) => x.episode_id === epSel) || list[0]; epSel = e.episode_id;
    $("#epRail").innerHTML = list.map((x) => `<button type="button" role="tab" data-ep="${esc(x.episode_id)}" aria-selected="${x === e}" class="${x === e ? "is-on" : ""}${x.bonus ? " is-bonus" : ""}">
        <b>${esc(x.episode_id)}</b><span>${esc(x.title)}</span><small>${x.bonus ? esc(x.tagNew) : `${formatSec(x.duration_sec)} · ${esc(x.cost_tag || "")}`}</small></button>`).join("");
    const no = e.episode_id, v = e.video || {}, hasVid = Boolean(v.src && v.src.trim());
    const poster = v.poster || "media/works/tutorial.webp";
    const prompts = e.copyable_prompts?.length ? e.copyable_prompts : [{ label: "Prompt", where: "", text: e.copyable_prompt || "" }];
    const pIdx = Math.min(epPromptIdx[no] || 0, prompts.length - 1), curP = prompts[pIdx] || prompts[0];
    const pits = e.pitfall_fold || [];
    // 视频位：data/tutorials.json 的 video.src 填入 mp4 后自动变成点击才加载的播放器；未填时展示「录制中」
    const media = e.bonus
      ? `<div class="tcs__poster tcs__poster--bonus"><div class="tcs__mini"><span>01:22</span><i></i><b>00:15</b><em>5.6×</em></div><a class="tcs__go" href="#actscript">${T(S.bonus.go)} →</a></div>`
      : hasVid
        ? `<div class="tcs__poster ep__poster--ready" data-vsrc="${esc(MU(v.src))}" style="background-image:url('${esc(poster)}')"><video playsinline controls preload="none"></video>
             <button type="button" class="ep__vplay" data-ep-play="${esc(no)}" aria-label="${esc(U("epPlay"))}"><span class="ep__vring">${ICON_P}</span></button></div>`
        : `<div class="tcs__poster" style="background-image:url('${esc(poster)}')"><span class="ep__rec"><i></i>${U("epSoon")}</span></div>`;
    const steps = (e.quick_cards || []).map((c, i) => `<li style="animation-delay:${i * 70}ms"><i>${i + 1}</i><strong>${esc(c.title.replace(/^\d+\s*/, ""))}</strong><p>${esc(c.desc)}</p>
        ${(c.ui_path || []).length ? `<div class="ep__uipath">${c.ui_path.map((u) => `<span>${esc(u)}</span>`).join("<i>›</i>")}</div>` : ""}</li>`).join("");
    const pre = (e.prerequisites || []).map((x) => `<li>${esc(x)}</li>`).join("");
    $("#epGrid").innerHTML = `<article class="tcs" data-no="${esc(no)}" id="ep-${esc(no)}">
      <header class="tcs__head">
        ${media}
        <div class="tcs__intro">
          <p class="tcs__no"><b>${esc(no)}</b>${e.bonus ? `<span class="tcs__new">${esc(e.tagNew)}</span>` : `<span>${formatSec(e.duration_sec)}</span>`}${e.cost_tag ? `<em>${esc(e.cost_tag)}</em>` : ""}</p>
          <h4 class="tcs__t">${esc(e.title)}</h4>
          ${e.tagline ? `<p class="tcs__tag">${esc(e.tagline)}</p>` : ""}
          ${pre ? `<ul class="tcs__pre"><li class="tcs__prek">${U("preLabel")}</li>${pre}</ul>` : ""}
        </div>
      </header>
      <p class="tcs__label"><i>A</i>${U("steps3")}</p>
      <ol class="tcs__steps">${steps}</ol>
      <div class="tcs__cols">
        <section class="tcs__prompt">
          <p class="tcs__label"><i>B</i>${U("promptTab")}</p>
          ${prompts.length > 1 ? `<div class="ep__ptabs">${prompts.map((pr, i) => `<button type="button" data-pidx="${i}" class="${i === pIdx ? "is-on" : ""}">${esc(pr.label)}</button>`).join("")}</div>` : ""}
          ${curP.where ? `<p class="ep__where"><b>${U("whereLabel")}</b>${esc(curP.where)}</p>` : ""}
          <pre class="ep__p">${esc(curP.text || "")}</pre>
          <button type="button" class="tcs__copy" data-copy-ep="${esc(no)}"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9 9h10v12H9zM5 3h10v3H8v11H5z" fill="currentColor"/></svg>${U("copyEp")}</button>
        </section>
        <section class="tcs__pits">
          <p class="tcs__label"><i>C</i>${U("pitfall", { n: pits.length })}</p>
          ${pits.map((pf, i) => `<details${i === 0 ? " open" : ""}><summary>${esc(pf.q)}</summary><p>${esc(pf.a)}</p></details>`).join("")}
        </section>
      </div>
    </article>`;
  }
  $("#epRail").addEventListener("click", (e) => { const b = e.target.closest("[data-ep]"); if (b) { epSel = b.dataset.ep; renderEps(); if (innerWidth < 900) $("#epGrid").scrollIntoView({ behavior: "smooth", block: "start" }); } });
  $("#routeEp").addEventListener("click", (e) => { e.preventDefault(); epSel = e.currentTarget.dataset.ep || epSel; renderEps(); $("#eps").scrollIntoView({ behavior: "smooth" }); });

  async function loadTutorials() {
    // file:// 离线预览模式下直接使用内置 tutorialsFallback，避免触发无意义的本地 CORS 错误
    if (!S.tutorialsUrl || location.protocol === "file:") return;
    try {
      const r = await fetch(S.tutorialsUrl, { cache: "no-cache" });
      if (r.ok) { const j = await r.json(); if (j?.episodes?.length) { TUTS = j; renderStarter(); renderEps(); } }
    } catch {}
  }

  $("#epGrid").addEventListener("click", async (e) => {
    const pidx = e.target.closest("[data-pidx]"), c = e.target.closest("[data-copy-ep]"), vp = e.target.closest("[data-ep-play]");
    if (pidx) { epPromptIdx[epSel] = +pidx.dataset.pidx; renderEps(); return; }
    if (c) {
      const ep = epList().find((x) => x.episode_id === c.dataset.copyEp); if (!ep) return;
      const prompts = ep.copyable_prompts?.length ? ep.copyable_prompts : [{ text: ep.copyable_prompt || "" }];
      const cur = prompts[Math.min(epPromptIdx[ep.episode_id] || 0, prompts.length - 1)] || prompts[0];
      await copy(cur.text || ep.copyable_prompt || ""); toast(U("copiedPrompt")); c.classList.add("is-done"); setTimeout(() => c.classList.remove("is-done"), 1600);
      return;
    }
    if (vp) { const box = vp.closest(".ep__poster--ready"), vid = $("video", box); if (box && vid && box.dataset.vsrc) { vid.src = box.dataset.vsrc; box.classList.add("is-playing"); vid.play().catch(() => {}); } }
  });
  $("#fullTutorial").addEventListener("click", (e) => { e.preventDefault(); const t = REL?.tutorial; if (!t?.src) return;
    openModal(`<video src="${MU(t.src)}" poster="${(t.poster || "").replace(/^\//, "")}" controls playsinline></video>`, t.title || ""); });
  onLang(() => { renderStarter(); renderEps(); });
  loadTutorials();

  /* ================= ACT 10 · 能力星图 ================= */
  const finder = $("#finder");
  function renderStars() {
    const q = finder.value.trim().toLowerCase(), F = S.finder;
    const hl = (s) => { const t = esc(s); if (!q) return t; const i = t.toLowerCase().indexOf(q); return i < 0 ? t : t.slice(0, i) + "<mark>" + t.slice(i, i + q.length) + "</mark>" + t.slice(i + q.length); };
    let n = 0;
    $("#stars").innerHTML = F.items.map((it) => {
      const hay = [T(it.n), T(it.d), it.k, it.n.en, it.n.zh, it.n.ja].join(" ").toLowerCase(), hit = q && hay.includes(q);
      if (!q || hit) n++;
      return `<div class="star${q ? (hit ? " is-hit" : " is-dim") : ""}"><span class="star__f ${it.free ? "star__f--free" : "star__f--paid"}">${U(it.free ? "free" : "paid")}</span><p class="star__g">${T(F.groups[it.g])}</p><p class="star__n">${hl(T(it.n))}</p><p class="star__d">${hl(T(it.d))}</p></div>`;
    }).join("");
    $("#finderN").textContent = U("found", { n });
    $("#finderChips").innerHTML = F.chips.map((c) => `<button type="button" class="${q && T(c).toLowerCase() === q ? "is-on" : ""}">${T(c)}</button>`).join("");
    finder.placeholder = U("finderPh");
  }
  finder.addEventListener("input", renderStars);
  $("#finderChips").addEventListener("click", (e) => { const b = e.target.closest("button"); if (!b) return; finder.value = finder.value === b.textContent ? "" : b.textContent; renderStars(); });
  onLang(renderStars);

  /* ================= ACT 11 · 四轨下载 ================= */
  const OS_ICON = {
    win: '<svg viewBox="0 0 24 24"><path d="M3 5.5 10.5 4.4v7.1H3zM11.6 4.3 21 3v8.5h-9.4zM3 12.6h7.5v7.1L3 18.6zM11.6 12.6H21V21l-9.4-1.3z" fill="currentColor"/></svg>',
    mac: '<svg viewBox="0 0 24 24"><path d="M16.4 12.6c0-2.4 2-3.6 2.1-3.7-1.2-1.7-3-1.9-3.6-2-1.5-.2-3 .9-3.7.9-.8 0-2-.9-3.2-.8-1.7 0-3.2 1-4 2.4-1.7 3-.4 7.4 1.2 9.8.8 1.2 1.8 2.5 3 2.4 1.2 0 1.7-.8 3.1-.8s1.9.8 3.2.8 2.1-1.2 2.9-2.4c.9-1.4 1.3-2.7 1.3-2.8 0 0-2.4-1-2.3-3.8zM14 5.4c.7-.8 1.1-1.9 1-3-1 0-2.1.7-2.8 1.5-.6.7-1.2 1.8-1 2.9 1 .1 2.1-.6 2.8-1.4z" fill="currentColor"/></svg>',
  };
  const DL_NAME = { "win-setup": ["Windows 安装版", "Windows installer", "Windows インストーラー"], "win-portable": ["Windows 免安装版", "Windows portable", "Windows ポータブル"], "mac-arm": ["macOS · Apple 芯片", "macOS · Apple silicon", "macOS · Apple シリコン"], "mac-intel": ["macOS · Intel 芯片", "macOS · Intel", "macOS · Intel"] };
  const dlName = (id) => { const [zh, en, ja] = DL_NAME[id]; return T({ zh, tw: zh.replace("芯片", "晶片").replace("安装版", "安裝版").replace("免安装版", "免安裝版"), en, ja }); };
  const TRK_ICON = { direct: '<path d="M13 2 4 14h6l-1 8 9-12h-6z" fill="currentColor"/>', quark: '<path d="M12 3a9 9 0 1 0 5.3 16.3l2.4 2.4 1.4-1.4-2.4-2.4A9 9 0 0 0 12 3zm0 3a6 6 0 1 1 0 12 6 6 0 0 1 0-12z" fill="currentColor"/>',
    baidu: '<path d="M6 18a4 4 0 0 1 .7-7.9A6 6 0 0 1 18.3 9 4.5 4.5 0 0 1 18 18z" fill="currentColor"/>', gh: '<path d="M9 7 4 12l5 5 1.4-1.4L6.8 12l3.6-3.6zm6 0-1.4 1.4 3.6 3.6-3.6 3.6L15 17l5-5z" fill="currentColor"/>' };
  function trackOf(d, t) {
    const pan = REL.pan[t.k] || {};
    if (t.k === "direct") return d.mirror ? { href: d.mirror } : null;
    if (t.k === "gh") return d.url ? { href: d.url, ext: true } : null;
    return pan.url ? { href: pan.url, ext: true, code: pan.code || "" } : null;
  }
  function renderDownloads() {
    if (!REL) return;
    const D = S.dl, featured = isMac ? "mac-arm" : "win-setup";
    const hero = REL.files.find((f) => f.id === featured) || REL.files[0], rest = REL.files.filter((f) => f !== hero);
    const size = (d) => esc(d.size || T(D.pending));
    $("#act11 .h2").innerHTML = T(D.h);
    $("#dlTracks").innerHTML = D.tracks.map((t, i) => `<li><b>${"①②③④"[i]}</b>${T(t.n)}</li>`).join("");
    const btn = (d, t, i, big) => { const k = trackOf(d, t); if (!k) return "";
      return `<a class="trk${t.rec ? " is-rec" : ""} trk--${t.k}${big ? "" : " trk--sm"}" href="${esc(k.href)}" data-trk="${t.k}"${k.ext ? ' target="_blank" rel="noopener"' : ' rel="noopener"'}${k.code ? ` data-code="${esc(k.code)}"` : ""}>
        <i>0${i + 1}</i><svg viewBox="0 0 24 24" aria-hidden="true">${TRK_ICON[t.k]}</svg><span><b>${T(t.n)}</b>${big ? `<small>${T(t.s)}</small>` : ""}</span>${big ? `<em>${t.k === "direct" || t.k === "gh" ? size(d) : "↗"}</em>` : ""}</a>`; };
    const q = REL.pan.quark || {}, b = REL.pan.baidu || {};
    $("#dlGrid").innerHTML = `<article class="dcard dcard--hero">
        <div class="dcard__top"><span class="dcard__os">${OS_ICON[hero.os] || OS_ICON.win}</span><div><h3 class="dcard__name">${dlName(hero.id)}</h3><p class="dcard__sub">v${esc(REL.version)} · ${esc(hero.label || "")} · ${size(hero)}</p></div><span class="dcard__rec">${U("detected")}</span></div>
        <p class="dcard__desc">${esc(hero.note || "")}</p>
        <div class="trks">${D.tracks.map((t, i) => btn(hero, t, i, true)).join("")}</div>
        <div class="dcard__foot">
          <p class="dcard__sha" data-sha="${esc(hero.sha || "")}" title="${U("sha")}"><b>SHA256</b>${esc(hero.sha || T(D.pending))}</p>
          <button type="button" class="dcard__agent" data-agent="${hero.id}">${U("agent")} <em>${U("agentSub")}</em></button>
        </div>
      </article>
      <div class="dside">
        <div class="panbox">
          <p class="panbox__k">${T(D.folder)}</p>
          <div class="panbox__row">
            ${q.url ? `<a class="panbox__pan panbox__pan--quark" href="${esc(q.url)}" target="_blank" rel="noopener" data-trk="quark"><b>${U("quark")}</b><small>${T(D.noCode)}</small><em>↗</em></a>` : ""}
            ${b.url ? `<a class="panbox__pan panbox__pan--baidu" href="${esc(b.url)}" target="_blank" rel="noopener" data-trk="baidu" data-code="${esc(b.code || "")}"><b>${U("baidu")}</b><small>${U("panCode")} <code>${esc(b.code || "")}</code></small><em>↗</em></a>` : ""}
          </div>
          ${b.code ? `<button type="button" class="panbox__copy" id="copyPanCode" data-code="${esc(b.code)}"><span>${T(D.copyCode)}</span><code>${esc(b.code)}</code></button>` : ""}
        </div>
        <p class="dside__k">${T(D.other)}</p>
        ${rest.map((d) => `<div class="drow"><span class="dcard__os">${OS_ICON[d.os] || OS_ICON.win}</span><div class="drow__n"><b>${dlName(d.id)}</b><small>${size(d)}${d.sha ? ` · <span data-sha="${esc(d.sha)}" title="${U("sha")}">SHA256 ${esc(d.sha.slice(0, 10))}…</span>` : ""}</small></div>
          <div class="drow__b">${D.tracks.filter((t) => t.k === "direct" || t.k === "gh").map((t) => btn(d, t, D.tracks.indexOf(t), false)).join("")}</div></div>`).join("")}
      </div>`;
  }
  $("#dlGrid").addEventListener("click", async (e) => {
    const trk = e.target.closest("[data-trk]"), ag = e.target.closest("[data-agent]"), sha = e.target.closest("[data-sha]"), cp = e.target.closest("#copyPanCode");
    if (cp) { await copy(cp.dataset.code); toast(U("codeOnly", { code: esc(cp.dataset.code) })); cp.classList.add("is-done"); setTimeout(() => cp.classList.remove("is-done"), 1600); return; }
    if (trk && (trk.dataset.trk === "quark" || trk.dataset.trk === "baidu")) { // 网盘：有提取码先自动复制，再由浏览器按链接新开标签页
      const name = U(trk.dataset.trk), code = trk.dataset.code;
      if (code) { await copy(code); toast(U("codeCopied", { code: esc(code), pan: name })); } else toast(U("opening", { pan: name }));
      return;
    }
    if (ag) { const d = REL.files.find((x) => x.id === ag.dataset.agent); await copy(U("agentCmd", { ver: REL.version, name: dlName(d.id), link: d.mirror || d.url, sha: d.sha || "-" })); toast(U("agentCopied")); return; }
    if (sha && sha.dataset.sha) { await copy(sha.dataset.sha); toast(U("shaCopied")); }
  });
  $("#copyMac").addEventListener("click", async () => { await copy($("#macCmd").textContent); toast(U("macCopied")); });
  renderers.push(renderDownloads);

  /* ================= ACT 12 · FAQ ================= */
  function renderFaq() { $("#faq").innerHTML = S.faq.map((f, i) => `<details${i === 0 ? " open" : ""}><summary>${T(f.q)}</summary><p>${T(f.a)}</p></details>`).join(""); }
  onLang(renderFaq);
  $("#copyQQ").addEventListener("click", async () => { await copy($("#qqNum").textContent.trim()); toast(U("qqCopied")); });

  /* ---------- 首屏按钮按系统互换 ---------- */
  if (isMac) { const p = $(".js-os-primary"), s = $(".js-os-secondary"); [p.innerHTML, s.innerHTML] = [s.innerHTML, p.innerHTML]; }

  /* ---------- 导航 / 渐显 / 触发演示 ---------- */
  const burger = $(".nav__burger");
  burger.addEventListener("click", () => { const o = $("#nav").classList.toggle("is-open"); burger.setAttribute("aria-expanded", o); });
  $$(".nav__links a").forEach((a) => a.addEventListener("click", () => $("#nav").classList.remove("is-open")));
  const once = (el, fn, th = .3) => { const io = new IntersectionObserver(([e]) => { if (e.isIntersecting) { io.disconnect(); fn(); } }, { threshold: th }); io.observe(el); };
  if (!SHOT) {
    const io = new IntersectionObserver((es) => es.forEach((e) => { if (e.isIntersecting) { e.target.classList.add("is-in"); io.unobserve(e.target); } }), { threshold: .08 });
    $$(".sechead, .lab, .theater, .hardfacts, .dpanel, .wgrid, .hub, .learn, .roam, .faces, .gates, .starter, .eps, .stars, .dl__grid, .faqwrap, .e79__head, .bench, .eng, .sense, .more79, .tc__body").forEach((el) => { el.classList.add("reveal"); io.observe(el); });
    once($("#pet"), playPet); once($("#teamFlow"), playTeam); once($(".ask__win"), runAsk, .6);
  }

  /* ---------- 启动 ---------- */
  renderSlots();
  setFx(SHOT ? "rich" : autoFx());
  $$("[data-fx]").forEach((b) => b.addEventListener("click", () => setFx(b.dataset.fx)));
  $$("[data-lang]").forEach((b) => b.addEventListener("click", () => setLang(b.dataset.lang)));
  let saved = params.get("lang"); try { saved = saved || localStorage.getItem("v5-lang"); } catch {}
  setLang(saved || "zh-CN");
  renderers.push(() => { renderSlots(); applySlot(false); });
  requestAnimationFrame(() => applySlot(!SHOT));
  loadRelease();

  // 验收截图模式：直接摆好终态
  Object.assign(window.__v5, { setLang, play, pickFilm, renderEps: () => renderEps(), pickEp: (no) => { epSel = no; renderEps(); } });
  if (SHOT) {
    root.classList.add("is-shot"); userPicked = true;
    play(SHOT === "rig" ? "rig" : "manju", true);
    if (SHOT === "hero" || SHOT === "rig") greet(0);
    if (params.get("slot")) { slot = params.get("slot"); applySlot(false); }
    if (params.get("view") === "geek") $('[data-view="geek"]').click();
    if (SHOT === "3d") { dom = "3d"; cur3d = +(params.get("model") || 0); renderTabs(); renderDomain(); $("#act04").scrollIntoView();
      setTimeout(async () => { $(".s3d__go")?.click(); const p = +(params.get("pose") || 0); if (p) { while (!window.__stage3d?.ready) await sleep(100); stage3d.pose(p); curPose = p; render3DBar(S.domains.find((d) => d.id === "3d").stage); } }, 50); }
    if (SHOT === "taste") { tPick = [0, 0]; renderTaste(); playPet(); playTeam(); runAsk(); }
    if (SHOT === "tsd") { have = "gpt"; renderStarter(); finder.value = params.get("q") || "绑骨"; renderStars(); }
  } else {
    setTimeout(() => play("manju"), 900); setTimeout(() => greet(0), 2400);
  }
})();
