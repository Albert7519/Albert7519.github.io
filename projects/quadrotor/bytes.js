/* A colourable trace of a fictional two-line instrument, with no serial port access. */
function trace(size) {
  if (!Number.isInteger(size) || size <= 0) throw new RangeError("Read size");
  const bytes = new TextEncoder().encode("Z=12\r\nZ=13\r\n");
  const trace = [];
  let pending = [];
  for (let start = 0; start < bytes.length; start += size) {
    const input = Array.from(bytes.slice(start, start + size)),
      frames = [];
    for (const b of input) {
      pending.push(b);
      if (pending.length >= 2 && pending.at(-2) === 13 && b === 10) {
        frames.push(String.fromCharCode(...pending.slice(0, -2)));
        pending = [];
      }
    }
    trace.push({ input, frames, remaining: pending.length });
  }
  return trace;
}
if (typeof module !== "undefined") module.exports = trace;
