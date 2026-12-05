(function () {
  const body = document.body;
  const introScreen = document.getElementById("intro-screen");
  const startTrigger = document.getElementById("start-trigger");
  const heroButterfly = document.querySelector(".hero-butterfly");
  const pianoToggle = document.getElementById("piano-toggle");
  const pianoVolume = document.getElementById("piano-volume");
  const progressBar = document.getElementById("progress-bar");
  const heroSection = document.getElementById("hero");
  const railBtns = Array.from(document.querySelectorAll(".act-rail button"));
  const beats = Array.from(document.querySelectorAll("[data-beat]"));
  const choiceBtns = Array.from(document.querySelectorAll(".choice-butterfly[data-choice]"));
  const peekBtn = document.getElementById("peek-other-butterfly");
  const outcomeBox = document.getElementById("choice-outcome-box");
  const outcomeTitle = document.getElementById("outcome-title");
  const outcomeText = document.getElementById("outcome-text");
  const storyFooter = document.getElementById("story-footer");

  const CHOICE_STORAGE_KEY = "solemnLamentJusticeChoice";
  const SUPABASE_URL = "https://gkdifpzqivcdrcmunwus.supabase.co";
  const SUPABASE_KEY = "sb_publishable_NReO4OyOK_EwygAWSsQ2rw_5g2nd2uu";

  const JUSTICE_OUTCOMES = {
    moral: {
      title: "Moral Justice — The Compassion That Endures",
      text: "“Even through the heaviest grief, I will not become what I despise.” By choosing Moral Justice, Jogi refuses to let the ghosts of Rien, Shinji, Toshi, Arata, Kazutora, and Shoyo turn him into an executioner, honoring the final plea his mentor left behind before vanishing. The memories of laughter at the gym, the beach, the grand plaza, and every cold dessert waiting inside the fridge still ache like open wounds, yet he chooses restraint over vengeance—holding onto the fragile light of what it means to be a hero rather than a reaper. Each blue butterfly that spreads carries the sorrow without erasing his humanity, reminding us that judging doesn't mean destroying what can still be understood—even when the burden is too heavy."
    },
    absolute: {
      title: "Absolute Justice — The Weight of the Final Judgment",
      text: "“If mercy cannot bring them back, then judgment will answer for all of them.” By choosing Absolute Justice, Jogi stops fighting the voices whispering in the dark, answering the echoes of Kazutora's grief, the mocking wings around him, and the blood spilled by Akihiro with an unyielding verdict of his own. Every loss, every sleepless night at the cemetery, and every unfulfilled memory hardens into resolve until mercy feels like a luxury he can no longer afford. Red butterflies rise like a final verdict: there is no room for forgiveness or doubt—only the cold echo of what has been decided, carried through to the very end."
    }
  };

  let hasEntered = false;
  let currentPhase = "white";

  /* =========================================
     1. TRILHA DE PIANO SUAVE + SFX DE SELEÇÃO
  ========================================= */
  let audioCtx = null;
  let pianoBus = null;
  let sfxBus = null;
  let softFilter = null;
  let pianoTimer = null;
  let pianoPlaying = false;
  let noteStep = 0;

  const P = {
    A3: 220.00, B3: 246.94, C4: 261.63, D4: 293.66, E4: 329.63, F4: 349.23, G4: 392.00, A4: 440.00,
    B4: 493.88, C5: 523.25, D5: 587.33, E5: 659.25, F5: 698.46, G5: 783.99, A5: 880.00
  };

  const PIANO_SCORES = {
    white: {
      stepMs: 780,
      cutoff: 1200,
      notes: [
        { f: P.A4, c: P.E4, dur: 2.6, vel: 0.24 },
        { f: P.C5, c: null, dur: 2.2, vel: 0.19 },
        { f: P.B4, c: P.G4, dur: 2.5, vel: 0.21 },
        { f: P.E4, c: null, dur: 2.0, vel: 0.17 },
        { f: P.A4, c: P.F4, dur: 2.7, vel: 0.22 },
        { f: P.G4, c: null, dur: 2.2, vel: 0.18 },
        { f: P.E4, c: P.C4, dur: 3.0, vel: 0.22 },
        { f: P.D4, c: null, dur: 2.1, vel: 0.16 }
      ]
    },
    black: {
      stepMs: 860,
      cutoff: 980,
      notes: [
        { f: P.E4, c: P.A3, dur: 2.8, vel: 0.23 },
        { f: P.F4, c: null, dur: 2.3, vel: 0.18 },
        { f: P.E4, c: P.C4, dur: 2.6, vel: 0.21 },
        { f: P.D4, c: null, dur: 2.2, vel: 0.17 },
        { f: P.C4, c: P.F4, dur: 2.9, vel: 0.21 },
        { f: P.B3, c: null, dur: 2.4, vel: 0.18 },
        { f: P.A3, c: P.E4, dur: 3.2, vel: 0.23 },
        { f: P.C4, c: null, dur: 2.1, vel: 0.16 }
      ]
    },
    dual: {
      stepMs: 820,
      cutoff: 1250,
      notes: [
        { f: P.A4, c: P.C4, dur: 2.8, vel: 0.23 },
        { f: P.E5, c: P.G4, dur: 2.6, vel: 0.20 },
        { f: P.D5, c: null, dur: 2.3, vel: 0.18 },
        { f: P.C5, c: P.A4, dur: 2.8, vel: 0.22 },
        { f: P.B4, c: P.F4, dur: 2.7, vel: 0.20 },
        { f: P.A4, c: P.E4, dur: 3.2, vel: 0.23 },
        { f: P.E4, c: null, dur: 2.2, vel: 0.17 },
        { f: P.C4, c: P.A3, dur: 2.8, vel: 0.19 }
      ]
    }
  };

  function getSliderGain() {
    const val = pianoVolume ? Number(pianoVolume.value) / 100 : 0.55;
    return Math.max(0, Math.min(1, val)) * 1.4;
  }

  function ensurePianoAudio() {
    if (!audioCtx) {
      const AudioContextClass = window.AudioContext || window.webkitAudioContext;
      audioCtx = new AudioContextClass();

      softFilter = audioCtx.createBiquadFilter();
      softFilter.type = "lowpass";
      softFilter.frequency.setValueAtTime(1150, audioCtx.currentTime);
      softFilter.Q.setValueAtTime(0.6, audioCtx.currentTime);

      pianoBus = audioCtx.createGain();
      pianoBus.gain.setValueAtTime(0.0001, audioCtx.currentTime);

      sfxBus = audioCtx.createGain();
      const baseVol = pianoVolume ? Math.max(0.15, Number(pianoVolume.value) / 100) : 0.55;
      sfxBus.gain.setValueAtTime(baseVol * 0.55, audioCtx.currentTime);

      softFilter.connect(pianoBus);
      pianoBus.connect(audioCtx.destination);
      sfxBus.connect(audioCtx.destination);
    }
  }

  async function playHollowSelectSfx() {
    ensurePianoAudio();
    if (audioCtx.state === "suspended") {
      await audioCtx.resume();
    }

    const now = audioCtx.currentTime;

    const clickOsc = audioCtx.createOscillator();
    const clickGain = audioCtx.createGain();
    clickOsc.type = "triangle";
    clickOsc.frequency.setValueAtTime(1480, now);
    clickOsc.frequency.exponentialRampToValueAtTime(1975, now + 0.045);

    clickGain.gain.setValueAtTime(0.0001, now);
    clickGain.gain.linearRampToValueAtTime(0.22, now + 0.005);
    clickGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.18);

    clickOsc.connect(clickGain);
    clickGain.connect(sfxBus);
    clickOsc.start(now);
    clickOsc.stop(now + 0.2);

    const chimeOsc = audioCtx.createOscillator();
    const chimeGain = audioCtx.createGain();
    chimeOsc.type = "sine";
    chimeOsc.frequency.setValueAtTime(2960, now);
    chimeOsc.frequency.exponentialRampToValueAtTime(2637, now + 0.35);

    chimeGain.gain.setValueAtTime(0.0001, now);
    chimeGain.gain.linearRampToValueAtTime(0.11, now + 0.008);
    chimeGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.42);

    chimeOsc.connect(chimeGain);
    chimeGain.connect(sfxBus);
    chimeOsc.start(now);
    chimeOsc.stop(now + 0.45);

    const tailOsc = audioCtx.createOscillator();
    const tailFilter = audioCtx.createBiquadFilter();
    const tailGain = audioCtx.createGain();

    tailOsc.type = "sine";
    tailOsc.frequency.setValueAtTime(987.77, now + 0.015);

    tailFilter.type = "lowpass";
    tailFilter.frequency.setValueAtTime(2400, now);
    tailFilter.frequency.exponentialRampToValueAtTime(720, now + 0.65);

    tailGain.gain.setValueAtTime(0.0001, now + 0.015);
    tailGain.gain.linearRampToValueAtTime(0.14, now + 0.04);
    tailGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.68);

    tailOsc.connect(tailFilter);
    tailFilter.connect(tailGain);
    tailGain.connect(sfxBus);
    tailOsc.start(now + 0.015);
    tailOsc.stop(now + 0.72);
  }

  function playSoftPianoNote(freq, duration, velocity) {
    if (!freq || !audioCtx || !softFilter || velocity <= 0) return;
    const now = audioCtx.currentTime;

    const fundOsc = audioCtx.createOscillator();
    const overtoneOsc = audioCtx.createOscillator();
    const fundGain = audioCtx.createGain();
    const overtoneGain = audioCtx.createGain();

    fundOsc.type = "sine";
    fundOsc.frequency.setValueAtTime(freq, now);

    overtoneOsc.type = "triangle";
    overtoneOsc.frequency.setValueAtTime(freq * 2, now);

    fundGain.gain.setValueAtTime(0.0001, now);
    fundGain.gain.linearRampToValueAtTime(velocity, now + 0.025);
    fundGain.gain.exponentialRampToValueAtTime(velocity * 0.4, now + duration * 0.45);
    fundGain.gain.exponentialRampToValueAtTime(0.0001, now + duration);

    overtoneGain.gain.setValueAtTime(0.0001, now);
    overtoneGain.gain.linearRampToValueAtTime(velocity * 0.16, now + 0.012);
    overtoneGain.gain.exponentialRampToValueAtTime(0.0001, now + Math.min(0.6, duration * 0.35));

    fundOsc.connect(fundGain);
    overtoneOsc.connect(overtoneGain);
    fundGain.connect(softFilter);
    overtoneGain.connect(softFilter);

    fundOsc.start(now);
    overtoneOsc.start(now);
    fundOsc.stop(now + duration + 0.05);
    overtoneOsc.stop(now + duration + 0.05);
  }

  function syncPianoToneToPhase(phase) {
    if (!audioCtx || !softFilter) return;
    const score = PIANO_SCORES[phase] || PIANO_SCORES.white;
    const now = audioCtx.currentTime;
    softFilter.frequency.cancelScheduledValues(now);
    softFilter.frequency.exponentialRampToValueAtTime(score.cutoff, now + 0.6);
  }

  function stepPiano() {
    if (!pianoPlaying || !audioCtx) return;
    const score = PIANO_SCORES[currentPhase] || PIANO_SCORES.white;
    syncPianoToneToPhase(currentPhase);

    const item = score.notes[noteStep % score.notes.length];
    if (item.f) {
      playSoftPianoNote(item.f, item.dur, item.vel);
    }
    if (item.c) {
      playSoftPianoNote(item.c, item.dur * 1.05, item.vel * 0.6);
    }

    noteStep++;
    pianoTimer = setTimeout(stepPiano, score.stepMs);
  }

  function updatePianoButton() {
    if (!pianoToggle) return;
    pianoToggle.setAttribute("aria-pressed", String(pianoPlaying));
    pianoToggle.textContent = pianoPlaying ? "♪ PIANO: ON" : "♪ PIANO: OFF";
  }

  async function startPiano() {
    ensurePianoAudio();
    if (audioCtx.state === "suspended") {
      await audioCtx.resume();
    }

    const now = audioCtx.currentTime;
    const targetGain = Math.max(0.0001, getSliderGain());
    pianoPlaying = true;
    noteStep = 0;

    pianoBus.gain.cancelScheduledValues(now);
    pianoBus.gain.setValueAtTime(Math.max(0.0001, pianoBus.gain.value), now);
    pianoBus.gain.linearRampToValueAtTime(targetGain, now + 0.25);

    clearTimeout(pianoTimer);
    stepPiano();
    updatePianoButton();
  }

  function stopPiano() {
    pianoPlaying = false;
    clearTimeout(pianoTimer);
    if (audioCtx && pianoBus) {
      const now = audioCtx.currentTime;
      pianoBus.gain.cancelScheduledValues(now);
      pianoBus.gain.setValueAtTime(Math.max(0.0001, pianoBus.gain.value), now);
      pianoBus.gain.exponentialRampToValueAtTime(0.0001, now + 0.25);
    }
    updatePianoButton();
  }

  if (pianoToggle) {
    pianoToggle.addEventListener("click", () => {
      if (pianoPlaying) {
        stopPiano();
      } else {
        startPiano();
      }
    });
  }

  if (pianoVolume) {
    pianoVolume.addEventListener("input", () => {
      const vol = Number(pianoVolume.value);
      if (audioCtx && sfxBus) {
        sfxBus.gain.setTargetAtTime((vol / 100) * 0.55, audioCtx.currentTime, 0.03);
      }
      if (vol === 0 && pianoPlaying) {
        stopPiano();
        return;
      }
      if (vol > 0 && !pianoPlaying && hasEntered) {
        startPiano();
        return;
      }
      if (audioCtx && pianoBus && pianoPlaying) {
        const now = audioCtx.currentTime;
        pianoBus.gain.cancelScheduledValues(now);
        pianoBus.gain.setTargetAtTime(Math.max(0.0001, getSliderGain()), now, 0.04);
      }
    });
  }

  /* =========================================
     2. CANVAS & MOTOR DAS BORBOLETAS
  ========================================= */
  const canvas = document.getElementById("butterfly-canvas");
  const ctx = canvas.getContext("2d");
  let w = 0;
  let h = 0;

  const ambientButterflies = [];
  const burstButterflies = [];
  const AMBIENT_COUNT = 54;

  function resize() {
    w = window.innerWidth;
    h = window.innerHeight;
    canvas.width = w;
    canvas.height = h;
  }

  function createAmbientButterfly(index, phase) {
    const side = index % 2 === 0 ? "white" : "black";
    let color = "white";
    let x = Math.random() * w;

    if (phase === "white") {
      color = "white";
    } else if (phase === "black") {
      color = "black";
    } else {
      color = side;
      x = color === "white"
        ? Math.random() * (w * 0.47)
        : w * 0.53 + Math.random() * (w * 0.47);
    }

    return {
      index,
      color,
      x,
      y: Math.random() * h,
      vx: (Math.random() - 0.5) * 0.65,
      vy: -0.35 - Math.random() * 0.55,
      size: 7 + Math.random() * 7,
      flapSpeed: 0.08 + Math.random() * 0.07,
      flapOffset: Math.random() * Math.PI * 2,
      tilt: (Math.random() - 0.5) * 0.5,
      alpha: 0.55 + Math.random() * 0.4
    };
  }

  function seedAmbientButterflies(phase) {
    ambientButterflies.length = 0;
    for (let i = 0; i < AMBIENT_COUNT; i++) {
      ambientButterflies.push(createAmbientButterfly(i, phase));
    }
  }

  function reconfigureAmbientButterflies(phase) {
    for (let i = 0; i < ambientButterflies.length; i++) {
      const b = ambientButterflies[i];
      if (phase === "white") {
        b.color = "white";
      } else if (phase === "black") {
        b.color = "black";
      } else {
        b.color = b.index % 2 === 0 ? "white" : "black";
      }
    }
  }

  function spawnColoredBurst(originX, originY, color) {
    const BURST_COUNT = 46;
    for (let i = 0; i < BURST_COUNT; i++) {
      const angle = (Math.PI * 2 * i) / BURST_COUNT + (Math.random() - 0.5) * 0.35;
      const speed = 2.4 + Math.random() * 6.2;
      const resolvedColor = color === "dual" ? (i % 2 === 0 ? "white" : "black") : color;
      burstButterflies.push({
        color: resolvedColor,
        x: originX + (Math.random() - 0.5) * 18,
        y: originY + (Math.random() - 0.5) * 18,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed - 0.6,
        drag: 0.968,
        size: 5 + Math.random() * 6.5,
        flapSpeed: 0.22 + Math.random() * 0.14,
        flapOffset: Math.random() * Math.PI * 2,
        tilt: angle + Math.PI / 2,
        alpha: 0.95,
        life: 0,
        maxLife: 95 + Math.floor(Math.random() * 45)
      });
    }
  }

  function drawButterfly(b, time) {
    const flap = Math.abs(Math.sin(time * b.flapSpeed + b.flapOffset));
    const wingSpan = b.size * (0.28 + flap * 0.72);
    const wingHeight = b.size * 1.15;

    ctx.save();
    ctx.translate(b.x, b.y);
    ctx.rotate(b.tilt + Math.sin(time * 0.02 + b.flapOffset) * 0.15);
    ctx.globalAlpha = Math.max(0, b.alpha);

    if (b.color === "white") {
      ctx.fillStyle = "#f5f5f7";
      ctx.strokeStyle = "rgba(255, 255, 255, 0.35)";
    } else if (b.color === "blue") {
      ctx.fillStyle = "#4ea8ff";
      ctx.strokeStyle = "rgba(160, 212, 255, 0.5)";
    } else if (b.color === "red") {
      ctx.fillStyle = "#ff4d5a";
      ctx.strokeStyle = "rgba(255, 165, 172, 0.5)";
    } else if (b.color === "purple") {
      ctx.fillStyle = "#a855f7";
      ctx.strokeStyle = "rgba(216, 180, 254, 0.55)";
    } else {
      ctx.fillStyle = "#0b0b0e";
      ctx.strokeStyle = "rgba(235, 235, 245, 0.38)";
    }
    ctx.lineWidth = 1;

    ctx.beginPath();
    ctx.ellipse(-wingSpan * 0.55, -wingHeight * 0.22, wingSpan * 0.55, wingHeight * 0.42, -0.35, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    ctx.beginPath();
    ctx.ellipse(-wingSpan * 0.42, wingHeight * 0.28, wingSpan * 0.4, wingHeight * 0.32, 0.35, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    ctx.beginPath();
    ctx.ellipse(wingSpan * 0.55, -wingHeight * 0.22, wingSpan * 0.55, wingHeight * 0.42, 0.35, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    ctx.beginPath();
    ctx.ellipse(wingSpan * 0.42, wingHeight * 0.28, wingSpan * 0.4, wingHeight * 0.32, -0.35, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    ctx.fillRect(-0.8, -wingHeight * 0.45, 1.6, wingHeight * 0.9);

    ctx.restore();
  }

  let tick = 0;
  function animate() {
    tick++;
    ctx.clearRect(0, 0, w, h);

    if (hasEntered) {
      for (let i = 0; i < ambientButterflies.length; i++) {
        const b = ambientButterflies[i];

        if (currentPhase === "dual") {
          const targetMinX = b.color === "white" ? 16 : w * 0.52;
          const targetMaxX = b.color === "white" ? w * 0.48 : w - 16;

          if (b.x < targetMinX) b.vx += 0.04;
          if (b.x > targetMaxX) b.vx -= 0.04;
        }

        b.vx += Math.sin(tick * 0.015 + b.flapOffset) * 0.008;
        b.vx = Math.max(-1.1, Math.min(1.1, b.vx));

        b.x += b.vx;
        b.y += b.vy;

        if (b.y < -25) {
          b.y = h + 25;
          if (currentPhase === "dual") {
            b.x = b.color === "white"
              ? Math.random() * (w * 0.46)
              : w * 0.54 + Math.random() * (w * 0.46);
          } else {
            b.x = Math.random() * w;
          }
        }

        if (currentPhase !== "dual") {
          if (b.x < -25) b.x = w + 25;
          if (b.x > w + 25) b.x = -25;
        }

        drawButterfly(b, tick);
      }
    }

    for (let i = burstButterflies.length - 1; i >= 0; i--) {
      const p = burstButterflies[i];
      p.life++;
      p.vx *= p.drag;
      p.vy = p.vy * p.drag - 0.025;
      p.x += p.vx;
      p.y += p.vy;

      const progress = p.life / p.maxLife;
      p.alpha = progress < 0.65 ? 0.95 : 0.95 * (1 - (progress - 0.65) / 0.35);

      drawButterfly(p, tick);

      if (p.life >= p.maxLife) {
        burstButterflies.splice(i, 1);
      }
    }

    requestAnimationFrame(animate);
  }

  /* =========================================
     3. ESCOLHA FINAL + SUPABASE + PEEK + SECRET RESET
  ========================================= */
  let lockedChoice = null;
  let showingOtherPath = false;

  function applyChoiceLock(chosenKey) {
    lockedChoice = chosenKey;
    choiceBtns.forEach((btn) => {
      const isChosen = btn.getAttribute("data-choice") === chosenKey;
      btn.disabled = true;
      btn.classList.toggle("dimmed", !isChosen);
      btn.classList.add("locked-vote");
    });

    if (peekBtn) {
      peekBtn.hidden = false;
      updatePeekLabel();
    }
  }

  function updatePeekLabel() {
    if (!peekBtn) return;
    const label = peekBtn.querySelector(".choice-hover-label");
    if (label) {
      label.textContent = showingOtherPath ? "Return to your path" : "See the other path";
    }
    peekBtn.setAttribute(
      "aria-label",
      showingOtherPath ? "Return to your chosen outcome" : "See the other outcome"
    );
  }

  function getOrCreateTallyElement() {
    if (!outcomeBox) return null;
    let tallyEl = document.getElementById("choice-tally");
    if (!tallyEl) {
      tallyEl = document.createElement("p");
      tallyEl.id = "choice-tally";
      tallyEl.style.fontFamily = "var(--font-title)";
      tallyEl.style.fontSize = "0.78rem";
      tallyEl.style.letterSpacing = "0.14em";
      tallyEl.style.opacity = "0.75";
      tallyEl.style.marginTop = "1rem";
      outcomeBox.appendChild(tallyEl);
    }
    return tallyEl;
  }

  async function refreshJusticeTally() {
    const tallyEl = getOrCreateTallyElement();
    if (!tallyEl) return;

    try {
      const res = await fetch(`${SUPABASE_URL}/rest/v1/justice_choices?select=choice`, {
        headers: {
          "apikey": SUPABASE_KEY,
          "Authorization": `Bearer ${SUPABASE_KEY}`
        }
      });
      if (!res.ok) return;

      const rows = await res.json();
      let moralCount = 0;
      let absoluteCount = 0;
      for (let i = 0; i < rows.length; i++) {
        if (rows[i].choice === "moral") moralCount++;
        if (rows[i].choice === "absolute") absoluteCount++;
      }
      tallyEl.textContent = `RECORDS — MORAL JUSTICE: ${moralCount} · ABSOLUTE JUSTICE: ${absoluteCount}`;
    } catch (_) {}
  }

  async function saveChoiceToSupabase(choiceKey) {
    try {
      const res = await fetch(`${SUPABASE_URL}/rest/v1/justice_choices`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "apikey": SUPABASE_KEY,
          "Authorization": `Bearer ${SUPABASE_KEY}`,
          "Prefer": "return=minimal"
        },
        body: JSON.stringify({ choice: choiceKey })
      });
      if (res.ok) {
        await refreshJusticeTally();
      }
    } catch (err) {
      console.warn("Could not save choice to Supabase:", err);
    }
  }

  function renderOutcome(choiceKey, animateBurst, originBtn, isAlternatePreview) {
    const data = JUSTICE_OUTCOMES[choiceKey];
    if (!data || !outcomeBox || !outcomeTitle || !outcomeText) return;

    outcomeTitle.textContent = isAlternatePreview
      ? `[UNWALKED PATH] ${data.title}`
      : data.title;
    outcomeText.textContent = data.text;
    outcomeBox.hidden = false;

    if (!isAlternatePreview) {
      applyChoiceLock(choiceKey);
      refreshJusticeTally();
    }

    if (animateBurst && originBtn) {
      if (!isAlternatePreview) {
        originBtn.classList.add("exploded");
        setTimeout(() => {
          originBtn.classList.remove("exploded");
        }, 700);
      }

      const rect = originBtn.getBoundingClientRect();
      const burstColor = isAlternatePreview
        ? "purple"
        : choiceKey === "moral"
          ? "blue"
          : "red";
      spawnColoredBurst(rect.left + rect.width / 2, rect.top + rect.height / 2, burstColor);
      playHollowSelectSfx();
    }
  }

  choiceBtns.forEach((btn) => {
    btn.addEventListener("click", () => {
      if (lockedChoice || btn.disabled) return;
      const choiceKey = btn.getAttribute("data-choice");
      if (!JUSTICE_OUTCOMES[choiceKey]) return;

      showingOtherPath = false;
      try {
        localStorage.setItem(CHOICE_STORAGE_KEY, choiceKey);
      } catch (_) {}

      renderOutcome(choiceKey, true, btn, false);
      saveChoiceToSupabase(choiceKey);
    });
  });

  if (peekBtn) {
    peekBtn.addEventListener("click", () => {
      if (!lockedChoice) return;
      showingOtherPath = !showingOtherPath;
      updatePeekLabel();

      const otherKey = lockedChoice === "moral" ? "absolute" : "moral";
      const displayKey = showingOtherPath ? otherKey : lockedChoice;
      renderOutcome(displayKey, true, peekBtn, showingOtherPath);
    });
  }

  try {
    const savedChoice = localStorage.getItem(CHOICE_STORAGE_KEY);
    if (savedChoice && JUSTICE_OUTCOMES[savedChoice]) {
      renderOutcome(savedChoice, false, null, false);
    }
  } catch (_) {}

  // Atalho secreto: 5 cliques rápidos no footer ("I'm tired...") liberam o voto local
  let footerClicks = 0;
  let footerResetTimer = null;

  if (storyFooter) {
    storyFooter.addEventListener("click", () => {
      footerClicks++;
      clearTimeout(footerResetTimer);
      footerResetTimer = setTimeout(() => {
        footerClicks = 0;
      }, 1500);

      if (footerClicks >= 5) {
        footerClicks = 0;
        try {
          localStorage.removeItem(CHOICE_STORAGE_KEY);
        } catch (_) {}
        lockedChoice = null;
        showingOtherPath = false;
        if (outcomeBox) outcomeBox.hidden = true;
        if (peekBtn) peekBtn.hidden = true;
        choiceBtns.forEach((btn) => {
          btn.disabled = false;
          btn.classList.remove("dimmed", "locked-vote", "exploded");
        });
      }
    });
  }

  /* =========================================
     4. TRANSIÇÃO DE ENTRADA ("TOUCH TO START.")
  ========================================= */
  if (startTrigger) {
    startTrigger.addEventListener("click", async () => {
      if (hasEntered) return;
      hasEntered = true;

      let originX = w / 2;
      let originY = h / 2;
      if (heroButterfly) {
        const rect = heroButterfly.getBoundingClientRect();
        originX = rect.left + rect.width / 2;
        originY = rect.top + rect.height / 2;
      }

      if (introScreen) introScreen.classList.add("bursting");
      spawnColoredBurst(originX, originY, "black");
      seedAmbientButterflies("white");

      await playHollowSelectSfx();
      startPiano();

      setTimeout(() => {
        body.setAttribute("data-entered", "true");
        window.scrollTo(0, 0);
        updateProgress();
      }, 220);
    });
  }

  /* =========================================
     5. PROGRESSO & OBSERVADORES DOS ATOS
  ========================================= */
  function updateProgress() {
    const scrollMax = document.documentElement.scrollHeight - window.innerHeight;
    const ratio = scrollMax > 0 ? Math.min(1, Math.max(0, window.scrollY / scrollMax)) : 0;
    progressBar.style.transform = "scaleX(" + ratio + ")";

    const heroHeight = heroSection ? heroSection.offsetHeight : window.innerHeight;
    body.classList.toggle("past-hero", hasEntered && window.scrollY > heroHeight * 0.45);
  }
  window.addEventListener("scroll", updateProgress, { passive: true });

  railBtns.forEach((btn) => {
    btn.addEventListener("click", () => {
      const target = document.getElementById(btn.getAttribute("data-go"));
      if (target) target.scrollIntoView({ behavior: "smooth", block: "start" });
    });
  });

  function setPhase(nextPhase) {
    if (currentPhase === nextPhase) return;
    currentPhase = nextPhase;
    body.setAttribute("data-phase", nextPhase);
    reconfigureAmbientButterflies(nextPhase);
    if (pianoPlaying) {
      syncPianoToneToPhase(nextPhase);
    }
  }

  const beatObserver = new IntersectionObserver(
    (entries) => {
      entries.forEach((entry) => {
        if (!entry.isIntersecting || !hasEntered) return;
        const phase = entry.target.getAttribute("data-phase");
        const act = entry.target.getAttribute("data-act");

        if (phase) setPhase(phase);

        railBtns.forEach((btn) => {
          btn.classList.toggle("on", btn.getAttribute("data-act") === act);
        });
      });
    },
    { rootMargin: "-35% 0px -45% 0px" }
  );
  beats.forEach((b) => beatObserver.observe(b));

  window.addEventListener("resize", () => {
    resize();
    updateProgress();
  });
  resize();
  animate();
})();