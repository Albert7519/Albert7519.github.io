(() => {
  "use strict";
  const DATA = {};
  const $ = (id) => document.getElementById(id);
  const write = (id, value) => {
    $(id).textContent = value;
  };
  const fmt = (x, n = 2) => x.toFixed(n).replace("-", "−");
  const pressed = (group, key) => {
    for (const b of $(group).querySelectorAll("button"))
      b.setAttribute("aria-pressed", String(b.value === String(key)));
  };
  /* A deterministic teaching target with three circular inclusions and depth markers.
   * Its geometry and noise are illustrative. No image or patient input is accepted.
   */
  const Phantom = (() => {
    function check(image, w, h) {
      if (
        !(image instanceof Uint8ClampedArray) ||
        image.length !== w * h ||
        !Number.isInteger(w) ||
        !Number.isInteger(h) ||
        w < 3 ||
        h < 3
      )
        throw new RangeError("Unexpected buffer dimensions");
    }
    function make(w = 720, h = 432, seed = 148, reference = false) {
      const out = new Uint8ClampedArray(w * h);
      check(out, w, h);
      let state = seed >>> 0;
      const noise = () => {
        state = (Math.imul(state, 1664525) + 1013904223) >>> 0;
        return state / 4294967296;
      };
      const targets = [
        [-0.196, 0.54, 0.102, 0.28],
        [0.147, 0.43, 0.065, 1.37],
        [0.06, 0.75, 0.116, 0.58],
      ];
      for (let j = 0; j < h; j++)
        for (let i = 0; i < w; i++) {
          const x = (i - w / 2) / h,
            y = j / h + 0.135;
          const r = Math.hypot(x, y);
          if (Math.abs(Math.atan2(x, y)) > 0.79 || r > 1.078 || r < 0.197) continue;
          const ripple = r + 0.013 * Math.sin(18 * x + 8 * y) + 0.016 * Math.cos(9 * x);
          const peak = (z) => Math.exp(-z * z);
          let base =
            84 +
            16 * Math.sin(ripple * 49) +
            7 * Math.cos(125 * ripple) +
            61 * peak((ripple - 0.33) * 95) +
            55 * peak((ripple - 0.94) * 110);
          for (const [cx, cy, radius, gain] of targets) {
            const d = Math.hypot(x - cx, y - cy);
            if (d < radius) base *= gain;
            base += 62 * peak((d - radius) * 210);
          }
          out[j * w + i] = Math.max(
            1,
            reference
              ? base * (0.16 + (0.84 * Math.sqrt(Math.PI)) / 2) + 4.5
              : base * (0.16 + 0.84 * Math.sqrt(-Math.log(Math.max(noise(), 1e-8)))) + 9 * noise(),
          );
        }
      return out;
    }

    // Prefix sums keep the normalised in-fan box mean O(width × height).
    function smooth(src, w, h, radius) {
      check(src, w, h);
      if (!Number.isInteger(radius) || radius < 0 || radius > 16)
        throw new RangeError("Radius must be 0–16");
      if (!radius) return src.slice();
      const stride = w + 1;
      const sums = new Float64Array(stride * (h + 1)),
        counts = new Uint32Array(sums.length);
      for (let y = 0; y < h; y++) {
        let sum = 0,
          count = 0;
        for (let x = 0; x < w; x++) {
          const k = (y + 1) * stride + x + 1,
            v = src[y * w + x];
          sum += v;
          if (v) count++;
          sums[k] = sum + sums[k - stride];
          counts[k] = count + counts[k - stride];
        }
      }
      const out = new Uint8ClampedArray(src.length);
      for (let y = 0; y < h; y++)
        for (let x = 0; x < w; x++) {
          const k = y * w + x;
          if (!src[k]) continue;
          const x0 = Math.max(0, x - radius),
            x1 = Math.min(w, x + radius + 1);
          const y0 = Math.max(0, y - radius) * stride,
            y1 = Math.min(h, y + radius + 1) * stride;
          const area = (a) => a[y1 + x1] + a[y0 + x0] - a[y0 + x1] - a[y1 + x0];
          out[k] = area(sums) / area(counts);
        }
      return out;
    }
    function difference(a, b) {
      if (a.length !== b.length) throw new RangeError("Image sizes differ");
      let n = 0,
        sum = 0,
        changed = 0;
      for (let i = 0; i < a.length; i++)
        if (a[i]) {
          n++;
          sum += Math.abs(a[i] - b[i]);
          if (a[i] !== b[i]) changed++;
        }
      return { pixels: n, changed, mean: n ? sum / n : 0 };
    }
    return { make, smooth, difference };
  })();
  if (typeof module !== "undefined") module.exports = Phantom;
  const w = 720,
    h = 432;
  const src = Phantom.make(w, h);
  const canvas = $("scan"),
    ctx = canvas.getContext("2d");
  const rects = {
    all: [0, 0, w, h],
    left: [95, 67, w / 2, h / 2],
    right: [245, 20, w / 2, h / 2],
    lower: [210, 158, w / 2, h / 2],
  };
  let exportEpoch = 0,
    previewUrl = null;
  let layout = "wipe",
    result;
  function bitmap(pixels) {
    const frame = document.createElement("canvas");
    frame.width = w;
    frame.height = h;
    const c = frame.getContext("2d"),
      image = c.createImageData(w, h);
    pixels.forEach((v, i) => {
      image.data[i * 4] = image.data[i * 4 + 1] = image.data[i * 4 + 2] = v;
      image.data[i * 4 + 3] = 255;
    });
    c.putImageData(image, 0, 0);
    return frame;
  }
  const original = bitmap(src);
  function refresh() {
    const r = +$("radius").value;
    const target = Phantom.smooth(src, w, h, r),
      d = Phantom.difference(src, target);
    result = bitmap(target);
    write("rad", r + " px");
    write("windowSize", `${r * 2 + 1} × ${r * 2 + 1}`);
    write("changed", fmt((100 * d.changed) / d.pixels, 1) + "%");
    write("diff", fmt(d.mean));
    draw();
  }
  function draw() {
    exportEpoch++;
    if (previewUrl) {
      URL.revokeObjectURL(previewUrl);
      previewUrl = null;
      $("download").removeAttribute("href");
      $("png").removeAttribute("src");
    }
    $("output-preview").hidden = true;
    const roi = rects[$("zoom").value],
      ratio = +$("split").value / 100;
    canvas.dataset.layout = layout;
    pressed("mode", layout);
    $("slide").hidden = layout === "pair";
    write("percent", $("split").value + "%");
    ctx.fillStyle = "#030504";
    ctx.fillRect(0, 0, 1440, 864);
    ctx.imageSmoothingEnabled = false;
    if (layout === "wipe") {
      ctx.drawImage(original, ...roi, 0, 0, 1440, 864);
      ctx.save();
      ctx.beginPath();
      ctx.rect(1440 * ratio, 0, 1440, 864);
      ctx.clip();
      ctx.drawImage(result, ...roi, 0, 0, 1440, 864);
      ctx.restore();
      ctx.fillStyle = "#ffffff";
      ctx.fillRect(1440 * ratio - 2, 0, 4, 864);
      ctx.fillRect(1440 * ratio - 7, 402, 14, 60);
      write("touch", "Drag across the image or use the divider control.");
    } else {
      ctx.drawImage(original, ...roi, 0, 216, 720, 432);
      ctx.drawImage(result, ...roi, 720, 216, 720, 432);
      ctx.fillStyle = "#52605a";
      ctx.fillRect(719, 0, 2, 864);
      write("touch", "Both panels use the same field of view and scale.");
    }
  }
  function point(e) {
    if (layout !== "wipe") return;
    const box = canvas.getBoundingClientRect();
    $("split").value = Math.round(((e.clientX - box.left) * 100) / box.width);
    draw();
  }
  canvas.onpointerdown = (e) => {
    if (layout === "wipe") {
      canvas.setPointerCapture(e.pointerId);
      point(e);
    }
  };
  canvas.onpointermove = (e) => {
    if (canvas.hasPointerCapture(e.pointerId)) point(e);
  };
  $("mode").onclick = (e) => {
    if (e.target.matches("button")) {
      layout = e.target.value;
      draw();
    }
  };
  $("radius").oninput = refresh;
  $("zoom").onchange = $("split").oninput = draw;
  $("reset").onclick = () => {
    layout = "wipe";
    $("radius").value = 2;
    $("zoom").value = "all";
    $("split").value = 48;
    refresh();
  };
  $("save").onclick = () => {
    const output = document.createElement("canvas");
    const roi = rects[$("zoom").value];
    output.width = 1520;
    output.height = 628;
    const c = output.getContext("2d");
    c.imageSmoothingEnabled = false;
    c.fillStyle = "#0b1225";
    c.fillRect(0, 0, 1520, 628);
    c.font = "bold 28px sans-serif";
    c.fillStyle = "#a9c4ff";
    c.fillText("SonoVision   /   Synthetic phantom   ·   Teaching demonstration only", 32, 48);
    c.font = "22px monospace";
    c.fillStyle = "white";
    c.fillText("Original", 32, 98);
    c.fillText("Box mean   /   radius " + $("radius").value + " px", 768, 98);
    c.drawImage(original, ...roi, 32, 116, 720, 432);
    c.drawImage(result, ...roi, 768, 116, 720, 432);
    c.fillText(
      "Seed 148   /   Crop [x, y, w, h] = [" + roi.join(", ") + "]   /   Simulated data",
      32,
      595,
    );
    const a = $("download");
    const requested = ++exportEpoch;
    output.toBlob((image) => {
      if (requested !== exportEpoch) return;
      if (previewUrl) URL.revokeObjectURL(previewUrl);
      previewUrl = image ? URL.createObjectURL(image) : null;
      a.href = previewUrl || output.toDataURL("image/png");
      a.download = "sonovision-synthetic-" + $("zoom").value + "-r" + $("radius").value + ".png";
      $("png").src = a.href;
      $("output-preview").hidden = false;
      $("output-preview").scrollIntoView({ block: "center" });
      a.focus({ preventScroll: true });
    }, "image/png");
  };
  refresh();
})();
