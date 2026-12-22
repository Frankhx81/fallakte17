(() => {
  "use strict";
  const D = window.FA17;
  const KEY = "fa17-state-v2";
  const NAMES = ["Kreuzworträtsel", "Nachricht", "Fotobeweise", "Bildforensik", "Raster", "Letzte Akte"];
  const $ = (s) => document.querySelector(s);
  let S = load();
  let audio = null;

  function load() {
    try { const s = JSON.parse(localStorage.getItem(KEY)); if (s && Array.isArray(s.solved)) return s; } catch (e) {}
    return { solved: [], hints: {}, sound: false, booted: false };
  }
  function save() { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) {} }

  // ---------- Krypto ----------
  const enc = new TextEncoder();
  const hex = (buf) => [...new Uint8Array(buf)].map((b) => b.toString(16).padStart(2, "0")).join("");
  const sha = (s) => crypto.subtle.digest("SHA-256", enc.encode(s));
  const b64 = (s) => Uint8Array.from(atob(s), (c) => c.charCodeAt(0));
  async function decrypt(stage, code) {
    const e = D.enc[stage];
    const k = await crypto.subtle.importKey("raw", await sha("FA17|" + code), "AES-GCM", false, ["decrypt"]);
    const pt = await crypto.subtle.decrypt({ name: "AES-GCM", iv: b64(e.iv) }, k, b64(e.ct));
    return new TextDecoder().decode(pt);
  }
  function norm(v) {
    return v.toUpperCase().replace(/Ä/g, "AE").replace(/Ö/g, "OE").replace(/Ü/g, "UE").replace(/ß/g, "SS").replace(/[^A-Z0-9]/g, "");
  }

  // ---------- Ton ----------
  function ac() { if (!audio) { const A = window.AudioContext || window.webkitAudioContext; if (A) audio = new A(); } return audio; }
  function tone(f, t0, dur, type = "square", vol = 0.05) {
    const a = ac(); if (!a || !S.sound) return;
    const o = a.createOscillator(), g = a.createGain();
    o.type = type; o.frequency.value = f; g.gain.setValueAtTime(vol, a.currentTime + t0);
    g.gain.exponentialRampToValueAtTime(0.0001, a.currentTime + t0 + dur);
    o.connect(g).connect(a.destination); o.start(a.currentTime + t0); o.stop(a.currentTime + t0 + dur + 0.05);
  }
  const sfx = {
    key: () => tone(1800, 0, 0.03, "square", 0.015),
    ok: () => [523, 659, 784, 1046].forEach((f, i) => tone(f, i * 0.09, 0.18, "square", 0.04)),
    err: () => { tone(140, 0, 0.25, "sawtooth", 0.06); tone(110, 0.12, 0.3, "sawtooth", 0.05); },
    final: () => {
      const a = ac(); if (!a || !S.sound) return;
      const len = a.sampleRate * 4, buf = a.createBuffer(1, len, a.sampleRate), d = buf.getChannelData(0);
      for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * Math.min(1, i / (a.sampleRate * 1.2)) * Math.max(0, 1 - i / len);
      const n = a.createBufferSource(), f = a.createBiquadFilter(), g = a.createGain();
      n.buffer = buf; f.type = "bandpass"; f.frequency.value = 900; f.Q.value = 0.6; g.gain.value = 0.25;
      n.connect(f).connect(g).connect(a.destination); n.start();
      [[392, 0.4], [523, 0.7], [659, 1.0], [784, 1.3], [1046, 1.6]].forEach(([fr, t]) => tone(fr, t + 0.6, 0.5, "triangle", 0.07));
    },
  };

  // ---------- Darstellung ----------
  function renderSteps() {
    const cur = S.solved.length + 1;
    $("#steps").innerHTML = D.syms.map((s, i) => {
      const n = i + 1, cls = n < cur ? "done" : n === cur ? "now" : "";
      return `<div class="step ${cls}" title="Sicherheitsstufe ${n}">${n < cur ? s : n === cur ? "?" : "·"}<small>STUFE ${n}</small></div>`;
    }).join("");
    $("#barfill").style.width = Math.min(100, (S.solved.length / 6) * 100) + "%";
    $("#stagelabel").textContent = cur <= 6 ? `SICHERHEITSSTUFE ${cur} VON 6 · ${NAMES[cur - 1].toUpperCase()}` : "ALLE STUFEN ÜBERWUNDEN";
  }

  async function render(anim) {
    const cur = S.solved.length + 1;
    if (cur >= 7) return finale(anim);
    renderSteps();
    let html = cur === 1 ? D.stage1 : await decrypt(cur, S.solved[cur - 2]);
    const c = $("#content");
    c.innerHTML = html;
    if (anim) { c.classList.remove("unlock"); void c.offsetWidth; c.classList.add("unlock"); }
    // Hinweise wiederherstellen
    const used = S.hints[cur] || [];
    c.querySelectorAll(".hint").forEach((b) => {
      const i = +b.dataset.i;
      if (used.includes(i)) { b.classList.add("used"); $(`#h${cur}-${i}`).hidden = false; }
      b.disabled = i > 0 && !used.includes(i - 1) && !used.includes(i);
    });
    $("#code").value = ""; $("#code").placeholder = cur === 1 ? "_ _ _ _ _ _ _ _ 17" : cur === 3 ? "_ _ _ _" : "Kennwort";
    $("#code").inputMode = cur === 3 ? "numeric" : "text";
  }

  function finale(anim) {
    document.body.classList.add("final");
    $("#terminal").hidden = true; $("#boot").hidden = true;
    const f = $("#finale");
    decrypt(7, S.solved[5]).then((html) => {
      f.innerHTML = html; f.hidden = false;
      $("#replay").onclick = () => { f.innerHTML = ""; setTimeout(() => finale(true), 50); };
      if (anim !== false) { setTimeout(confetti, 2100); sfx.final(); }
      window.scrollTo(0, 0);
    });
  }

  // ---------- Konfetti ----------
  function confetti() {
    const cv = $("#confetti"), x = cv.getContext("2d");
    const W = (cv.width = innerWidth * devicePixelRatio), H = (cv.height = innerHeight * devicePixelRatio);
    const P = Array.from({ length: 220 }, () => ({
      x: Math.random() * W, y: -Math.random() * H * 0.6, w: (6 + Math.random() * 8) * devicePixelRatio, h: (10 + Math.random() * 12) * devicePixelRatio,
      vy: (2 + Math.random() * 3.5) * devicePixelRatio, vx: (Math.random() - 0.5) * 2 * devicePixelRatio, r: Math.random() * 6, vr: (Math.random() - 0.5) * 0.25,
      c: Math.random() < 0.62 ? "#FDE100" : Math.random() < 0.5 ? "#111" : "#fff",
    }));
    const t0 = performance.now();
    (function frame(t) {
      x.clearRect(0, 0, W, H);
      P.forEach((p) => {
        p.y += p.vy; p.x += p.vx + Math.sin((t + p.r * 300) / 400) * 0.6; p.r += p.vr;
        x.save(); x.translate(p.x, p.y); x.rotate(p.r); x.fillStyle = p.c; x.fillRect(-p.w / 2, -p.h / 2, p.w, p.h * Math.abs(Math.cos(p.r))); x.restore();
      });
      if (t - t0 < 7000) requestAnimationFrame(frame); else x.clearRect(0, 0, W, H);
    })(t0);
  }

  // ---------- Eingabe ----------
  function msg(t, cls) { const m = $("#msg"); m.textContent = t; m.className = cls || ""; }
  const DENY = ["ZUGRIFF VERWEIGERT. Code ungültig.", "ZUGRIFF VERWEIGERT. Prüfe deine Lösung noch einmal.", "FEHLER 403 – dieser Code öffnet nichts. Vielleicht hilft ein Hinweis?"];
  let fails = 0;
  let submitting = false;

  async function submit(ev) {
    ev.preventDefault();
    const cur = S.solved.length + 1; if (cur > 6 || submitting) return;
    submitting = true; $("#go").disabled = true;
    try {
    const v = norm($("#code").value);
    if (!v) { msg("Bitte einen Code eingeben.", "err"); return; }
    const hv = hex(await sha("FA17-check|" + v));
    const idx = D.check.indexOf(hv);
    if (idx === cur - 1) {
      S.solved.push(v); save(); fails = 0;
      msg(`✔ ZUGANG GEWÄHRT – Sicherheitsstufe ${cur} überwunden.`, "ok"); sfx.ok();
      await new Promise((resolve) => setTimeout(resolve, 700));
      msg(""); await render(true);
      return;
    }
    sfx.err();
    const f = $("#codeform"); f.classList.remove("shake"); void f.offsetWidth; f.classList.add("shake");
    if (idx >= 0 && idx < cur - 1) msg("Dieser Code wurde bereits verwendet. Gesucht ist der Code der aktuellen Sicherheitsstufe.", "err");
    else if (idx > cur - 1) msg("Erstaunlich … dieser Code gehört zu einer späteren Stufe. Löse zuerst die aktuelle.", "err");
    else msg(DENY[Math.min(fails++, DENY.length - 1)], "err");
    } catch (e) { msg("Technischer Fehler: " + e.message, "err"); console.error(e); }
    finally { submitting = false; $("#go").disabled = false; }
  }

  document.addEventListener("click", (e) => {
    const b = e.target.closest(".hint"); if (!b || b.disabled) return;
    const n = +b.dataset.stage, i = +b.dataset.i;
    S.hints[n] = S.hints[n] || []; if (!S.hints[n].includes(i)) S.hints[n].push(i); save();
    b.classList.add("used"); $(`#h${n}-${i}`).hidden = false;
    const nx = document.querySelector(`.hint[data-stage="${n}"][data-i="${i + 1}"]`); if (nx) nx.disabled = false;
    sfx.key();
  });

  // ---------- Boot ----------
  async function boot() {
    const log = $("#boot pre") || $("#bootlog");
    const lines = ["ERMITTLUNGSZENTRALE – SYSTEMSTART", "Speicher prüfen ........... OK", "Archivserver verbinden .... OK", "Akte FA-17 suchen ......... GEFUNDEN", "Status .................... GESPERRT", "", "Ermittlerzugang: BEREIT", ""];
    for (const l of lines) {
      for (const ch of l) { log.textContent += ch; if (Math.random() < 0.3) sfx.key(); await new Promise((r) => setTimeout(r, 14)); }
      log.textContent += "\n"; await new Promise((r) => setTimeout(r, 120));
    }
    await new Promise((r) => setTimeout(r, 400));
  }

  async function start() {
    $("#sound").textContent = "TON: " + (S.sound ? "AN" : "AUS");
    if (!window.crypto || !crypto.subtle) {
      $("#boot").hidden = false; $("#bootlog").textContent = "FEHLER: Diese Seite muss über https geöffnet werden.\n(Adresse: frankhx81.github.io/fallakte17)"; return;
    }
    if (S.solved.length >= 6) return finale(false);
    if (!S.booted) { await boot(); S.booted = true; save(); }
    $("#boot").hidden = true; $("#terminal").hidden = false;
    await render(true);
  }

  $("#codeform").addEventListener("submit", submit);
  $("#code").addEventListener("input", () => sfx.key());
  $("#sound").addEventListener("click", () => { S.sound = !S.sound; save(); ac() && audio.resume && audio.resume(); $("#sound").textContent = "TON: " + (S.sound ? "AN" : "AUS"); if (S.sound) sfx.ok(); });
  $("#reset").addEventListener("click", () => {
    if (confirm("Spielstand wirklich zurücksetzen? Alle gelösten Stufen und Hinweise werden gelöscht.")) { localStorage.removeItem(KEY); location.reload(); }
  });
  start().catch((e) => { msg("Technischer Fehler: " + e.message, "err"); console.error(e); });
})();

