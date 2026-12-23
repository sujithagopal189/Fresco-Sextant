(() => {
  "use strict";
  const NS = (window.FrescoSextant = window.FrescoSextant || {});
  const {
    TILE_SIZE,
    GRID_COLS,
    GRID_ROWS,
    GRID_ORIGIN_X,
    GRID_ORIGIN_Y,
  } = NS;

  const CANVAS_W = 1200;
  const CANVAS_H = 740;

  const STAGE_X = 34;
  const STAGE_Y = 84;
  const STAGE_W = 1132;
  const STAGE_H = 594;

  /**
   * Normalizes an angle to [-PI, PI].
   */
  function normAngle(a) {
    let r = a;
    while (r > Math.PI) r -= Math.PI * 2;
    while (r < -Math.PI) r += Math.PI * 2;
    return r;
  }

  class GameRenderer {
  constructor(canvas) {
    this.canvas = canvas;
    this.ctx = canvas.getContext("2d");
    this.uiButtons = [];
  }

  /**
   * Renders the full single-screen 2D Canvas scene.
   * Populates `this.uiButtons` with clickable screen rects in logical canvas coords.
   */
  render(state) {
    const ctx = this.ctx;
    this.uiButtons = [];

    ctx.save();
    ctx.clearRect(0, 0, CANVAS_W, CANVAS_H);

    // 1. Outer Renaissance Dome Studio Frame
    this.drawOuterFrame(ctx);

    // 2. Fresco Painted Sea Backdrop inside Stage
    this.drawFrescoSea(ctx, state);

    // 3. Moving Shoal Track Guides & Moving Shoal Sprites
    this.drawShoals(ctx, state);

    // 4. Scaffold Grid (Solid, Unstable 2.0s Crumble, Sextant Pads, Crumbled Abyss)
    this.drawGrid(ctx, state);

    // 5. Active Drying Lime Plaster Surges (Level 2) - clipped inside stage
    ctx.save();
    ctx.beginPath();
    ctx.rect(STAGE_X, STAGE_Y, STAGE_W, STAGE_H);
    ctx.clip();
    this.drawPlasterZones(ctx, state);

    // 6. Charted Sea Lanes & Active Sextant Sighting Beams - clipped inside stage
    this.drawBeaconsAndBeams(ctx, state);
    ctx.restore();

    // 7. Plaster-Mosaic Sextant Pedestals
    this.drawSextants(ctx, state);

    // 8. Explorer / Cartographer Sprite
    this.drawPlayer(ctx, state);

    // 9. Particles (Plaster dust, tile shards, golden lock sparks)
    this.drawParticles(ctx, state);

    // 10. Top HUD & Bottom Telemetry/Guidance Strip
    this.drawTopHud(ctx, state);
    this.drawBottomBar(ctx, state);

    // 11. Screen Overlays (Title / Win / Lose)
    if (state.screen === "title") {
      this.drawTitleOverlay(ctx, state);
    } else if (state.screen === "won") {
      this.drawWinOverlay(ctx, state);
    } else if (state.screen === "lost") {
      this.drawLoseOverlay(ctx, state);
    }

    ctx.restore();
  }

  registerButton(id, x, y, w, h) {
    this.uiButtons.push({ id, x, y, w, h });
  }

  drawOuterFrame(ctx) {
    ctx.fillStyle = "#17110d";
    ctx.fillRect(0, 0, CANVAS_W, CANVAS_H);

    // Stage frame border
    ctx.fillStyle = "#2b2017";
    ctx.fillRect(STAGE_X - 4, STAGE_Y - 4, STAGE_W + 8, STAGE_H + 8);
    ctx.strokeStyle = "rgba(212, 168, 79, 0.55)";
    ctx.lineWidth = 2;
    ctx.strokeRect(STAGE_X - 3, STAGE_Y - 3, STAGE_W + 6, STAGE_H + 6);
  }

  drawFrescoSea(ctx, state) {
    ctx.save();
    ctx.beginPath();
    ctx.rect(STAGE_X, STAGE_Y, STAGE_W, STAGE_H);
    ctx.clip();

    // Rich Renaissance lapis/ultramarine sea gradient
    const grad = ctx.createRadialGradient(
      STAGE_X + STAGE_W * 0.52,
      STAGE_Y + STAGE_H * 0.5,
      60,
      STAGE_X + STAGE_W * 0.52,
      STAGE_Y + STAGE_H * 0.5,
      650
    );
    grad.addColorStop(0, "#1f4b66");
    grad.addColorStop(0.55, "#15364d");
    grad.addColorStop(1, "#0d2233");
    ctx.fillStyle = grad;
    ctx.fillRect(STAGE_X, STAGE_Y, STAGE_W, STAGE_H);

    // Subtle fresco lime-plaster craze & portolan compass rhumb lines
    const cx = STAGE_X + STAGE_W * 0.54;
    const cy = STAGE_Y + STAGE_H * 0.5;
    ctx.strokeStyle = "rgba(212, 168, 79, 0.11)";
    ctx.lineWidth = 1;
    for (let i = 0; i < 16; i++) {
      const a = (i * Math.PI) / 8;
      ctx.beginPath();
      ctx.moveTo(cx, cy);
      ctx.lineTo(cx + Math.cos(a) * 750, cy + Math.sin(a) * 750);
      ctx.stroke();
    }

    // Concentric dome rings painted on the sea fresco
    for (const r of [110, 210, 320, 440]) {
      ctx.beginPath();
      ctx.arc(cx, cy, r, 0, Math.PI * 2);
      ctx.stroke();
    }

    // Animated painted wave ripples
    const t = state.time;
    ctx.strokeStyle = "rgba(145, 206, 232, 0.08)";
    ctx.lineWidth = 1.5;
    for (let row = 0; row < 11; row++) {
      const wy = STAGE_Y + 34 + row * 52;
      ctx.beginPath();
      for (let wx = STAGE_X; wx <= STAGE_X + STAGE_W; wx += 28) {
        const dy = Math.sin(wx * 0.018 + t * 1.4 + row * 0.9) * 3.5;
        if (wx === STAGE_X) ctx.moveTo(wx, wy + dy);
        else ctx.lineTo(wx, wy + dy);
      }
      ctx.stroke();
    }

    // Global plaster dry vignette creep around edges as plasterCure approaches 100%
    if (state.plasterCure > 25) {
      const intensity = Math.min(0.45, ((state.plasterCure - 25) / 75) * 0.45);
      const edgeGrad = ctx.createRadialGradient(
        STAGE_X + STAGE_W / 2,
        STAGE_Y + STAGE_H / 2,
        STAGE_W * 0.25,
        STAGE_X + STAGE_W / 2,
        STAGE_Y + STAGE_H / 2,
        STAGE_W * 0.65
      );
      edgeGrad.addColorStop(0, "rgba(232, 224, 205, 0)");
      edgeGrad.addColorStop(1, `rgba(232, 224, 205, ${intensity.toFixed(3)})`);
      ctx.fillStyle = edgeGrad;
      ctx.fillRect(STAGE_X, STAGE_Y, STAGE_W, STAGE_H);
    }

    ctx.restore();
  }

  drawShoals(ctx, state) {
    // Draw subtle patrol path hints
    for (const sh of state.shoals) {
      ctx.save();
      ctx.strokeStyle = "rgba(224, 178, 120, 0.16)";
      ctx.setLineDash([5, 6]);
      ctx.lineWidth = 1.5;
      if (sh.mode === "linear") {
        ctx.beginPath();
        ctx.moveTo(sh.ax, sh.ay);
        ctx.lineTo(sh.bx, sh.by);
        ctx.stroke();
      } else if (sh.mode === "orbit") {
        ctx.beginPath();
        ctx.ellipse(sh.cx, sh.cy, sh.ox, sh.oy, 0, 0, Math.PI * 2);
        ctx.stroke();
      }
      ctx.restore();
    }

    // Draw each moving shoal sprite
    for (const sh of state.shoals) {
      ctx.save();
      ctx.translate(sh.x, sh.y);
      ctx.rotate(sh.angle || 0);

      // Shallow turquoise reef halo
      const haloGrad = ctx.createRadialGradient(0, 0, sh.rx * 0.3, 0, 0, sh.rx * 1.45);
      haloGrad.addColorStop(0, "rgba(74, 173, 176, 0.36)");
      haloGrad.addColorStop(1, "rgba(74, 173, 176, 0)");
      ctx.fillStyle = haloGrad;
      ctx.beginPath();
      ctx.ellipse(0, 0, sh.rx * 1.45, sh.ry * 1.5, 0, 0, Math.PI * 2);
      ctx.fill();

      // Main ochre/sandbank shoal body
      ctx.fillStyle = "#b88a56";
      ctx.strokeStyle = "#f0d4a4";
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.ellipse(0, 0, sh.rx, sh.ry, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      // Inner rocky ridge
      ctx.fillStyle = "#7a5332";
      ctx.beginPath();
      ctx.ellipse(-3, -2, sh.rx * 0.56, sh.ry * 0.52, 0.15, 0, Math.PI * 2);
      ctx.fill();

      // Seafoam crest dots
      ctx.fillStyle = "rgba(244, 240, 224, 0.65)";
      ctx.beginPath();
      ctx.arc(sh.rx * 0.42, -sh.ry * 0.15, 3, 0, Math.PI * 2);
      ctx.arc(-sh.rx * 0.38, sh.ry * 0.22, 2.4, 0, Math.PI * 2);
      ctx.fill();

      ctx.restore();
    }
  }

  drawGrid(ctx, state) {
    for (let r = 0; r < GRID_ROWS; r++) {
      for (let c = 0; c < GRID_COLS; c++) {
        const tile = state.tiles[r][c];
        if (tile.kind === ".") continue;

        const x = GRID_ORIGIN_X + c * TILE_SIZE;
        const y = GRID_ORIGIN_Y + r * TILE_SIZE;

        if (tile.crumbled) {
          // Crumbled void tile outline so player sees missing plank gap clearly
          ctx.save();
          ctx.strokeStyle = "rgba(180, 120, 80, 0.28)";
          ctx.setLineDash([4, 4]);
          ctx.lineWidth = 1.2;
          ctx.strokeRect(x + 3, y + 3, TILE_SIZE - 6, TILE_SIZE - 6);
          ctx.fillStyle = "rgba(8, 14, 22, 0.52)";
          ctx.fillRect(x + 5, y + 5, TILE_SIZE - 10, TILE_SIZE - 10);
          ctx.restore();
          continue;
        }

        ctx.save();
        let jx = 0;
        let jy = 0;
        if (tile.kind === "U" && tile.triggered) {
          const urgency = 1 - Math.max(0, tile.crumbleTimer) / 2.0;
          const amp = urgency > 0.5 ? (urgency - 0.5) * 4.5 : 0.6;
          jx = Math.sin(state.time * 48 + c * 7 + r * 11) * amp;
          jy = Math.cos(state.time * 42 + r * 5) * amp;
        }
        ctx.translate(x + jx, y + jy);

        // Scaffold under-shadow
        ctx.fillStyle = "rgba(0, 0, 0, 0.35)";
        ctx.fillRect(3, 5, TILE_SIZE - 2, TILE_SIZE - 2);

        if (tile.kind === "#" || tile.kind === "S") {
          // Solid travertine/walnut scaffold slab
          ctx.fillStyle = tile.kind === "S" ? "#3b473d" : "#8b6747";
          ctx.fillRect(1, 1, TILE_SIZE - 2, TILE_SIZE - 2);

          // Inner stone/plaster bevel
          ctx.fillStyle = tile.kind === "S" ? "#4e5e50" : "#a9825c";
          ctx.fillRect(4, 4, TILE_SIZE - 8, TILE_SIZE - 8);

          // Timber plank seams
          ctx.strokeStyle = "rgba(42, 26, 16, 0.45)";
          ctx.lineWidth = 1;
          ctx.strokeRect(1.5, 1.5, TILE_SIZE - 3, TILE_SIZE - 3);
          if (tile.kind === "#") {
            ctx.beginPath();
            ctx.moveTo(4, TILE_SIZE * 0.5);
            ctx.lineTo(TILE_SIZE - 4, TILE_SIZE * 0.5);
            ctx.stroke();
          } else {
            // Brass corner brackets for Sextant Pad
            ctx.strokeStyle = "#d4a84f";
            ctx.lineWidth = 2;
            ctx.strokeRect(5, 5, TILE_SIZE - 10, TILE_SIZE - 10);
          }
        } else if (tile.kind === "U") {
          // Unstable 2.0s plaster-mosaic floor tile
          const progress = tile.triggered ? 1 - Math.max(0, tile.crumbleTimer) / 2.0 : 0;
          ctx.fillStyle = tile.triggered ? "#a35b3a" : "#b88a68";
          ctx.fillRect(1, 1, TILE_SIZE - 2, TILE_SIZE - 2);

          ctx.fillStyle = tile.triggered
            ? `rgb(${Math.round(212 - progress * 55)}, ${Math.round(146 - progress * 72)}, ${Math.round(108 - progress * 55)})`
            : "#d4b08c";
          ctx.fillRect(4, 4, TILE_SIZE - 8, TILE_SIZE - 8);

          // Distinct warning border
          ctx.strokeStyle = tile.triggered ? "#ff6b4a" : "#f2c166";
          ctx.lineWidth = tile.triggered ? 2.2 : 1.5;
          ctx.setLineDash(tile.triggered ? [] : [5, 3]);
          ctx.strokeRect(2.5, 2.5, TILE_SIZE - 5, TILE_SIZE - 5);
          ctx.setLineDash([]);

          // Pre-existing hairline fractures that widen as 2.0s timer drops
          ctx.strokeStyle = tile.triggered ? "#33140b" : "rgba(74, 44, 24, 0.6)";
          ctx.lineWidth = 1.2 + progress * 1.8;
          ctx.beginPath();
          ctx.moveTo(8, 8);
          ctx.lineTo(22, 24);
          ctx.lineTo(39, 14);
          ctx.moveTo(22, 24);
          ctx.lineTo(14, 40);
          if (progress > 0.35) {
            ctx.moveTo(22, 24);
            ctx.lineTo(38, 38);
          }
          if (progress > 0.65) {
            ctx.moveTo(10, 26);
            ctx.lineTo(38, 28);
          }
          ctx.stroke();

          // 2.0s Countdown ring + seconds label when triggered
          if (tile.triggered) {
            const rem = Math.max(0, tile.crumbleTimer);
            const frac = rem / 2.0;
            ctx.beginPath();
            ctx.arc(
              TILE_SIZE / 2,
              TILE_SIZE / 2,
              15,
              -Math.PI / 2,
              -Math.PI / 2 + Math.PI * 2 * frac
            );
            ctx.strokeStyle = frac < 0.35 ? "#ff4e33" : "#ffe082";
            ctx.lineWidth = 3;
            ctx.stroke();

            ctx.fillStyle = "#fff4dc";
            ctx.font = "bold 11px monospace";
            ctx.textAlign = "center";
            ctx.textBaseline = "middle";
            ctx.fillText(`${rem.toFixed(1)}`, TILE_SIZE / 2, TILE_SIZE / 2);
          }
        }

        ctx.restore();
      }
    }
  }

  drawPlasterZones(ctx, state) {
    for (const pz of state.plasterZones) {
      ctx.save();
      ctx.translate(pz.x, pz.y);
      if (pz.phase === "wet") {
        const frac = Math.max(0, pz.timer / pz.wetDuration);
        ctx.fillStyle = "rgba(235, 242, 228, 0.32)";
        ctx.beginPath();
        ctx.arc(0, 0, pz.radius, 0, Math.PI * 2);
        ctx.fill();

        // Contracting curing indicator ring
        ctx.strokeStyle = "rgba(255, 224, 130, 0.9)";
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        ctx.arc(0, 0, pz.radius * (0.35 + 0.65 * frac), 0, Math.PI * 2);
        ctx.stroke();

        ctx.setLineDash([6, 4]);
        ctx.strokeStyle = "rgba(238, 245, 230, 0.8)";
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.arc(0, 0, pz.radius, 0, Math.PI * 2);
        ctx.stroke();
        ctx.setLineDash([]);

        ctx.fillStyle = "#fff3c4";
        ctx.font = "bold 11px monospace";
        ctx.textAlign = "center";
        ctx.fillText(`LIME ${pz.timer.toFixed(1)}s`, 0, -pz.radius - 7);
      } else if (pz.phase === "crust") {
        // Hardened dangerous lime crust
        const pulse = 0.85 + Math.sin(state.time * 12) * 0.15;
        ctx.fillStyle = `rgba(238, 232, 214, ${(0.76 * pulse).toFixed(2)})`;
        ctx.beginPath();
        for (let i = 0; i < 14; i++) {
          const a = (i / 14) * Math.PI * 2;
          const r = pz.radius * (i % 2 === 0 ? 1.02 : 0.86);
          const px = Math.cos(a) * r;
          const py = Math.sin(a) * r;
          if (i === 0) ctx.moveTo(px, py);
          else ctx.lineTo(px, py);
        }
        ctx.closePath();
        ctx.fill();

        ctx.strokeStyle = "#e0533c";
        ctx.lineWidth = 2.5;
        ctx.stroke();

        // Interior dried crust cracks
        ctx.strokeStyle = "rgba(110, 88, 68, 0.65)";
        ctx.lineWidth = 1.5;
        for (let i = 0; i < 5; i++) {
          const a = i * 1.25 + 0.3;
          ctx.beginPath();
          ctx.moveTo(0, 0);
          ctx.lineTo(Math.cos(a) * pz.radius * 0.72, Math.sin(a) * pz.radius * 0.72);
          ctx.stroke();
        }

        ctx.fillStyle = "#8a1e12";
        ctx.font = "bold 11px monospace";
        ctx.textAlign = "center";
        ctx.fillText("DRIED CRUST!", 0, 4);
      }
      ctx.restore();
    }
  }

  drawBeaconsAndBeams(ctx, state) {
    // Draw Target Beacons & Sea Lanes
    for (const sx of state.sextants) {
      const bx = sx.beaconPos.x;
      const by = sx.beaconPos.y;

      // Sighting beam (either locked golden lane or active aiming beam)
      if (sx.locked) {
        // Luminous charted sea lane
        ctx.save();
        ctx.strokeStyle = "rgba(255, 215, 102, 0.25)";
        ctx.lineWidth = 16;
        ctx.beginPath();
        ctx.moveTo(sx.x, sx.y);
        ctx.lineTo(bx, by);
        ctx.stroke();

        ctx.strokeStyle = "#ffd66b";
        ctx.lineWidth = 3.2;
        ctx.beginPath();
        ctx.moveTo(sx.x, sx.y);
        ctx.lineTo(bx, by);
        ctx.stroke();

        // Animated charting chevrons along lane
        const dist = Math.hypot(bx - sx.x, by - sx.y);
        const ux = (bx - sx.x) / dist;
        const uy = (by - sx.y) / dist;
        const offset = (state.time * 58) % 44;
        ctx.fillStyle = "#fff6cf";
        for (let d = 32 + offset; d < dist - 26; d += 44) {
          const px = sx.x + ux * d;
          const py = sx.y + uy * d;
          ctx.save();
          ctx.translate(px, py);
          ctx.rotate(Math.atan2(uy, ux));
          ctx.beginPath();
          ctx.moveTo(6, 0);
          ctx.lineTo(-4, -4);
          ctx.lineTo(-4, 4);
          ctx.closePath();
          ctx.fill();
          ctx.restore();
        }
        ctx.restore();
      } else {
        // Active aiming sighting beam when player is near or always faintly visible
        const isActive = state.activeSextantId === sx.id;
        const rayLen = sx.rayHitDist || 900;
        const ex = sx.x + Math.cos(sx.angle) * rayLen;
        const ey = sx.y + Math.sin(sx.angle) * rayLen;

        ctx.save();
        if (sx.crusted) {
          // Crusted node beam sputters
          ctx.strokeStyle = "rgba(220, 120, 90, 0.28)";
          ctx.setLineDash([4, 6]);
          ctx.lineWidth = 2;
          ctx.beginPath();
          ctx.moveTo(sx.x, sx.y);
          ctx.lineTo(sx.x + Math.cos(sx.angle) * 58, sx.y + Math.sin(sx.angle) * 58);
          ctx.stroke();
        } else {
          const aligned = sx.aligned;
          const blocked = sx.blockedByShoal;
          let beamColor = isActive ? "rgba(130, 225, 255, 0.72)" : "rgba(130, 225, 255, 0.28)";
          if (aligned && !blocked) {
            beamColor = "rgba(135, 255, 178, 0.92)";
          } else if (aligned && blocked) {
            beamColor = "rgba(255, 122, 92, 0.85)";
          }

          ctx.strokeStyle = beamColor;
          ctx.lineWidth = isActive ? (aligned ? 3.2 : 2.2) : 1.5;
          if (!aligned) ctx.setLineDash([8, 6]);
          ctx.beginPath();
          ctx.moveTo(sx.x, sx.y);
          ctx.lineTo(ex, ey);
          ctx.stroke();
          ctx.setLineDash([]);

          // Impact spark if blocked by a moving shoal
          if (blocked && (isActive || aligned)) {
            ctx.fillStyle = "#ff7854";
            ctx.beginPath();
            ctx.arc(ex, ey, 6 + Math.sin(state.time * 18) * 2, 0, Math.PI * 2);
            ctx.fill();
            ctx.strokeStyle = "#fff1c2";
            ctx.lineWidth = 1.5;
            ctx.stroke();
          }
        }
        ctx.restore();
      }

      // Draw Target Compass Beacon in the sea
      ctx.save();
      ctx.translate(bx, by);

      // Subtle guide ring linking active sextant to its target beacon
      if (!sx.locked && state.activeSextantId === sx.id) {
        const pulseR = 26 + Math.sin(state.time * 5) * 4;
        ctx.strokeStyle = "rgba(255, 224, 130, 0.65)";
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(0, 0, pulseR, 0, Math.PI * 2);
        ctx.stroke();
      }

      // Lock progress ring around Beacon
      if (!sx.locked && sx.lockProgress > 0) {
        ctx.strokeStyle = "#7dffb3";
        ctx.lineWidth = 4;
        ctx.beginPath();
        ctx.arc(0, 0, 24, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * sx.lockProgress);
        ctx.stroke();
      }

      // Compass rose star
      ctx.rotate(sx.locked ? state.time * 0.45 : state.time * 0.15);
      ctx.fillStyle = sx.locked ? "#ffd66b" : "#d9c293";
      ctx.strokeStyle = sx.locked ? "#fff6d6" : "#4a381d";
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      for (let i = 0; i < 8; i++) {
        const a = (i * Math.PI) / 4;
        const r = i % 2 === 0 ? 18 : 8;
        const px = Math.cos(a) * r;
        const py = Math.sin(a) * r;
        if (i === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      ctx.rotate(-(sx.locked ? state.time * 0.45 : state.time * 0.15));
      ctx.fillStyle = sx.locked ? "#ffe89e" : "#e8dcc4";
      ctx.font = "bold 11px Palatino, Georgia, serif";
      ctx.textAlign = "center";
      ctx.fillText(sx.beacon.label, 0, 31);
      ctx.restore();
    }
  }

  drawSextants(ctx, state) {
    for (const sx of state.sextants) {
      const isActive = state.activeSextantId === sx.id;
      ctx.save();
      ctx.translate(sx.x, sx.y);

      // Interaction halo if player is in range
      if (isActive && !sx.locked) {
        ctx.strokeStyle = sx.crusted ? "#ff6c4f" : "#ffd66b";
        ctx.lineWidth = 2.5;
        ctx.setLineDash([6, 4]);
        ctx.beginPath();
        ctx.arc(0, 0, 31 + Math.sin(state.time * 6) * 2, 0, Math.PI * 2);
        ctx.stroke();
        ctx.setLineDash([]);
      }

      // Mosaic base ring
      ctx.fillStyle = sx.locked ? "#2e543f" : "#2e251d";
      ctx.strokeStyle = sx.locked ? "#ffd66b" : "#b89048";
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      ctx.arc(0, 0, 20, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      // Sextant 60-degree brass arc + rotating sighting arm
      ctx.save();
      ctx.rotate(sx.angle);
      // Brass arc limb
      ctx.strokeStyle = sx.locked ? "#ffe48f" : "#d4a84f";
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(0, 0, 17, -0.52, 0.52);
      ctx.stroke();

      // Index arm pointer
      ctx.strokeStyle = sx.aligned && !sx.blockedByShoal ? "#87ffb2" : "#fff1c9";
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(-6, 0);
      ctx.lineTo(22, 0);
      ctx.stroke();

      // Sighting tip
      ctx.fillStyle = sx.locked ? "#ffd66b" : "#7ee6ff";
      ctx.beginPath();
      ctx.arc(22, 0, 3.6, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();

      // Center brass hub
      ctx.fillStyle = "#e0b762";
      ctx.beginPath();
      ctx.arc(0, 0, 6, 0, Math.PI * 2);
      ctx.fill();

      // Node ID badge pill
      ctx.fillStyle = "rgba(22, 17, 13, 0.88)";
      ctx.fillRect(-14, -34, 28, 14);
      ctx.strokeStyle = sx.locked ? "#ffd66b" : "rgba(212, 168, 79, 0.65)";
      ctx.lineWidth = 1;
      ctx.strokeRect(-14, -34, 28, 14);

      ctx.fillStyle = sx.locked ? "#ffd66b" : "#f5ead4";
      ctx.font = "bold 10px monospace";
      ctx.textAlign = "center";
      ctx.fillText(sx.id, 0, -23.5);

      if (sx.crusted && !sx.locked) {
        ctx.fillStyle = "#ff785c";
        ctx.font = "bold 10px monospace";
        ctx.fillText("CRUSTED!", 0, 34);
      } else if (!sx.locked && sx.lockProgress > 0) {
        ctx.strokeStyle = "#7dffb3";
        ctx.lineWidth = 3.5;
        ctx.beginPath();
        ctx.arc(0, 0, 25, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * sx.lockProgress);
        ctx.stroke();
      }

      ctx.restore();
    }
  }

  drawPlayer(ctx, state) {
    const p = state.player;
    ctx.save();
    ctx.translate(p.x, p.y);

    // Invulnerability blink
    if (p.invulnTimer > 0 && Math.floor(state.time * 16) % 2 === 0) {
      ctx.globalAlpha = 0.55;
    }

    // Drop shadow
    ctx.fillStyle = "rgba(0, 0, 0, 0.42)";
    ctx.beginPath();
    ctx.ellipse(0, 8, 12, 7, 0, 0, Math.PI * 2);
    ctx.fill();

    // Rotate subtle facing direction
    ctx.rotate(p.facing);

    // Renaissance scholar cloak (cobalt & crimson trim)
    ctx.fillStyle = "#2b4f78";
    ctx.strokeStyle = "#e8c87a";
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.ellipse(-1, 0, 12, 13, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Shoulders / cape fold
    ctx.fillStyle = "#91322c";
    ctx.beginPath();
    ctx.arc(1, 0, 8.5, -Math.PI * 0.65, Math.PI * 0.65);
    ctx.fill();

    // Head / Renaissance cap
    ctx.fillStyle = "#f2d6b3";
    ctx.beginPath();
    ctx.arc(2, 0, 5.8, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = "#5c201b";
    ctx.beginPath();
    ctx.arc(0, 0, 6.2, Math.PI * 0.45, Math.PI * 1.55);
    ctx.fill();

    // Brass handheld sextant glint in front
    ctx.fillStyle = "#ffd66b";
    ctx.beginPath();
    ctx.arc(11, 5, 3, 0, Math.PI * 2);
    ctx.fill();

    ctx.restore();
  }

  drawParticles(ctx, state) {
    for (const pt of state.particles) {
      ctx.save();
      ctx.globalAlpha = Math.max(0, pt.life / pt.maxLife);
      ctx.fillStyle = pt.color;
      ctx.beginPath();
      ctx.arc(pt.x, pt.y, pt.size, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
  }

  drawTopHud(ctx, state) {
    // Top bar background
    ctx.fillStyle = "#201712";
    ctx.fillRect(0, 0, CANVAS_W, 76);
    ctx.strokeStyle = "rgba(212, 168, 79, 0.45)";
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(0, 76);
    ctx.lineTo(CANVAS_W, 76);
    ctx.stroke();

    // Title + Level label
    ctx.fillStyle = "#f4dfb2";
    ctx.font = "bold 20px Palatino, Georgia, serif";
    ctx.textAlign = "left";
    ctx.fillText("G1075: FRESCO SEXTANT", 24, 30);

    ctx.fillStyle = "#c9b38c";
    ctx.font = "13px Palatino, Georgia, serif";
    ctx.fillText(state.level.name, 24, 54);

    // Sea Lanes Charted panel
    const totalLanes = state.sextants.length;
    const lockedLanes = state.sextants.filter((s) => s.locked).length;
    ctx.fillStyle = "#2d2119";
    ctx.fillRect(340, 12, 184, 52);
    ctx.strokeStyle = "rgba(212, 168, 79, 0.35)";
    ctx.strokeRect(340, 12, 184, 52);

    ctx.fillStyle = "#c9b38c";
    ctx.font = "bold 11px monospace";
    ctx.fillText("SEA LANES CHARTED", 352, 29);

    for (let i = 0; i < totalLanes; i++) {
      const px = 360 + i * 26;
      const py = 47;
      ctx.beginPath();
      ctx.arc(px, py, 8, 0, Math.PI * 2);
      ctx.fillStyle = i < lockedLanes ? "#ffd66b" : "#3f3229";
      ctx.fill();
      ctx.strokeStyle = "#d4a84f";
      ctx.lineWidth = 1.5;
      ctx.stroke();
    }
    ctx.fillStyle = "#f7ebd2";
    ctx.font = "bold 15px monospace";
    ctx.fillText(`${lockedLanes}/${totalLanes}`, 476, 52);

    // Global Drying Lime Plaster Meter
    ctx.fillStyle = "#2d2119";
    ctx.fillRect(540, 12, 250, 52);
    ctx.strokeStyle = "rgba(212, 168, 79, 0.35)";
    ctx.strokeRect(540, 12, 250, 52);

    const curePct = Math.min(100, Math.max(0, state.plasterCure));
    ctx.fillStyle = curePct > 75 ? "#ff8266" : "#c9b38c";
    ctx.font = "bold 11px monospace";
    ctx.fillText("DRYING LIME PLASTER", 552, 29);

    ctx.fillStyle = "#f7ebd2";
    ctx.textAlign = "right";
    ctx.fillText(`${Math.round(curePct)}%`, 778, 29);
    ctx.textAlign = "left";

    ctx.fillStyle = "#19130f";
    ctx.fillRect(552, 38, 226, 15);
    const barColor =
      curePct < 50 ? "#7bc4a4" : curePct < 78 ? "#e8b44c" : "#e6533c";
    ctx.fillStyle = barColor;
    ctx.fillRect(552, 38, (226 * curePct) / 100, 15);
    ctx.strokeStyle = "rgba(255, 240, 200, 0.25)";
    ctx.strokeRect(552, 38, 226, 15);

    // Footing / Integrity Pips
    ctx.fillStyle = "#2d2119";
    ctx.fillRect(806, 12, 134, 52);
    ctx.strokeStyle = "rgba(212, 168, 79, 0.35)";
    ctx.strokeRect(806, 12, 134, 52);

    ctx.fillStyle = "#c9b38c";
    ctx.font = "bold 11px monospace";
    ctx.fillText("INTEGRITY", 818, 29);

    for (let i = 0; i < 3; i++) {
      const ix = 824 + i * 24;
      const iy = 47;
      ctx.fillStyle = i < state.integrity ? "#e06d53" : "#3f3229";
      ctx.beginPath();
      ctx.arc(ix, iy, 7.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = "#f0c8a0";
      ctx.lineWidth = 1.2;
      ctx.stroke();
    }
    ctx.fillStyle = "#d9c8a9";
    ctx.font = "12px monospace";
    ctx.fillText(`${state.time.toFixed(0)}s`, 904, 51);

    // Top-right action buttons
    this.drawHudButton(ctx, "btn-lvl1", 954, 15, 58, 46, "LVL 1", state.levelIndex === 0);
    this.drawHudButton(ctx, "btn-lvl2", 1018, 15, 58, 46, "LVL 2", state.levelIndex === 1);
    this.drawHudButton(ctx, "btn-restart", 1082, 15, 56, 46, "R", false, "RESTART");
    this.drawHudButton(
      ctx,
      "btn-mute",
      1144,
      15,
      38,
      46,
      state.muted ? "MUTE" : "SFX",
      !state.muted
    );
  }

  drawHudButton(ctx, id, x, y, w, h, label, active = false, sub = null) {
    this.registerButton(id, x, y, w, h);
    ctx.fillStyle = active ? "#4f3b22" : "#2c2119";
    ctx.fillRect(x, y, w, h);
    ctx.strokeStyle = active ? "#ffd66b" : "rgba(212, 168, 79, 0.45)";
    ctx.lineWidth = active ? 2 : 1.2;
    ctx.strokeRect(x, y, w, h);

    ctx.fillStyle = active ? "#ffe8a6" : "#eadbc0";
    ctx.font = "bold 12px monospace";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    if (sub) {
      ctx.fillText(label, x + w / 2, y + h / 2 - 7);
      ctx.font = "9px monospace";
      ctx.fillText(sub, x + w / 2, y + h / 2 + 8);
    } else {
      ctx.fillText(label, x + w / 2, y + h / 2);
    }
    ctx.textBaseline = "alphabetic";
    ctx.textAlign = "left";
  }

  drawBottomBar(ctx, state) {
    ctx.fillStyle = "#1d1510";
    ctx.fillRect(0, 686, CANVAS_W, 54);
    ctx.strokeStyle = "rgba(212, 168, 79, 0.35)";
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(0, 686);
    ctx.lineTo(CANVAS_W, 686);
    ctx.stroke();

    const activeSx = state.sextants.find((s) => s.id === state.activeSextantId);

    // Left: Active Sextant Vernier Alignment Telemetry OR Guided Prompt
    if (activeSx && !activeSx.locked) {
      const diff = normAngle(activeSx.targetAngle - activeSx.angle);
      const degDiff = ((diff * 180) / Math.PI).toFixed(1);
      ctx.fillStyle = activeSx.crusted ? "#ff7d61" : "#ffe08a";
      ctx.font = "bold 13px monospace";
      const statusText = activeSx.crusted
        ? `${activeSx.label}: CRUSTED BY LIME! REPOSITION!`
        : activeSx.aligned
          ? activeSx.blockedByShoal
            ? `${activeSx.label}: ON BEARING — WAIT FOR SHOAL GAP!`
            : `${activeSx.label}: ALIGNED — HOLDING LOCK (${Math.round(activeSx.lockProgress * 100)}%)`
          : `${activeSx.label} -> ${activeSx.beacon.label} | Offset: ${degDiff}°`;
      ctx.fillText(statusText, 24, 718);

      // Vernier visual alignment bar
      const barX = 435;
      const barY = 704;
      const barW = 180;
      const barH = 18;
      ctx.fillStyle = "#120d0a";
      ctx.fillRect(barX, barY, barW, barH);
      ctx.strokeStyle = "rgba(212, 168, 79, 0.5)";
      ctx.strokeRect(barX, barY, barW, barH);

      // Target sweet spot center
      ctx.fillStyle = "rgba(125, 255, 179, 0.28)";
      ctx.fillRect(barX + barW / 2 - 10, barY + 1, 20, barH - 2);

      // Needle position mapped from [-45 deg, +45 deg]
      const clamped = Math.max(-0.78, Math.min(0.78, diff));
      const nx = barX + barW / 2 + (clamped / 0.78) * (barW / 2 - 6);
      ctx.fillStyle = activeSx.aligned ? "#7dffb3" : "#ffd66b";
      ctx.fillRect(nx - 3, barY + 2, 6, barH - 4);
    } else {
      ctx.fillStyle = "#e8d6b3";
      ctx.font = "13.5px Palatino, Georgia, serif";
      let msg = state.statusBanner;
      if (!msg) {
        if (state.level.guided) {
          const remaining = state.sextants.filter((s) => !s.locked).length;
          msg =
            remaining === 2
              ? "Guide: Walk onto Sextant I or II, then aim with Mouse or Q/E to thread the moving shoals."
              : "Guide: Great alignment! Move to the remaining Sextant Pad and chart its sea lane.";
        } else {
          msg =
            "Level 2: Cross 2.0s crumbling tiles swiftly, dodge drying lime crust, and chart all 4 sea lanes!";
        }
      }
      ctx.fillText(msg, 24, 718);
    }

    // Right: Controls Legend
    ctx.fillStyle = "#a89578";
    ctx.font = "11.5px monospace";
    ctx.textAlign = "right";
    ctx.fillText(
      "Move: WASD/Arrows | Aim: Mouse or Q/E (Shift:Fine) | Restart: R",
      CANVAS_W - 22,
      718
    );
    ctx.textAlign = "left";
  }

  drawModalCard(ctx, w, h) {
    ctx.fillStyle = "rgba(10, 8, 6, 0.74)";
    ctx.fillRect(0, 76, CANVAS_W, CANVAS_H - 130);

    const x = (CANVAS_W - w) / 2;
    const y = (CANVAS_H - h) / 2 - 8;
    ctx.fillStyle = "#221913";
    ctx.fillRect(x, y, w, h);
    ctx.strokeStyle = "#d4a84f";
    ctx.lineWidth = 2.5;
    ctx.strokeRect(x, y, w, h);
    ctx.strokeStyle = "rgba(212, 168, 79, 0.3)";
    ctx.lineWidth = 1;
    ctx.strokeRect(x + 8, y + 8, w - 16, h - 16);
    return { x, y, w, h };
  }

  drawOverlayButton(ctx, id, x, y, w, h, text, primary = true) {
    this.registerButton(id, x, y, w, h);
    ctx.fillStyle = primary ? "#b5852e" : "#3a2b1e";
    ctx.fillRect(x, y, w, h);
    ctx.strokeStyle = primary ? "#ffe69e" : "#c79e54";
    ctx.lineWidth = 2;
    ctx.strokeRect(x, y, w, h);

    ctx.fillStyle = primary ? "#18110a" : "#f5e6c8";
    ctx.font = "bold 15px Palatino, Georgia, serif";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(text, x + w / 2, y + h / 2);
    ctx.textBaseline = "alphabetic";
    ctx.textAlign = "left";
  }

  drawTitleOverlay(ctx) {
    const { x, y, w } = this.drawModalCard(ctx, 640, 390);
    ctx.textAlign = "center";
    ctx.fillStyle = "#ffd66b";
    ctx.font = "bold 32px Palatino, Georgia, serif";
    ctx.fillText("G1075: FRESCO SEXTANT", x + w / 2, y + 66);

    ctx.fillStyle = "#d9c5a0";
    ctx.font = "italic 16px Palatino, Georgia, serif";
    ctx.fillText(
      "Align-Driven Renaissance Dome Adventure",
      x + w / 2,
      y + 96
    );

    ctx.textAlign = "left";
    ctx.fillStyle = "#f2e5cb";
    ctx.font = "15px Palatino, Georgia, serif";
    const lines = [
      "• Traverse Renaissance dome scaffolds to reach Brass Plaster-Mosaic Sextants.",
      "• Aim each sextant with Mouse or Q/E (hold Shift for precision) onto its Sea Beacon.",
      "• Time every lock between Moving Shoals to chart Safe Sea Lanes.",
      "• In Level 2, unstable tiles crumble 2.0s after stepping on them, and active",
      "  drying lime plaster forces rapid repositioning before the stage cures to 100%!",
    ];
    lines.forEach((line, idx) => {
      ctx.fillText(line, x + 44, y + 148 + idx * 28);
    });

    this.drawOverlayButton(ctx, "btn-start-1", x + 85, y + 306, 215, 48, "START LEVEL 1 (GUIDED)", true);
    this.drawOverlayButton(ctx, "btn-start-2", x + 340, y + 306, 215, 48, "START LEVEL 2 (HARD)", false);
    ctx.textAlign = "left";
  }

  drawWinOverlay(ctx, state) {
    const { x, y, w } = this.drawModalCard(ctx, 640, 320);
    const isFinal = state.levelIndex === 1;
    ctx.textAlign = "center";
    ctx.fillStyle = "#ffd66b";
    ctx.font = "bold 30px Palatino, Georgia, serif";
    ctx.fillText(
      isFinal ? "DOME NETWORK CHARTED!" : "LEVEL 1 SEA LANES CHARTED!",
      x + w / 2,
      y + 68
    );

    ctx.fillStyle = "#e8d8b7";
    ctx.font = "15.5px Palatino, Georgia, serif";
    ctx.fillText(
      isFinal
        ? "You mastered the plaster-mosaic sextant before drying lime plaster overwhelmed the dome."
        : "Safe sea lanes locked! Ready for the crumbling tiles & active lime plaster of Level 2?",
      x + w / 2,
      y + 112
    );

    ctx.fillStyle = "#9fe3bc";
    ctx.font = "bold 15px monospace";
    ctx.fillText(
      `Time: ${state.time.toFixed(1)}s  |  Plaster Cure: ${Math.round(state.plasterCure)}%  |  Integrity: ${state.integrity}/3`,
      x + w / 2,
      y + 165
    );

    if (!isFinal) {
      this.drawOverlayButton(ctx, "btn-next", x + 100, y + 225, 200, 48, "ENTER LEVEL 2", true);
      this.drawOverlayButton(ctx, "btn-replay", x + 340, y + 225, 200, 48, "REPLAY [R]", false);
    } else {
      this.drawOverlayButton(ctx, "btn-replay", x + 100, y + 225, 200, 48, "REPLAY LEVEL 2 [R]", true);
      this.drawOverlayButton(ctx, "btn-start-1", x + 340, y + 225, 200, 48, "PLAY LEVEL 1", false);
    }
    ctx.textAlign = "left";
  }

  drawLoseOverlay(ctx, state) {
    const { x, y, w } = this.drawModalCard(ctx, 620, 310);
    ctx.textAlign = "center";
    ctx.fillStyle = "#ff7d61";
    ctx.font = "bold 30px Palatino, Georgia, serif";
    ctx.fillText("CHARTING FAILED", x + w / 2, y + 68);

    ctx.fillStyle = "#f5e6c8";
    ctx.font = "16.5px Palatino, Georgia, serif";
    ctx.fillText(state.loseReason || "The fresco stage was lost.", x + w / 2, y + 118);

    ctx.fillStyle = "#c9b38c";
    ctx.font = "14px monospace";
    const locked = state.sextants.filter((s) => s.locked).length;
    ctx.fillText(
      `Lanes Charted: ${locked}/${state.sextants.length}  |  Plaster Cure: ${Math.round(state.plasterCure)}%`,
      x + w / 2,
      y + 164
    );

    this.drawOverlayButton(ctx, "btn-replay", x + 200, y + 216, 220, 48, "INSTANT RESTART [R]", true);
    ctx.textAlign = "left";
  }
}

  NS.CANVAS_W = CANVAS_W;
  NS.CANVAS_H = CANVAS_H;
  NS.GameRenderer = GameRenderer;
})();
