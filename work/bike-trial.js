import * as T from 'three';

export const COURSE = {
  id: 'exchange-rose',
  name: 'Exchange to Rose Garden',
  start: { p: [-12.8, -2.6], name: 'UBC Exchange' },
  gates: [
    { p: [-336, 270], name: 'Martha Piper Plaza', r: 14 },
    { p: [-522, -14], name: 'Main Mall and Memorial Road', r: 14 },
    { p: [-586, -154], name: 'UBC Flag Pole', r: 13 },
    { p: [-610.3, -203.6], name: 'UBC Rose Garden', r: 11 }
  ]
};

const STORAGE_KEY = 'ubc.trial.v1';
const TAU = Math.PI * 2;

export function formatTime(ms) {
  const tenths = Number.isFinite(ms) ? Math.floor(Math.max(0, ms) / 100) : 0;
  const minutes = Math.floor(tenths / 600);
  const seconds = Math.floor(tenths / 10) % 60;
  return `${minutes}:${String(seconds).padStart(2, '0')}.${tenths % 10}`;
}

export function bearing(from, yaw, to) {
  if (!from || !to || !Number.isFinite(yaw) ||
      !Number.isFinite(from[0]) || !Number.isFinite(from[1]) ||
      !Number.isFinite(to[0]) || !Number.isFinite(to[1])) return 0;
  const dx = to[0] - from[0];
  const dz = to[1] - from[1];
  if (dx === 0 && dz === 0) return 0;
  let angle = (Math.atan2(dx, dz) - yaw % TAU) % TAU;
  if (angle <= -Math.PI) angle += TAU;
  if (angle > Math.PI) angle -= TAU;
  return angle;
}

export function trialState(course = COURSE) {
  let phase = 'idle';
  let gate = 0;
  let deadline = 0;
  let lastNow = 0;
  let total = 0;
  let previousX = 0;
  let previousZ = 0;
  let hasPrevious = false;
  const splits = [];

  function cancel() {
    phase = 'idle';
    gate = 0;
    deadline = 0;
    lastNow = 0;
    total = 0;
    hasPrevious = false;
    splits.length = 0;
  }

  function start(now) {
    cancel();
    if (!Number.isFinite(now) || !Number.isFinite(now + 3000)) return;
    deadline = now + 3000;
    lastNow = now;
    phase = 'countdown';
  }

  function elapsed(now) {
    if (phase === 'done') return total;
    if (phase !== 'riding') return 0;
    return Math.max(0, Math.max(lastNow, Number.isFinite(now) ? now : lastNow) - deadline);
  }

  function step(now, p) {
    if (phase === 'idle' || phase === 'done') return null;
    if (!Number.isFinite(now) || !p ||
        !Number.isFinite(p[0]) || !Number.isFinite(p[1])) {
      cancel();
      return 'void';
    }

    const x = p[0];
    const z = p[1];
    const ax = hasPrevious ? previousX : x;
    const az = hasPrevious ? previousZ : z;
    const dx = x - ax;
    const dz = z - az;
    const lengthSquared = dx * dx + dz * dz;

    if (lengthSquared > 900) {
      cancel();
      return 'void';
    }

    previousX = x;
    previousZ = z;
    hasPrevious = true;
    now = Math.max(lastNow, now);
    lastNow = now;

    let event = null;
    if (phase === 'countdown') {
      if (now < deadline) return null;
      phase = 'riding';
      event = 'go';
    }

    const target = course.gates[gate];
    if (!target) {
      total = now - deadline;
      phase = 'done';
      return 'finish';
    }

    const projection = lengthSquared === 0 ? 0 : Math.max(0, Math.min(1,
      ((target.p[0] - ax) * dx + (target.p[1] - az) * dz) / lengthSquared
    ));
    const offsetX = target.p[0] - (ax + projection * dx);
    const offsetZ = target.p[1] - (az + projection * dz);

    if (offsetX * offsetX + offsetZ * offsetZ < target.r * target.r) {
      splits.push(now - deadline);
      gate += 1;
      if (gate === course.gates.length) {
        total = now - deadline;
        phase = 'done';
        return 'finish';
      }
      return 'gate';
    }
    return event;
  }

  return {
    get phase() { return phase; },
    get gate() { return gate; },
    splits,
    elapsed,
    start,
    step,
    cancel
  };
}

function isObject(value) {
  return value !== null && typeof value === 'object' && !Array.isArray(value);
}

export function loadBest(text) {
  try {
    if (typeof text !== 'string') return null;
    const data = JSON.parse(text);
    if (!isObject(data)) return null;
    const record = Object.prototype.hasOwnProperty.call(data, COURSE.id)
      ? data[COURSE.id] : data;
    if (!isObject(record) || !Number.isFinite(record.total) || record.total < 0 ||
        !Array.isArray(record.splits) || record.splits.length !== COURSE.gates.length ||
        typeof record.date !== 'string' || !Number.isFinite(Date.parse(record.date))) {
      return null;
    }
    let previous = 0;
    for (const split of record.splits) {
      if (!Number.isFinite(split) || split < previous || split > record.total) return null;
      previous = split;
    }
    if (previous !== record.total) return null;
    return { total: record.total, splits: record.splits.slice(), date: record.date };
  } catch {
    return null;
  }
}

function readBest() {
  try {
    return loadBest(localStorage.getItem(STORAGE_KEY));
  } catch {
    return null;
  }
}

function saveBest(record) {
  let records = {};
  try {
    const text = localStorage.getItem(STORAGE_KEY);
    const existing = loadBest(text);
    if (existing && existing.total <= record.total) return;
    const parsed = JSON.parse(text);
    if (isObject(parsed)) records = parsed;
  } catch {
    records = {};
  }
  try {
    records[COURSE.id] = record;
    localStorage.setItem(STORAGE_KEY, JSON.stringify(records));
  } catch {
    // The current session still keeps the result if storage is unavailable.
  }
}

const CSS = `
.bt-root,.bt-root *{box-sizing:border-box}
.bt-root{position:fixed;inset:0;z-index:2;pointer-events:none;color:var(--foam,#f5faf7);
  font:600 13px/1.4 "Segoe UI","Microsoft YaHei",sans-serif}
.bt-root [hidden]{display:none!important}
.bt-panel{background:rgba(11,32,44,.94);border:1px solid #badbd334;
  box-shadow:0 6px 22px #04182441}
.bt-hud{position:absolute;top:calc(12px + env(safe-area-inset-top,0px));
  left:50%;transform:translateX(-50%);display:flex;align-items:center;gap:10px;
  width:min(400px,calc(100% - 24px - env(safe-area-inset-left,0px) - env(safe-area-inset-right,0px)));
  padding:6px 8px 6px 14px;border-radius:32px}
.bt-clock{flex:0 0 76px;font-variant-numeric:tabular-nums}
.bt-time{display:block;font-size:21px;line-height:1.15}
.bt-delta{font-size:12px;white-space:nowrap;font-variant-numeric:tabular-nums}
.bt-faster{color:var(--mint,#99dcbe)}
.bt-slower{color:#ffb3a1}
.bt-route{display:flex;align-items:center;gap:7px;flex:1;min-width:0}
.bt-route-text{min-width:0}
.bt-name{overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.bt-distance{color:var(--mint,#99dcbe);font-size:12px;font-variant-numeric:tabular-nums}
.bt-arrow{flex:0 0 24px;width:24px;height:24px;color:#ffda91;transform-origin:center}
.bt-root button{font:inherit;min-width:44px;min-height:44px;cursor:pointer;
  touch-action:manipulation;border:1px solid #badbd334;border-radius:10px;
  background:transparent;color:var(--foam,#f5faf7);pointer-events:auto}
.bt-root button:hover{background:#badbd31a}
.bt-root button:focus-visible{outline:2px solid #ffda91;outline-offset:2px}
.bt-stop{flex:0 0 44px;width:44px;height:44px;display:grid;place-items:center}
.bt-countdown{position:absolute;left:50%;top:50%;transform:translate(-50%,-50%);
  color:#ffda91;font-size:clamp(64px,16vw,100px);font-weight:800;line-height:1;
  text-shadow:0 3px 12px #041824;font-variant-numeric:tabular-nums}
.bt-result{position:absolute;left:max(12px,env(safe-area-inset-left,0px));
  right:max(12px,env(safe-area-inset-right,0px));
  top:calc(50% + (env(safe-area-inset-top,0px) - env(safe-area-inset-bottom,0px))/2);
  transform:translateY(-50%);margin:0 auto;max-width:420px;
  max-height:calc(100% - 24px - env(safe-area-inset-top,0px) - env(safe-area-inset-bottom,0px));
  overflow:auto;overscroll-behavior:contain;
  pointer-events:auto;padding:18px;border-radius:14px}
.bt-result h2{margin:0;font-size:14px}
.bt-result-time{display:block;margin:5px 0;font-size:38px;line-height:1.1;
  font-variant-numeric:tabular-nums}
.bt-summary{margin:0 0 12px;color:var(--mint,#99dcbe)}
.bt-splits{list-style:none;margin:0;padding:0}
.bt-split{display:grid;grid-template-columns:minmax(0,1fr) auto;align-items:center;
  gap:10px;border-top:1px solid #badbd334;padding:7px 0;font-size:12px}
.bt-split-values{text-align:right;font-variant-numeric:tabular-nums}
.bt-split-values strong,.bt-split-values small{display:block}
.bt-actions{display:flex;gap:8px;margin-top:12px}
.bt-actions button{flex:1;padding:8px 12px}
.bt-actions .bt-primary{background:var(--mint,#99dcbe);color:var(--ink,#102733)}
@media(max-height:500px){
  .bt-result{padding:10px 14px}
  .bt-result-time{font-size:26px;margin:0}
  .bt-splits{display:grid;grid-template-columns:1fr 1fr;column-gap:18px}
  .bt-actions{margin-top:8px}
}
@media(max-width:600px){.bt-hud{gap:7px;padding-left:11px}}
body.bike-trial .play-tools{visibility:hidden}
/* Changing vehicle ends the ride, so those touch buttons step aside and leave room for the bar. */
body.bike-trial[data-touch-mode] nav :is([data-id="horse"],[data-id="ferrari"],[data-id="moto"]){visibility:hidden!important}
@media(max-height:500px){body.bike-trial #arrival{visibility:hidden}}
@media(prefers-reduced-motion:reduce){
  .bt-root *{animation:none!important;transition:none!important}
}
`;

function element(tag, className, text) {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text !== undefined) node.textContent = text;
  return node;
}

function icon(path) {
  const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
  svg.setAttribute('viewBox', '0 0 24 24');
  svg.setAttribute('width', '24');
  svg.setAttribute('height', '24');
  svg.setAttribute('stroke', 'currentColor');
  svg.setAttribute('stroke-width', '1.8');
  svg.setAttribute('stroke-linecap', 'round');
  svg.setAttribute('stroke-linejoin', 'round');
  svg.setAttribute('fill', 'none');
  svg.setAttribute('aria-hidden', 'true');
  const line = document.createElementNS('http://www.w3.org/2000/svg', 'path');
  line.setAttribute('d', path);
  svg.append(line);
  return svg;
}

function stopPropagation(event) {
  event.stopPropagation();
}

function isolateControls(node) {
  for (const type of [
    'pointerdown', 'pointerup', 'pointermove', 'pointercancel',
    'mousedown', 'mouseup', 'mousemove', 'click', 'dblclick', 'contextmenu',
    'touchstart', 'touchmove', 'touchend', 'touchcancel', 'wheel',
    'keydown'
  ]) {
    node.addEventListener(type, stopPropagation, { passive: true });
  }
}

function showDifference(node, difference) {
  node.textContent = `${difference < 0 ? '-' : '+'}${(Math.abs(difference) / 1000).toFixed(1)} s`;
  node.className = `bt-delta ${difference <= 0 ? 'bt-faster' : 'bt-slower'}`;
  node.hidden = false;
}

export function bikeTrial({ scene, ground, mayStart, goTo, mode, message, onChange }) {
  if (!document.getElementById('ubc-bike-trial-style')) {
    const style = element('style');
    style.id = 'ubc-bike-trial-style';
    style.textContent = CSS;
    document.head.append(style);
  }

  const state = trialState();
  const root = element('div', 'bt-root');
  const hud = element('div', 'bt-hud bt-panel');
  const clock = element('div', 'bt-clock');
  const time = element('strong', 'bt-time', '0:00.0');
  const difference = element('small', 'bt-delta');
  const route = element('div', 'bt-route');
  const arrow = icon('M12 21V3M5 10l7-7 7 7');
  arrow.classList.add('bt-arrow');
  const routeText = element('div', 'bt-route-text');
  const gateName = element('div', 'bt-name');
  const distance = element('div', 'bt-distance');
  const stop = element('button', 'bt-stop');
  stop.type = 'button';
  stop.title = 'Stop the time trial (T)';
  stop.setAttribute('aria-label', stop.title);
  stop.append(icon('M6 6l12 12M18 6L6 18'));
  clock.append(time, difference);
  routeText.append(gateName, distance);
  route.append(arrow, routeText);
  hud.append(clock, route, stop);

  const countdown = element('div', 'bt-countdown');
  countdown.setAttribute('role', 'status');
  countdown.setAttribute('aria-live', 'polite');
  countdown.setAttribute('aria-atomic', 'true');

  const result = element('section', 'bt-result bt-panel');
  result.setAttribute('role', 'dialog');
  result.setAttribute('aria-label', 'Time trial result');
  const resultTitle = element('h2', '', 'Time trial complete');
  const resultTime = element('strong', 'bt-result-time');
  const summary = element('p', 'bt-summary');
  const splitList = element('ol', 'bt-splits');
  const rows = COURSE.gates.map(gate => {
    const row = element('li', 'bt-split');
    const label = element('span', '', gate.name);
    const values = element('span', 'bt-split-values');
    const splitTime = element('strong');
    const delta = element('small', 'bt-delta');
    values.append(splitTime, delta);
    row.append(label, values);
    splitList.append(row);
    return { time: splitTime, delta };
  });
  const actions = element('div', 'bt-actions');
  const again = element('button', 'bt-primary', 'Ride again');
  const close = element('button', '', 'Close');
  again.type = close.type = 'button';
  actions.append(again, close);
  result.append(resultTitle, resultTime, summary, splitList, actions);
  root.append(hud, countdown, result);
  root.hidden = hud.hidden = countdown.hidden = result.hidden = difference.hidden = true;
  document.body.append(root);
  isolateControls(stop);
  isolateControls(result);

  let running = false;
  let pendingStart = false;
  let displayed = false;
  let countdownAt = 0;
  let lastFrame = 0;
  let timeTick = -1;
  let distanceValue = -1;
  let arrowValue = NaN;
  let countdownValue = -1;
  let best = readBest();
  let arch = null;
  let archGate = -1;
  let bannerTexture = null;
  let paint = null;

  function tell(text) {
    try {
      if (typeof message === 'function') message(text);
    } catch {}
  }

  function changed(active) {
    document.body.classList.toggle('bike-trial', active);
    try {
      if (typeof onChange === 'function') onChange(active);
    } catch {}
  }

  function setArchVisible(value) {
    if (arch && arch.visible !== value) arch.visible = value;
  }

  function setShown(value) {
    if (displayed !== value) {
      displayed = value;
      root.hidden = !value;
    }
    setArchVisible(value && running);
  }

  function showCountdown(value) {
    if (countdownValue === value) return;
    countdownValue = value;
    countdown.hidden = value < 0;
    countdown.textContent = value < 0 ? '' : value === 0 ? 'Go' : String(value);
  }

  function placeArch() {
    if (!arch || archGate === state.gate || state.gate >= COURSE.gates.length) return;
    const target = COURSE.gates[state.gate];
    const previous = state.gate === 0 ? COURSE.start : COURSE.gates[state.gate - 1];
    let height = 0;
    try {
      const sampled = ground(target.p[0], target.p[1]);
      if (Number.isFinite(sampled)) height = sampled;
    } catch {}
    arch.position.set(target.p[0], height, target.p[1]);
    arch.rotation.y = Math.atan2(
      target.p[0] - previous.p[0], target.p[1] - previous.p[1]
    );
    paint.fillStyle = '#0c2344';
    paint.fillRect(0, 0, 512, 96);
    paint.fillStyle = '#ffda91';
    paint.font = '700 62px "Segoe UI",sans-serif';
    paint.textAlign = 'center';
    paint.textBaseline = 'middle';
    paint.fillText(state.gate === COURSE.gates.length - 1 ? 'Finish' : String(state.gate + 1), 256, 49);
    bannerTexture.needsUpdate = true;
    archGate = state.gate;
  }

  function buildMarkers() {
    const canvas = document.createElement('canvas');
    canvas.width = 512;
    canvas.height = 96;
    const context = canvas.getContext('2d');
    if (!context) return;
    const texture = new T.CanvasTexture(canvas);
    texture.colorSpace = T.SRGBColorSpace;
    const group = new T.Group();
    const posts = new T.BoxGeometry(0.14, 3.4, 0.14);
    const blue = new T.MeshBasicMaterial({ color: 0x0c2344, toneMapped: true });
    const left = new T.Mesh(posts, blue);
    const right = new T.Mesh(posts, blue);
    left.position.set(-3, 1.7, 0);
    right.position.set(3, 1.7, 0);
    const board = new T.Mesh(
      new T.BoxGeometry(6.2, 0.6, 0.12),
      new T.MeshBasicMaterial({ map: texture, toneMapped: true })
    );
    board.position.y = 3.1;
    const column = new T.Mesh(
      new T.CylinderGeometry(1.9, 2.7, 26, 12, 1, true),
      new T.MeshBasicMaterial({
        color: 0xffda91,
        transparent: true,
        opacity: 0.22,
        blending: T.AdditiveBlending,
        depthWrite: false,
        side: T.DoubleSide,
        toneMapped: true
      })
    );
    column.position.y = 13;
    left.castShadow = right.castShadow = board.castShadow = column.castShadow = false;
    group.add(left, right, board, column);
    group.visible = false;
    scene.add(group);
    arch = group;
    paint = context;
    bannerTexture = texture;
    if (running) {
      placeArch();
      setArchVisible(displayed);
    }
  }

  if (scene && typeof scene.add === 'function') {
    buildMarkers();
  }

  // Keep the bar clear of the clock, the weather and the small map, whatever
  // size they have on this screen.
  function placeHud() {
    if (hud.hidden || root.hidden) return;
    hud.style.top = '';
    const own = hud.getBoundingClientRect();
    let top = own.top;
    for (const node of document.querySelectorAll('.readouts > :not(.play-tools), .weather, .locator, .console[data-pad] nav :is([data-id="map"], [data-id="settings"])')) {
      const box = node.getBoundingClientRect();
      if (box.width && box.left < own.right + 6 && box.right > own.left - 6 && box.top < top + own.height) {
        top = Math.max(top, box.bottom + 8);
      }
    }
    if (top !== own.top) hud.style.top = `${Math.round(top)}px`;
  }
  addEventListener('resize', placeHud);

  function refreshGate() {
    const target = COURSE.gates[state.gate];
    gateName.textContent = target.name;
    gateName.title = target.name;
    distanceValue = -1;
    arrowValue = NaN;
    placeArch();
  }

  function hideResult() {
    if (result.hidden) return;
    result.hidden = true;
    document.removeEventListener('keydown', escapeResult, true);
  }

  function cancel(reason) {
    const wasRunning = running;
    running = false;
    pendingStart = false;
    state.cancel();
    hud.hidden = true;
    showCountdown(-1);
    hideResult();
    setShown(false);
    if (wasRunning) changed(false);
    if (typeof reason === 'string' && reason) tell(reason);
  }

  function escapeResult(event) {
    if (event.key !== 'Escape') return;
    event.preventDefault();
    event.stopPropagation();
    again.blur();
    close.blur();
    cancel();
  }

  function toggle() {
    if (running) {
      cancel('Time trial cancelled.');
      return;
    }
    try {
      if (!mayStart()) {
        tell('Time trial unavailable here.');
        return;
      }
      if (!goTo(COURSE.start.p, COURSE.gates[0].p)) {
        tell('Could not start the time trial.');
        return;
      }
      hideResult();
      const stored = readBest();
      if (stored && (!best || stored.total < best.total)) best = stored;
      // The first update anchors the countdown to the caller's clock.
      state.start(0);
      pendingStart = true;
      running = true;
      timeTick = -1;
      archGate = -1;
      time.textContent = '0:00.0';
      difference.hidden = true;
      hud.hidden = false;
      showCountdown(3);
      refreshGate();
      setShown(true);
      placeHud();
      changed(true);
    } catch {
      cancel('Could not start the time trial.');
    }
  }

  function finishRide() {
    running = false;
    hud.hidden = true;
    showCountdown(-1);
    setArchVisible(false);

    const total = state.elapsed(0);
    const stored = readBest();
    if (stored && (!best || stored.total < best.total)) best = stored;
    const first = best === null;
    const improved = first || total < best.total;
    resultTime.textContent = formatTime(total);
    summary.textContent = first ? 'First finish, time saved'
      : improved ? 'New personal best' : `Best ${formatTime(best.total)}`;

    for (let i = 0; i < rows.length; i += 1) {
      rows[i].time.textContent = formatTime(state.splits[i]);
      if (best) showDifference(rows[i].delta, state.splits[i] - best.splits[i]);
      else rows[i].delta.hidden = true;
    }

    if (improved) {
      best = { total, splits: state.splits.slice(), date: new Date().toISOString() };
      saveBest(best);
    }
    result.hidden = false;
    document.addEventListener('keydown', escapeResult, true);
    changed(false);
    if (displayed) again.focus();
  }

  function update(now, p, yaw, dt, visible = true) {
    if (state.phase === 'idle') return;
    try {
      setShown(Boolean(visible));
      if (!running) return;
      if (pendingStart) {
        if (!Number.isFinite(now)) {
          cancel('Time trial cancelled. Please try again.');
          return;
        }
        state.start(now);
        countdownAt = lastFrame = now;
        pendingStart = false;
      }

      const event = state.step(now, p);
      if (event === 'void') {
        cancel('Time trial cancelled. You left the course.');
        return;
      }
      if (state.phase !== 'countdown' && mode() !== 'bike') {
        cancel('Time trial cancelled. Stay on the bike to finish.');
        return;
      }
      if (event === 'finish') {
        finishRide();
        return;
      }
      if (event === 'gate') {
        const passed = state.gate - 1;
        if (best) showDifference(difference, state.splits[passed] - best.splits[passed]);
        refreshGate();
      }

      lastFrame = Math.max(lastFrame, now);
      const elapsed = state.elapsed(lastFrame);
      const tick = Math.floor(elapsed / 100);
      if (tick !== timeTick) {
        timeTick = tick;
        time.textContent = formatTime(tick * 100);
      }

      const target = COURSE.gates[state.gate];
      const metres = Math.round(Math.hypot(target.p[0] - p[0], target.p[1] - p[1]) / 5) * 5;
      if (metres !== distanceValue) {
        distanceValue = metres;
        distance.textContent = `${metres} m`;
      }
      const degrees = Math.round(-bearing(p, yaw, target.p) * 180 / Math.PI);
      if (degrees !== arrowValue) {
        arrowValue = degrees;
        arrow.style.transform = `rotate(${degrees}deg)`;
      }
      showCountdown(state.phase === 'countdown'
        ? Math.max(1, Math.ceil((countdownAt + 3000 - lastFrame) / 1000))
        : elapsed < 700 ? 0 : -1);
    } catch {
      cancel('Time trial cancelled. Please try again.');
    }
  }

  stop.addEventListener('click', () => {
    stop.blur();
    cancel('Time trial cancelled.');
  });
  again.addEventListener('click', () => {
    again.blur();
    toggle();
  });
  close.addEventListener('click', () => {
    close.blur();
    cancel();
  });

  return {
    get active() { return running; },
    get holding() { return running && state.phase === 'countdown'; },
    toggle,
    cancel,
    update
  };
}
