/* Fixed budget. A pass starts at an integer offset and samples a square grid.
 * Equal displacements on both axes differ from all independent phase pairs.
 */
function phases(step, side, mode) {
  if (
    !Number.isInteger(step) ||
    step < 1 ||
    step > 12 ||
    ![1, 2, 3, 4, 6, 12].includes(side) ||
    !["repeat", "diagonal", "grid"].includes(mode)
  )
    throw new RangeError("Invalid phase schedule");
  const counts = new Array(144).fill(0),
    history = [];
  for (let pass = 0; pass < side * side; pass++) {
    const [x, y] =
      mode === "repeat"
        ? [0, 0]
        : mode === "diagonal"
          ? [pass, pass]
          : [pass % side, Math.floor(pass / side)];
    for (let j = 0; j < 12 / side; j++)
      for (let i = 0; i < 12 / side; i++) {
        const col = (x + step * i) % 12,
          row = (y + step * j) % 12;
        counts[12 * row + col]++;
      }
    history.push({
      x: x % 12,
      y: y % 12,
      unique: counts.filter(Boolean).length,
    });
  }
  return { counts, history, unique: history.at(-1).unique };
}
if (typeof module !== "undefined") module.exports = phases;
