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
  /* Two selling windows. Whole units and CNY. Opening inventory is a sunk cost. */
  const Retail = (() => {
    const items = [
      { name: "Rice bowl", price: 26, cost: 15, visits: [32, 24], rate: 0.52 },
      { name: "Garden salad", price: 32, cost: 19, visits: [28, 20], rate: 0.44 },
      { name: "Onigiri pair", price: 9, cost: 4.5, visits: [21, 30], rate: 0.48 },
    ];
    const weather = { Rain: 0.75, Normal: 1, Busy: 1.25 };
    const defaults = { item: 0, scenario: "Normal", opening: 12, expiring: 6, disposal: 2 };
    const capacity = 54;
    function integer(x, max = 1000) {
      if (!Number.isInteger(x) || x < 0 || x > max) throw new RangeError("Invalid unit count");
    }
    function validate(s) {
      integer(s.item, items.length - 1);
      integer(s.opening, 24);
      integer(s.expiring, s.opening);
      if (
        !Object.hasOwn(weather, s.scenario) ||
        !Number.isFinite(s.disposal) ||
        s.disposal < 0 ||
        s.disposal > 10
      )
        throw new RangeError("Unknown scenario or disposal fee");
    }
    function binomial(n, p) {
      integer(n);
      if (!(p >= 0 && p <= 1)) throw new RangeError("Invalid conversion rate");
      const pmf = [1];
      for (let i = 1; i <= n; i++) {
        pmf.push(0);
        for (let k = i; k >= 0; k--) pmf[k] = pmf[k] * (1 - p) + (pmf[k - 1] || 0) * p;
      }
      return pmf;
    }
    function evaluate(s, q, early, late) {
      const { price, cost } = items[s.item];
      const first = Math.min(early, s.opening);
      const expired = Math.max(0, s.expiring - first);
      const available = s.opening - first - expired + q;
      const second = Math.min(available, late);
      const sold = first + second;
      const waste = expired + available - second;
      return {
        sold,
        waste,
        expired,
        missed: early + late - sold,
        value: sold * price - q * cost - waste * s.disposal,
      };
    }
    function close(s, q, early, late) {
      validate(s);
      integer(q, capacity);
      integer(early);
      integer(late);
      return evaluate(s, q, early, late);
    }
    function plan(s) {
      validate(s);
      const { visits, rate } = items[s.item];
      const p = weather[s.scenario] * rate;
      const [first, second] = visits.map((n) => binomial(n, p));
      const options = [];
      let best = 0;
      for (let q = 0; q <= capacity; q++) {
        const row = { q, sold: 0, waste: 0, missed: 0, value: 0, expired: 0 };
        for (let i = 0; i < first.length; i++) {
          for (let j = 0; j < second.length; j++) {
            const weight = first[i] * second[j];
            const r = evaluate(s, q, i, j);
            row.sold += weight * r.sold;
            row.waste += weight * r.waste;
            row.expired += weight * r.expired;
            row.missed += weight * r.missed;
            row.value += weight * r.value;
          }
        }
        options.push(row);
        if (row.value > options[best].value + 1e-9) best = q;
      }
      return { best, options, demand: visits.map((n) => n * p) };
    }
    return { items, defaults, capacity, weather, binomial, close, plan };
  })();
  if (typeof module !== "undefined") module.exports = Retail;
  let state = { ...Retail.defaults },
    result = null,
    locked = null;
  const money = (x) => (x < 0 ? "−" : "") + "¥" + Math.abs(x).toFixed(1);
  const controls = document.querySelectorAll(
    ".lab .experiment-box:first-of-type :is(input,button,select)",
  );
  function chart(q) {
    const options = result.options;
    const lo = Math.floor(Math.min(0, ...options.map((p) => p.value)) / 100) * 100;
    const hi = Math.ceil(Math.max(100, ...options.map((p) => p.value)) / 100) * 100;
    const x = (i) => 66 + (501 * i) / Retail.capacity;
    const y = (v) => 19 + ((hi - v) * 172) / (hi - lo);
    const label = (x, y, v, anchor = "middle") =>
      `<text x="${x}" y="${y}" fill="#505b78" text-anchor="${anchor}" font-size="17">${v}</text>`;
    let pic = "";
    for (const v of new Set([hi, 0, lo])) {
      pic +=
        label(53, y(v) + 5, v, "end") +
        `<path d="M66 ${y(v)}H570" stroke="#c4ccdc" stroke-dasharray="4 4"/>`;
    }
    for (const i of [0, 9, 18, 27, 36, 45, 54]) pic += label(x(i), 224, i);
    const points = options.map((p) => x(p.q) + "," + y(p.value)).join(" ");
    pic += `<polygon points="66,191 ${points} 567,191" fill="#dfe8ff" opacity=".6"/>
    <polyline points="${points}" stroke="#1645fa" fill="none" stroke-width="3"/>
    <circle cx="${x(result.best)}" cy="${y(options[result.best].value)}" r="9" stroke="#1645fa" stroke-width="3" fill="#ffffff"/>
    <path d="M${x(q)} 192V${y(options[q].value)}" stroke="#cf4b13" stroke-dasharray="4 4" stroke-width="2"/>
    <path d="M${x(q)} ${y(options[q].value) - 6}l6 6-6 6-6-6Z" fill="#cf4b13"/>`;
    $("curve").innerHTML = pic;
    $("curve").setAttribute(
      "aria-label",
      "Expected contribution peaks at " + result.best + " units. Current order " + q + " units.",
    );
  }
  function order() {
    const q = +$("order").value,
      r = result.options[q];
    chart(q);
    write("qty", q);
    write("best", "Use best order · " + result.best);
    write("value", money(r.value));
    write("waste", fmt(r.waste, 1));
    write("missed", fmt(r.missed, 1));
    const [a, b] = result.demand;
    const gap = Math.max(0, result.options[result.best].value - r.value);
    write(
      "opportunity",
      `Expected demand is ${fmt(a, 1)} units before delivery and ${fmt(b, 1)} after. ${q === result.best ? "Your order maximises expected contribution." : "The best order would add " + money(gap) + " in expected contribution."}`,
    );
  }
  function forecast() {
    state.item = +$("product").value;
    state.opening = +$("opening").value;
    $("expiring").max = String(state.opening);
    state.expiring = Math.min(state.opening, +$("expiring").value);
    $("expiring").value = state.expiring;
    state.disposal = +$("disposal").value;
    const item = Retail.items[state.item];
    write("pricing", "Sell " + money(item.price) + " · Buy " + money(item.cost));
    write("stock", state.opening);
    write("old", state.expiring);
    write("fee", money(state.disposal));
    result = Retail.plan(state);
    pressed("traffic", state.scenario);
    order();
  }
  function reconcile() {
    const a = +$("early").value,
      b = +$("late").value;
    const { s, q } = locked,
      r = Retail.close(s, q, a, b);
    write("a", a);
    write("b", b);
    write("actual", money(r.value));
    write("lost", r.waste);
    write("miss", r.missed);
    const total = s.opening + q,
      pct = total ? (100 * r.sold) / total : 0;
    $("balance").innerHTML = total
      ? `<i style="width:${pct}%"></i><i style="width:${100 - pct}%"></i>`
      : "";
    write("receipt", `${s.opening} opening + ${q} delivered = ${r.sold} sold + ${r.waste} wasted`);
    write(
      "reconcile",
      `${r.expired} expired at 18:00 and ${r.waste - r.expired} remained at close. ${Math.max(0, a - s.opening)} units of demand went unfilled before the delivery arrived.`,
    );
  }
  $("best").onclick = () => {
    $("order").value = String(result.best);
    order();
  };
  $("confirm").onclick = () => {
    locked = { s: { ...state }, q: +$("order").value };
    controls.forEach((c) => (c.disabled = true));
    $("early").value = Math.round(result.demand[0]);
    $("late").value = Math.round(result.demand[1]);
    $("review").hidden = false;
    reconcile();
    $("close-title").focus();
    $("review").scrollIntoView({ block: "center" });
  };
  $("again").onclick = () => {
    locked = null;
    controls.forEach((c) => (c.disabled = false));
    $("review").hidden = true;
    $("order").focus();
    $("curve").scrollIntoView({ block: "center" });
  };
  $("traffic").onclick = (e) => {
    if (e.target.matches("button")) {
      state.scenario = e.target.value;
      forecast();
    }
  };
  for (const id of ["product", "opening", "expiring", "disposal"]) $(id).oninput = forecast;
  $("order").oninput = order;
  $("early").oninput = $("late").oninput = reconcile;
  forecast();
})();
