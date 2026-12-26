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
  /* A camera samples an infinite plane with a repeating square motif. */
  const Coverage = (() => {
    function gcd(a, b) {
      while (b) [a, b] = [b, a % b];
      return a;
    }
    function sample({ period = 12, rows = 12, cols = 12, step = 3, offset = 0 } = {}) {
      for (const x of [period, rows, cols, step]) {
        if (!Number.isInteger(x) || x < 1 || x > 256)
          throw new RangeError("Choose an integer from 1 to 256");
      }
      if (!Number.isSafeInteger(offset) || Math.abs(offset) > 10000)
        throw new RangeError("Invalid origin");
      const wrap = (x) => ((x % period) + period) % period;
      const counts = new Uint32Array(period * period),
        visits = [];
      for (let j = 0; j < rows; j++)
        for (let i = 0; i < cols; i++) {
          const x = wrap(offset + i * step),
            y = wrap(offset + j * step);
          const index = y * period + x;
          visits.push({ x: i, y: j, index, first: counts[index] === 0 });
          counts[index]++;
        }
      const cycle = period / gcd(period, step);
      const unique = Math.min(rows, cycle) * Math.min(cols, cycle);
      return { cycle, unique, counts, visits };
    }
    return { sample };
  })();
  if (typeof module !== "undefined") module.exports = Coverage;
  function render() {
    const rows = +$("shape").value,
      cols = 144 / rows,
      step = +$("step").value,
      offset = +$("origin").value;
    const r = Coverage.sample({ rows, cols, step, offset });
    const block = (x, y, p, color) =>
      `<rect x="${x}" y="${y}" width="${p - 1.7}" height="${p - 1.7}" rx="1" fill="${color}"/>`;
    const mint = "#1645fa",
      amber = "#f27642",
      empty = "#e1e5ed";
    let html =
      '<g fill="#35415f" font-size="18"><text x="26" y="25">Sample order</text><text x="370" y="25">Observed positions</text></g>';
    const pitch = Math.min(18, 284 / cols);
    for (const t of r.visits)
      html += block(
        144 + (t.x - cols / 2) * pitch,
        160 + (t.y - rows / 2) * pitch,
        pitch,
        t.first ? mint : amber,
      );
    r.counts.forEach((n, i) => {
      html += block(370 + (i % 12) * 18, 52 + Math.floor(i / 12) * 18, 18, n ? mint : empty);
    });
    $("pattern").innerHTML = html;
    $("pattern").setAttribute("aria-label", r.unique + " distinct cells reached by 144 samples");
    write("unique", r.unique);
    write("duplicates", 144 - r.unique);
    write("share", fmt(r.unique / 1.44, 1) + "%");
    write("stride", step);
    write("shift", offset);
    write(
      "conclusion",
      `Each axis repeats after ${r.cycle} step${r.cycle === 1 ? "" : "s"}. This grid covers ${Math.min(rows, r.cycle)} distinct rows and ${Math.min(cols, r.cycle)} distinct columns.`,
    );
  }
  for (const k of ["step", "origin", "shape"]) $(k).oninput = render;
  $("reset").onclick = () => {
    $("step").value = 3;
    $("origin").value = 0;
    $("shape").value = 12;
    render();
  };
  render();
})();
