/* Post-extraction test doubles. No document parser or OCR endpoint is invoked.
   The fixture uses one input file and a total expressed in integer minor units. */
const Review = (() => {
  function batch(mode) {
    const page = (n, amount) => ({ page: n, number: "A-407", vendor: "North", currency: "CNY", amount });
    const rows = [page(3, 12000), page(1, null), page(2, 12000)];
    if (mode === 1) rows[0].amount = 9800;
    if (mode === 2) rows[2] = { page: 2, failed: true };
    if (mode === 3) {
      rows[0].currency = "USD";
      rows[0].amount = 16000;
    }
    if (mode === 4) rows[0].number = null;
    return rows;
  }
  function reconcile(rows, expected) {
    const ordered = [...rows].sort((a, b) => a.page - b.page);
    const issues = new Set(),
      totals = new Map(),
      seen = new Set();
    for (const row of ordered) {
      if (seen.has(row.page) || !Number.isInteger(row.page) || row.page < 1 || row.page > expected)
        issues.add("pagination");
      seen.add(row.page);
      if (row.failed) {
        issues.add("failed");
        continue;
      }
      if (!row.number || !row.vendor || !row.currency) {
        issues.add("identity");
        continue;
      }
      const key = JSON.stringify([row.vendor, row.number, row.currency]);
      if (!totals.has(key)) totals.set(key, new Set());
      if (row.amount !== null) {
        if (!Number.isSafeInteger(row.amount)) issues.add("amount");
        else totals.get(key).add(row.amount);
      }
    }
    if (seen.size !== expected) issues.add("pagination");
    if (totals.size !== 1) issues.add("identity");
    for (const amounts of totals.values()) if (amounts.size !== 1) issues.add("amount");
    return {
      ordered,
      issues: [...issues],
      amount: issues.size ? null : [...totals.values()][0].values().next().value,
    };
  }
  return { batch, reconcile };
})();
if (typeof module !== "undefined") module.exports = Review;
