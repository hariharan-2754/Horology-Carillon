(() => {
  "use strict";

  // =========================================================================
  // CONSTANTS & CONFIGURATION
  // =========================================================================
  const CANVAS_W = 1100;
  const CANVAS_H = 640;
  const STORAGE_KEY = "g1365_horology_unlocked_level";
  const BELL_INTERACT_RADIUS = 82;
  const PLAYER_RADIUS = 16;
  const PLAYER_SPEED = 245;
  const CONVEYOR_SPEED = 115;

  const NOTE_COLORS = {
    C5: "#f2c96d",
    E5: "#6dd5f2",
    G5: "#7ae582",
    B5: "#e589f2",
  };

  // =========================================================================
  // WEB AUDIO ENGINE (Procedural Horological Synthesis)
  // =========================================================================
  class SoundEngine {
    constructor() {
      this.ctx = null;
      this.muted = false;
      this.unlocked = false;
    }

    unlock() {
      if (this.unlocked) return;
      const ctx = this.ensureContext();
      if (!ctx) return;
      try {
        const buf = ctx.createBuffer(1, 1, 22050);
        const src = ctx.createBufferSource();
        src.buffer = buf;
        src.connect(ctx.destination);
        src.start(0);
        this.unlocked = true;
      } catch {
        // Ignore if browser blocks before gesture
      }
    }

    ensureContext() {
      if (this.muted) return null;
      if (!this.ctx) {
        const AudioCtx = window.AudioContext || window.webkitAudioContext;
        if (!AudioCtx) return null;
        this.ctx = new AudioCtx();
      }
      if (this.ctx.state === "suspended") {
        this.ctx.resume().catch(() => {});
      }
      return this.ctx;
    }

    toggleMute() {
      this.muted = !this.muted;
      return this.muted;
    }

    playBell(freq) {
      const ctx = this.ensureContext();
      if (!ctx) return;
      const now = ctx.currentTime;

      // Metallic bell partials
      const partials = [
        { mult: 1.0, gain: 0.24, decay: 1.4 },
        { mult: 2.0, gain: 0.11, decay: 0.9 },
        { mult: 2.756, gain: 0.08, decay: 0.6 },
        { mult: 4.07, gain: 0.04, decay: 0.35 },
      ];

      partials.forEach((p) => {
        const osc = ctx.createOscillator();
        const g = ctx.createGain();
        osc.type = "sine";
        osc.frequency.setValueAtTime(freq * p.mult, now);
        g.gain.setValueAtTime(0.001, now);
        g.gain.exponentialRampToValueAtTime(p.gain, now + 0.012);
        g.gain.exponentialRampToValueAtTime(0.0001, now + p.decay);
        osc.connect(g).connect(ctx.destination);
        osc.start(now);
        osc.stop(now + p.decay + 0.05);
      });
    }

    playWrongNote() {
      const ctx = this.ensureContext();
      if (!ctx) return;
      const now = ctx.currentTime;
      [155, 164].forEach((f) => {
        const osc = ctx.createOscillator();
        const g = ctx.createGain();
        osc.type = "sawtooth";
        osc.frequency.setValueAtTime(f, now);
        osc.frequency.exponentialRampToValueAtTime(95, now + 0.22);
        g.gain.setValueAtTime(0.11, now);
        g.gain.exponentialRampToValueAtTime(0.0001, now + 0.25);
        osc.connect(g).connect(ctx.destination);
        osc.start(now);
        osc.stop(now + 0.28);
      });
    }

    playChordSuccess(freqs) {
      const ctx = this.ensureContext();
      if (!ctx) return;
      freqs.forEach((f, idx) => {
        setTimeout(() => this.playBell(f), idx * 75);
      });
    }

    playGateOpen() {
      const ctx = this.ensureContext();
      if (!ctx) return;
      const now = ctx.currentTime;
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = "triangle";
      osc.frequency.setValueAtTime(140, now);
      osc.frequency.exponentialRampToValueAtTime(420, now + 0.45);
      g.gain.setValueAtTime(0.16, now);
      g.gain.exponentialRampToValueAtTime(0.0001, now + 0.5);
      osc.connect(g).connect(ctx.destination);
      osc.start(now);
      osc.stop(now + 0.52);
    }

    playConveyorReverse() {
      const ctx = this.ensureContext();
      if (!ctx) return;
      const now = ctx.currentTime;
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = "square";
      osc.frequency.setValueAtTime(220, now);
      osc.frequency.setValueAtTime(160, now + 0.07);
      osc.frequency.setValueAtTime(260, now + 0.14);
      g.gain.setValueAtTime(0.08, now);
      g.gain.exponentialRampToValueAtTime(0.0001, now + 0.24);
      osc.connect(g).connect(ctx.destination);
      osc.start(now);
      osc.stop(now + 0.26);
    }

    playHazardWarn() {
      const ctx = this.ensureContext();
      if (!ctx) return;
      const now = ctx.currentTime;
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = "sine";
      osc.frequency.setValueAtTime(880, now);
      g.gain.setValueAtTime(0.05, now);
      g.gain.exponentialRampToValueAtTime(0.0001, now + 0.09);
      osc.connect(g).connect(ctx.destination);
      osc.start(now);
      osc.stop(now + 0.1);
    }

    playDamage() {
      const ctx = this.ensureContext();
      if (!ctx) return;
      const now = ctx.currentTime;
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = "sawtooth";
      osc.frequency.setValueAtTime(180, now);
      osc.frequency.exponentialRampToValueAtTime(55, now + 0.28);
      g.gain.setValueAtTime(0.2, now);
      g.gain.exponentialRampToValueAtTime(0.0001, now + 0.3);
      osc.connect(g).connect(ctx.destination);
      osc.start(now);
      osc.stop(now + 0.32);
    }

    playLevelComplete() {
      const ctx = this.ensureContext();
      if (!ctx) return;
      const notes = [523.25, 659.25, 783.99, 1046.5];
      notes.forEach((f, idx) => {
        setTimeout(() => this.playBell(f), idx * 110);
      });
    }
  }

  // =========================================================================
  // LEVEL DEFINITIONS
  // =========================================================================
  function createLevelData(levelNum) {
    if (levelNum === 1) {
      return {
        id: 1,
        name: "Chamber I: Two-Node Carillon",
        subtitle: "Strike C5 then G5 to unlock the Acoustic Gate",
        playerStart: { x: 135, y: 320 },
        targetChord: ["C5", "G5"],
        bells: [
          { id: "b1", note: "C5", freq: 523.25, x: 325, y: 205, radius: 28, pulse: 0 },
          { id: "b2", note: "G5", freq: 783.99, x: 645, y: 425, radius: 28, pulse: 0 },
        ],
        conveyors: [
          // Gentle central conveyor to teach conveyor push & 3-strike reversal
          { x: 405, y: 285, w: 200, h: 70, vx: 1, vy: 0, baseVx: 1, baseVy: 0 },
        ],
        walls: [
          // Decorative brass structural blocks framing the chamber
          { x: 245, y: 80, w: 42, h: 90 },
          { x: 245, y: 470, w: 42, h: 90 },
          { x: 740, y: 80, w: 42, h: 155 },
          { x: 740, y: 405, w: 42, h: 155 },
        ],
        coils: [
          // Dormant/inactive slipping mainspring coils in Level 1
          { x: 505, y: 145, active: false, baseRadius: 24, maxRadius: 24, phase: 0, state: "DORMANT", timer: 0 },
          { x: 505, y: 495, active: false, baseRadius: 24, maxRadius: 24, phase: 0, state: "DORMANT", timer: 0 },
        ],
        gate: { x: 845, y: 245, w: 32, h: 150, open: false, openProgress: 0 },
        exit: { x: 975, y: 320, radius: 34 },
        bgGears: [
          { x: 210, y: 320, r: 120, teeth: 18, speed: 0.25, color: "#2b2014" },
          { x: 510, y: 320, r: 155, teeth: 22, speed: -0.18, color: "#241a10" },
          { x: 820, y: 320, r: 125, teeth: 18, speed: 0.22, color: "#2b2014" },
        ],
        hints: [
          { x: 175, y: 120, text: "WASD / Arrows to Move" },
          { x: 325, y: 148, text: "1st: Strike C5 (Space / Click)" },
          { x: 645, y: 482, text: "2nd: Strike G5 to Ring Chord" },
          { x: 505, y: 190, text: "Mainspring Coils: DORMANT" },
        ],
      };
    }

    // LEVEL 2: ADVANCED MULTI-NODE STAGE
    return {
      id: 2,
      name: "Chamber II: Mainspring Escapement",
      subtitle: "Ring C5 → E5 → G5 → B5. Every 3rd strike reverses conveyors!",
      playerStart: { x: 115, y: 320 },
      targetChord: ["C5", "E5", "G5", "B5"],
      bells: [
        { id: "b1", note: "C5", freq: 523.25, x: 225, y: 145, radius: 26, pulse: 0 },
        { id: "b2", note: "E5", freq: 659.25, x: 585, y: 145, radius: 26, pulse: 0 },
        { id: "b3", note: "G5", freq: 783.99, x: 585, y: 495, radius: 26, pulse: 0 },
        { id: "b4", note: "B5", freq: 987.77, x: 225, y: 495, radius: 26, pulse: 0 },
      ],
      conveyors: [
        // Top conveyor pushes right initially; reverses on 3rd strike
        { x: 315, y: 115, w: 185, h: 60, vx: 1, vy: 0, baseVx: 1, baseVy: 0 },
        // Center main bridge pushes right initially; reverses on 3rd strike
        { x: 335, y: 290, w: 390, h: 60, vx: 1, vy: 0, baseVx: 1, baseVy: 0 },
        // Bottom conveyor pushes left initially; reverses on 3rd strike
        { x: 315, y: 465, w: 185, h: 60, vx: -1, vy: 0, baseVx: -1, baseVy: 0 },
      ],
      walls: [
        // Inner watch-plate dividers creating lanes & choke points
        { x: 290, y: 210, w: 36, h: 85 },
        { x: 290, y: 345, w: 36, h: 85 },
        { x: 495, y: 210, w: 36, h: 55 },
        { x: 495, y: 375, w: 36, h: 55 },
        { x: 755, y: 80, w: 38, h: 165 },
        { x: 755, y: 395, w: 38, h: 165 },
      ],
      coils: [
        // Active slipping mainspring coils with staggered cycles
        { x: 408, y: 235, active: true, baseRadius: 20, maxRadius: 56, phase: 0.0, state: "IDLE", timer: 1.6, cycleOffset: 0.0 },
        { x: 665, y: 320, active: true, baseRadius: 20, maxRadius: 58, phase: 0.0, state: "IDLE", timer: 1.6, cycleOffset: 1.2 },
        { x: 408, y: 405, active: true, baseRadius: 20, maxRadius: 56, phase: 0.0, state: "IDLE", timer: 1.6, cycleOffset: 2.3 },
      ],
      gate: { x: 855, y: 245, w: 32, h: 150, open: false, openProgress: 0 },
      exit: { x: 980, y: 320, radius: 34 },
      bgGears: [
        { x: 220, y: 180, r: 105, teeth: 16, speed: 0.3, color: "#2b2014" },
        { x: 220, y: 460, r: 105, teeth: 16, speed: -0.3, color: "#241a10" },
        { x: 540, y: 320, r: 165, teeth: 24, speed: 0.18, color: "#21180f" },
        { x: 830, y: 320, r: 120, teeth: 18, speed: -0.25, color: "#2b2014" },
      ],
      hints: [
        { x: 408, y: 95, text: "Every 3rd Strike Reverses Conveyors" },
        { x: 665, y: 242, text: "Watch Amber Warning Before Coil Slips!" },
      ],
    };
  }

  // =========================================================================
  // GAME CONTROLLER
  // =========================================================================
  class HorologyGame {
    constructor() {
      this.canvas = document.getElementById("game-canvas");
      this.ctx = this.canvas.getContext("2d");
      this.sound = new SoundEngine();

      // DOM elements
      this.hudBar = document.getElementById("hud-bar");
      this.controlsFooter = document.getElementById("controls-footer");
      this.toastEl = document.getElementById("game-toast");
      this.touchControls = document.getElementById("touch-controls");

      this.screens = {
        menu: document.getElementById("screen-menu"),
        levels: document.getElementById("screen-levels"),
        pause: document.getElementById("screen-pause"),
        complete: document.getElementById("screen-complete"),
        gameover: document.getElementById("screen-gameover"),
      };

      this.hudEls = {
        level: document.getElementById("hud-level"),
        health: document.getElementById("hud-health"),
        strikes: document.getElementById("hud-strikes"),
        reversalPip: document.getElementById("hud-reversal-pip"),
        targetChord: document.getElementById("hud-target-chord"),
        gateStatus: document.getElementById("hud-gate-status"),
        conveyorDir: document.getElementById("hud-conveyor-dir"),
      };

      // Progression state
      this.unlockedLevel = this.loadUnlockedLevel();
      this.state = "MENU"; // MENU, LEVELS, PLAYING, PAUSED, COMPLETE, GAMEOVER
      this.currentLevelNum = 1;
      this.level = null;

      // Gameplay state
      this.player = { x: 140, y: 320, radius: PLAYER_RADIUS, maxHp: 3, hp: 3, invuln: 0, facing: 0 };
      this.keys = new Set();
      this.touchDirs = { up: false, down: false, left: false, right: false };
      this.activeTouchPointers = new Map();
      this.hasUsedTouch = window.matchMedia && window.matchMedia("(hover: none) and (pointer: coarse)").matches;
      this.bellCount = 0;
      this.conveyorReversed = false;
      this.chordProgress = [];
      this.wrongFlashTimer = 0;
      this.reversalFlashTimer = 0;
      this.elapsedTime = 0;
      this.particles = [];
      this.toastTimer = 0;
      this.lastFrameTime = performance.now();

      this.bindUI();
      this.bindInputs();
      this.refreshLevelSelectUI();
      this.showScreen("menu");

      requestAnimationFrame((t) => this.loop(t));
    }

    loadUnlockedLevel() {
      try {
        const saved = parseInt(localStorage.getItem(STORAGE_KEY) || "1", 10);
        return Number.isFinite(saved) && saved >= 1 ? Math.min(saved, 2) : 1;
      } catch {
        return 1;
      }
    }

    saveUnlockedLevel(lvl) {
      this.unlockedLevel = Math.max(this.unlockedLevel, lvl);
      try {
        localStorage.setItem(STORAGE_KEY, String(this.unlockedLevel));
      } catch {
        // Ignore storage errors in restricted environments
      }
    }

    bindUI() {
      document.getElementById("btn-play").addEventListener("click", () => {
        this.sound.ensureContext();
        this.startLevel(this.unlockedLevel >= 2 ? 1 : 1);
      });
      document.getElementById("btn-levels").addEventListener("click", () => {
        this.sound.ensureContext();
        this.refreshLevelSelectUI();
        this.showScreen("levels");
      });
      document.getElementById("btn-levels-back").addEventListener("click", () => this.showScreen("menu"));
      document.getElementById("btn-start-lvl1").addEventListener("click", () => this.startLevel(1));
      document.getElementById("btn-start-lvl2").addEventListener("click", () => {
        if (this.unlockedLevel >= 2) this.startLevel(2);
      });

      document.getElementById("btn-pause").addEventListener("click", () => this.togglePause());
      document.getElementById("btn-restart").addEventListener("click", () => this.startLevel(this.currentLevelNum));
      document.getElementById("btn-mute").addEventListener("click", () => this.handleMuteToggle());

      document.getElementById("btn-resume").addEventListener("click", () => this.togglePause());
      document.getElementById("btn-pause-restart").addEventListener("click", () => this.startLevel(this.currentLevelNum));
      document.getElementById("btn-pause-levels").addEventListener("click", () => {
        this.refreshLevelSelectUI();
        this.showScreen("levels");
      });
      document.getElementById("btn-pause-menu").addEventListener("click", () => this.goToMenu());

      document.getElementById("btn-next-level").addEventListener("click", () => {
        if (this.currentLevelNum === 1 && this.unlockedLevel >= 2) {
          this.startLevel(2);
        }
      });
      document.getElementById("btn-complete-replay").addEventListener("click", () => this.startLevel(this.currentLevelNum));
      document.getElementById("btn-complete-menu").addEventListener("click", () => this.goToMenu());

      document.getElementById("btn-gameover-retry").addEventListener("click", () => this.startLevel(this.currentLevelNum));
      document.getElementById("btn-gameover-levels").addEventListener("click", () => {
        this.refreshLevelSelectUI();
        this.showScreen("levels");
      });
      document.getElementById("btn-gameover-menu").addEventListener("click", () => this.goToMenu());
    }

    bindInputs() {
      window.addEventListener("pointerdown", (e) => {
        this.sound.unlock();
        if (e.pointerType === "touch" && !this.hasUsedTouch) {
          this.hasUsedTouch = true;
          this.updateTouchControlsVisibility();
        }
      }, { passive: true });

      window.addEventListener("keydown", (e) => {
        this.sound.unlock();
        const key = e.key.toLowerCase();
        if (["arrowup", "arrowdown", "arrowleft", "arrowright", " "].includes(key)) {
          e.preventDefault();
        }
        this.keys.add(key);

        if (key === "m") {
          this.handleMuteToggle();
          return;
        }

        if (key === "escape") {
          if (this.state === "PLAYING" || this.state === "PAUSED") {
            this.togglePause();
          } else if (this.state === "LEVELS") {
            this.showScreen("menu");
          }
          return;
        }

        if (this.state === "PLAYING") {
          if (key === "r") {
            this.startLevel(this.currentLevelNum);
            return;
          }
          if (key === " ") {
            this.strikeNearestBell();
          }
        }
      });

      window.addEventListener("keyup", (e) => {
        this.keys.delete(e.key.toLowerCase());
      });

      window.addEventListener("blur", () => {
        this.keys.clear();
        this.resetTouchDirs();
      });

      document.addEventListener("visibilitychange", () => {
        if (document.hidden) {
          this.keys.clear();
          this.resetTouchDirs();
        }
      });

      window.addEventListener("resize", () => this.updateTouchControlsVisibility());

      this.canvas.addEventListener("pointerdown", (e) => {
        if (this.state !== "PLAYING" || !this.level) return;
        e.preventDefault();
        const { x: mx, y: my } = this.getCanvasCoords(e.clientX, e.clientY);

        for (const bell of this.level.bells) {
          const distClick = Math.hypot(mx - bell.x, my - bell.y);
          if (distClick <= bell.radius + 20) {
            const distPlayer = Math.hypot(this.player.x - bell.x, this.player.y - bell.y);
            if (distPlayer <= BELL_INTERACT_RADIUS + 12) {
              this.activateBell(bell);
            } else {
              this.spawnParticles(bell.x, bell.y, "#b7a98f", 6);
              this.showToast("Move closer to strike " + bell.note + "!");
            }
            return;
          }
        }
        this.spawnParticles(mx, my, "rgba(200, 155, 69, 0.7)", 4);
      });

      this.canvas.addEventListener("pointermove", (e) => {
        if (this.state !== "PLAYING" || !this.level || e.pointerType === "touch") return;
        const { x: mx, y: my } = this.getCanvasCoords(e.clientX, e.clientY);
        const hoveringBell = this.level.bells.some(
          (bell) => Math.hypot(mx - bell.x, my - bell.y) <= bell.radius + 16
        );
        this.canvas.style.cursor = hoveringBell ? "pointer" : "crosshair";
      });

      // Bind on-screen D-Pad buttons with multi-touch Pointer Events
      const dpadBtns = document.querySelectorAll(".dpad-btn");
      dpadBtns.forEach((btn) => {
        const dir = btn.dataset.dir;
        const release = (e) => {
          if (this.activeTouchPointers.get(e.pointerId) === btn) {
            this.activeTouchPointers.delete(e.pointerId);
            this.touchDirs[dir] = false;
            btn.classList.remove("active");
          }
        };
        btn.addEventListener("pointerdown", (e) => {
          e.preventDefault();
          e.stopPropagation();
          this.sound.unlock();
          this.hasUsedTouch = true;
          this.activeTouchPointers.set(e.pointerId, btn);
          this.touchDirs[dir] = true;
          btn.classList.add("active");
          if (btn.setPointerCapture) {
            try { btn.setPointerCapture(e.pointerId); } catch {}
          }
        });
        btn.addEventListener("pointerup", release);
        btn.addEventListener("pointercancel", release);
        btn.addEventListener("lostpointercapture", release);
      });

      const touchStrikeBtn = document.getElementById("btn-touch-strike");
      if (touchStrikeBtn) {
        touchStrikeBtn.addEventListener("pointerdown", (e) => {
          e.preventDefault();
          e.stopPropagation();
          this.sound.unlock();
          if (this.state === "PLAYING") {
            this.strikeNearestBell();
          }
        });
      }
    }

    getCanvasCoords(clientX, clientY) {
      const rect = this.canvas.getBoundingClientRect();
      const canvasRatio = CANVAS_W / CANVAS_H;
      const rectRatio = rect.width / rect.height;

      let drawW = rect.width;
      let drawH = rect.height;
      let offsetX = 0;
      let offsetY = 0;

      // Account for object-fit: contain letterboxing/pillarboxing
      if (rectRatio > canvasRatio) {
        drawW = rect.height * canvasRatio;
        offsetX = (rect.width - drawW) / 2;
      } else if (rectRatio < canvasRatio) {
        drawH = rect.width / canvasRatio;
        offsetY = (rect.height - drawH) / 2;
      }

      return {
        x: ((clientX - rect.left - offsetX) / drawW) * CANVAS_W,
        y: ((clientY - rect.top - offsetY) / drawH) * CANVAS_H,
      };
    }

    resetTouchDirs() {
      this.touchDirs.up = false;
      this.touchDirs.down = false;
      this.touchDirs.left = false;
      this.touchDirs.right = false;
      this.activeTouchPointers.clear();
      document.querySelectorAll(".dpad-btn").forEach((b) => b.classList.remove("active"));
    }

    updateTouchControlsVisibility() {
      if (!this.touchControls) return;
      const isSmallViewport = window.innerWidth <= 900 || window.innerHeight <= 520;
      const show = this.state === "PLAYING" && (this.hasUsedTouch || isSmallViewport);
      this.touchControls.classList.toggle("hidden", !show);
    }

    handleMuteToggle() {
      const muted = this.sound.toggleMute();
      const muteBtn = document.getElementById("btn-mute");
      muteBtn.textContent = muted ? "🔇" : "🔊";
      muteBtn.setAttribute("aria-pressed", String(muted));
    }

    showScreen(name) {
      Object.values(this.screens).forEach((el) => el.classList.remove("active"));
      if (name && this.screens[name]) {
        this.screens[name].classList.add("active");
      }

      if (name === "menu") this.state = "MENU";
      else if (name === "levels") this.state = "LEVELS";
      else if (name === "pause") this.state = "PAUSED";
      else if (name === "complete") this.state = "COMPLETE";
      else if (name === "gameover") this.state = "GAMEOVER";

      const inGame = this.state === "PLAYING" || this.state === "PAUSED";
      this.hudBar.classList.toggle("hidden", !inGame);
      this.controlsFooter.classList.toggle("hidden", !inGame);
      this.updateTouchControlsVisibility();
    }

    goToMenu() {
      this.keys.clear();
      this.resetTouchDirs();
      this.showScreen("menu");
    }

    refreshLevelSelectUI() {
      const card2 = document.getElementById("card-level-2");
      const btn2 = document.getElementById("btn-start-lvl2");
      if (this.unlockedLevel >= 2) {
        card2.classList.remove("locked");
        card2.classList.add("unlocked");
        btn2.disabled = false;
        btn2.textContent = "Play Chamber II";
      } else {
        card2.classList.add("locked");
        card2.classList.remove("unlocked");
        btn2.disabled = true;
        btn2.textContent = "🔒 Complete Chamber I";
      }
    }

    startLevel(levelNum) {
      if (levelNum === 2 && this.unlockedLevel < 2) {
        this.showToast("Complete Chamber I first to unlock Chamber II!");
        return;
      }
      this.sound.ensureContext();
      this.currentLevelNum = levelNum;
      this.level = createLevelData(levelNum);
      this.player = {
        x: this.level.playerStart.x,
        y: this.level.playerStart.y,
        radius: PLAYER_RADIUS,
        maxHp: 3,
        hp: 3,
        invuln: 0,
        facing: 0,
      };
      this.bellCount = 0;
      this.conveyorReversed = false;
      this.chordProgress = [];
      this.wrongFlashTimer = 0;
      this.reversalFlashTimer = 0;
      this.elapsedTime = 0;
      this.particles = [];
      this.keys.clear();

      this.state = "PLAYING";
      this.resetTouchDirs();
      this.showScreen(null);
      this.hudBar.classList.remove("hidden");
      this.controlsFooter.classList.remove("hidden");
      this.updateTouchControlsVisibility();
      this.updateHUD();
      this.showToast(this.level.name + " — " + this.level.subtitle);
    }

    togglePause() {
      if (this.state === "PLAYING") {
        this.keys.clear();
        this.resetTouchDirs();
        this.showScreen("pause");
      } else if (this.state === "PAUSED") {
        this.state = "PLAYING";
        this.showScreen(null);
        this.hudBar.classList.remove("hidden");
        this.controlsFooter.classList.remove("hidden");
        this.updateTouchControlsVisibility();
      }
    }

    showToast(msg) {
      this.toastEl.textContent = msg;
      this.toastEl.classList.remove("hidden");
      this.toastTimer = 2.6;
    }

    // =========================================================================
    // BELL STRIKING, HARMONIC CHORD & 3RD-STRIKE CONVEYOR REVERSAL
    // =========================================================================
    strikeNearestBell() {
      if (!this.level) return;
      let nearest = null;
      let minDist = Infinity;
      for (const bell of this.level.bells) {
        const d = Math.hypot(this.player.x - bell.x, this.player.y - bell.y);
        if (d <= BELL_INTERACT_RADIUS && d < minDist) {
          minDist = d;
          nearest = bell;
        }
      }
      if (nearest) {
        this.activateBell(nearest);
      } else {
        this.showToast("Move near a tuned bell to strike it!");
      }
    }

    activateBell(bell) {
      bell.pulse = 1.0;
      this.bellCount += 1;
      this.sound.playBell(bell.freq);
      this.spawnParticles(bell.x, bell.y, NOTE_COLORS[bell.note] || "#f2d08a", 14);

      // EXACT MECHANIC: Every third bell activation reverses adjacent conveyor directions
      if (this.bellCount % 3 === 0) {
        this.conveyorReversed = !this.conveyorReversed;
        for (const c of this.level.conveyors) {
          c.vx = -c.vx;
          c.vy = -c.vy;
        }
        this.reversalFlashTimer = 1.1;
        this.sound.playConveyorReverse();
        this.showToast("3rd Strike! Adjacent conveyors reversed direction!");
      }

      // Harmonic Chord evaluation (if gate not yet open)
      if (!this.level.gate.open) {
        const expectedNote = this.level.targetChord[this.chordProgress.length];
        if (bell.note === expectedNote) {
          this.chordProgress.push(bell.note);
          if (this.chordProgress.length === this.level.targetChord.length) {
            // Full harmonic chord achieved!
            this.level.gate.open = true;
            const freqs = this.level.targetChord.map(
              (n) => this.level.bells.find((b) => b.note === n)?.freq || 523.25
            );
            this.sound.playChordSuccess(freqs);
            setTimeout(() => this.sound.playGateOpen(), 220);
            this.spawnParticles(
              this.level.gate.x + this.level.gate.w / 2,
              this.level.gate.y + this.level.gate.h / 2,
              "#7ee8af",
              24
            );
            this.showToast("Harmonic Chord Complete! Acoustic Gate Unlocked!");
          }
        } else {
          // Incorrect note resets chord sequence
          this.chordProgress = [];
          this.wrongFlashTimer = 0.55;
          this.sound.playWrongNote();
          this.showToast("Dissonant strike (" + bell.note + ")! Chord sequence reset.");
        }
      }

      this.updateHUD();
    }

    // =========================================================================
    // UPDATE LOOP
    // =========================================================================
    loop(now) {
      const dt = Math.min((now - this.lastFrameTime) / 1000, 0.05);
      this.lastFrameTime = now;

      if (this.state === "PLAYING" && this.level) {
        this.update(dt);
      }
      this.render();
      requestAnimationFrame((t) => this.loop(t));
    }

    update(dt) {
      this.elapsedTime += dt;

      if (this.toastTimer > 0) {
        this.toastTimer -= dt;
        if (this.toastTimer <= 0) {
          this.toastEl.classList.add("hidden");
        }
      }
      if (this.wrongFlashTimer > 0) this.wrongFlashTimer = Math.max(0, this.wrongFlashTimer - dt);
      if (this.reversalFlashTimer > 0) this.reversalFlashTimer = Math.max(0, this.reversalFlashTimer - dt);
      if (this.player.invuln > 0) this.player.invuln = Math.max(0, this.player.invuln - dt);

      // Animate background gears
      for (const g of this.level.bgGears) {
        g.angle = (g.angle || 0) + g.speed * dt;
      }

      // Decay bell pulse
      for (const b of this.level.bells) {
        if (b.pulse > 0) b.pulse = Math.max(0, b.pulse - dt * 2.2);
      }

      // Animate acoustic gate opening
      if (this.level.gate.open && this.level.gate.openProgress < 1) {
        this.level.gate.openProgress = Math.min(1, this.level.gate.openProgress + dt * 2.4);
      }

      // Player movement input (Keyboard + Touch D-Pad)
      let dx = 0;
      let dy = 0;
      if (this.keys.has("w") || this.keys.has("arrowup") || this.touchDirs.up) dy -= 1;
      if (this.keys.has("s") || this.keys.has("arrowdown") || this.touchDirs.down) dy += 1;
      if (this.keys.has("a") || this.keys.has("arrowleft") || this.touchDirs.left) dx -= 1;
      if (this.keys.has("d") || this.keys.has("arrowright") || this.touchDirs.right) dx += 1;

      if (dx !== 0 || dy !== 0) {
        const len = Math.hypot(dx, dy);
        dx /= len;
        dy /= len;
        this.player.facing = Math.atan2(dy, dx);
      }

      let moveX = dx * PLAYER_SPEED;
      let moveY = dy * PLAYER_SPEED;

      // Apply conveyor push if standing on any conveyor
      for (const c of this.level.conveyors) {
        if (
          this.player.x >= c.x &&
          this.player.x <= c.x + c.w &&
          this.player.y >= c.y &&
          this.player.y <= c.y + c.h
        ) {
          moveX += c.vx * CONVEYOR_SPEED;
          moveY += c.vy * CONVEYOR_SPEED;
        }
      }

      // Move & resolve collisions on X then Y
      this.player.x += moveX * dt;
      this.resolveWallCollisions("x");
      this.player.y += moveY * dt;
      this.resolveWallCollisions("y");

      // Update active slipping mainspring coils
      this.updateCoils(dt);

      // Update particles
      for (let i = this.particles.length - 1; i >= 0; i--) {
        const p = this.particles[i];
        p.x += p.vx * dt;
        p.y += p.vy * dt;
        p.life -= dt;
        if (p.life <= 0) this.particles.splice(i, 1);
      }

      // Check exit portal
      if (this.level.gate.open) {
        const distExit = Math.hypot(
          this.player.x - this.level.exit.x,
          this.player.y - this.level.exit.y
        );
        if (distExit < this.player.radius + this.level.exit.radius - 10) {
          this.completeLevel();
        }
      }
    }

    resolveWallCollisions(axis) {
      const margin = 46;
      this.player.x = Math.max(margin + this.player.radius, Math.min(CANVAS_W - margin - this.player.radius, this.player.x));
      this.player.y = Math.max(margin + this.player.radius, Math.min(CANVAS_H - margin - this.player.radius, this.player.y));

      const blockers = [...this.level.walls];
      if (!this.level.gate.open) {
        blockers.push(this.level.gate);
      }

      for (const rect of blockers) {
        const closestX = Math.max(rect.x, Math.min(this.player.x, rect.x + rect.w));
        const closestY = Math.max(rect.y, Math.min(this.player.y, rect.y + rect.h));
        const distX = this.player.x - closestX;
        const distY = this.player.y - closestY;
        const distSq = distX * distX + distY * distY;

        if (distSq < this.player.radius * this.player.radius) {
          const dist = Math.sqrt(distSq) || 0.001;
          const overlap = this.player.radius - dist;
          if (axis === "x") {
            this.player.x += (distX / dist) * overlap;
          } else {
            this.player.y += (distY / dist) * overlap;
          }
        }
      }
    }

    updateCoils(dt) {
      for (const coil of this.level.coils) {
        if (!coil.active) continue;

        // Cycle: IDLE (1.6s) -> WARNING (0.9s) -> SLIPPING (0.65s) -> IDLE
        const cyclePeriod = 3.15;
        const t = (this.elapsedTime + (coil.cycleOffset || 0)) % cyclePeriod;
        const prevState = coil.state;

        if (t < 1.6) {
          coil.state = "IDLE";
          coil.currentRadius = coil.baseRadius;
        } else if (t < 2.5) {
          coil.state = "WARNING";
          coil.currentRadius = coil.baseRadius + Math.sin((t - 1.6) * 28) * 3;
          if (prevState !== "WARNING") {
            this.sound.playHazardWarn();
          }
        } else {
          coil.state = "SLIPPING";
          const slipP = (t - 2.5) / 0.65;
          const lash = Math.sin(slipP * Math.PI);
          coil.currentRadius = coil.baseRadius + (coil.maxRadius - coil.baseRadius) * lash;

          // Collision check during SLIPPING
          if (this.player.invuln <= 0) {
            const d = Math.hypot(this.player.x - coil.x, this.player.y - coil.y);
            if (d < this.player.radius + coil.currentRadius - 4) {
              this.damagePlayer(coil);
            }
          }
        }
      }
    }

    damagePlayer(coil) {
      this.player.hp -= 1;
      this.player.invuln = 1.25;
      this.sound.playDamage();
      this.spawnParticles(this.player.x, this.player.y, "#e05656", 18);

      // Gentle knockback away from coil
      const angle = Math.atan2(this.player.y - coil.y, this.player.x - coil.x);
      this.player.x += Math.cos(angle) * 38;
      this.player.y += Math.sin(angle) * 38;
      this.resolveWallCollisions("x");
      this.resolveWallCollisions("y");

      this.updateHUD();

      if (this.player.hp <= 0) {
        this.keys.clear();
        this.resetTouchDirs();
        this.showScreen("gameover");
      } else {
        this.showToast("Mainspring strike! Integrity: " + this.player.hp + "/" + this.player.maxHp);
      }
    }

    completeLevel() {
      this.keys.clear();
      this.resetTouchDirs();
      this.sound.playLevelComplete();

      if (this.currentLevelNum === 1) {
        this.saveUnlockedLevel(2);
      }
      this.refreshLevelSelectUI();

      const completeTitle = document.getElementById("complete-title");
      const completeDesc = document.getElementById("complete-desc");
      const nextBtn = document.getElementById("btn-next-level");

      if (this.currentLevelNum === 1) {
        completeTitle.textContent = "CHAMBER I COMPLETE";
        completeDesc.textContent = "You mastered the two-node carillon! Chamber II: Mainspring Escapement is now unlocked.";
        nextBtn.classList.remove("hidden");
      } else {
        completeTitle.textContent = "CHRONOMETER MASTERED";
        completeDesc.textContent = "You conquered the reversing conveyors and slipping mainsprings of Caliber G1365!";
        nextBtn.classList.add("hidden");
      }

      document.getElementById("complete-stats").innerHTML = `
        <div class="stat-box"><div class="stat-label">Time</div><div class="stat-val">${this.elapsedTime.toFixed(1)}s</div></div>
        <div class="stat-box"><div class="stat-label">Bell Strikes</div><div class="stat-val">${this.bellCount}</div></div>
        <div class="stat-box"><div class="stat-label">Integrity</div><div class="stat-val">${this.player.hp}/${this.player.maxHp}</div></div>
      `;

      this.showScreen("complete");
    }

    spawnParticles(x, y, color, count) {
      for (let i = 0; i < count; i++) {
        const a = Math.random() * Math.PI * 2;
        const sp = 50 + Math.random() * 140;
        this.particles.push({
          x,
          y,
          vx: Math.cos(a) * sp,
          vy: Math.sin(a) * sp,
          color,
          life: 0.45 + Math.random() * 0.35,
          maxLife: 0.8,
        });
      }
    }

    // =========================================================================
    // HUD UPDATES
    // =========================================================================
    updateHUD() {
      if (!this.level) return;

      this.hudEls.level.textContent = "LVL " + this.level.id;

      // Health pips
      let hpHtml = "";
      for (let i = 0; i < this.player.maxHp; i++) {
        hpHtml += `<span class="health-pip ${i < this.player.hp ? "" : "lost"}"></span>`;
      }
      this.hudEls.health.innerHTML = hpHtml;

      // Bell strikes & 3-strike reversal counter
      this.hudEls.strikes.textContent = String(this.bellCount);
      const mod = this.bellCount % 3;
      this.hudEls.reversalPip.textContent = `${mod}/3`;
      this.hudEls.reversalPip.classList.toggle("imminent", mod === 2);

      // Target chord slots
      let chordHtml = "";
      this.level.targetChord.forEach((note, idx) => {
        const hit = idx < this.chordProgress.length;
        const wrong = this.wrongFlashTimer > 0 && idx === 0;
        chordHtml += `<span class="chord-slot ${hit ? "hit" : ""} ${wrong ? "wrong" : ""}">${note}</span>`;
      });
      this.hudEls.targetChord.innerHTML = chordHtml;

      // Gate status
      if (this.level.gate.open) {
        this.hudEls.gateStatus.textContent = "GATE: UNLOCKED";
        this.hudEls.gateStatus.className = "status-pill unlocked";
      } else {
        this.hudEls.gateStatus.textContent = "GATE: LOCKED";
        this.hudEls.gateStatus.className = "status-pill locked";
      }

      // Conveyor direction
      if (this.conveyorReversed) {
        this.hudEls.conveyorDir.textContent = "CONVEYOR: ↺ REV";
        this.hudEls.conveyorDir.className = "status-pill conveyor-rev";
      } else {
        this.hudEls.conveyorDir.textContent = "CONVEYOR: ↻ FWD";
        this.hudEls.conveyorDir.className = "status-pill conveyor-fwd";
      }
    }

    // =========================================================================
    // CANVAS RENDERING
    // =========================================================================
    render() {
      const ctx = this.ctx;
      ctx.clearRect(0, 0, CANVAS_W, CANVAS_H);

      // Deep watch-interior background
      const bgGrad = ctx.createRadialGradient(CANVAS_W / 2, CANVAS_H / 2, 60, CANVAS_W / 2, CANVAS_H / 2, 620);
      bgGrad.addColorStop(0, "#1d150e");
      bgGrad.addColorStop(1, "#0b0805");
      ctx.fillStyle = bgGrad;
      ctx.fillRect(0, 0, CANVAS_W, CANVAS_H);

      if (!this.level) {
        // Render decorative gears behind main menu
        this.drawGear(ctx, 250, 320, 140, 20, this.elapsedTime * 0.2, "#241b12");
        this.drawGear(ctx, 850, 320, 140, 20, -this.elapsedTime * 0.2, "#241b12");
        this.drawWatchBezel(ctx);
        return;
      }

      // Background gears
      for (const g of this.level.bgGears) {
        this.drawGear(ctx, g.x, g.y, g.r, g.teeth, g.angle || 0, g.color);
      }

      // Subtle watch-plate grid
      ctx.strokeStyle = "rgba(200, 155, 69, 0.06)";
      ctx.lineWidth = 1;
      for (let x = 60; x < CANVAS_W; x += 55) {
        ctx.beginPath();
        ctx.moveTo(x, 40);
        ctx.lineTo(x, CANVAS_H - 40);
        ctx.stroke();
      }
      for (let y = 60; y < CANVAS_H; y += 55) {
        ctx.beginPath();
        ctx.moveTo(40, y);
        ctx.lineTo(CANVAS_W - 40, y);
        ctx.stroke();
      }

      // Conveyors
      for (const c of this.level.conveyors) {
        this.drawConveyor(ctx, c);
      }

      // Structural brass walls
      for (const w of this.level.walls) {
        this.drawWall(ctx, w);
      }

      // Exit portal
      this.drawExit(ctx, this.level.exit, this.level.gate.open);

      // Acoustic gate
      this.drawGate(ctx, this.level.gate);

      // Slipping mainspring coils
      for (const coil of this.level.coils) {
        this.drawCoil(ctx, coil);
      }

      // Tuned bells
      for (const bell of this.level.bells) {
        this.drawBell(ctx, bell);
      }

      // Hints
      ctx.font = "600 12px 'Segoe UI', sans-serif";
      ctx.textAlign = "center";
      for (const h of this.level.hints) {
        ctx.fillStyle = "rgba(242, 208, 138, 0.72)";
        ctx.fillText(h.text, h.x, h.y);
      }

      // Player automaton
      this.drawPlayer(ctx);

      // Particles
      for (const p of this.particles) {
        ctx.globalAlpha = Math.max(0, p.life / p.maxLife);
        ctx.fillStyle = p.color;
        ctx.beginPath();
        ctx.arc(p.x, p.y, 3.5, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.globalAlpha = 1;

      // Outer brass pocketwatch bezel
      this.drawWatchBezel(ctx);
    }

    drawWatchBezel(ctx) {
      ctx.save();
      ctx.strokeStyle = "#8d6828";
      ctx.lineWidth = 10;
      ctx.strokeRect(24, 24, CANVAS_W - 48, CANVAS_H - 48);

      ctx.strokeStyle = "#d4aa57";
      ctx.lineWidth = 2;
      ctx.strokeRect(32, 32, CANVAS_W - 64, CANVAS_H - 64);

      // Corner brass rivets
      const corners = [
        [38, 38],
        [CANVAS_W - 38, 38],
        [38, CANVAS_H - 38],
        [CANVAS_W - 38, CANVAS_H - 38],
      ];
      for (const [cx, cy] of corners) {
        ctx.fillStyle = "#c89b45";
        ctx.beginPath();
        ctx.arc(cx, cy, 6, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = "#3a2810";
        ctx.beginPath();
        ctx.arc(cx, cy, 2, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }

    drawGear(ctx, x, y, r, teeth, angle, color) {
      ctx.save();
      ctx.translate(x, y);
      ctx.rotate(angle);
      ctx.fillStyle = color;
      ctx.strokeStyle = "rgba(200, 155, 69, 0.25)";
      ctx.lineWidth = 2;

      ctx.beginPath();
      for (let i = 0; i < teeth * 2; i++) {
        const a = (i * Math.PI) / teeth;
        const rad = i % 2 === 0 ? r : r - 12;
        const px = Math.cos(a) * rad;
        const py = Math.sin(a) * rad;
        if (i === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      // Inner spokes & ruby jewel bearing
      ctx.beginPath();
      ctx.arc(0, 0, r * 0.48, 0, Math.PI * 2);
      ctx.stroke();
      ctx.fillStyle = "#6e1b26";
      ctx.beginPath();
      ctx.arc(0, 0, 8, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    drawConveyor(ctx, c) {
      ctx.save();
      const flash = this.reversalFlashTimer > 0;
      ctx.fillStyle = flash ? "#3a2914" : "#1c150e";
      ctx.strokeStyle = flash ? "#f5a623" : "#7a5820";
      ctx.lineWidth = 2;
      ctx.fillRect(c.x, c.y, c.w, c.h);
      ctx.strokeRect(c.x, c.y, c.w, c.h);

      // Moving chevron arrows
      ctx.save();
      ctx.beginPath();
      ctx.rect(c.x + 2, c.y + 2, c.w - 4, c.h - 4);
      ctx.clip();

      const spacing = 36;
      const offset = ((this.elapsedTime * 70 * c.vx) % spacing + spacing) % spacing;
      ctx.strokeStyle = flash ? "#ffd17a" : "rgba(242, 208, 138, 0.55)";
      ctx.lineWidth = 3;

      for (let x = c.x - spacing + offset; x < c.x + c.w + spacing; x += spacing) {
        const cy = c.y + c.h / 2;
        const dir = c.vx >= 0 ? 1 : -1;
        ctx.beginPath();
        ctx.moveTo(x - 8 * dir, cy - 12);
        ctx.lineTo(x + 8 * dir, cy);
        ctx.lineTo(x - 8 * dir, cy + 12);
        ctx.stroke();
      }
      ctx.restore();
      ctx.restore();
    }

    drawWall(ctx, w) {
      ctx.save();
      const grad = ctx.createLinearGradient(w.x, w.y, w.x + w.w, w.y + w.h);
      grad.addColorStop(0, "#4a3720");
      grad.addColorStop(1, "#261b0f");
      ctx.fillStyle = grad;
      ctx.strokeStyle = "#b3873a";
      ctx.lineWidth = 2;
      ctx.fillRect(w.x, w.y, w.w, w.h);
      ctx.strokeRect(w.x, w.y, w.w, w.h);
      ctx.restore();
    }

    drawBell(ctx, bell) {
      ctx.save();
      const dist = Math.hypot(this.player.x - bell.x, this.player.y - bell.y);
      const inRange = dist <= BELL_INTERACT_RADIUS;
      const color = NOTE_COLORS[bell.note] || "#f2d08a";

      // Interaction ring when player is close
      if (inRange) {
        ctx.strokeStyle = "rgba(242, 208, 138, 0.5)";
        ctx.setLineDash([5, 5]);
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.arc(bell.x, bell.y, BELL_INTERACT_RADIUS, 0, Math.PI * 2);
        ctx.stroke();
        ctx.setLineDash([]);
      }

      // Resonance wave on strike
      if (bell.pulse > 0) {
        ctx.strokeStyle = color;
        ctx.globalAlpha = bell.pulse;
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.arc(bell.x, bell.y, bell.radius + (1 - bell.pulse) * 36, 0, Math.PI * 2);
        ctx.stroke();
        ctx.globalAlpha = 1;
      }

      // Bell body
      const vibX = bell.pulse > 0 ? Math.sin(this.elapsedTime * 55) * 3 * bell.pulse : 0;
      const bx = bell.x + vibX;
      const grad = ctx.createRadialGradient(bx - 6, bell.y - 6, 4, bx, bell.y, bell.radius);
      grad.addColorStop(0, "#fff4d2");
      grad.addColorStop(0.55, color);
      grad.addColorStop(1, "#6b4c18");
      ctx.fillStyle = grad;
      ctx.strokeStyle = inRange ? "#ffffff" : "#f2d08a";
      ctx.lineWidth = inRange ? 3 : 2;
      ctx.beginPath();
      ctx.arc(bx, bell.y, bell.radius, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      // Note label
      ctx.fillStyle = "#191005";
      ctx.font = "bold 14px 'Segoe UI', sans-serif";
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText(bell.note, bx, bell.y);

      if (inRange) {
        ctx.fillStyle = "#fff0c2";
        ctx.font = "700 11px 'Segoe UI', sans-serif";
        ctx.fillText("[SPACE / CLICK]", bell.x, bell.y + bell.radius + 15);
      }
      ctx.restore();
    }

    drawCoil(ctx, coil) {
      ctx.save();
      const r = coil.currentRadius || coil.baseRadius;

      if (!coil.active) {
        // Dormant Level 1 coil
        ctx.strokeStyle = "rgba(150, 130, 100, 0.45)";
        ctx.lineWidth = 2.5;
        this.drawSpiral(ctx, coil.x, coil.y, r, 3.2);
        ctx.fillStyle = "rgba(180, 160, 130, 0.65)";
        ctx.font = "700 10px 'Segoe UI', sans-serif";
        ctx.textAlign = "center";
        ctx.fillText("DORMANT", coil.x, coil.y + r + 13);
        ctx.restore();
        return;
      }

      // Active Level 2 coil
      if (coil.state === "WARNING") {
        ctx.fillStyle = "rgba(245, 166, 35, 0.16)";
        ctx.beginPath();
        ctx.arc(coil.x, coil.y, coil.maxRadius, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = "#f5a623";
        ctx.setLineDash([4, 4]);
        ctx.lineWidth = 2;
        ctx.stroke();
        ctx.setLineDash([]);
      } else if (coil.state === "SLIPPING") {
        ctx.fillStyle = "rgba(224, 86, 86, 0.24)";
        ctx.beginPath();
        ctx.arc(coil.x, coil.y, r, 0, Math.PI * 2);
        ctx.fill();
      }

      ctx.strokeStyle =
        coil.state === "SLIPPING" ? "#ff6b6b" : coil.state === "WARNING" ? "#f5a623" : "#b86839";
      ctx.lineWidth = coil.state === "SLIPPING" ? 4 : 3;
      this.drawSpiral(ctx, coil.x, coil.y, r, 3.5);

      ctx.fillStyle = "#d4aa57";
      ctx.beginPath();
      ctx.arc(coil.x, coil.y, 6, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    drawSpiral(ctx, cx, cy, maxR, turns) {
      ctx.beginPath();
      const steps = 48;
      for (let i = 0; i <= steps; i++) {
        const p = i / steps;
        const a = p * turns * Math.PI * 2;
        const rad = p * maxR;
        const px = cx + Math.cos(a) * rad;
        const py = cy + Math.sin(a) * rad;
        if (i === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.stroke();
    }

    drawGate(ctx, gate) {
      ctx.save();
      const retract = (gate.h / 2) * gate.openProgress;
      const topH = Math.max(0, gate.h / 2 - retract);
      const botY = gate.y + gate.h / 2 + retract;
      const botH = Math.max(0, gate.h / 2 - retract);

      ctx.fillStyle = gate.open ? "#3f7a5c" : "#6b2626";
      ctx.strokeStyle = gate.open ? "#7ee8af" : "#e05656";
      ctx.lineWidth = 2.5;

      if (topH > 1) {
        ctx.fillRect(gate.x, gate.y, gate.w, topH);
        ctx.strokeRect(gate.x, gate.y, gate.w, topH);
      }
      if (botH > 1) {
        ctx.fillRect(gate.x, botY, gate.w, botH);
        ctx.strokeRect(gate.x, botY, gate.w, botH);
      }

      if (!gate.open) {
        ctx.fillStyle = "#ffd5d5";
        ctx.font = "700 10px 'Segoe UI', sans-serif";
        ctx.textAlign = "center";
        ctx.fillText("SEALED", gate.x + gate.w / 2, gate.y - 8);
      }
      ctx.restore();
    }

    drawExit(ctx, exit, unlocked) {
      ctx.save();
      const pulse = 0.5 + 0.5 * Math.sin(this.elapsedTime * 4);
      ctx.strokeStyle = unlocked ? "#7ee8af" : "rgba(200, 155, 69, 0.35)";
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(exit.x, exit.y, exit.radius + pulse * 4, 0, Math.PI * 2);
      ctx.stroke();

      ctx.fillStyle = unlocked ? "rgba(76, 201, 135, 0.25)" : "rgba(40, 30, 20, 0.45)";
      ctx.beginPath();
      ctx.arc(exit.x, exit.y, exit.radius - 4, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = unlocked ? "#b7f7d4" : "#8c7a5b";
      ctx.font = "700 11px 'Segoe UI', sans-serif";
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText("EXIT", exit.x, exit.y);
      ctx.restore();
    }

    drawPlayer(ctx) {
      ctx.save();
      if (this.player.invuln > 0 && Math.floor(this.player.invuln * 14) % 2 === 0) {
        ctx.globalAlpha = 0.45;
      }

      // Automaton outer brass ring
      const grad = ctx.createRadialGradient(
        this.player.x - 4,
        this.player.y - 4,
        2,
        this.player.x,
        this.player.y,
        this.player.radius
      );
      grad.addColorStop(0, "#fff2c6");
      grad.addColorStop(0.6, "#d4a64a");
      grad.addColorStop(1, "#6f4e19");

      ctx.fillStyle = grad;
      ctx.strokeStyle = "#fff6d8";
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(this.player.x, this.player.y, this.player.radius, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      // Direction pointer / escapement key
      const px = this.player.x + Math.cos(this.player.facing) * 10;
      const py = this.player.y + Math.sin(this.player.facing) * 10;
      ctx.fillStyle = "#261808";
      ctx.beginPath();
      ctx.arc(px, py, 4, 0, Math.PI * 2);
      ctx.fill();

      ctx.restore();
    }
  }

  window.addEventListener("DOMContentLoaded", () => {
    window.__horologyGame = new HorologyGame();
  });
})();
