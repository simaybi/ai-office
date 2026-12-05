import { t } from "./i18n.js";
const radius = .17;
const speed = 4.05;
const reach = 3.3;
const moveKeys = new Set(["KeyW", "KeyA", "KeyS", "KeyD", "ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight"]);
const limit = (value, low, high) => Math.max(low, Math.min(high, value));

function canStand(x, z, layout) {
  if (layout.border.some(edge => (x - edge.x) * edge.nx + (z - edge.z) * edge.nz < radius + .045)) return false;
  return !layout.obstacles.some(box => {
    const dx = Math.max(0, Math.abs(x - box.x) - box.width / 2);
    const dz = Math.max(0, Math.abs(z - box.z) - box.depth / 2);
    return dx * dx + dz * dz < radius * radius;
  });
}

function wallBetween(x, z, target, obstacles) {
  const dx = target.x - x;
  const dz = target.z - z;
  const steps = Math.ceil(Math.hypot(dx, dz) / .10);
  for (let i = 1; i < steps; i++) {
    const px = x + dx * i / steps;
    const pz = z + dz * i / steps;
    if (obstacles.some(box => box.wall &&
      Math.abs(px - box.x) < box.width / 2 && Math.abs(pz - box.z) < box.depth / 2)) return true;
  }
  return false;
}

export function createOfficeWalk(canvas, controls, requestDraw, onSelect, reducedMotion) {
  const keys = new Set();
  const held = new Map();
  let layout;
  let enabled = false;
  let paused = false;
  let location;
  let target;
  let lookDrag;
  let previousMouse;
  let lookReadyAt = 0;
  let lastTime;
  let stride = 0;
  let bob = 0;

  function reset() {
    if (!layout) return;
    location = { ...layout.spawn, yaw: 0, pitch: .016 };
    stride = bob = 0;
  }

  function setLayout(next) {
    const border = next.outline.map(([x, z], index) => {
      const [nextX, nextZ] = next.outline[(index + 1) % next.outline.length];
      const length = Math.hypot(nextX - x, nextZ - z);
      return { x, z, nx: (z - nextZ) / length, nz: (nextX - x) / length };
    });
    layout = { ...next, border };
    if (enabled && (!location || !canStand(location.x, location.z, layout))) reset();
  }

  function clearInput() {
    keys.clear();
    held.clear();
    lookDrag = undefined;
    previousMouse = undefined;
    lastTime = undefined;
  }

  function unlock() {
    if (document.pointerLockElement === canvas) document.exitPointerLock();
  }

  function lockMouse() {
    if (!canvas.requestPointerLock || document.pointerLockElement === canvas) return;
    lookReadyAt = performance.now() + 120;
    try {
      canvas.requestPointerLock()?.catch(() => {});
    } catch {
      // Mouse movement over the canvas also works without pointer lock.
    }
  }

  function setEnabled(value, captureMouse) {
    enabled = value;
    clearInput();
    if (enabled) {
      reset();
      if (captureMouse) lockMouse();
    } else {
      target = undefined;
      unlock();
    }
    updatePrompt();
  }

  function setPaused(value) {
    paused = value;
    controls.hud.classList.toggle("paused", value);
    if (value) {
      clearInput();
      unlock();
    }
    updatePrompt();
    if (enabled) requestDraw();
  }

  function interact() {
    if (!enabled || paused || !target) return;
    clearInput();
    unlock();
    onSelect(target.id);
  }

  function updatePrompt() {
    controls.interact.hidden = !enabled || paused || !target;
    const label = t(target?.action || (target?.lead ? target.name + " ile konuş" : target?.name + " · Ajanı aç"));
    if (target && controls.interact.lastChild.textContent !== label) controls.interact.lastChild.textContent = label;
  }

  function look(dx, dy) {
    if (!location || (!dx && !dy)) return;
    location.yaw += dx * .0035;
    location.pitch = limit(location.pitch - dy * .0035, -.85, .85);
    requestDraw();
  }

  function frame(time) {
    if (!location || !layout) return null;
    const dt = lastTime === undefined ? 1 / 30 : limit(time - lastTime, 0, .14);
    lastTime = time;
    const touch = new Set(held.values());
    const pressed = code => keys.has(code) || touch.has(code);
    const turning = Number(pressed("ArrowRight")) - Number(pressed("ArrowLeft"));
    const forward = Number(pressed("KeyW") || pressed("ArrowUp")) - Number(pressed("KeyS") || pressed("ArrowDown"));
    const side = Number(pressed("KeyD")) - Number(pressed("KeyA"));
    const moving = Boolean(forward || side);
    const { x, z } = location;
    location.yaw += turning * 1.65 * dt;
    const sin = Math.sin(location.yaw);
    const cos = Math.cos(location.yaw);
    if (moving) {
      const steps = Math.ceil(dt * speed / .11) || 1;
      const distance = dt * speed / (steps * Math.hypot(forward, side));
      const dx = (forward * sin + side * cos) * distance;
      const dz = (-forward * cos + side * sin) * distance;
      for (let i = 0; i < steps; i++) {
        if (canStand(location.x + dx, location.z, layout)) location.x += dx;
        if (canStand(location.x, location.z + dz, layout)) location.z += dz;
      }
    }
    const travelled = Math.hypot(location.x - x, location.z - z);
    stride += travelled * 8.2;
    const desiredBob = !reducedMotion.matches && travelled ? .023 * Math.sin(stride) : 0;
    bob += (desiredBob - bob) * Math.min(1, dt * 15);
    if (Math.abs(bob) < .001 && !travelled) bob = 0;
    const pitchCos = Math.cos(location.pitch);
    const pitchSin = Math.sin(location.pitch);
    const right = [cos, 0, sin];
    const up = [-sin * pitchSin, pitchCos, cos * pitchSin];
    const front = [sin * pitchCos, pitchSin, -cos * pitchCos];
    const eye = [location.x, 1.58 + bob, location.z];
    let best;
    for (const agent of layout.agents) {
      const dx = agent.x - eye[0];
      const dz = agent.z - eye[2];
      const distance = Math.hypot(dx, dz);
      if (distance > reach || distance < .15) continue;
      const height = agent.y ?? 1.55;
      const depth = dx * front[0] + (height - eye[1]) * front[1] + dz * front[2];
      if (depth < .1) continue;
      const sx = dx * right[0] + dz * right[2];
      const sy = dx * up[0] + (height - eye[1]) * up[1] + dz * up[2];
      const offset = Math.hypot(sx, sy) / depth;
      if (offset > .40 || (best && offset >= best.offset) || wallBetween(eye[0], eye[2], agent, layout.obstacles)) continue;
      best = { agent, offset };
    }
    target = best?.agent;
    updatePrompt();
    return { right, up, front, eye,
      canSee: agent => !wallBetween(eye[0], eye[2], agent, layout.obstacles),
      moving: !paused && Boolean(moving || turning || bob) };
  }

  function handleKey(event) {
    if (!enabled || paused || event.altKey || event.ctrlKey || event.metaKey ||
        event.target.closest?.("input, textarea, select, [contenteditable], dialog")) return;
    if (event.code === "KeyE") {
      if (event.repeat || !target) return;
      event.preventDefault();
      interact();
      return;
    }
    if (!moveKeys.has(event.code)) return;
    event.preventDefault();
    keys.add(event.code);
    requestDraw();
  }

  function releaseKey(event) {
    if (keys.delete(event.code)) requestDraw();
  }

  function pointerDown(event) {
    if (!enabled || paused || event.button !== 0) return;
    if (document.pointerLockElement === canvas) {
      interact();
      return;
    }
    if (event.pointerType === "mouse") {
      lockMouse();
      return;
    }
    lookDrag = { id: event.pointerId, x: event.clientX, y: event.clientY };
    canvas.setPointerCapture(event.pointerId);
  }

  function pointerMove(event) {
    if (!enabled || paused) return;
    if (document.pointerLockElement === canvas) {
      if (performance.now() < lookReadyAt) return;
      look(event.movementX, event.movementY);
    } else if (event.pointerType === "mouse") {
      const previous = previousMouse;
      previousMouse = { x: event.clientX, y: event.clientY };
      if (previous) look(event.clientX - previous.x, event.clientY - previous.y);
    } else if (lookDrag?.id === event.pointerId) {
      const dx = event.clientX - lookDrag.x;
      const dy = event.clientY - lookDrag.y;
      lookDrag = { id: event.pointerId, x: event.clientX, y: event.clientY };
      look(dx, dy);
    }
  }

  controls.interact.addEventListener("click", interact);
  for (const button of controls.move.querySelectorAll("button")) {
    button.addEventListener("pointerdown", event => {
      if (!enabled || paused || event.button !== 0) return;
      event.preventDefault();
      button.setPointerCapture(event.pointerId);
      held.set(event.pointerId, button.dataset.walkKey);
      requestDraw();
    });
    button.addEventListener("lostpointercapture", event => {
      if (held.delete(event.pointerId)) requestDraw();
    });
  }
  window.addEventListener("keydown", handleKey);
  window.addEventListener("keyup", releaseKey);
  window.addEventListener("blur", clearInput);
  document.addEventListener("visibilitychange", () => { if (document.hidden) clearInput(); });
  document.addEventListener("pointerlockchange", () => {
    if (document.pointerLockElement === canvas) lookReadyAt = performance.now() + 120;
    else clearInput();
  });
  canvas.addEventListener("pointerdown", pointerDown);
  canvas.addEventListener("pointermove", pointerMove);
  canvas.addEventListener("pointerleave", () => { previousMouse = undefined; });
  canvas.addEventListener("lostpointercapture", () => { lookDrag = undefined; });
  return { frame, setLayout, setEnabled, setPaused };
}
