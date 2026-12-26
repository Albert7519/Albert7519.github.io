(() => {
  "use strict";
  const DATA = {
    synthetic: {
      100: {
        "Logistic regression": 0.7996436890608013,
        "RBF SVM": 0.8317210758777249,
        "Extra trees": 0.8136008576161132,
        "Random forest": 0.8015366992083219,
      },
      101: {
        "Logistic regression": 0.7825160138011859,
        "RBF SVM": 0.8261973040858436,
        "Extra trees": 0.8032526507729445,
        "Random forest": 0.7958906053621327,
      },
      102: {
        "Logistic regression": 0.7654562237241992,
        "RBF SVM": 0.8262285235640597,
        "Extra trees": 0.8073246830657524,
        "Random forest": 0.8030880592629283,
      },
      103: {
        "Logistic regression": 0.7934972343627944,
        "RBF SVM": 0.827016362222861,
        "Extra trees": 0.8200096268630576,
        "Random forest": 0.7849989248172858,
      },
      104: {
        "Logistic regression": 0.7865413066535073,
        "RBF SVM": 0.8184074738204757,
        "Extra trees": 0.8136069930669748,
        "Random forest": 0.772069686022737,
      },
      105: {
        "Logistic regression": 0.7874045672243652,
        "RBF SVM": 0.8296124879429682,
        "Extra trees": 0.8135025651867718,
        "Random forest": 0.7895602361709458,
      },
      106: {
        "Logistic regression": 0.7986969178519803,
        "RBF SVM": 0.84309178970805,
        "Extra trees": 0.8486464752249598,
        "Random forest": 0.8159846306171481,
      },
      107: {
        "Logistic regression": 0.7979488399253074,
        "RBF SVM": 0.843293204379138,
        "Extra trees": 0.8194575172524211,
        "Random forest": 0.8010385556554649,
      },
      108: {
        "Logistic regression": 0.7944536504556606,
        "RBF SVM": 0.825496865673526,
        "Extra trees": 0.8154786972694996,
        "Random forest": 0.7783310361328128,
      },
      109: {
        "Logistic regression": 0.7777280599303441,
        "RBF SVM": 0.8295901351367757,
        "Extra trees": 0.8234029364715525,
        "Random forest": 0.7981551318032932,
      },
      110: {
        "Logistic regression": 0.7954077862884477,
        "RBF SVM": 0.8525201387316019,
        "Extra trees": 0.8455497047479886,
        "Random forest": 0.8192468116795784,
      },
      111: {
        "Logistic regression": 0.7898500427482545,
        "RBF SVM": 0.8246754013374266,
        "Extra trees": 0.8330588204743355,
        "Random forest": 0.8032327041318906,
      },
    },
    assessment: {
      n: 480,
      prevalence: 0.36041666666666666,
      pooled_ap: 0.7874046939585385,
      folds: [
        { fold: 1, model: "Extra trees", size: 96, ap: 0.8588939488252165 },
        { fold: 2, model: "RBF SVM", size: 96, ap: 0.7768194082681408 },
        { fold: 3, model: "Extra trees", size: 96, ap: 0.7959604256703019 },
        { fold: 4, model: "RBF SVM", size: 96, ap: 0.8737601265570263 },
        { fold: 5, model: "RBF SVM", size: 96, ap: 0.779913882786865 },
      ],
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
  let seed = "100";
  function update() {
    const rows = Object.entries(DATA.synthetic[seed]).sort((a, b) => b[1] - a[1]);
    write("context", "480 observations · synthetic");
    write("current", seed);
    $("ranking").innerHTML = rows
      .map(
        ([model, score], i) =>
          `<div class="line ${i === 0 ? "green" : i === 1 ? "yellow" : ""}"><span>${model}</span><div class="ruler"><i style="width:${((score - 0.7) / 0.16) * 100}%"></i></div><em>${fmt(score, 4)}</em></div>`,
      )
      .join("");
    write("axis", "Axis 0.70 – 0.86   /   Each interval = 0.04 AP");
    write("winning", fmt(rows[0][1], 4));
    write("lead", fmt(rows[0][1] - rows[1][1], 4));
    write("outer", fmt(DATA.assessment.pooled_ap, 3));
    write(
      "info",
      `${rows[0][0]} leads ${rows[1][0]} on split ${seed}. Compare the same families on another partition.`,
    );
    write(
      "caption",

      "The positive rate is " +
        fmt(100 * DATA.assessment.prevalence, 1) +
        "%. Change the seed to compare four models on a new three-fold partition.",
    );
  }
  $("seed").oninput = (e) => {
    seed = e.target.value;
    update();
  };
  const counts = {};
  for (const r of Object.values(DATA.synthetic)) {
    const name = Object.keys(r).sort((a, b) => r[b] - r[a])[0];
    counts[name] = (counts[name] || 0) + 1;
  }
  write(
    "counts",
    Object.entries(counts)
      .map(([name, n]) => name + " · " + n)
      .join("   /   "),
  );
  $("audit").innerHTML = DATA.assessment.folds
    .map(
      (f) => `<tr><td>${f.fold}</td><td>${f.model}</td><td>${f.size}</td><td>${fmt(f.ap, 4)}</td></tr>`,
    )
    .join("");
  update();
})();
