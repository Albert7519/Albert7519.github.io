(() => {
  "use strict";
  const DATA = {
    pools: [
      {
        candidates: 1,
        mean_training_sharpe: -0.00609,
        mean_test_sharpe: 0.01073,
        training_mc_se: 0.02168,
        test_mc_se: 0.02209,
      },
      {
        candidates: 4,
        mean_training_sharpe: 1.04655,
        mean_test_sharpe: -0.01562,
        training_mc_se: 0.01552,
        test_mc_se: 0.02184,
      },
      {
        candidates: 16,
        mean_training_sharpe: 1.77854,
        mean_test_sharpe: -0.00531,
        training_mc_se: 0.01194,
        test_mc_se: 0.02204,
      },
      {
        candidates: 64,
        mean_training_sharpe: 2.3558,
        mean_test_sharpe: -0.02535,
        training_mc_se: 0.01004,
        test_mc_se: 0.02223,
      },
    ],
    scenarios: {
      iid_null: { n: 128, psr: 76, dsr: 0, pbo: 0.4897, forward: 57 },
      one_edge: { n: 128, psr: 128, dsr: 59, pbo: 0.0732, forward: 2 },
      correlated_null: { n: 128, psr: 38, dsr: 3, pbo: 0.4963, forward: 58 },
      skewed_null: { n: 128, psr: 68, dsr: 0, pbo: 0.5092, forward: 56 },
    },
  };
  const $ = (id) => document.getElementById(id);
  const write = (id, value) => {
    $(id).textContent = value;
  };
  const fmt = (x, n = 2) => x.toFixed(n).replace("-", "−");
  const pressed = (group, key) => {
    for (const b of $(group).querySelectorAll("button"))
      b.setAttribute("aria-pressed", String(b.value === String(key)));
  };
  const mint = "#1645fa",
    gold = "#c1480e";
  const x = (i) => 85 + i * 155,
    y = (v) => 219 - 79 * v;
  const text = (x, y, value, c = "#4b5876", size = 18) =>
    `<text x="${x}" y="${y}" font-size="${size}" fill="${c}" text-anchor="middle">${value}</text>`;
  const poly = (key, color) =>
    `<polyline fill="none" stroke="${color}" stroke-width="3" points="${DATA.pools.map((p, i) => x(i) + "," + y(p[key])).join(" ")}"/>`;
  function pool(size) {
    const active = DATA.pools.findIndex((p) => p.candidates === size);
    const item = DATA.pools[active];
    pressed("pools", size);
    let svg = `<rect x="${x(active) - 45}" y="7" width="90" height="233" rx="5" fill="#e9efff"/>`;
    for (const v of [0, 1, 2])
      svg +=
        `<path d="M48 ${y(v)}H597" stroke="#c2c9da" stroke-dasharray="4 5"/>` + text(22, y(v) + 6, v);
    svg += poly("mean_training_sharpe", mint) + poly("mean_test_sharpe", gold);
    DATA.pools.forEach((p, i) => {
      const cx = x(i),
        a = y(p.mean_training_sharpe),
        b = y(p.mean_test_sharpe);
      for (const [cy, se, col] of [
        [a, p.training_mc_se, mint],
        [b, p.test_mc_se, gold],
      ]) {
        const h = se * 1.96 * 79;
        svg += `<path d="M${cx} ${cy - h}v${2 * h}m-8 0h16m0 ${-2 * h}h-16" fill="none" stroke="${col}" stroke-width="1.5"/>`;
      }
      svg += `<circle cx="${cx}" cy="${a}" r="4" fill="${mint}"/><path d="M${cx} ${b - 5}l5 5-5 5-5-5Z" fill="${gold}"/>`;
      svg +=
        text(cx, a - 13, fmt(p.mean_training_sharpe), mint) +
        text(cx, 264, p.candidates, i === active ? mint : undefined);
    });
    $("chart").innerHTML = svg;
    const a = item.mean_training_sharpe,
      b = item.mean_test_sharpe,
      delta = 1.96 * item.test_mc_se;
    write("train", fmt(a));
    write("test", fmt(b));
    write("gap", fmt(a - b, 3));
    write(
      "estimate",
      `候选策略有 ${size} 个时，测试均值的 95% 区间为 ${fmt(b - delta, 3)} 至 ${fmt(b + delta, 3)}，包含零。`,
    );
  }
  function scenario() {
    const key = $("scenario").value;
    const p = DATA.scenarios[key];
    $("passes").innerHTML = ["psr", "dsr"]
      .map(
        (k) =>
          `<div class="barline"><span>${k.toUpperCase()}</span><span class="track"><i style="width:${(100 * p[k]) / p.n}%"></i></span><span>${p[k]} / ${p.n}</span></div>`,
      )
      .join("");
    write("verdict", `在 ${p.n} 条路径中，有 ${p.forward} 条路径的冠军在下一组样本中排在后半段。`);
    write(
      "setup",
      {
        iid_null: "16 组收益均为相互独立的高斯噪声。",
        one_edge: "第一个策略的总体夏普比率为每期 0.30。",
        correlated_null: "所有策略受到共同冲击，两两相关系数为 0.6。",
        skewed_null: "收益由中心化、负偏的卡方噪声生成。",
      }[key],
    );
  }
  $("pools").onclick = (e) => {
    if (e.target.matches("button")) pool(+e.target.value);
  };
  $("scenario").onchange = scenario;
  pool(64);
  scenario();
})();
