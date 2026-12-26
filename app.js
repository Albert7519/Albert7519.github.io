"use strict";
(() => {
  const cards = [...document.querySelectorAll("[data-category]")];
  if (!cards.length) return;
  const groups = [...document.querySelectorAll("button[data-show]")];
  const current = new URL(location.href);
  const project = current.searchParams.get("project");
  if (project && /^[a-z0-9-]+$/.test(project)) {
    const link = [...document.links].find((a) => a.pathname.endsWith("/projects/" + project + "/"));
    if (link) {
      location.replace(link.href);
      return;
    }
  }
  function filter(key) {
    const group = groups.find((button) => button.dataset.show === key) || groups[0];
    if (!group) return;
    groups.forEach((b) => b.setAttribute("aria-pressed", String(group === b)));
    let remaining = 0;
    cards.forEach((card) => {
      card.hidden = group.dataset.show !== "all" && card.dataset.category !== group.dataset.show;
      if (!card.hidden) remaining++;
    });
    document.querySelector("#count").textContent = String(remaining).padStart(2, "0");
  }
  groups.forEach((b) =>
    b.addEventListener("click", () => {
      filter(b.dataset.show);
      const u = new URL(location.href);
      if (b.dataset.show === "all") u.searchParams.delete("show");
      else u.searchParams.set("show", b.dataset.show);
      history.replaceState(null, "", u);
    }),
  );
  filter(current.searchParams.get("show"));
})();
