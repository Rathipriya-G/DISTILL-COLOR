(() => {
  "use strict";

  // ============================================================================
  // 1. DOM REFERENCES & CONFIGURATION
  // ============================================================================
  const canvas = document.getElementById("gameCanvas");
  const ctx = canvas.getContext("2d");
  const titleOverlay = document.getElementById("titleOverlay");
  const startButton = document.getElementById("startButton");

  const PALETTE = {
    bgTop: "#0b1224",
    bgBottom: "#111c36",
    gridLine: "rgba(148, 163, 184, 0.06)",
    panelBg: "rgba(15, 23, 42, 0.62)",
    panelBorder: "rgba(148, 163, 184, 0.2)",
    textPrimary: "#f8fafc",
    textMuted: "#94a3b8",
    cyan: "#38bdf8",
    blue: "#3b82f6",
    purple: "#a855f7",
    red: "#ef4444",
    yellow: "#eab308",
    green: "#10b981",
    contaminated: "#6b4f3a",
    pipeBase: "#1e293b",
    pipeHighlight: "rgba(56, 189, 248, 0.45)",
  };

  const CONFIG = {
    hudHeight: 68,
    padding: 24,
  };

  // ============================================================================
  // 2. GAME STATE & VISUAL SHOWCASE DATA (PHASE 02)
  // ============================================================================
  const gameState = {
    screen: "title", // "title" | "playing"
    width: 0,
    height: 0,
    elapsedTime: 0,
    lastFrameTime: 0,
    level: 1,
    moves: 0,
    mouseX: -1,
    mouseY: -1,
    hoveredId: null,
  };

  // Visual-only vessel definitions demonstrating all 6 required states:
  // empty, partial, full, selected, completed, contaminated
  const DEMO_RESERVOIRS = [
    { id: "res-1", label: "Red Source", color: PALETTE.red, fill: 1.0, state: "full" },
    { id: "res-2", label: "Blue Source", color: PALETTE.blue, fill: 0.65, state: "selected" },
    { id: "res-3", label: "Yellow Source", color: PALETTE.yellow, fill: 0.42, state: "partial" },
    { id: "res-4", label: "Drain", color: PALETTE.cyan, fill: 0.0, state: "empty" },
  ];

  const DEMO_TARGETS = [
    { id: "tgt-1", label: "Violet Mix", color: PALETTE.purple, targetColor: PALETTE.purple, fill: 1.0, state: "completed" },
    { id: "tgt-2", label: "Emerald Mix", color: PALETTE.green, targetColor: PALETTE.green, fill: 0.55, state: "partial" },
    { id: "tgt-3", label: "Impure Mix", color: PALETTE.contaminated, targetColor: PALETTE.cyan, fill: 0.72, state: "contaminated" },
  ];

  // Computed hitboxes for hover feedback
  let vesselBounds = [];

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

    // Update hover state
    gameState.hoveredId = null;
    if (gameState.screen === "playing") {
      for (const box of vesselBounds) {
        if (
          gameState.mouseX >= box.x &&
          gameState.mouseX <= box.x + box.w &&
          gameState.mouseY >= box.y &&
          gameState.mouseY <= box.y + box.h
        ) {
          gameState.hoveredId = box.id;
          break;
        }
      }
    }
    canvas.style.cursor = gameState.hoveredId ? "pointer" : "default";
  }

  // ============================================================================
  // 5. MODULAR RENDERING HELPERS
  // ============================================================================
  function drawRoundedRect(x, y, w, h, radius) {
    ctx.beginPath();
    ctx.roundRect(x, y, w, h, radius);
  }

  function drawLaboratoryBackground(w, h) {
    const bgGrad = ctx.createLinearGradient(0, 0, 0, h);
    bgGrad.addColorStop(0, PALETTE.bgTop);
    bgGrad.addColorStop(1, PALETTE.bgBottom);
    ctx.fillStyle = bgGrad;
    ctx.fillRect(0, 0, w, h);

    // Subtle ambient lab glow
    const glow = ctx.createRadialGradient(w * 0.5, h * 0.35, 20, w * 0.5, h * 0.35, w * 0.65);
    glow.addColorStop(0, "rgba(56, 189, 248, 0.07)");
    glow.addColorStop(1, "rgba(15, 23, 42, 0)");
    ctx.fillStyle = glow;
    ctx.fillRect(0, 0, w, h);

    // Subtle laboratory grid
    const gridSize = 36;
    ctx.strokeStyle = PALETTE.gridLine;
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
      { x: w * 0.2, y: h * 0.3, r: 80, color: "rgba(239, 68, 68, 0.16)", speed: 0.8 },
      { x: w * 0.8, y: h * 0.28, r: 95, color: "rgba(56, 189, 248, 0.16)", speed: 0.65 },
      { x: w * 0.3, y: h * 0.76, r: 85, color: "rgba(234, 179, 8, 0.14)", speed: 1.0 },
      { x: w * 0.74, y: h * 0.74, r: 75, color: "rgba(16, 185, 129, 0.16)", speed: 0.75 },
    ];

    for (const orb of orbs) {
      const offsetY = Math.sin(t * orb.speed) * 14;
      ctx.fillStyle = orb.color;
      ctx.beginPath();
      ctx.arc(orb.x, orb.y + offsetY, orb.r, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  function drawHud(w) {
    const hudX = CONFIG.padding;
    const hudY = 14;
    const hudW = w - CONFIG.padding * 2;
    const hudH = CONFIG.hudHeight - 16;

    ctx.fillStyle = "rgba(15, 23, 42, 0.82)";
    ctx.strokeStyle = PALETTE.panelBorder;
    ctx.lineWidth = 1.5;
    drawRoundedRect(hudX, hudY, hudW, hudH, 12);
    ctx.fill();
    ctx.stroke();

    // Title & Lab Badge
    ctx.fillStyle = PALETTE.textPrimary;
    ctx.font = "700 15px -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif";
    ctx.textAlign = "left";
    ctx.textBaseline = "middle";
    ctx.fillText("DISTILL COLOR RESERVOIRS", hudX + 18, hudY + hudH / 2);

    // Compact status pills on the right
    ctx.fillStyle = PALETTE.textMuted;
    ctx.font = "600 13px -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif";
    ctx.textAlign = "right";
    ctx.fillText(
      `LEVEL ${gameState.level}   •   MOVES: ${gameState.moves}   •   LAB READY`,
      hudX + hudW - 18,
      hudY + hudH / 2
    );
  }

  function drawConnectingPipes(leftPanel, rightPanel) {
    const startX = leftPanel.x + leftPanel.w;
    const endX = rightPanel.x;
    const midX = (startX + endX) / 2;
    const pipeYs = [
      leftPanel.y + leftPanel.h * 0.34,
      leftPanel.y + leftPanel.h * 0.54,
      leftPanel.y + leftPanel.h * 0.74,
    ];

    const pulse = (Math.sin(gameState.elapsedTime * 2.5) + 1) * 0.5;

    for (let i = 0; i < pipeYs.length; i += 1) {
      const y = pipeYs[i];

      // Outer pipe casing
      ctx.strokeStyle = PALETTE.pipeBase;
      ctx.lineWidth = 10;
      ctx.lineCap = "round";
      ctx.beginPath();
      ctx.moveTo(startX - 4, y);
      ctx.lineTo(endX + 4, y);
      ctx.stroke();

      // Inner glowing transfer pathway
      ctx.strokeStyle = `rgba(56, 189, 248, ${0.22 + pulse * 0.25})`;
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(startX - 2, y);
      ctx.lineTo(endX + 2, y);
      ctx.stroke();

      // Center valve node
      ctx.fillStyle = "#0f172a";
      ctx.strokeStyle = PALETTE.cyan;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(midX, y, 7, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }
  }

  function drawGlassVessel(vessel, x, y, w, h, isTarget) {
    const isHovered = gameState.hoveredId === vessel.id;
    const isSelected = vessel.state === "selected";
    const isCompleted = vessel.state === "completed";
    const isContaminated = vessel.state === "contaminated";

    ctx.save();

    // Subtle lift on hover or selection
    const liftY = isSelected ? -5 : isHovered ? -3 : 0;
    const vx = x;
    const vy = y + liftY;

    // Selection or completion outer glow
    if (isSelected || isCompleted || isHovered) {
      ctx.shadowColor = isCompleted
        ? "rgba(16, 185, 129, 0.55)"
        : isSelected
        ? "rgba(56, 189, 248, 0.65)"
        : "rgba(148, 163, 184, 0.35)";
      ctx.shadowBlur = isSelected || isCompleted ? 18 : 10;
    }

    // Glass interior background
    ctx.fillStyle = "rgba(15, 23, 42, 0.55)";
    drawRoundedRect(vx, vy, w, h, 14);
    ctx.fill();
    ctx.shadowBlur = 0;

    // Liquid rendering (clipped inside glass)
    if (vessel.fill > 0) {
      ctx.save();
      drawRoundedRect(vx + 4, vy + 4, w - 8, h - 8, 10);
      ctx.clip();

      const maxLiquidH = h - 10;
      const liquidH = maxLiquidH * vessel.fill;
      const liquidTop = vy + h - 4 - liquidH;
      const waveAmp = vessel.fill < 0.98 ? 3.5 : 1.5;

      // Liquid gradient
      const liqGrad = ctx.createLinearGradient(vx, liquidTop, vx, vy + h);
      liqGrad.addColorStop(0, vessel.color);
      liqGrad.addColorStop(1, "rgba(15, 23, 42, 0.85)");

      ctx.fillStyle = liqGrad;
      ctx.globalAlpha = isContaminated ? 0.82 : 0.88;

      ctx.beginPath();
      ctx.moveTo(vx, vy + h);
      ctx.lineTo(vx, liquidTop);
      for (let px = 0; px <= w; px += 8) {
        const waveY =
          liquidTop +
          Math.sin(gameState.elapsedTime * 2.6 + px * 0.08 + vx * 0.05) * waveAmp;
        ctx.lineTo(vx + px, waveY);
      }
      ctx.lineTo(vx + w, vy + h);
      ctx.closePath();
      ctx.fill();

      // Gentle rising bubbles
      ctx.fillStyle = "rgba(255, 255, 255, 0.28)";
      for (let b = 0; b < 3; b += 1) {
        const cycle = (gameState.elapsedTime * 0.45 + b * 0.33) % 1;
        const bx = vx + w * (0.28 + b * 0.22);
        const by = vy + h - 12 - cycle * Math.max(12, liquidH - 16);
        if (by > liquidTop + 6) {
          ctx.beginPath();
          ctx.arc(bx, by, 2.2 + (b % 2), 0, Math.PI * 2);
          ctx.fill();
        }
      }

      ctx.restore();
    }

    // Specular glass highlight streak
    const glassGrad = ctx.createLinearGradient(vx, vy, vx + w, vy);
    glassGrad.addColorStop(0, "rgba(255, 255, 255, 0.14)");
    glassGrad.addColorStop(0.22, "rgba(255, 255, 255, 0.04)");
    glassGrad.addColorStop(0.85, "rgba(255, 255, 255, 0.0)");
    glassGrad.addColorStop(1, "rgba(255, 255, 255, 0.08)");
    ctx.fillStyle = glassGrad;
    drawRoundedRect(vx + 2, vy + 2, w - 4, h - 4, 12);
    ctx.fill();

    // Glass rim & state border
    let borderColor = "rgba(148, 163, 184, 0.42)";
    let lineWidth = 2;
    if (isSelected) {
      borderColor = PALETTE.cyan;
      lineWidth = 2.5;
    } else if (isCompleted) {
      borderColor = PALETTE.green;
      lineWidth = 2.5;
    } else if (isContaminated) {
      borderColor = "#f59e0b";
      lineWidth = 2.2;
    } else if (isHovered) {
      borderColor = "#e2e8f0";
    }

    ctx.strokeStyle = borderColor;
    ctx.lineWidth = lineWidth;
    if (isTarget && !isCompleted) {
      ctx.setLineDash([7, 4]);
    }
    drawRoundedRect(vx, vy, w, h, 14);
    ctx.stroke();
    ctx.setLineDash([]);

    // Target color swatch or status badge
    if (isTarget) {
      ctx.fillStyle = vessel.targetColor;
      ctx.strokeStyle = "rgba(255, 255, 255, 0.65)";
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.arc(vx + w / 2, vy + 18, 8, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }

    if (isCompleted) {
      ctx.fillStyle = PALETTE.green;
      ctx.font = "700 12px -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif";
      ctx.textAlign = "center";
      ctx.fillText("✓ MATCHED", vx + w / 2, vy - 10);
    } else if (isContaminated) {
      ctx.fillStyle = "#fbbf24";
      ctx.font = "700 11px -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif";
      ctx.textAlign = "center";
      ctx.fillText("⚠ CONTAMINATED", vx + w / 2, vy - 10);
    } else if (isSelected) {
      ctx.fillStyle = PALETTE.cyan;
      ctx.font = "700 11px -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif";
      ctx.textAlign = "center";
      ctx.fillText("SELECTED", vx + w / 2, vy - 10);
    }

    // Label below vessel
    ctx.fillStyle = PALETTE.textPrimary;
    ctx.font = "600 13px -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif";
    ctx.textAlign = "center";
    ctx.textBaseline = "top";
    ctx.fillText(vessel.label, vx + w / 2, vy + h + 10);

    // State caption
    ctx.fillStyle = PALETTE.textMuted;
    ctx.font = "400 11px -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif";
    ctx.fillText(vessel.state.toUpperCase(), vx + w / 2, vy + h + 28);

    ctx.restore();
  }

  function drawPanel(panel, title, subtitle, vessels, isTarget) {
    ctx.fillStyle = PALETTE.panelBg;
    ctx.strokeStyle = PALETTE.panelBorder;
    ctx.lineWidth = 1.5;
    drawRoundedRect(panel.x, panel.y, panel.w, panel.h, 16);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = PALETTE.textPrimary;
    ctx.font = "700 16px -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif";
    ctx.textAlign = "left";
    ctx.textBaseline = "top";
    ctx.fillText(title, panel.x + 22, panel.y + 18);

    ctx.fillStyle = PALETTE.textMuted;
    ctx.font = "400 13px -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif";
    ctx.fillText(subtitle, panel.x + 22, panel.y + 40);

    const count = vessels.length;
    const gap = 18;
    const maxVesselW = 92;
    const vesselW = Math.min(maxVesselW, (panel.w - 44 - gap * (count - 1)) / count);
    const totalW = vesselW * count + gap * (count - 1);
    const startX = panel.x + (panel.w - totalW) / 2;
    const vesselY = panel.y + 92;
    const vesselH = Math.max(140, panel.h - 156);

    for (let i = 0; i < count; i += 1) {
      const vx = startX + i * (vesselW + gap);
      vesselBounds.push({ id: vessels[i].id, x: vx, y: vesselY, w: vesselW, h: vesselH });
      drawGlassVessel(vessels[i], vx, vesselY, vesselW, vesselH, isTarget);
    }
  }

  function drawPlayingScene(w, h) {
    vesselBounds = [];
    drawHud(w);

    const contentTop = CONFIG.hudHeight + 14;
    const contentH = h - contentTop - CONFIG.padding;
    const pipeGap = 56;
    const colW = (w - CONFIG.padding * 2 - pipeGap) / 2;

    const leftPanel = { x: CONFIG.padding, y: contentTop, w: colW, h: contentH };
    const rightPanel = { x: CONFIG.padding + colW + pipeGap, y: contentTop, w: colW, h: contentH };

    drawConnectingPipes(leftPanel, rightPanel);
    drawPanel(
      leftPanel,
      "Color Reservoirs",
      "Source pigment vessels",
      DEMO_RESERVOIRS,
      false
    );
    drawPanel(
      rightPanel,
      "Target Tanks",
      "Goal color mixtures",
      DEMO_TARGETS,
      true
    );
  }

  // ============================================================================
  // 6. MAIN RENDER & ANIMATION LOOP
  // ============================================================================
  function render() {
    const { width: w, height: h } = gameState;
    if (w === 0 || h === 0) return;

    drawLaboratoryBackground(w, h);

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

  function handleMouseMove(event) {
    const rect = canvas.getBoundingClientRect();
    gameState.mouseX = event.clientX - rect.left;
    gameState.mouseY = event.clientY - rect.top;
  }

  function handleMouseLeave() {
    gameState.mouseX = -1;
    gameState.mouseY = -1;
    gameState.hoveredId = null;
  }

  startButton.addEventListener("click", startGame);
  canvas.addEventListener("mousemove", handleMouseMove);
  canvas.addEventListener("mouseleave", handleMouseLeave);
  window.addEventListener("resize", resizeCanvas);

  // ============================================================================
  // 8. INITIALIZATION
  // ============================================================================
  resizeCanvas();
  window.requestAnimationFrame(gameLoop);
})();
