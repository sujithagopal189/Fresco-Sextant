(() => {
  "use strict";
  const NS = (window.FrescoSextant = window.FrescoSextant || {});
  const {
    SoundEngine,
    LEVELS,
    TILE_SIZE,
    GRID_COLS,
    GRID_ROWS,
    GRID_ORIGIN_X,
    GRID_ORIGIN_Y,
    tileCenter,
    GameRenderer,
    CANVAS_W,
    CANVAS_H,
  } = NS;

function normAngle(a) {
  let r = a;
  while (r > Math.PI) r -= Math.PI * 2;
  while (r < -Math.PI) r += Math.PI * 2;
  return r;
}

/**
 * Computes smallest positive ray hit distance `t` against a rotated ellipse, or null.
 */
function rayVsRotatedEllipse(ox, oy, dx, dy, sh, maxDist) {
  const cosA = Math.cos(-sh.angle);
  const sinA = Math.sin(-sh.angle);
  const relX = ox - sh.x;
  const relY = oy - sh.y;

  // Ray origin and dir in shoal local frame
  const lx = relX * cosA - relY * sinA;
  const ly = relX * sinA + relY * cosA;
  const ldx = dx * cosA - dy * sinA;
  const ldy = dx * sinA + dy * cosA;

  const rx2 = sh.rx * sh.rx;
  const ry2 = sh.ry * sh.ry;

  const A = (ldx * ldx) / rx2 + (ldy * ldy) / ry2;
  const B = 2 * ((lx * ldx) / rx2 + (ly * ldy) / ry2);
  const C = (lx * lx) / rx2 + (ly * ly) / ry2 - 1;

  const disc = B * B - 4 * A * C;
  if (disc < 0 || A < 1e-9) return null;

  const sqrtD = Math.sqrt(disc);
  const t1 = (-B - sqrtD) / (2 * A);
  const t2 = (-B + sqrtD) / (2 * A);

  let hit = null;
  if (t1 >= 0 && t1 <= maxDist) hit = t1;
  else if (t2 >= 0 && t2 <= maxDist) hit = t2;
  return hit;
}

class FrescoSextantGame {
  constructor() {
    this.canvas = document.getElementById("gameCanvas");
    this.renderer = new GameRenderer(this.canvas);
    this.sound = new SoundEngine();

    this.keys = new Set();
    this.mouse = { x: 600, y: 370, down: false, activeAim: false };
    this.aimInputMode = "keyboard";

    this.state = this.createInitialState(0, "title");
    this.lastTime = performance.now();

    this.bindEvents();
    requestAnimationFrame((t) => this.loop(t));
  }

  createInitialState(levelIndex, screen = "playing") {
    const level = LEVELS[levelIndex];
    const tiles = [];
    for (let r = 0; r < GRID_ROWS; r++) {
      const rowArr = [];
      const rowStr = level.gridRows[r];
      for (let c = 0; c < GRID_COLS; c++) {
        const ch = rowStr[c] || ".";
        rowArr.push({
          kind: ch,
          triggered: false,
          crumbleTimer: 2.0,
          crumbled: false,
        });
      }
      tiles.push(rowArr);
    }

    const startPx = {
      x: GRID_ORIGIN_X + level.playerStart.col * TILE_SIZE,
      y: GRID_ORIGIN_Y + level.playerStart.row * TILE_SIZE,
    };

    const sextants = level.sextants.map((def) => {
      const pos = tileCenter(def.col, def.row);
      const bPos = {
        x: GRID_ORIGIN_X + def.beacon.col * TILE_SIZE,
        y: GRID_ORIGIN_Y + def.beacon.row * TILE_SIZE,
      };
      const targetAngle = Math.atan2(bPos.y - pos.y, bPos.x - pos.x);
      return {
        ...def,
        x: pos.x,
        y: pos.y,
        beaconPos: bPos,
        beaconDist: Math.hypot(bPos.x - pos.x, bPos.y - pos.y),
        targetAngle,
        angle: targetAngle + def.initialAngle,
        aligned: false,
        blockedByShoal: false,
        rayHitDist: 800,
        lockProgress: 0,
        locked: false,
        crusted: false,
      };
    });

    const shoals = level.shoals.map((s) => ({
      ...s,
      x: s.mode === "linear" ? s.ax : s.cx,
      y: s.mode === "linear" ? s.ay : s.cy,
    }));

    return {
      screen,
      levelIndex,
      level,
      tiles,
      player: {
        x: startPx.x,
        y: startPx.y,
        radius: 13,
        speed: 205,
        facing: 0,
        invulnTimer: 0,
      },
      sextants,
      activeSextantId: null,
      shoals,
      plasterZones: [],
      plasterSpawnTimer: 1.4,
      plasterCure: 0,
      integrity: 3,
      time: 0,
      particles: [],
      statusBanner: "",
      statusBannerTimer: 0,
      loseReason: "",
      muted: this.sound.muted,
    };
  }

  startLevel(levelIndex) {
    this.state = this.createInitialState(levelIndex, "playing");
  }

  restartCurrentLevel() {
    this.startLevel(this.state.levelIndex);
  }

  bindEvents() {
    window.addEventListener("keydown", (e) => {
      const code = e.code;
      if (
        [
          "ArrowUp",
          "ArrowDown",
          "ArrowLeft",
          "ArrowRight",
          "Space",
        ].includes(code)
      ) {
        e.preventDefault();
      }
      this.keys.add(code);

      if (code === "KeyR") {
        this.restartCurrentLevel();
        return;
      }
      if (code === "Digit1") {
        this.startLevel(0);
        return;
      }
      if (code === "Digit2") {
        this.startLevel(1);
        return;
      }
      if (code === "KeyM") {
        this.state.muted = this.sound.toggleMute();
        return;
      }
      if (
        code === "KeyQ" ||
        code === "KeyE" ||
        code === "KeyJ" ||
        code === "KeyL"
      ) {
        this.aimInputMode = "keyboard";
      }

      if (this.state.screen === "title" && (code === "Enter" || code === "Space")) {
        this.startLevel(0);
      }
    });

    window.addEventListener("keyup", (e) => {
      this.keys.delete(e.code);
    });

    window.addEventListener("blur", () => {
      this.keys.clear();
      this.mouse.down = false;
    });

    this.canvas.addEventListener("mousemove", (e) => {
      const pt = this.clientToCanvas(e.clientX, e.clientY);
      this.mouse.x = pt.x;
      this.mouse.y = pt.y;
      if (pt.y > 78 && pt.y < 684) {
        this.aimInputMode = "mouse";
      }
    });

    this.canvas.addEventListener("mousedown", (e) => {
      const pt = this.clientToCanvas(e.clientX, e.clientY);
      this.mouse.x = pt.x;
      this.mouse.y = pt.y;
      this.mouse.down = true;
      this.sound.ensureContext();

      // Check UI button clicks first
      for (let i = this.renderer.uiButtons.length - 1; i >= 0; i--) {
        const b = this.renderer.uiButtons[i];
        if (pt.x >= b.x && pt.x <= b.x + b.w && pt.y >= b.y && pt.y <= b.y + b.h) {
          this.handleButtonClick(b.id);
          return;
        }
      }

      if (pt.y > 78 && pt.y < 684 && this.state.screen === "playing") {
        this.aimInputMode = "mouse";
      }
    });

    window.addEventListener("mouseup", () => {
      this.mouse.down = false;
    });
  }

  clientToCanvas(clientX, clientY) {
    const rect = this.canvas.getBoundingClientRect();
    return {
      x: ((clientX - rect.left) / rect.width) * CANVAS_W,
      y: ((clientY - rect.top) / rect.height) * CANVAS_H,
    };
  }

  handleButtonClick(id) {
    switch (id) {
      case "btn-start-1":
      case "btn-lvl1":
        this.startLevel(0);
        break;
      case "btn-start-2":
      case "btn-lvl2":
      case "btn-next":
        this.startLevel(1);
        break;
      case "btn-restart":
      case "btn-replay":
        this.restartCurrentLevel();
        break;
      case "btn-mute":
        this.state.muted = this.sound.toggleMute();
        break;
      default:
        break;
    }
  }

  loop(now) {
    const dt = Math.min(0.05, Math.max(0.001, (now - this.lastTime) / 1000));
    this.lastTime = now;

    if (this.state.screen === "playing") {
      this.update(dt);
    } else {
      // Gentle shoal drift on title/end screens so canvas feels alive
      this.state.time += dt * 0.45;
      this.updateShoals();
      this.updateParticles(dt);
    }

    this.renderer.render(this.state);
    requestAnimationFrame((t) => this.loop(t));
  }

  update(dt) {
    const st = this.state;
    st.time += dt;

    if (st.statusBannerTimer > 0) {
      st.statusBannerTimer -= dt;
      if (st.statusBannerTimer <= 0) st.statusBanner = "";
    }

    this.updateShoals();
    this.updatePlayerMovement(dt);
    if (st.screen !== "playing") return;

    this.updateUnstableTiles(dt);
    if (st.screen !== "playing") return;

    this.updateActivePlaster(dt);
    if (st.screen !== "playing") return;

    this.updateSextants(dt);
    if (st.screen !== "playing") return;

    // Global drying lime plaster progression
    st.plasterCure += st.level.plasterRate * dt;
    if (st.plasterCure >= 100) {
      st.plasterCure = 100;
      this.triggerLose("Drying lime plaster cured across the entire dome stage!");
      return;
    }

    this.updateParticles(dt);
  }

  updateShoals() {
    const t = this.state.time;
    for (const sh of this.state.shoals) {
      if (sh.mode === "linear") {
        const s = 0.5 - 0.5 * Math.cos(t * sh.speed + sh.phase);
        sh.x = sh.ax + (sh.bx - sh.ax) * s;
        sh.y = sh.ay + (sh.by - sh.ay) * s;
      } else if (sh.mode === "orbit") {
        const a = t * sh.speed + sh.phase;
        sh.x = sh.cx + Math.cos(a) * sh.ox;
        sh.y = sh.cy + Math.sin(a) * sh.oy;
      }
    }
  }

  isWalkablePoint(px, py) {
    const c = Math.floor((px - GRID_ORIGIN_X) / TILE_SIZE);
    const r = Math.floor((py - GRID_ORIGIN_Y) / TILE_SIZE);
    if (c < 0 || c >= GRID_COLS || r < 0 || r >= GRID_ROWS) return false;
    const tile = this.state.tiles[r][c];
    return tile.kind !== "." && !tile.crumbled;
  }

  canStandAt(cx, cy) {
    const r = 9.5;
    const checks = [
      [cx - r, cy - r],
      [cx + r, cy - r],
      [cx - r, cy + r],
      [cx + r, cy + r],
      [cx, cy],
    ];
    return checks.every(([px, py]) => this.isWalkablePoint(px, py));
  }

  updatePlayerMovement(dt) {
    const p = this.state.player;
    if (p.invulnTimer > 0) p.invulnTimer = Math.max(0, p.invulnTimer - dt);

    let mx = 0;
    let my = 0;
    if (this.keys.has("KeyW") || this.keys.has("ArrowUp")) my -= 1;
    if (this.keys.has("KeyS") || this.keys.has("ArrowDown")) my += 1;
    if (this.keys.has("KeyA") || this.keys.has("ArrowLeft")) mx -= 1;
    if (this.keys.has("KeyD") || this.keys.has("ArrowRight")) mx += 1;

    if (mx !== 0 || my !== 0) {
      const len = Math.hypot(mx, my);
      mx /= len;
      my /= len;

      // Slight slow if wading through active crust
      let speed = p.speed;
      for (const pz of this.state.plasterZones) {
        if (pz.phase === "crust" && Math.hypot(p.x - pz.x, p.y - pz.y) < pz.radius) {
          speed *= 0.65;
          break;
        }
      }

      const stepX = mx * speed * dt;
      const stepY = my * speed * dt;

      if (this.canStandAt(p.x + stepX, p.y)) {
        p.x += stepX;
      }
      if (this.canStandAt(p.x, p.y + stepY)) {
        p.y += stepY;
      }

      p.facing = Math.atan2(my, mx);
    }

    // Trigger unstable 2.0s floor tile under player center
    const col = Math.floor((p.x - GRID_ORIGIN_X) / TILE_SIZE);
    const row = Math.floor((p.y - GRID_ORIGIN_Y) / TILE_SIZE);
    if (col >= 0 && col < GRID_COLS && row >= 0 && row < GRID_ROWS) {
      const tile = this.state.tiles[row][col];
      if (tile.kind === "U" && !tile.triggered && !tile.crumbled) {
        tile.triggered = true;
        tile.crumbleTimer = 2.0;
        this.sound.playTileCrack();
        const center = tileCenter(col, row);
        this.spawnBurst(center.x, center.y, "#e0b384", 6, 45);
      }
    }
  }

  updateUnstableTiles(dt) {
    const p = this.state.player;
    const pCol = Math.floor((p.x - GRID_ORIGIN_X) / TILE_SIZE);
    const pRow = Math.floor((p.y - GRID_ORIGIN_Y) / TILE_SIZE);

    for (let r = 0; r < GRID_ROWS; r++) {
      for (let c = 0; c < GRID_COLS; c++) {
        const tile = this.state.tiles[r][c];
        if (tile.kind !== "U" || !tile.triggered || tile.crumbled) continue;

        tile.crumbleTimer -= dt;
        if (tile.crumbleTimer <= 0) {
          tile.crumbled = true;
          tile.crumbleTimer = 0;
          this.sound.playTileCrumble();
          const center = tileCenter(c, r);
          this.spawnBurst(center.x, center.y, "#a8704a", 16, 85);

          if (pCol === c && pRow === r) {
            this.triggerLose(
              "An unstable floor tile crumbled 2.0 seconds after you stepped on it!"
            );
            return;
          }
        }
      }
    }
  }

  updateActivePlaster(dt) {
    const st = this.state;
    if (!st.level.activePlasterEnabled) return;

    st.plasterSpawnTimer -= dt;
    if (st.plasterSpawnTimer <= 0) {
      st.plasterSpawnTimer = st.level.activePlasterInterval;
      this.spawnPlasterSurges(st.level.activePlasterCount);
    }

    // Reset crusted state on sextants before evaluating active crusts
    for (const sx of st.sextants) sx.crusted = false;

    const p = st.player;
    const remaining = [];
    for (const pz of st.plasterZones) {
      pz.timer -= dt;
      if (pz.phase === "wet" && pz.timer <= 0) {
        pz.phase = "crust";
        pz.timer = pz.crustDuration;
        this.sound.playPlasterWarning();
        this.spawnBurst(pz.x, pz.y, "#f0ead6", 14, 75);
      } else if (pz.phase === "crust") {
        // Crust seals nearby unlocked sextants
        for (const sx of st.sextants) {
          if (!sx.locked && Math.hypot(sx.x - pz.x, sx.y - pz.y) <= pz.radius + 10) {
            sx.crusted = true;
          }
        }
        // Hurt player if caught inside dried crust
        const dist = Math.hypot(p.x - pz.x, p.y - pz.y);
        if (dist < pz.radius + 7 && p.invulnTimer <= 0) {
          st.integrity -= 1;
          p.invulnTimer = 1.25;
          this.sound.playPlasterHit();
          this.spawnBurst(p.x, p.y, "#ff7854", 14, 95);
          st.statusBanner = "Hit by Hardened Lime Crust! Reposition quickly!";
          st.statusBannerTimer = 2.4;

          if (st.integrity <= 0) {
            this.triggerLose("Overwhelmed by active drying lime plaster crust!");
            return;
          }
        }
      }

      if (pz.timer > 0) {
        remaining.push(pz);
      } else {
        this.spawnBurst(pz.x, pz.y, "#dfd7c0", 10, 55);
      }
    }
    st.plasterZones = remaining;
  }

  spawnPlasterSurges(count) {
    const st = this.state;
    const candidates = [];

    // Candidate 1: unlocked sextant pads (forces repositioning between nodes)
    const unlockedSextants = st.sextants.filter((s) => !s.locked);
    for (const sx of unlockedSextants) {
      candidates.push({ x: sx.x, y: sx.y, weight: 2.2 });
    }

    // Candidate 2: solid/unstable scaffold tiles around the dome
    for (let r = 0; r < GRID_ROWS; r++) {
      for (let c = 0; c < GRID_COLS; c++) {
        const tile = st.tiles[r][c];
        if ((tile.kind === "#" || tile.kind === "U") && !tile.crumbled) {
          const pt = tileCenter(c, r);
          candidates.push({ x: pt.x, y: pt.y, weight: 1 });
        }
      }
    }

    for (let n = 0; n < count && candidates.length > 0; n++) {
      // Pick candidate avoiding overlap with existing zones
      let picked = null;
      for (let attempt = 0; attempt < 18; attempt++) {
        const idx = Math.floor(Math.random() * candidates.length);
        const cand = candidates[idx];
        const tooClose = st.plasterZones.some(
          (z) => Math.hypot(z.x - cand.x, z.y - cand.y) < 115
        );
        if (!tooClose) {
          picked = cand;
          break;
        }
      }
      if (picked) {
        st.plasterZones.push({
          x: picked.x,
          y: picked.y,
          radius: 64,
          phase: "wet",
          timer: 2.25,
          wetDuration: 2.25,
          crustDuration: 3.1,
        });
      }
    }
  }

  updateSextants(dt) {
    const st = this.state;
    const p = st.player;

    // Find closest unlocked sextant within interaction radius (58px)
    let bestId = null;
    let bestDist = 58;
    for (const sx of st.sextants) {
      const d = Math.hypot(p.x - sx.x, p.y - sx.y);
      if (!sx.locked && d < bestDist) {
        bestDist = d;
        bestId = sx.id;
      }
    }
    st.activeSextantId = bestId;

    for (const sx of st.sextants) {
      if (sx.locked) continue;

      // Rotate active sextant if player is near and it isn't crusted
      if (sx.id === st.activeSextantId && !sx.crusted) {
        const fine = this.keys.has("ShiftLeft") || this.keys.has("ShiftRight");
        const rotSpeed = fine ? 0.55 : 1.55;
        let rotDir = 0;
        if (this.keys.has("KeyQ") || this.keys.has("KeyJ")) rotDir -= 1;
        if (this.keys.has("KeyE") || this.keys.has("KeyL")) rotDir += 1;

        if (rotDir !== 0) {
          sx.angle = normAngle(sx.angle + rotDir * rotSpeed * dt);
          this.sound.playSextantTick();
        } else if (this.aimInputMode === "mouse") {
          const desired = Math.atan2(this.mouse.y - sx.y, this.mouse.x - sx.x);
          const diff = normAngle(desired - sx.angle);
          const maxStep = (fine ? 1.2 : 4.2) * dt;
          if (Math.abs(diff) > 0.004) {
            const step = Math.sign(diff) * Math.min(Math.abs(diff), maxStep);
            sx.angle = normAngle(sx.angle + step);
            if (Math.abs(diff) > 0.04) this.sound.playSextantTick();
          }
        }
      }

      // Compute ray alignment & moving shoal obstruction
      const angleDiff = Math.abs(normAngle(sx.targetAngle - sx.angle));
      sx.aligned = angleDiff <= sx.toleranceRad;

      const maxRay = sx.aligned ? sx.beaconDist : 880;
      const dx = Math.cos(sx.angle);
      const dy = Math.sin(sx.angle);

      let nearestHit = maxRay;
      let hitShoal = false;
      for (const sh of st.shoals) {
        const hit = rayVsRotatedEllipse(sx.x, sx.y, dx, dy, sh, nearestHit);
        if (hit !== null && hit < nearestHit) {
          nearestHit = hit;
          hitShoal = true;
        }
      }

      sx.rayHitDist = nearestHit;
      sx.blockedByShoal = hitShoal;

      // Lock logic: must be standing at the sextant, un-crusted, aligned, and unobstructed by shoals
      if (
        sx.id === st.activeSextantId &&
        !sx.crusted &&
        sx.aligned &&
        !sx.blockedByShoal
      ) {
        sx.lockProgress = Math.min(1, sx.lockProgress + dt / sx.lockDuration);
        if (sx.lockProgress >= 1) {
          sx.locked = true;
          sx.angle = sx.targetAngle;
          sx.rayHitDist = sx.beaconDist;
          st.plasterCure = Math.max(0, st.plasterCure - st.level.plasterReliefOnLock);
          this.sound.playLaneLock();
          this.spawnBurst(sx.x, sx.y, "#ffd66b", 18, 110);
          this.spawnBurst(sx.beaconPos.x, sx.beaconPos.y, "#ffd66b", 22, 130);

          st.statusBanner = `${sx.label} Safe Sea Lane Charted! (-${st.level.plasterReliefOnLock}% Plaster Cure)`;
          st.statusBannerTimer = 2.8;

          if (st.sextants.every((node) => node.locked)) {
            this.triggerWin();
            return;
          }
        }
      } else {
        if (sx.blockedByShoal && sx.aligned && sx.lockProgress > 0.12 && sx.id === st.activeSextantId) {
          this.sound.playShoalBlock();
        }
        sx.lockProgress = Math.max(0, sx.lockProgress - dt * 2.6);
      }
    }
  }

  spawnBurst(x, y, color, count, speed) {
    for (let i = 0; i < count; i++) {
      const a = Math.random() * Math.PI * 2;
      const sp = speed * (0.35 + Math.random() * 0.75);
      const life = 0.35 + Math.random() * 0.45;
      this.state.particles.push({
        x,
        y,
        vx: Math.cos(a) * sp,
        vy: Math.sin(a) * sp,
        size: 2 + Math.random() * 3,
        color,
        life,
        maxLife: life,
      });
    }
  }

  updateParticles(dt) {
    const next = [];
    for (const pt of this.state.particles) {
      pt.x += pt.vx * dt;
      pt.y += pt.vy * dt;
      pt.vx *= 0.94;
      pt.vy *= 0.94;
      pt.life -= dt;
      if (pt.life > 0) next.push(pt);
    }
    this.state.particles = next;
  }

  triggerWin() {
    this.state.screen = "won";
    this.sound.playVictory();
  }

  triggerLose(reason) {
    this.state.screen = "lost";
    this.state.loseReason = reason;
    this.sound.playDefeat();
  }
}

window.addEventListener("DOMContentLoaded", () => {
  new FrescoSextantGame();
});
})();
