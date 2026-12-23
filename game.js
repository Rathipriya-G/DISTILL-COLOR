(() => {
  "use strict";

  // ============================================================================
  // 1. DOM REFERENCES & CONFIGURATION
  // ============================================================================
  const canvas = document.getElementById("gameCanvas");
  const ctx = canvas.getContext("2d");
  const titleOverlay = document.getElementById("titleOverlay");
  const startButton = document.getElementById("startButton");

  const CONFIG = {
    backgroundColor: "#0f172a",
    gridColor: "rgba(148, 163, 184, 0.07)",
    hudHeight: 64,
    padding: 24,
    sampleColors: ["#ef4444", "#3b82f6", "#eab308", "#10b981"],
  };

  // ============================================================================
  // 2. GAME STATE
  // ============================================================================
  const gameState = {
    screen: "title", // "title" | "playing"
    width: 0,
    height: 0,
    elapsedTime: 0,
    lastFrameTime: 0,
    level: 1,
    moves: 0,
  };

  // ============================================================================
  // 3. CANVAS SIZING & RESPONSIVE LAYOUT
  // ============================================================================
  function resizeCanvas() {
    const rect = canvas.getBoundingClientRect();
    const dpr = window.devicePixelRatio || 1;

    gameState.width = rect.width;
    gameState.height = rect.height;

    canvas.width = Math.max(1, Math.floor(rect.width * dpr));
    canvas.height = Math.max(1, Math.floor(rect.height * dpr));

    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }

  // ============================================================================
  // 4. UPDATE LOOP
  // ============================================================================
  function update(deltaTime) {
    gameState.elapsedTime += deltaTime;
  }

  // ============================================================================
  // 5. RENDERING HELPERS
  // ============================================================================
  function drawBackgroundGrid(w, h) {
    ctx.fillStyle = CONFIG.backgroundColor;
    ctx.fillRect(0, 0, w, h);

    const gridSize = 40;
    ctx.strokeStyle = CONFIG.gridColor;
    ctx.lineWidth = 1;

    ctx.beginPath();
    for (let x = gridSize; x < w; x += gridSize) {
      ctx.moveTo(x, 0);
      ctx.lineTo(x, h);
    }
    for (let y = gridSize; y < h; y += gridSize) {
      ctx.moveTo(0, y);
      ctx.lineTo(w, y);
    }
    ctx.stroke();
  }

  function drawTitleBackdrop(w, h) {
    const t = gameState.elapsedTime;
    const orbs = [
      { x: w * 0.22, y: h * 0.3, r: 75, color: "rgba(239, 68, 68, 0.16)", speed: 0.9 },
      { x: w * 0.78, y: h * 0.28, r: 90, color: "rgba(56, 189, 248, 0.16)", speed: 0.7 },
      { x: w * 0.32, y: h * 0.75, r: 85, color: "rgba(234, 179, 8, 0.14)", speed: 1.1 },
      { x: w * 0.72, y: h * 0.72, r: 70, color: "rgba(16, 185, 129, 0.16)", speed: 0.8 },
    ];

    for (const orb of orbs) {
      const offsetY = Math.sin(t * orb.speed) * 14;
      ctx.fillStyle = orb.color;
      ctx.beginPath();
      ctx.arc(orb.x, orb.y + offsetY, orb.r, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  function drawRoundedRect(x, y, w, h, radius) {
    ctx.beginPath();
    ctx.roundRect(x, y, w, h, radius);
  }

  function drawHud(w) {
    const hudY = 14;
    const hudX = CONFIG.padding;
    const hudW = w - CONFIG.padding * 2;
    const hudH = CONFIG.hudHeight - 16;

    ctx.fillStyle = "rgba(15, 23, 42, 0.85)";
    ctx.strokeStyle = "rgba(148, 163, 184, 0.25)";
    ctx.lineWidth = 1.5;
    drawRoundedRect(hudX, hudY, hudW, hudH, 12);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = "#f8fafc";
    ctx.font = "700 15px -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif";
    ctx.textAlign = "left";
    ctx.textBaseline = "middle";
    ctx.fillText("DISTILL COLOR RESERVOIRS", hudX + 18, hudY + hudH / 2);

    ctx.fillStyle = "#94a3b8";
    ctx.font = "600 14px -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif";
    ctx.textAlign = "right";
    ctx.fillText(
      `Level ${gameState.level}   •   Moves: ${gameState.moves}`,
      hudX + hudW - 18,
      hudY + hudH / 2
    );
  }

  function drawPlaceholderSection(x, y, w, h, title, subtitle, count, isTarget) {
    // Section container
    ctx.fillStyle = "rgba(30, 41, 59, 0.55)";
    ctx.strokeStyle = "rgba(148, 163, 184, 0.22)";
    ctx.lineWidth = 1.5;
    drawRoundedRect(x, y, w, h, 14);
    ctx.fill();
    ctx.stroke();

    // Section header
    ctx.fillStyle = "#e2e8f0";
    ctx.font = "700 16px -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif";
    ctx.textAlign = "left";
    ctx.textBaseline = "top";
    ctx.fillText(title, x + 20, y + 18);

    ctx.fillStyle = "#94a3b8";
    ctx.font = "400 13px -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif";
    ctx.fillText(subtitle, x + 20, y + 40);

    // Placeholder vessels
    const innerTop = y + 76;
    const innerH = h - 98;
    const gap = 18;
    const vesselW = Math.min(110, (w - 40 - gap * (count - 1)) / count);
    const totalW = vesselW * count + gap * (count - 1);
    const startX = x + (w - totalW) / 2;

    for (let i = 0; i < count; i += 1) {
      const vx = startX + i * (vesselW + gap);
      const vy = innerTop;
      const color = CONFIG.sampleColors[i % CONFIG.sampleColors.length];

      // Glass vessel outline
      ctx.save();
      ctx.strokeStyle = isTarget ? "rgba(56, 189, 248, 0.45)" : "rgba(148, 163, 184, 0.4)";
      ctx.lineWidth = 2;
      if (isTarget) {
        ctx.setLineDash([6, 5]);
      }
      drawRoundedRect(vx, vy, vesselW, innerH, 12);
      ctx.stroke();
      ctx.restore();

      // Subtle animated liquid level
      const wave = Math.sin(gameState.elapsedTime * 2 + i) * 4;
      const fillRatio = isTarget ? 0.35 : 0.62;
      const liquidH = Math.max(24, innerH * fillRatio + wave);
      const liquidY = vy + innerH - liquidH;

      ctx.save();
      drawRoundedRect(vx + 4, vy + 4, vesselW - 8, innerH - 8, 9);
      ctx.clip();

      ctx.fillStyle = color;
      ctx.globalAlpha = isTarget ? 0.28 : 0.72;
      ctx.fillRect(vx + 4, liquidY, vesselW - 8, liquidH);
      ctx.restore();

      // Vessel label
      ctx.fillStyle = "#cbd5e1";
      ctx.font = "600 12px -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif";
      ctx.textAlign = "center";
      ctx.textBaseline = "bottom";
      ctx.fillText(
        isTarget ? `Target ${i + 1}` : `Reservoir ${i + 1}`,
        vx + vesselW / 2,
        vy + innerH - 10
      );
    }
  }

  function drawPlayingScene(w, h) {
    drawHud(w);

    const contentTop = CONFIG.hudHeight + 14;
    const contentH = h - contentTop - CONFIG.padding;
    const gap = 20;
    const colW = (w - CONFIG.padding * 2 - gap) / 2;

    drawPlaceholderSection(
      CONFIG.padding,
      contentTop,
      colW,
      contentH,
      "Color Reservoirs",
      "Source pigment tanks (Phase 02+)",
      3,
      false
    );

    drawPlaceholderSection(
      CONFIG.padding + colW + gap,
      contentTop,
      colW,
      contentH,
      "Target Tanks",
      "Goal color mixtures (Phase 02+)",
      3,
      true
    );
  }

  // ============================================================================
  // 6. MAIN RENDER & ANIMATION LOOP
  // ============================================================================
  function render() {
    const { width: w, height: h } = gameState;
    if (w === 0 || h === 0) return;

    drawBackgroundGrid(w, h);

    if (gameState.screen === "title") {
      drawTitleBackdrop(w, h);
    } else {
      drawPlayingScene(w, h);
    }
  }

  function gameLoop(timestamp) {
    if (!gameState.lastFrameTime) {
      gameState.lastFrameTime = timestamp;
    }

    const deltaTime = Math.min(0.1, (timestamp - gameState.lastFrameTime) / 1000);
    gameState.lastFrameTime = timestamp;

    update(deltaTime);
    render();

    window.requestAnimationFrame(gameLoop);
  }

  // ============================================================================
  // 7. INPUT & SCREEN TRANSITIONS
  // ============================================================================
  function startGame() {
    gameState.screen = "playing";
    titleOverlay.classList.add("is-hidden");
  }

  startButton.addEventListener("click", startGame);
  window.addEventListener("resize", resizeCanvas);

  // ============================================================================
  // 8. INITIALIZATION
  // ============================================================================
  resizeCanvas();
  window.requestAnimationFrame(gameLoop);
})();
