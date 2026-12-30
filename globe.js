/*
  The ASCII globe.

  The canvas is a grid of monospace cells. For each cell inside the globe we find
  the point on the sphere behind it, look up land or sea, light it, and pick a
  character. Scrolling turns the globe. Land is green, sea is blue, Antarctica is light blue.
*/
{
  /* ---- Things you may want to change ---- */
  const DEGREES_PER_PIXEL = 0.13;  // how far one pixel of scroll turns the globe
  const START_LONGITUDE = -30;     // what faces you at the top of the page
  const TILT = 18;                 // degrees the north pole leans toward you
  const LAND_CHARS = "-=+*oahkb#M@"; // shaded side to lit side

  // Character colours: [sea, land, Antarctica]
  const COLOURS = ["#4f8cff", "#3ddc6f", "#a8e6ff"];

  const canvas = document.getElementById("globe");
  const ctx = canvas.getContext("2d");
  // Holds the plain boxes behind the text. They are page elements, so they scroll exactly with it.
  const clearings = document.createElement("div");
  clearings.className = "clearings";
  clearings.setAttribute("aria-hidden", "true");
  canvas.after(clearings);
  const calm = matchMedia("(prefers-reduced-motion: reduce)");
  const RAD = Math.PI / 180;
  const clamp = (v) => Math.min(1, Math.max(0, v));
  const mix = (a, b, t) => a + (b - a) * t;
  const ease = (t) => t * t * (3 - 2 * t);

  /* ---- Land map: coastlines painted once onto a small flat map ---- */
  const MAP_W = 720, MAP_H = 360;
  const land = (() => {
    const c = document.createElement("canvas");
    c.width = MAP_W; c.height = MAP_H;
    const m = c.getContext("2d", { willReadFrequently: true });
    const paint = (rings, colour) => {
      m.fillStyle = colour;
      for (const ring of rings) for (const shift of [0, -360]) {
        m.beginPath();
        for (let i = 0; i < ring.length; i += 2)
          m.lineTo((ring[i] + shift + 180) * 2, (90 - ring[i + 1]) * 2);
        m.fill();
      }
    };
    m.fillStyle = "#000"; m.fillRect(0, 0, MAP_W, MAP_H);
    paint(LAND, "#fff"); paint(WATER, "#000");
    const px = m.getImageData(0, 0, MAP_W, MAP_H).data;
    return Uint8Array.from({ length: MAP_W * MAP_H }, (_, i) => px[i * 4] > 127 ? 1 : 0);
  })();
  // Fixed speckle for the sea. It is attached to the map, so it turns with the globe.
  const speckle = Float32Array.from({ length: MAP_W * MAP_H }, () => Math.random());

  /* ---- Page measurements, refreshed whenever the layout changes ---- */
  let W, H, cw, ch, cols, rows, cells, kinds;
  let workTop = 1, contactTop = 1, contactH = 1;

  function measure() {
    W = canvas.clientWidth; H = canvas.clientHeight;
    const dpr = Math.min(devicePixelRatio || 1, 2);
    canvas.width = Math.round(W * dpr); canvas.height = Math.round(H * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ch = W < 600 ? 9 : W < 1100 ? 11 : 12;
    ctx.font = `600 ${ch}px ui-monospace, "SF Mono", Menlo, Consolas, "DejaVu Sans Mono", monospace`;
    ctx.textBaseline = "middle";
    cw = ctx.measureText("M".repeat(20)).width / 20;
    cols = Math.ceil(W / cw); rows = Math.ceil(H / ch);
    cells = new Uint8Array(cols * rows);
    kinds = new Uint8Array(cols * rows); // 0 sea, 1 land, 2 Antarctica

    const y0 = scrollY;
    const box = (el) => { const r = el.getBoundingClientRect(); return [r.top + y0, r.bottom + y0]; };
    [workTop] = box(document.getElementById("work"));
    const [ct, cb] = box(document.getElementById("contact"));
    contactTop = ct; contactH = cb - ct;

    // Each line of text gets a plain box that hides the characters behind it, so it stays readable.
    const boxes = [];
    for (const el of document.querySelectorAll("[data-clear]")) {
      const size = parseFloat(getComputedStyle(el).fontSize);
      const range = document.createRange();
      range.selectNodeContents(el);
      for (const r of range.getClientRects()) {
        if (!r.width) continue;
        const mid = (r.top + r.bottom) / 2 + y0, half = size * 0.5 + 5;
        const div = document.createElement("div");
        div.style.cssText = `left:${r.left - 10}px;top:${mid - half}px;width:${r.width + 20}px;height:${half * 2}px`;
        boxes.push(div);
      }
    }
    clearings.replaceChildren(...boxes);
    dirty = true;
  }

  /* ---- Drawing ---- */
  // Light comes from the upper left, in front.
  const LX = -0.55, LY = 0.5, LZ = 0.67;
  const sinT = Math.sin(TILT * RAD), cosT = Math.cos(TILT * RAD);
  const CHARS = " .:" + LAND_CHARS, FIRST_LAND = 3;

  function draw(turn, top) {
    // Where the globe sits: beside the name, then centre stage, then a horizon.
    const narrow = W < 760;
    const a = ease(clamp(turn / Math.max(1, workTop - H * 0.3)));
    const b = ease(clamp((turn + H - contactTop) / Math.min(contactH, H)));
    const big = Math.min(H * 0.6, W * (narrow ? 0.62 : 0.42));
    let R = mix(Math.min(H * 0.45, W * (narrow ? 0.56 : 0.36)), big, a);
    let cx = W * mix(narrow ? 0.6 : 0.69, 0.5, a);
    let cy = H * mix(narrow ? 0.4 : 0.5, 0.5, a);
    R = mix(R, Math.max(H * 0.8, W * 0.5), b);
    cy = mix(cy, H * 0.42 + Math.max(H * 0.8, W * 0.5), b);

    const facing = START_LONGITUDE - turn * DEGREES_PER_PIXEL;
    cells.fill(0);
    const r0 = Math.max(0, Math.floor((cy - R) / ch)), r1 = Math.min(rows - 1, Math.ceil((cy + R) / ch));
    for (let r = r0; r <= r1; r++) {
      const y = (cy - (r + 0.5) * ch) / R;
      if (y * y >= 1) continue;
      const half = Math.sqrt(1 - y * y) * R;
      const c0 = Math.max(0, Math.ceil((cx - half) / cw - 0.5)), c1 = Math.min(cols - 1, Math.floor((cx + half) / cw - 0.5));
      for (let c = c0; c <= c1; c++) {
        const x = ((c + 0.5) * cw - cx) / R;
        const z = Math.sqrt(Math.max(0, 1 - x * x - y * y));
        const lat = Math.asin(Math.max(-1, Math.min(1, y * cosT + z * sinT))) / RAD;
        const lon = Math.atan2(x, z * cosT - y * sinT) / RAD + facing;
        const mx = Math.floor((((lon + 180) % 360 + 360) % 360) * 2) % MAP_W;
        const my = Math.min(MAP_H - 1, Math.floor((90 - lat) * 2));
        const i = my * MAP_W + mx;
        kinds[r * cols + c] = land[i] ? (lat < -60 ? 2 : 1) : 0;
        const light = Math.max(0, x * LX + y * LY + z * LZ);
        if (land[i]) {
          cells[r * cols + c] = FIRST_LAND + Math.min(LAND_CHARS.length - 1, Math.floor(light * LAND_CHARS.length));
        } else {
          const rim = z < 0.22;
          if (rim || speckle[i] < 0.12 + light * 0.5) cells[r * cols + c] = light > 0.8 && speckle[i] < 0.2 ? 2 : 1;
        }
      }
    }

    // One line of text per colour for each row, with spaces where the other colours go.
    const lines = [];
    for (let r = r0; r <= r1; r++) {
      const text = ["", "", ""], used = [false, false, false];
      for (let c = 0; c < cols; c++) {
        const cell = cells[r * cols + c], kind = kinds[r * cols + c];
        for (let k = 0; k < 3; k++) text[k] += k === kind ? CHARS[cell] : " ";
        if (cell) used[kind] = true;
      }
      text.forEach((t, k) => used[k] && lines.push([t, k, (r + 0.5) * ch]));
    }
    ctx.fillStyle = "#000"; ctx.fillRect(0, 0, W, H);
    for (const [t, k, y] of lines) {
      ctx.fillStyle = COLOURS[k];
      ctx.fillText(t, 0, y);
    }
  }

  /* ---- Loop: runs only while something is moving ---- */
  let dirty = true, shown = null, lastTop = -1, before = 0, frame = 0;
  function tick(now) {
    frame = 0;
    const top = Math.max(0, scrollY);
    const dt = Math.min(50, now - before || 16); before = now;
    if (shown === null) shown = top;
    // The globe has a little weight: it eases to where the scroll put it.
    shown = calm.matches ? top : mix(shown, top, 1 - Math.exp(-dt / 110));
    if (Math.abs(shown - top) < 0.3) shown = top;
    if (dirty || top !== lastTop || shown !== top) draw(shown, top);
    dirty = false; lastTop = top;
    if (shown !== top) wake();
  }
  function wake() { if (!frame) frame = requestAnimationFrame(tick); }

  const refresh = () => { measure(); wake(); };
  addEventListener("scroll", wake, { passive: true });
  addEventListener("resize", refresh);
  const watcher = new ResizeObserver(refresh);
  watcher.observe(document.body);
  document.fonts?.ready.then(refresh);
  refresh();
}
