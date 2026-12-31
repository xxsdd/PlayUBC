export function photoCrop(width, height, ratio) {
  const w = Number.isFinite(width) ? Math.max(0, Math.floor(width)) : 0;
  const h = Number.isFinite(height) ? Math.max(0, Math.floor(height)) : 0;
  if (!w || !h || !Number.isFinite(ratio) || ratio <= 0) {
    return { x: 0, y: 0, w, h };
  }
  const cropW = w / h > ratio ? Math.floor(h * ratio) : w;
  const cropH = w / h > ratio ? h : Math.floor(w / ratio);
  return {
    x: Math.floor((w - cropW) / 2),
    y: Math.floor((h - cropH) / 2),
    w: cropW,
    h: cropH
  };
}

export function fovFromFocal(mm) {
  return 2 * Math.atan(12 / mm) * 180 / Math.PI;
}

export function photoName(place, date = new Date()) {
  const slug = String(place ?? '')
    .normalize('NFKD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 48)
    .replace(/-+$/g, '') || 'campus';
  const pad = value => String(value).padStart(2, '0');
  const stamp = `${String(date.getFullYear()).padStart(4, '0')}${pad(date.getMonth() + 1)}${pad(date.getDate())}`;
  return `playubc-${slug}-${stamp}-${pad(date.getHours())}${pad(date.getMinutes())}.jpg`;
}

const STYLE_ID = 'playubc-photo-mode-style';
const STYLE = `
body.photo-mode .readouts,
body.photo-mode .weather,
body.photo-mode .locator,
body.photo-mode .console,
body.photo-mode #arrival,
body.photo-mode #guide {
  visibility: hidden !important;
  pointer-events: none !important;
}
.pm-root {
  position: fixed;
  inset: 0;
  z-index: 1000;
  overflow: hidden;
  pointer-events: none;
  color: var(--foam, #f5faf7);
  font: 600 13px/1.4 "Segoe UI", "Microsoft YaHei", sans-serif;
}
.pm-root *, .pm-root *::before, .pm-root *::after {
  box-sizing: border-box;
}
.pm-root [hidden], .pm-root[hidden] {
  display: none !important;
}
.pm-frame {
  position: absolute;
  overflow: hidden;
  outline: 1px solid #f5faf7b3;
  box-shadow: 0 0 0 200vmax #04182480;
}
.pm-grid, .pm-flash {
  position: absolute;
  inset: 0;
}
.pm-grid i {
  position: absolute;
  display: block;
  background: #f5faf780;
}
.pm-grid[data-grid="thirds"] i:nth-child(1),
.pm-grid[data-grid="thirds"] i:nth-child(2) {
  top: 0;
  bottom: 0;
  width: 1px;
}
.pm-grid[data-grid="thirds"] i:nth-child(1) { left: 33.333333%; }
.pm-grid[data-grid="thirds"] i:nth-child(2) { left: 66.666667%; }
.pm-grid[data-grid="thirds"] i:nth-child(3),
.pm-grid[data-grid="thirds"] i:nth-child(4) {
  left: 0;
  right: 0;
  height: 1px;
}
.pm-grid[data-grid="thirds"] i:nth-child(3) { top: 33.333333%; }
.pm-grid[data-grid="thirds"] i:nth-child(4) { top: 66.666667%; }
.pm-grid[data-grid="centre"] i:nth-child(1) {
  left: calc(50% - 16px);
  top: 50%;
  width: 32px;
  height: 1px;
}
.pm-grid[data-grid="centre"] i:nth-child(2) {
  left: 50%;
  top: calc(50% - 16px);
  width: 1px;
  height: 32px;
}
.pm-grid[data-grid="centre"] i:nth-child(n+3),
.pm-grid[data-grid="none"] { display: none; }
.pm-level {
  position: absolute;
  left: 50%;
  top: 50%;
  width: 54px;
  transform: translateX(-50%);
  border-top: 2px solid currentColor;
  color: #ffda91;
  text-align: center;
  filter: drop-shadow(0 1px 2px #041824);
}
.pm-level.is-level { color: var(--mint, #99dcbe); }
.pm-level span {
  display: block;
  padding-top: 5px;
  white-space: nowrap;
  font-size: 11px;
}
.pm-flash {
  background: white;
  opacity: 0;
}
.pm-flash.is-flashing { opacity: .8; }
.pm-bar, .pm-preview {
  position: fixed;
  background: rgba(11,32,44,.94);
  border: 1px solid #badbd334;
  border-radius: 14px;
  box-shadow: 0 6px 22px #04182441;
}
.pm-bar {
  left: 50%;
  bottom: max(10px, env(safe-area-inset-bottom));
  transform: translateX(-50%);
  display: flex;
  gap: 10px;
  padding: 8px;
  pointer-events: auto;
  max-width: calc(100vw - 20px - env(safe-area-inset-left) - env(safe-area-inset-right));
}
.pm-primary, .pm-secondary, .pm-focal {
  display: flex;
  align-items: center;
  gap: 6px;
}
.pm-focal { gap: 0; }
.pm-focal output {
  min-width: 48px;
  text-align: center;
  white-space: nowrap;
  font-variant-numeric: tabular-nums;
}
.pm-root button, .pm-save {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  min-width: 44px;
  min-height: 44px;
  padding: 0 10px;
  border: 1px solid #badbd334;
  border-radius: 9px;
  background: #f5faf70a;
  color: inherit;
  font: inherit;
  text-decoration: none;
  cursor: pointer;
  touch-action: manipulation;
}
.pm-root button:hover, .pm-save:hover { background: #99dcbe20; }
.pm-root button:focus-visible, .pm-save:focus-visible,
.pm-root input:focus-visible {
  outline: 2px solid #ffda91;
  outline-offset: 2px;
}
.pm-root button:disabled { opacity: .4; cursor: default; }
.pm-root .pm-step { padding: 0; font-size: 21px; }
.pm-root .pm-ratio, .pm-root .pm-grid-button { padding: 0 4px; }
.pm-root .pm-straighten { padding: 0 8px; }
.pm-rise {
  display: flex;
  align-items: center;
  gap: 5px;
  min-height: 44px;
  font-size: 11px;
}
.pm-rise input {
  width: 90px;
  min-width: 0;
  height: 44px;
  margin: 0;
  accent-color: var(--mint, #99dcbe);
  cursor: pointer;
}
.pm-root .pm-shutter {
  flex: 0 0 60px;
  width: 60px;
  height: 60px;
  padding: 5px;
  border: 2px solid var(--foam, #f5faf7);
  border-radius: 50%;
}
.pm-shutter::before {
  content: "";
  width: 100%;
  height: 100%;
  border-radius: 50%;
  background: var(--foam, #f5faf7);
}
.pm-shutter:active::before { background: var(--mint, #99dcbe); }
.pm-preview {
  left: 50%;
  bottom: var(--pm-preview-bottom, 100px);
  transform: translateX(-50%);
  width: 280px;
  max-width: calc(100vw - 24px - env(safe-area-inset-left) - env(safe-area-inset-right));
  padding: 8px;
}
.pm-preview img {
  display: block;
  width: 100%;
  height: 130px;
  object-fit: contain;
  border-radius: 7px;
  background: #041824;
}
.pm-preview-actions {
  display: flex;
  justify-content: center;
  gap: 8px;
  margin-top: 8px;
}
.pm-preview-actions > * { pointer-events: auto; }
.pm-status {
  position: absolute;
  width: 1px;
  height: 1px;
  padding: 0;
  overflow: hidden;
  clip-path: inset(50%);
}
@media (max-width: 700px) {
  .pm-bar {
    width: 354px;
    display: grid;
    gap: 6px;
  }
  .pm-primary { justify-content: space-between; gap: 4px; }
  .pm-secondary {
    display: grid;
    grid-template-columns: minmax(0, 1fr) 60px minmax(0, 1fr);
    gap: 8px;
  }
  .pm-rise { width: 100%; }
  .pm-rise input { flex: 1; width: 0; }
  .pm-close { justify-self: end; }
}
@media (max-height: 500px) and (min-aspect-ratio: 3/2) {
  .pm-bar {
    left: auto;
    right: max(8px, env(safe-area-inset-right));
    top: max(8px, env(safe-area-inset-top));
    bottom: auto;
    transform: none;
    width: 154px;
    display: grid;
    gap: 6px;
  }
  .pm-primary {
    display: grid;
    grid-template-columns: 1fr 1fr;
    gap: 6px;
  }
  .pm-focal, .pm-straighten { grid-column: 1 / -1; }
  .pm-secondary {
    display: grid;
    grid-template-columns: 1fr 1fr;
    gap: 6px;
  }
  .pm-rise { grid-column: 1 / -1; }
  .pm-rise input { flex: 1; width: 0; }
  .pm-close { justify-self: end; }
  .pm-preview {
    left: auto;
    right: calc(170px + env(safe-area-inset-right));
    bottom: max(8px, env(safe-area-inset-bottom));
    transform: none;
    width: 250px;
    max-width: calc(100vw - 186px - env(safe-area-inset-left) - env(safe-area-inset-right));
  }
  .pm-preview img { height: 100px; }
}
@media (min-width: 1000px) and (min-height: 501px) {
  /* Beside the subject, not on top of it. */
  .pm-preview { left: auto; right: 16px; bottom: 16px; transform: none; }
}
@media (prefers-reduced-motion: reduce) {
  .pm-flash { display: none; }
}
`;

export function photoMode({
  canvas, camera, place, time, mayOpen, mayRise, level, rise,
  stopInput, message, onChange, fine
}) {
  const doc = canvas.ownerDocument;
  const win = doc.defaultView;
  const focalLengths = [16, 20, 24, 35, 50, 85];
  const ratios = [3 / 2, 4 / 5, 1, 16 / 9, null];
  const ratioNames = ['3:2', '4:5', '1:1', '16:9', 'Full'];
  const grids = ['thirds', 'centre', 'none'];
  const reducedMotion = win.matchMedia('(prefers-reduced-motion: reduce)');
  let active = false;
  let pending = false;
  let settle = 0;
  let busy = false;
  let savedFov = camera.fov;
  let focalIndex = 2;
  let ratioIndex = win.innerWidth >= win.innerHeight ? 0 : 1;
  let gridIndex = 0;
  let generation = 0;
  let flashTimer = 0;
  let objectURL = '';
  let shareFile = null;
  let lastTop = '';
  let lastText = '';
  let lastLevel = null;
  let previewBottom = '';

  function call(fn, value) {
    try {
      return typeof fn === 'function' ? fn(value) : undefined;
    } catch {
      return undefined;
    }
  }

  function element(tag, className, parent, text) {
    const node = doc.createElement(tag);
    if (className) node.className = className;
    if (text !== undefined) node.textContent = text;
    if (parent) parent.appendChild(node);
    return node;
  }

  if (!doc.getElementById(STYLE_ID)) {
    const style = element('style', '', doc.head || doc.documentElement, STYLE);
    style.id = STYLE_ID;
  }

  const root = element('div', 'pm-root', doc.body);
  root.hidden = true;
  const frame = element('div', 'pm-frame', root);
  frame.setAttribute('aria-hidden', 'true');
  const grid = element('div', 'pm-grid', frame);
  grid.dataset.grid = grids[gridIndex];
  for (let i = 0; i < 4; i++) element('i', '', grid);
  const indicator = element('div', 'pm-level', frame);
  const indicatorText = element('span', '', indicator);
  const flash = element('div', 'pm-flash', frame);
  const bar = element('div', 'pm-bar', root);
  bar.setAttribute('role', 'group');
  bar.setAttribute('aria-label', 'Photo controls');
  const primary = element('div', 'pm-primary', bar);
  const secondary = element('div', 'pm-secondary', bar);

  function button(parent, text, title, className, action) {
    const node = element('button', className, parent, text);
    node.type = 'button';
    node.title = title;
    node.setAttribute('aria-label', title);
    node.addEventListener('click', event => {
      event.stopPropagation();
      node.blur();
      action();
    });
    return node;
  }

  const focal = element('div', 'pm-focal', primary);
  const minus = button(focal, '-', 'Shorter focal length', 'pm-step', () => step(-1));
  const focalText = element('output', '', focal, '24 mm');
  focalText.setAttribute('aria-label', 'Focal length');
  const plus = button(focal, '+', 'Longer focal length', 'pm-step', () => step(1));
  const ratioButton = button(
    primary, ratioNames[ratioIndex], 'Change picture ratio', 'pm-ratio', cycleRatio
  );
  const gridButton = button(primary, 'Grid', 'Grid: thirds', 'pm-grid-button', cycleGrid);
  button(
    primary, 'Straighten', 'Level the camera so vertical lines stay straight',
    'pm-straighten', () => call(level)
  );
  const riseLabel = element('label', 'pm-rise', secondary);
  element('span', '', riseLabel, 'Rise');
  const riseInput = element('input', '', riseLabel);
  riseInput.type = 'range';
  riseInput.min = '-35';
  riseInput.max = '35';
  riseInput.step = '1';
  riseInput.value = '0';
  riseInput.title = 'Shift the lens up without tilting';
  riseInput.setAttribute('aria-label', 'Rise');
  riseInput.addEventListener('input', () => {
    call(rise, Number(riseInput.value) / 100);
  });
  riseInput.addEventListener('dblclick', event => {
    event.preventDefault();
    riseInput.value = '0';
    call(rise, 0);
  });
  riseInput.addEventListener('pointerup', () => riseInput.blur());
  const shutter = button(secondary, '', 'Take picture', 'pm-shutter', take);
  button(secondary, 'Close', 'Close photo mode (Escape)', 'pm-close', close);

  const preview = element('div', 'pm-preview', root);
  preview.hidden = true;
  preview.setAttribute('role', 'group');
  preview.setAttribute('aria-label', 'Picture preview');
  const thumbnail = element('img', '', preview);
  thumbnail.alt = 'Your campus picture';
  const previewActions = element('div', 'pm-preview-actions', preview);
  const save = element('a', 'pm-save', previewActions, 'Save');
  save.addEventListener('click', event => {
    event.stopPropagation();
    save.blur();
  });
  const share = button(previewActions, 'Share', 'Share picture', '', sharePicture);
  share.hidden = true;
  button(previewActions, 'Discard', 'Discard picture', '', discard);
  const status = element('div', 'pm-status', root);
  status.setAttribute('role', 'status');
  status.setAttribute('aria-live', 'polite');

  // Precompute strings so frame updates only do arithmetic and reuse values.
  const levelTops = [];
  const levelTexts = [];
  for (let i = -900; i <= 900; i++) {
    const degrees = i / 10;
    levelTops.push(`${50 + Math.max(-24, Math.min(24, degrees * .8))}%`);
    levelTexts.push(`${Math.max(1, Math.round(Math.abs(degrees)))}° ${i >= 0 ? 'up' : 'down'}`);
  }

  const output = doc.createElement('canvas');
  const context = output.getContext('2d');

  function stopEvent(event) {
    event.stopPropagation();
  }

  function releaseInput(event) {
    event.stopPropagation();
    call(stopInput);
  }

  function controlKey(event) {
    const code = event.code || event.key;
    if (code === 'Escape' || code === 'KeyP' || code === 'p' || code === 'P') {
      if (key(event)) event.preventDefault();
    }
    event.stopPropagation();
  }

  for (const target of [bar, previewActions]) {
    for (const type of ['pointerdown', 'mousedown', 'touchstart']) {
      target.addEventListener(type, releaseInput, { passive: true });
    }
    for (const type of [
      'pointerup', 'pointermove', 'pointercancel', 'mousemove', 'mouseup',
      'touchmove', 'touchend', 'touchcancel', 'click', 'dblclick',
      'wheel', 'contextmenu', 'keyup'
    ]) {
      target.addEventListener(type, stopEvent, { passive: true });
    }
    target.addEventListener('keydown', controlKey);
    target.addEventListener('focusin', () => call(stopInput));
  }

  function layout() {
    if (!active) return;
    const bounds = canvas.getBoundingClientRect();
    const crop = photoCrop(bounds.width, bounds.height, ratios[ratioIndex]);
    frame.style.left = `${bounds.left + crop.x}px`;
    frame.style.top = `${bounds.top + crop.y}px`;
    frame.style.width = `${crop.w}px`;
    frame.style.height = `${crop.h}px`;
    const nextBottom = `${Math.ceil(win.innerHeight - bar.getBoundingClientRect().top + 8)}px`;
    if (nextBottom !== previewBottom) {
      previewBottom = nextBottom;
      root.style.setProperty('--pm-preview-bottom', nextBottom);
    }
  }

  win.addEventListener('resize', layout);
  win.addEventListener('scroll', layout, { passive: true });
  win.visualViewport?.addEventListener('resize', layout);
  win.visualViewport?.addEventListener('scroll', layout);
  const observer = win.ResizeObserver ? new win.ResizeObserver(layout) : null;
  observer?.observe(canvas);
  observer?.observe(bar);

  function applyFocal() {
    const mm = focalLengths[focalIndex];
    camera.fov = fovFromFocal(mm);
    camera.updateProjectionMatrix();
    focalText.textContent = `${mm} mm`;
    minus.disabled = focalIndex === 0;
    plus.disabled = focalIndex === focalLengths.length - 1;
  }

  function step(direction) {
    const next = Math.max(0, Math.min(focalLengths.length - 1, focalIndex + direction));
    if (next === focalIndex) return;
    focalIndex = next;
    applyFocal();
  }

  function cycleRatio() {
    ratioIndex = (ratioIndex + 1) % ratios.length;
    ratioButton.textContent = ratioNames[ratioIndex];
    layout();
  }

  function cycleGrid() {
    gridIndex = (gridIndex + 1) % grids.length;
    grid.dataset.grid = grids[gridIndex];
    const label = `Grid: ${grids[gridIndex]}`;
    gridButton.title = label;
    gridButton.setAttribute('aria-label', label);
  }

  function toggle() {
    if (active) {
      close();
      return;
    }
    if (!call(mayOpen)) return;
    savedFov = camera.fov;
    active = true;
    call(stopInput);
    doc.body.classList.add('photo-mode');
    // Rooms have a camera of their own without a shift lens.
    riseLabel.hidden = !!mayRise && !call(mayRise);
    root.hidden = false;
    applyFocal();
    layout();
    update(0);
    call(onChange, true);
  }

  function discard() {
    preview.hidden = true;
    thumbnail.removeAttribute('src');
    save.removeAttribute('href');
    save.removeAttribute('download');
    shareFile = null;
    share.hidden = true;
    if (objectURL) {
      win.URL.revokeObjectURL(objectURL);
      objectURL = '';
    }
    status.textContent = '';
  }

  function close() {
    if (!active) return;
    active = false;
    if (pending) call(fine, false);
    pending = false;
    busy = false;
    generation++;
    win.clearTimeout(flashTimer);
    flash.classList.remove('is-flashing');
    shutter.disabled = false;
    root.hidden = true;
    doc.body.classList.remove('photo-mode');
    discard();
    riseInput.value = '0';
    call(rise, 0);
    camera.fov = savedFov;
    camera.updateProjectionMatrix();
    call(stopInput);
    call(onChange, false);
  }

  function take() {
    if (!active || pending || busy) return;
    // The host draws a few larger frames, so shading settles before the read.
    pending = true;
    settle = 3;
    call(fine, true);
    shutter.disabled = true;
    call(stopInput);
  }

  function key(event) {
    if (!active) return false;
    switch (event.code || event.key) {
      case 'Escape':
      case 'KeyP':
      case 'p':
      case 'P':
        close();
        return true;
      case 'Space':
      case ' ':
      case 'Enter':
      case 'NumpadEnter':
        if (!event.repeat) take();
        return true;
      case 'KeyG':
      case 'g':
      case 'G':
        cycleGrid();
        return true;
      case 'BracketLeft':
      case 'Minus':
      case '[':
      case '-':
        step(-1);
        return true;
      case 'BracketRight':
      case 'Equal':
      case ']':
      case '=':
        step(1);
        return true;
      default:
        return false;
    }
  }

  function update(pitch) {
    if (!active || !Number.isFinite(pitch)) return;
    try {
      const degrees = pitch * 180 / Math.PI;
      const index = Math.max(0, Math.min(1800, Math.round(degrees * 10) + 900));
      const isLevel = Math.abs(pitch) < Math.PI / 300;
      const top = levelTops[index];
      const text = isLevel ? 'Level' : levelTexts[index];
      if (top !== lastTop) {
        indicator.style.top = top;
        lastTop = top;
      }
      if (text !== lastText) {
        indicatorText.textContent = text;
        lastText = text;
      }
      if (isLevel !== lastLevel) {
        indicator.classList.toggle('is-level', isLevel);
        lastLevel = isLevel;
      }
    } catch {
      // Rendering must continue if the host removes the interface.
    }
  }

  function failure() {
    busy = false;
    shutter.disabled = false;
    call(message, 'The picture could not be saved. Try again.');
  }

  function captionText(text, weight, size, x, y, available) {
    context.font = `${weight} ${size}px "Segoe UI", sans-serif`;
    const measured = context.measureText(text).width;
    if (measured > available) {
      context.font = `${weight} ${size * available / measured}px "Segoe UI", sans-serif`;
    }
    context.fillText(text, x, y, available);
  }

  function capture() {
    busy = true;
    const token = ++generation;
    try {
      const crop = photoCrop(canvas.width, canvas.height, ratios[ratioIndex]);
      if (!context || !crop.w || !crop.h) {
        failure();
        return;
      }
      const location = String(call(place) || 'Campus').replace(/\s+/g, ' ').trim();
      const clock = String(call(time) || '').replace(/\s+/g, ' ').trim();
      const filename = photoName(location, new Date());
      output.width = crop.w;
      output.height = crop.h;
      context.fillStyle = '#041824';
      context.fillRect(0, 0, crop.w, crop.h);
      context.drawImage(
        canvas, crop.x, crop.y, crop.w, crop.h,
        0, 0, crop.w, crop.h
      );

      const padding = Math.min(crop.h * .025, crop.w * .04);
      const titleSize = crop.h * .036;
      const detailSize = crop.h * .019;
      const gap = crop.h * .012;
      const stripHeight = padding * 2 + titleSize + gap + detailSize;
      context.fillStyle = 'rgba(4,24,36,.55)';
      context.fillRect(0, crop.h - stripHeight, crop.w, stripHeight);
      context.fillStyle = '#fff';
      context.textBaseline = 'top';
      context.shadowColor = 'rgba(0,0,0,.8)';
      context.shadowBlur = crop.h * .006;
      context.shadowOffsetY = crop.h * .0015;
      const available = crop.w - padding * 2;
      const titleY = crop.h - stripHeight + padding;
      captionText(location, 600, titleSize, padding, titleY, available);
      captionText(
        `PlayUBC  ·  ${clock}  ·  map data © OpenStreetMap contributors`,
        400, detailSize, padding, titleY + titleSize + gap, available
      );

      if (!reducedMotion.matches) {
        win.clearTimeout(flashTimer);
        flash.classList.add('is-flashing');
        flashTimer = win.setTimeout(() => {
          flash.classList.remove('is-flashing');
        }, 160);
      }

      output.toBlob(blob => {
        if (!active || token !== generation) return;
        busy = false;
        shutter.disabled = false;
        if (!blob) {
          failure();
          return;
        }
        try {
          discard();
          objectURL = win.URL.createObjectURL(blob);
          thumbnail.src = objectURL;
          save.href = objectURL;
          save.download = filename;
          try {
            const file = new win.File([blob], filename, { type: 'image/jpeg' });
            if (win.navigator.share && win.navigator.canShare?.({ files: [file] })) {
              shareFile = file;
              share.hidden = false;
            }
          } catch {
            shareFile = null;
            share.hidden = true;
          }
          preview.hidden = false;
          status.textContent = 'Picture ready. Save, share or discard.';
        } catch {
          discard();
          failure();
        }
      }, 'image/jpeg', .92);
    } catch {
      failure();
    }
  }

  function painted() {
    if (!active || !pending || --settle > 0) return;
    pending = false;
    try {
      // Pixel reads and capture allocations occur only for a requested picture.
      capture();
    } catch {
      failure();
    }
    call(fine, false);
  }

  async function sharePicture() {
    if (!shareFile || !active) return;
    try {
      await win.navigator.share({ files: [shareFile] });
    } catch (error) {
      if (active && error?.name !== 'AbortError') {
        call(message, 'The picture could not be shared.');
      }
    }
  }

  return {
    get active() { return active; },
    toggle,
    close,
    key,
    update,
    painted
  };
}
