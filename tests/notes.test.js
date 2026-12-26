const { test } = require("node:test"),
  assert = require("node:assert/strict");
const review = require("../projects/document-extraction/reconcile");
const trace = require("../projects/quadrotor/bytes");
test("one invoice, three pages in every completion order", () => {
  const [a, b, c] = review.batch(0);
  for (const v of [
    [a, b, c],
    [a, c, b],
    [b, c, a],
    [b, a, c],
    [c, a, b],
    [c, b, a],
  ]) {
    const result = review.reconcile(v, 3);
    assert.equal(result.amount, 12000);
    assert.deepEqual(
      result.ordered.map((p) => p.page),
      [1, 2, 3],
    );
  }
});
test("conflicts and incomplete data block automatic export", () => {
  for (const mode of [1, 2, 3, 4]) assert.equal(review.reconcile(review.batch(mode), 3).amount, null);
  const [a, b, c] = review.batch(0);
  for (const rows of [[a, b], [b, b, c], [a, b, c, a], [], [a, b, { ...c, amount: 1.5 }]]) {
    assert(review.reconcile(rows, 3).issues.length > 0);
  }
});
test("zero amount is present", () => {
  assert.equal(review.reconcile([{ ...review.batch(0)[0], page: 1, amount: 0 }], 1).amount, 0);
});
test("read size does not affect the pair of frames", () => {
  for (let i = 1; i <= 12; i++) {
    const t = trace(i);
    assert.deepEqual(
      t.flatMap((r) => r.frames),
      ["Z=12", "Z=13"],
    );
    assert.equal(t.at(-1).remaining, 0);
  }
  assert.throws(() => trace(0));
});
test("public finance figure and raw counts agree", () => {
  const { cells, paths } = require("../projects/financial-ml/series.json");
  assert.equal(cells.length, 96);
  for (const row of cells) {
    assert.equal(row.kept + row.restored - row.removed, row.matched_kept);
    assert(row.selected <= paths && row.kept <= row.selected);
  }
});
test("check each filing date against the reporting date", () => {
  const rows = require("../projects/index-ownership/series.json");
  assert.equal(new Set(rows.map((r) => r[0])).size, 144);
  for (const [, , start, end, lag] of rows)
    assert.equal((Date.parse(end) - Date.parse(start)) / 86400000, lag);
});
