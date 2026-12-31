(() => {
  "use strict";
  const byId = id => document.getElementById(id);
  const surprise = byId("surprise");
  const particles = byId("particles");
  const stageNames = ["tree", "unwrap", "envelope", "letter", "final", "quiz", "next"];
  let currentStage = null;
  let finishing = false;
  let cutDone = false;
  let cutProgress = 0;
  let readingReady = false;
  let reachedEnd = false;
  let countdownStarted = false;

  function setStage(name) {
    currentStage = name;
    surprise.dataset.stage = name;
    stageNames.forEach(stage => { byId("stage-" + stage).hidden = stage !== name; });
    if (name === "tree") populateParticles(false);
    if (name === "letter") beginReading();
    if (name === "final") {
      populateParticles(true);
      document.dispatchEvent(new CustomEvent("christmas:fire-stage"));
    }
    if (name === "quiz") {
      populateParticles("quiz");
      document.dispatchEvent(new CustomEvent("christmas:quiz-stage"));
    }
    if (name === "next") {
      populateParticles("ending");
      document.dispatchEvent(new CustomEvent("christmas:ending-stage"));
    }
  }

  function populateParticles(finale) {
    particles.replaceChildren();
    const fragment = document.createDocumentFragment();
    const total = finale === "ending" ? 90 : finale === "quiz" ? 70 : finale ? 85 : 82;
    for (let i = 0; i < total; i++) {
      const el = document.createElement("span");
      el.className = "particle";
      const kind = finale === "ending" ? (i % 5 === 0 ? "M" : i % 5 === 1 ? "D" : i % 5 === 2 ? "❄" : "•") : finale === "quiz" ? (i % 3 === 0 ? "D" : "♥") : finale ? (i % 4 === 0 ? "D" : i % 4 === 1 ? "♥" : i % 4 === 2 ? "❄" : "•") : (i % 6 === 0 ? "♥" : (i % 3 === 0 ? "❄" : "•"));
      const time = 6 + Math.random() * 10;
      const isSnow = kind === "❄" || kind === "•";
      el.textContent = kind;
      el.style.setProperty("--left", Math.random() * 100 + "%");
      el.style.setProperty("--size", (isSnow ? 5 + Math.random() * 12 : 13 + Math.random() * 21) + "px");
      el.style.setProperty("--time", time + "s");
      el.style.setProperty("--delay", (-Math.random() * time) + "s");
      el.style.setProperty("--drift", (-50 + Math.random() * 100) + "px");
      el.style.setProperty("--turn", (-130 + Math.random() * 260) + "deg");
      el.style.setProperty("--opacity", (isSnow ? .35 + Math.random() * .52 : .45 + Math.random() * .49).toFixed(2));
      el.style.setProperty("--color", isSnow ? (i % 2 ? "#ffffff" : "#fff0d7") : (kind === "D" || kind === "M") ? (kind === "D" ? "#ffb4bb" : "#ffd9b2") : ["#ff668e", "#fa375d", "#ffb4bb", "#ffddac"][i % 4]);
      fragment.appendChild(el);
    }
    particles.appendChild(fragment);
  }

  document.addEventListener("christmas:unlock", () => {
    if (currentStage) return;
    byId("lock-screen").hidden = true;
    surprise.hidden = false;
    setStage("tree");
  });

  document.addEventListener("christmas:open-quiz", () => {
    if (currentStage === "final") setStage("quiz");
  });

  document.addEventListener("christmas:next-step", () => {
    if (currentStage === "quiz") setStage("next");
  });

  byId("gift-start").addEventListener("click", () => {
    if (currentStage !== "tree") return;
    setStage("unwrap");
  });

  /* Track the finger or mouse and move the actual layer along with it.
     Releasing beyond the required travel removes it. Keyboard uses Enter or Space. */
  function movableLayer(el, {threshold, onComplete, stage, guide}) {
    let active = false, done = false, x0 = 0, y0 = 0, dx = 0, dy = 0;
    function visual(x, y) {
      const rotation = Math.max(-22, Math.min(22, x / 7));
      el.style.transform = "translate3d(" + x + "px," + y + "px,0) rotate(" + rotation + "deg)";
    }
    function reset() {
      active = false;
      el.style.transition = "transform .24s ease";
      visual(0, 0);
      setTimeout(() => { if (!active && !done) el.style.transition = ""; }, 260);
    }
    function complete(x, y) {
      if (done || currentStage !== stage) return;
      done = true;
      active = false;
      const directionX = Math.abs(x) > 20 ? Math.sign(x) : 1;
      const directionY = Math.abs(y) > 20 ? Math.sign(y) : -1;
      el.style.transition = "transform .38s cubic-bezier(.2,.7,.3,1), opacity .35s ease";
      visual(x + directionX * 185, y + directionY * 100);
      el.style.opacity = "0";
      el.style.pointerEvents = "none";
      setTimeout(() => { el.hidden = true; onComplete(); }, 390);
    }
    el.addEventListener("pointerdown", e => {
      if (done || currentStage !== stage || (e.pointerType === "mouse" && e.button !== 0)) return;
      active = true; dx = 0; dy = 0; x0 = e.clientX; y0 = e.clientY;
      el.style.transition = "none";
      el.setPointerCapture?.(e.pointerId);
    });
    el.addEventListener("pointermove", e => {
      if (!active) return;
      dx = e.clientX - x0; dy = e.clientY - y0;
      visual(dx, dy);
    });
    el.addEventListener("pointerup", e => {
      if (!active) return;
      dx = e.clientX - x0; dy = e.clientY - y0;
      if (Math.hypot(dx, dy) >= threshold) complete(dx, dy);
      else { if (guide) guide(); reset(); }
    });
    el.addEventListener("pointercancel", () => { if (active) reset(); });
    el.addEventListener("click", e => {
      /* Keyboard activation is accessible without requiring a physical drag. */
      if (e.detail === 0) complete(0, -threshold);
    });
  }

  movableLayer(byId("wrap-drag"), {
    threshold: 67,
    stage: "unwrap",
    guide: () => { byId("wrap-instruction").textContent = "اسحبي الغلاف شويّة أكثر، راح تنفتح الهدية."; },
    onComplete: () => {
      if (finishing) return;
      finishing = true;
      byId("unwrap-stack").classList.add("open");
      byId("wrap-instruction").textContent = "انفتحت الهدية! ♥";
      setTimeout(() => setStage("envelope"), 850);
    }
  });

  const scissors = byId("scissors");
  const envelopeZone = byId("envelope-zone");
  const cutline = byId("cutline");
  let scissorsActive = false, scissorStart = 0, startProgress = 0;
  function trackLength() {
    return Math.max(90, cutline.getBoundingClientRect().width - 30);
  }
  function drawCut(progress) {
    cutProgress = Math.max(0, Math.min(1, progress));
    scissors.style.setProperty("--scissor-x", (-trackLength() * cutProgress) + "px");
    cutline.style.setProperty("--cut", (cutProgress * 100) + "%");
  }
  function finishCut() {
    if (cutDone || currentStage !== "envelope") return;
    cutDone = true;
    scissorsActive = false;
    drawCut(1);
    envelopeZone.classList.add("cut");
    scissors.hidden = true;
    cutline.hidden = true;
    byId("cut-label").hidden = true;
    byId("envelope-instruction").textContent = "هسه اسحبي الورقة من الظرف واقريها.";
    byId("envelope-hint").innerHTML = '<span>↑</span> اسحبي الورقة';
    setTimeout(() => { byId("letter-pull").hidden = false; }, 280);
  }
  scissors.addEventListener("pointerdown", e => {
    if (cutDone || currentStage !== "envelope" || (e.pointerType === "mouse" && e.button !== 0)) return;
    scissorsActive = true; scissorStart = e.clientX; startProgress = cutProgress;
    scissors.setPointerCapture?.(e.pointerId);
  });
  scissors.addEventListener("pointermove", e => {
    if (!scissorsActive) return;
    drawCut(startProgress + (scissorStart - e.clientX) / trackLength());
    if (cutProgress >= .83) finishCut();
  });
  scissors.addEventListener("pointerup", () => { scissorsActive = false; if (cutProgress >= .83) finishCut(); });
  scissors.addEventListener("pointercancel", () => { scissorsActive = false; });
  scissors.addEventListener("click", e => { if (e.detail === 0) finishCut(); });
  scissors.addEventListener("keydown", e => {
    if (e.key === "ArrowLeft") {
      e.preventDefault(); drawCut(cutProgress + .17); if (cutProgress >= .83) finishCut();
    }
  });
  window.addEventListener("resize", () => { if (currentStage === "envelope" && !cutDone) drawCut(cutProgress); });

  movableLayer(byId("letter-pull"), {
    threshold: 56,
    stage: "envelope",
    guide: () => { byId("envelope-instruction").textContent = "اسحبي الورقة شويّة أكثر حتى تطلع من الظرف."; },
    onComplete: () => setStage("letter")
  });

  function beginReading() {
    readingReady = false; reachedEnd = false; countdownStarted = false;
    const paper = byId("letter-scroll");
    const footer = byId("read-footer");
    const timer = byId("countdown");
    timer.hidden = true;
    paper.scrollTop = 0;
    function checkBottom() {
      if (currentStage !== "letter") return;
      if (paper.scrollTop + paper.clientHeight >= paper.scrollHeight - 12) {
        reachedEnd = true;
        if (readingReady) startCountdown();
        else footer.textContent = "لحظات قليلة وننتقل للمفاجأة الجاية ♥";
      }
    }
    paper.addEventListener("scroll", checkBottom, {passive:true});
    requestAnimationFrame(checkBottom);
    setTimeout(() => {
      if (currentStage !== "letter") return;
      readingReady = true;
      checkBottom();
      if (reachedEnd) startCountdown();
      else footer.textContent = "كمّلي قراءة الرسالة حتى يبدي العد التنازلي.";
    }, 15000);
  }
  function startCountdown() {
    if (countdownStarted || currentStage !== "letter") return;
    countdownStarted = true;
    const timer = byId("countdown");
    const footer = byId("read-footer");
    let left = 10;
    timer.hidden = false;
    timer.textContent = String(left);
    footer.textContent = "المفاجأة الجاية راح تظهر خلال لحظات ♥";
    const interval = setInterval(() => {
      left--;
      timer.textContent = String(Math.max(0, left));
      if (left <= 0) {
        clearInterval(interval);
        setStage("final");
      }
    }, 1000);
  }
})();
