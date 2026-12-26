/* A projected sample grid. Each mode shares the same camera and point budget. */
function drawField(ctx, mode, turn = 0, tilt = 0) {
  const { cos, sin, exp, hypot, min, max, abs, sqrt, PI } = Math;
  const angle = -0.39 + turn;
  const c = cos(angle),
    s = sin(angle);
  const dots = [];
  const seed = (i, j) => {
    let h = Math.imul(i, 374761393) + Math.imul(j, 668265263);
    h = Math.imul(h ^ (h >>> 13), 1274126177);
    return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
  };
  function ridge(x, z) {
    const bell = (dx, dz, a, b) => exp(-((dx / a) ** 2 + (dz / b) ** 2));
    const bend = 0.063 * sin(6 * x + z * 3) + 0.025 * sin(13 * x + z * 7);
    let h =
      0.93 * bell(x - 0.18, z + 0.14 + bend, 0.33, 0.38) +
      0.65 * bell(x + 0.49, z + 0.18 - bend, 0.27, 0.4) +
      0.41 * bell(x - 0.63, z - 0.07 - bend, 0.24, 0.41) +
      0.47 * bell(x + 0.07, z - 0.46 + bend, 0.45, 0.22) +
      0.16 * bell(x + 0.69, z - 0.49, 0.2, 0.27);
    const v =
      sin(12 * x - 4 * z + sin(10 * z)) * 0.04 +
      sin(24 * z + 17 * x) * 0.017 +
      cos(29 * x - 21 * z) * 0.014;
    return h * (1 + v) + v * 0.58;
  }
  for (let j = 0; j <= 134; j++) {
    const v = j / 67 - 1;
    for (let i = 0; i <= 194; i++) {
      const u = i / 97 - 1;
      let x = u,
        z = v * 0.81,
        h,
        edge;
      if (mode === 0 || mode === 2) {
        edge = min(1, (1 - abs(u)) * 5, (1 - abs(v)) * 4);
        const d = hypot(u + 0.05, z);
        h =
          mode === 0
            ? ridge(x, z)
            : 0.19 +
              0.37 * cos(12 * d) * exp(-1.55 * d * d) +
              0.18 * sin(5 * z - 2 * x) * cos(4 * x + z);
        if (mode === 2) h = h * 1.22;
      } else {
        const a = u * PI,
          b = v * PI;
        const r = 0.56 + 0.205 * cos(3 * a) + 0.157 * cos(b);
        x = r * cos(2 * a);
        z = r * sin(2 * a);
        h = 0.34 + 0.22 * sin(3 * a) + 0.159 * sin(b);
        edge = 1;
      }
      const w = x * c - z * s,
        depth = x * s + z * c;
      const scattered = seed(i + 245, j);
      const dist = mode === 1 ? 0 : (seed(i, j) > 0.965 ? 12 : 1) * (1.4 - edge + 0.25 * h);
      const dx = (scattered - 0.5) * dist * 2,
        dy = (seed(j, i) - 0.5) * dist * 2;
      const X = 380 + w * (mode === 1 ? 355 : 300) + dx;
      const Y =
        (mode === 1 ? 309 : 282) +
        depth * (mode === 1 ? 135 : 115) * (1 + tilt) -
        h * (mode === 1 ? 268 : 218) +
        dy;
      const alpha =
        mode === 1
          ? 0.5 + 0.26 * cos(v * PI) + 0.16 * depth
          : edge * (0.54 + min(0.44, h * 0.71) + 0.09 * depth);
      const r =
        (mode === 1 ? 1.37 : 1.16 + min(0.4, h * 0.7)) * (0.79 + 0.29 * scattered + 0.09 * depth);
      dots.push([X, Y, r, min(1, max(0, alpha)), depth]);
    }
  }
  ctx.clearRect(0, 0, 760, 450);
  ctx.fillStyle = "#123dff";
  for (let layer = 0; layer < 8; layer++) {
    ctx.beginPath();
    for (const [x, y, r, a] of dots) {
      if (Math.floor(a * 7.999) !== layer) continue;
      ctx.moveTo(x + r, y);
      ctx.arc(x, y, r, 0, 2 * PI);
    }
    ctx.globalAlpha = (layer + 0.52) / 8;
    ctx.fill();
  }
  ctx.globalAlpha = 1;
}
if (typeof module !== "undefined") module.exports = drawField;
else {
  const canvas = document.getElementById("field");
  const motion = matchMedia("(prefers-reduced-motion: reduce)");
  const ctx = canvas.getContext("2d");
  const zh = document.documentElement.lang === "zh-CN";
  const names = zh ? ["山形", "环面结", "干涉波"] : ["Terrain", "Torus knot", "Interference"];
  let mode = 0,
    turn = 0,
    tilt = 0,
    frame = 0;
  function paint() {
    frame = 0;
    const width = Math.min(1900, Math.ceil(canvas.clientWidth * Math.max(devicePixelRatio, 1.65)));
    if (width < 2) return;
    if (canvas.width !== width) {
      canvas.width = width;
      canvas.height = Math.round((width * 450) / 760);
    }
    ctx.setTransform(width / 760, 0, 0, width / 760, 0, 0);
    drawField(ctx, mode, turn, tilt);
  }
  function request() {
    if (!frame) frame = requestAnimationFrame(paint);
  }
  function show(n) {
    mode = (n + names.length) % names.length;
    turn = tilt = 0;
    document.getElementById("figure-name").textContent =
      (zh ? "图 0" : "Fig. 0") + (mode + 1) + "  /  " + names[mode];
    canvas.setAttribute("aria-label", names[mode] + (zh ? "点阵" : " rendered as a field of blue dots"));
    request();
  }
  document.getElementById("prev").onclick = () => show(mode - 1);
  document.getElementById("next").onclick = () => show(mode + 1);
  canvas.onpointermove = (e) => {
    if (motion.matches || e.pointerType !== "mouse") return;
    const r = canvas.getBoundingClientRect(),
      x = (e.clientX - r.left) / r.width,
      y = (e.clientY - r.top) / r.height;
    const weight = Math.min(1, x * 6, (1 - x) * 6, y * 6, (1 - y) * 6);
    turn = (x - 0.5) * weight * 0.62;
    tilt = (y - 0.5) * weight * 0.5;
    request();
  };
  canvas.onpointerleave = () => {
    turn = tilt = 0;
    request();
  };
  new ResizeObserver(request).observe(canvas);
  paint();
}
