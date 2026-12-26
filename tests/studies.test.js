const { test } = require("node:test");
const { readFileSync } = require("node:fs");
const { join } = require("node:path");
const assert = require("node:assert/strict");
const file = (path) => readFileSync(join(__dirname, "..", path), "utf8");
const series = (slug) => JSON.parse(file("projects/" + slug + "/series.json"));
const avg = (xs) => xs.reduce((a, b) => a + b, 0) / xs.length;
function median(xs) {
  const a = [...xs].sort((a, b) => a - b);
  return (a[Math.floor(a.length / 2)] + a[Math.floor((a.length - 1) / 2)]) / 2;
}
function csv(name) {
  const [head, ...body] = file("projects/humanoid/replay/" + name + ".csv")
    .trim()
    .split(/\r?\n/)
    .map((row) => row.split(","));
  return body.map((row) => Object.fromEntries(head.map((col, i) => [col, Number(row[i])])));
}
test("both language editions link to every published case and render a static result", () => {
  const projects = [...file("index.html").matchAll(/href="\/projects\/([a-z-]+)\/"/g)].map((x) => x[1]);
  assert.equal(new Set(projects).size, 12);
  for (const base of ["", "zh/"])
    for (const slug of projects) {
      const path = base + "projects/" + slug + "/";
      const page = file(path + "index.html");
      assert.ok(file(base + "index.html").includes('href="/' + path + '"'));
      assert.ok(page.includes('class="plate"') && page.includes('id="inspect"'));
      assert.ok(page.includes('data-case="' + slug + '"') && page.includes('src="/evidence.js"'));
      const source = page.match(/data-source="\/([^"]+)"/);
      if (source) assert.ok(JSON.parse(file(source[1])));
    }
});
test("the selection and screening losses use different denominators", () => {
  const { paths, cells } = series("financial-ml");
  const cell = (edge) => cells.find((r) => r.edge === edge && r.t === 192 && r.m === 16 && r.rho === 0);
  const r = cell(0.3);
  assert.deepEqual(
    [paths, paths - r.selected, r.selected - r.kept, r.kept, r.matched_kept],
    [2048, 36, 1018, 994, 1569],
  );
  assert.deepEqual([cell(0).psr_pass, cell(0).false_pass], [1150, 0]);
  for (const base of ["", "zh/"]) {
    const body = file(base + "projects/financial-ml/index.html");
    for (const n of [paths, r.selected, r.kept, r.selected - r.kept, r.matched_kept])
      assert.ok(body.includes(n.toLocaleString("en-US")));
  }
});
test("32 paired decisions include the same 24 ties as the article", () => {
  const rows = series("model-selection");
  assert.equal(new Set(rows.map((r) => r.seed)).size, 32);
  const delta = rows.map((r) => r.b - r.a);
  assert.deepEqual(
    [-1, 0, 1].map((x) => delta.filter((v) => Math.sign(v) === x).length),
    [2, 24, 6],
  );
  assert.equal(avg(delta).toFixed(5), "0.00526");
});
test("the best radius depends on the target region", () => {
  const d = series("sonovision");
  assert.equal(d.length, 9);
  assert.deepEqual(
    [0, 1, 2].map((i) => d.reduce((a, b) => (a.mean[i] < b.mean[i] ? a : b)).r),
    [4, 1, 6],
  );
});
test("minimax order minimizes the worst of three losses across every permitted quantity", () => {
  const products = series("retail");
  for (const { robust, loss } of products) {
    assert.equal(loss.length, 55);
    const worst = loss.map((r) => Math.max(...r));
    assert.equal(worst.indexOf(Math.min(...worst)), robust);
  }
  assert.equal(products[0].robust, 11);
  assert.equal(Math.max(...products[0].loss[11]).toFixed(2), "26.26");
});
test("the three offset choices each spend 144 samples", () => {
  const phases = require("../projects/tile-coverage/phases");
  const runs = ["repeat", "diagonal", "grid"].map((m) => phases(3, 3, m));
  assert.deepEqual(
    runs.map((r) => r.unique),
    [16, 48, 144],
  );
  for (const { counts } of runs)
    assert.equal(
      counts.reduce((a, b) => a + b),
      144,
    );
});
test("the height and duration plots match 440 saved episodes", () => {
  const floor = csv("episodes"),
    standing = csv("balance"),
    d = series("humanoid");
  assert.equal(floor.length, 220);
  assert.equal(standing.length, 220);
  assert.equal(d.length, 11);
  for (const [i, r] of d.entries()) {
    assert.equal(r.steps, i * 13 * 2048);
    const a = floor.filter((t) => t.steps === r.steps),
      b = standing.filter((t) => t.steps === r.steps);
    for (const rows of [a, b])
      assert.deepEqual(
        rows.map((t) => t.reset_seed),
        Array.from({ length: 20 }, (_, k) => k),
      );
    assert.equal(r.peak, Math.max(...a.map((t) => t.peak_z)));
    assert.ok(a.every((t) => t.longest_080 === 0));
    assert.deepEqual(
      r.durations,
      b.map((t) => t.duration),
    );
  }
  const final = d.at(-1).durations;
  assert.equal(median(final), 65);
  const delta = final.map((x, i) => x - d[1].durations[i]);
  assert.deepEqual(
    [median(delta), ...[-1, 0, 1].map((x) => delta.filter((v) => Math.sign(v) === x).length)],
    [2, 6, 1, 13],
  );
  assert.equal(Math.max(...floor.map((t) => t.peak_z)).toFixed(3), "0.151");
});
test("per-year lag medians, after counting one row per filing", () => {
  const d = series("index-ownership");
  assert.deepEqual(
    [2022, 2023, 2024, 2025].map((y) =>
      median(d.filter((r) => r[2].startsWith(String(y))).map((r) => r[4])),
    ),
    [57, 57, 58, 57],
  );
});
test("removing each best day reverses the A versus B ordering", () => {
  const [a, b, c] = series("temporal-validation");
  assert.ok(c.total > b.total && b.total > a.total && a.minus_peak > b.minus_peak);
  assert.deepEqual(
    [a, b, c].map((r) => r.positive),
    [29, 25, 28],
  );
});
