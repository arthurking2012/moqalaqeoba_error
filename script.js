(() => {
  "use strict";

  const canvas = document.getElementById("matrix-canvas");
  const ctx = canvas.getContext("2d", { alpha: false });
  const glitchTitle = document.getElementById("glitch-title");
  const simContextEl = document.getElementById("sim-context");
  const toggleBtn = document.getElementById("toggle-links-btn");
  const closeBtn = document.getElementById("close-links-btn");
  const demoPanel = document.getElementById("demo-links-panel");

  const prefersReducedMotion = window.matchMedia(
    "(prefers-reduced-motion: reduce)"
  ).matches;

  const GREEN_PALETTES = [
    ["#d6ffe0", "#00ff41", "#00b82e", "#006b1a"],
    ["#b8ffcb", "#1aff57", "#009924", "#004f12"],
    ["#e0ffe8", "#00e639", "#0c8f2b", "#034713"],
  ];

  const ALLOWED_SOURCES = {
    "kahoot-example-join": "kahoot-example-join (PIN Demo)",
    "quiz-demo-challenge": "quiz-demo-challenge (Challenge Demo)",
    "kahoot-example-quiz": "kahoot-example-quiz (Quiz Demo)",
  };

  let width = 0;
  let height = 0;
  let fontSize = 16;
  let rowsCount = 0;
  let columns = [];
  let lastTime = 0;

  function randomBit() {
    return Math.random() < 0.5 ? "0" : "1";
  }

  function createColumn(index, startRandom) {
    const length = 14 + Math.floor(Math.random() * 24);
    const speed = 5 + Math.random() * 16; // rows per second
    const palette =
      GREEN_PALETTES[Math.floor(Math.random() * GREEN_PALETTES.length)];
    const startRow = startRandom
      ? Math.random() * (rowsCount + length) - length * 0.5
      : -Math.random() * length;

    const digits = new Array(length);
    for (let i = 0; i < length; i++) {
      digits[i] = randomBit();
    }

    return {
      x: index * fontSize,
      headRow: startRow,
      speed,
      length,
      palette,
      digits,
      opacityScale: 0.65 + Math.random() * 0.35,
    };
  }

  function setupCanvas() {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    width = window.innerWidth;
    height = window.innerHeight;

    fontSize = width < 600 ? 14 : 17;

    canvas.width = Math.floor(width * dpr);
    canvas.height = Math.floor(height * dpr);
    canvas.style.width = `${width}px`;
    canvas.style.height = `${height}px`;

    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.font = `bold ${fontSize}px "Courier New", Consolas, monospace`;
    ctx.textBaseline = "top";

    const colsCount = Math.max(1, Math.ceil(width / fontSize));
    rowsCount = Math.max(1, Math.ceil(height / fontSize));

    columns = [];
    for (let i = 0; i < colsCount; i++) {
      columns.push(createColumn(i, true));
    }
  }

  function drawFrame(now) {
    if (!lastTime) {
      lastTime = now;
    }
    const dt = Math.min((now - lastTime) / 1000, 0.08);
    lastTime = now;

    // Deep dark green-black background
    ctx.fillStyle = "#010502";
    ctx.fillRect(0, 0, width, height);

    for (let c = 0; c < columns.length; c++) {
      const col = columns[c];

      if (!prefersReducedMotion) {
        col.headRow += col.speed * dt;
      }

      const headInt = Math.floor(col.headRow);

      for (let i = 0; i < col.length; i++) {
        const row = headInt - i;
        if (row < 0 || row > rowsCount) {
          continue;
        }

        // Occasionally flip a 0 or 1 so digits shimmer continuously
        if (!prefersReducedMotion && Math.random() < 0.035) {
          col.digits[i] = randomBit();
        }

        const progress = i / col.length;
        const alpha = Math.max(0.05, (1 - progress) * col.opacityScale);

        let color;
        if (i === 0) {
          color = col.palette[0];
        } else if (progress < 0.25) {
          color = col.palette[1];
        } else if (progress < 0.65) {
          color = col.palette[2];
        } else {
          color = col.palette[3];
        }

        ctx.globalAlpha = alpha;
        ctx.fillStyle = color;
        ctx.fillText(col.digits[i], col.x, row * fontSize);
      }

      ctx.globalAlpha = 1;

      if (col.headRow - col.length > rowsCount + 2) {
        columns[c] = createColumn(c, false);
      }
    }

    if (!prefersReducedMotion) {
      window.requestAnimationFrame(drawFrame);
    }
  }

  function scheduleGlitchBurst() {
    if (prefersReducedMotion || !glitchTitle) {
      return;
    }

    const nextDelay = 1200 + Math.random() * 2600;
    window.setTimeout(() => {
      glitchTitle.classList.add("is-glitching");
      const burstDuration = 90 + Math.random() * 140;

      window.setTimeout(() => {
        glitchTitle.classList.remove("is-glitching");
        scheduleGlitchBurst();
      }, burstDuration);
    }, nextDelay);
  }

  function showAllowedSimulationSource() {
    if (!simContextEl) {
      return;
    }

    const params = new URLSearchParams(window.location.search);
    const sourceKey = params.get("source");

    if (sourceKey && Object.prototype.hasOwnProperty.call(ALLOWED_SOURCES, sourceKey)) {
      simContextEl.textContent = `SIMULATED LINK: ${ALLOWED_SOURCES[sourceKey]}`;
      simContextEl.hidden = false;
    }
  }

  function setupDemoPanel() {
    if (!toggleBtn || !demoPanel || !closeBtn) {
      return;
    }

    function setPanelOpen(open) {
      demoPanel.hidden = !open;
      toggleBtn.setAttribute("aria-expanded", String(open));
    }

    toggleBtn.addEventListener("click", () => {
      setPanelOpen(demoPanel.hidden);
    });

    closeBtn.addEventListener("click", () => {
      setPanelOpen(false);
    });

    document.addEventListener("keydown", (event) => {
      if (event.key === "Escape" && !demoPanel.hidden) {
        setPanelOpen(false);
      }
    });
  }

  let resizeTimer = null;
  window.addEventListener("resize", () => {
    window.clearTimeout(resizeTimer);
    resizeTimer = window.setTimeout(() => {
      setupCanvas();
      if (prefersReducedMotion) {
        drawFrame(performance.now());
      }
    }, 120);
  });

  // Start automatically on page load
  setupCanvas();
  showAllowedSimulationSource();
  setupDemoPanel();
  window.requestAnimationFrame(drawFrame);
  scheduleGlitchBurst();
})();
