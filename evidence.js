/* Independent views of the published aggregates. All numbers come from the study files,
   except for the clearly labelled synthetic examples computed in the browser. */
"use strict";
(() => {
  const host = document.querySelector(".exhibit");
  if (!host) return;
  const { case: slug, source } = host.dataset;
  const zh = document.documentElement.lang === "zh-CN";
  const t = (a, b) => (zh ? b : a);
  const $ = (id) => document.getElementById(id);
  const chart = $("chart-body"),
    caption = $("chart-caption"),
    inputs = $("conditions");
  const f = (n, d = 2) => Number(n).toFixed(d).replace("-", "−");
  const pct = (x, d = 1) => f(100 * x, d) + "%";
  const count = (n) => n.toLocaleString("en-US");
  const options = (id, label, values, initial) => {
    const box = document.createElement("label");
    box.append(label);
    const sel = document.createElement("select");
    sel.id = "view-" + id;
    for (const row of values) {
      const [key, value] = Array.isArray(row) ? row : [row, row];
      sel.add(new Option(value, key, false, key === initial));
    }
    box.append(sel);
    inputs.append(box);
    return () => +sel.value;
  };
  const legend = (labels) =>
    '<div class="key">' +
    labels.map(([label, cls]) => `<span><i class="${cls}"></i>${label}</span>`).join("") +
    "</div>";
  const table = (head, rows) =>
    '<div class="grid-scroll" tabindex="0"><table><thead><tr>' +
    head.map((x) => '<th scope="col">' + x + "</th>").join("") +
    "</tr></thead><tbody>" +
    rows
      .map(
        (r) =>
          "<tr>" +
          r.map((x, i) => (i === 0 ? '<th scope="row">' + x + "</th>" : "<td>" + x + "</td>")).join("") +
          "</tr>",
      )
      .join("") +
    "</tbody></table></div>";
  const keynum = (n, label) => `<div><strong>${n}</strong>${label}</div>`;
  const bar = (n, cls) => `<i class="${cls}" style="width:${100 * n}%"></i>`;
  const plot = {
    "document-extraction": () => {
      const issue = options(
        "file",
        t("Page set", "票据样本"),
        [
          [0, t("Consistent totals", "总额一致")],
          [1, t("Two totals", "金额冲突")],
          [2, t("Page 2 failed", "第 2 页失败")],
          [3, t("Currency changed", "币种变化")],
          [4, t("Missing number", "缺少票号")],
        ],
        1,
      );
      return () => {
        const rows = Review.batch(issue()),
          result = Review.reconcile(rows, 3);
        const fmt = (x) => (x == null ? "—" : f(x / 100));
        const reasons = [
          t("One total agreed", "金额一致"),
          t("Conflicting totals", "金额冲突"),
          t("Incomplete document", "文档不完整"),
          t("Mixed currencies", "币种不一致"),
          t("Missing identifier", "缺少票号"),
        ];
        chart.innerHTML =
          table(
            [
              t("Page", "页码"),
              t("Order", "完成次序"),
              t("Invoice", "票号"),
              t("Currency", "币种"),
              t("Total", "总额"),
            ],
            result.ordered.map((r) => [
              r.page,
              rows.indexOf(r) + 1,
              r.failed ? t("Failed", "失败") : r.number || "—",
              r.currency || "—",
              fmt(r.amount),
            ]),
          ) +
          '<div class="verdict"><span>' +
          reasons[issue()] +
          '</span><strong class="' +
          (result.issues.length ? "negative" : "positive") +
          '">' +
          (result.issues.length
            ? t("Hold for review", "暂缓导出，等待复核")
            : "CNY " + fmt(result.amount)) +
          "</strong></div>";
        caption.textContent = t(
          "Fictional pages in completion order 3 → 1 → 2. This check runs after extraction. A blank total on page 1 is allowed.",
          "虚构票据按第 3、1、2 页的顺序返回。这里模拟提取后的检查，允许第 1 页的总额为空。",
        );
      };
    },
    quadrotor: () => {
      const size = options(
        "read",
        t("Maximum bytes per read", "单次最多读取字节数"),
        Array.from({ length: 12 }, (_, i) => i + 1),
        5,
      );
      return () => {
        const frames = trace(size());
        chart.innerHTML = table(
          [
            t("Read", "读取"),
            t("Hex bytes", "十六进制字节"),
            t("Buffered", "剩余字节数"),
            t("Lines", "完整行"),
          ],
          frames.map((r, i) => [
            i + 1,
            "<code>" +
              r.input.map((b) => b.toString(16).toUpperCase().padStart(2, "0")).join(" ") +
              "</code>",
            r.remaining,
            r.frames.join(" · ") || "—",
          ]),
        );
        caption.textContent = t(
          "0D 0A ends each line. Try 5 bytes to split the terminator or 12 to deliver both lines in one read. This test uses a fictional protocol.",
          "0D 0A 表示行尾。每次读 5 字节会拆开行尾符，读 12 字节则会一次拿到两行。这里用的是虚构协议。",
        );
      };
    },
    "excel-matching": () => {
      const order = options(
        "order",
        t("Reference order", "标准值顺序"),
        [
          [0, "A1-B2 → AB-12"],
          [1, "AB-12 → A1-B2"],
        ],
        0,
      );
      return () => {
        const names = order() ? ["AB-12", "A1-B2"] : ["A1-B2", "AB-12"];
        chart.innerHTML = table(
          [
            t("Input", "输入"),
            t("Lookup", "命中方式"),
            t("Match", "首个匹配"),
            t("Proposed", "建议处理"),
          ],
          ["A1-B2", "AB-12", "A-1B2", "a1-b2", "AB12"].map((s) => {
            const key = s.toUpperCase(),
              exact = names.includes(key);
            return [
              s,
              exact ? t("Exact", "精确") : "AB_12",
              exact ? key : names[0],
              exact ? key : '<span class="negative">' + t("Review both", "核对两项") + "</span>",
            ];
          }),
        );
        caption.textContent = t(
          "This small trace assumes an empty lookup at import. Change the order and watch the two ambiguous rows. It stops before fuzzy scoring.",
          "假定导入前字典为空。调整导入顺序，观察两个歧义行。示例只走到签名查询这一步，没有调用模糊评分。",
        );
      };
    },
    "campus-network": () => {
      const window = options(
        "hours",
        t("Fast polling before forecast", "提前多久开始频繁检查"),
        [0, 1, 2, 3, 4, 6].map((n) => [n, n + t(" h", " 小时")]),
        2,
      );
      const extra = options(
        "late",
        t("Time past forecast", "超出预计时刻"),
        [0, 1, 3, 6, 12].map((n) => [n, n + t(" h", " 小时")]),
        0,
      );
      return () => {
        const early = window(),
          late = extra(),
          hours = 24 + late,
          total = (24 - early) * 12 + (early + late) * 120;
        chart.innerHTML =
          '<div class="hbars">' +
          [
            ["300 s", hours * 12, "fog"],
            [t("Adaptive", "动态"), total, "cobalt"],
            ["30 s", hours * 120, "sea"],
          ]
            .map(
              ([a, n, c]) =>
                ' <div class="hrow"><span>' +
                a +
                '</span><div class="htrack">' +
                bar(n / (hours * 120), c) +
                "</div><b>" +
                count(n) +
                "</b></div>",
            )
            .join("") +
          "</div>";
        caption.textContent = t(
          "Scheduled checks over " +
            hours +
            " hours. A delayed event leaves the adaptive schedule in fast mode for " +
            late +
            " extra hours. No network requests are sent by this simulation.",
          "共 " +
            hours +
            " 小时内的计划检查次数。事件延迟后，动态方案会多保持 " +
            late +
            " 小时高频检查。模拟过程不发送网络请求。",
        );
      };
    },
    "temporal-validation": (rows) => {
      const stat = options(
        "score",
        t("Rank by", "排序依据"),
        [
          [0, t("50-day total", "50 天总分")],
          [1, t("Median fortnight", "两周中位数")],
          [2, t("Final fortnight", "最后两周")],
          [3, t("Drop each best day", "各自删去最佳日")],
        ],
        0,
      );
      return () => {
        const key = ["total", "median", "last", "minus_peak"][stat()];
        const sorted = rows.map((r, i) => ({ ...r, name: "ABC"[i] })).sort((a, b) => b[key] - a[key]);
        chart.innerHTML = table(
          [
            t("Rule", "规则"),
            t("Score", "所选分数"),
            t("Positive", "正分窗口"),
            t("Low", "最差两周"),
            t("High", "最佳两周"),
          ],
          sorted.map((r) => [
            r.name,
            "<b>" + f(r[key]) + "</b>",
            r.positive + " / 37",
            f(r.low),
            f(r.high),
          ]),
        );
        caption.textContent = t(
          "The last three columns always describe the original rolling windows. Removing each rule’s peak day is a sensitivity check on the 50-day sum.",
          "后三列始终描述原来的滚动窗口。分别去掉各自的最佳日，只用来检查 50 天总分对单日的敏感度。",
        );
      };
    },

    "financial-ml": (d) => {
      const m = options("pool", t("Candidates", "候选数"), [4, 16, 64], 16);
      const signal = options(
        "signal",
        t("Signal Sharpe per period", "信号单期夏普比率"),
        [
          [0, t("No signal", "无信号")],
          [0.1, "0.10"],
          [0.2, "0.20"],
          [0.3, "0.30"],
        ],
        0.3,
      );
      const rho = options("rho", t("Correlation", "相关性"), [0, 0.6], 0);
      const len = options("horizon", t("Periods", "查看期数"), [96, 192, 384, 768], 192);
      return () => {
        const n = d.paths,
          rows = d.cells.filter((c) => c.m === m() && c.rho === rho() && c.edge === signal()),
          a = rows.find((c) => c.t === len()),
          nullCase = !signal();
        const items = nullCase
          ? [
              [t("Noise passed", "噪声过线"), "apricot"],
              [t("Rejected", "被筛除"), "fog"],
            ]
          : [
              [t("Signal retained", "选对且过线"), "sea"],
              [t("Selected, then rejected", "选对但未过线"), "apricot"],
              [t("Other candidate won", "选错"), "fog"],
            ];
        const focus = nullCase ? a.false_pass : a.kept;
        chart.innerHTML =
          legend(items) +
          '<div class="hbars">' +
          rows
            .map(
              (c) =>
                `<div class="hrow ${c === a ? "chosen" : ""}"><span>${c.t}${t(" obs.", " 期")}</span><div class="htrack">${nullCase ? bar(c.false_pass / n, "apricot") + bar(1 - c.false_pass / n, "fog") : bar(c.kept / n, "sea") + bar((c.selected - c.kept) / n, "apricot") + bar(1 - c.selected / n, "fog")}</div><b>${count(nullCase ? c.false_pass : c.kept)}</b></div>`,
            )
            .join("") +
          '</div><div class="numbers">' +
          (nullCase
            ? keynum(count(a.psr_pass), t("PSR passes", "PSR 过线")) +
              keynum(count(a.false_pass), t("DSR passes", "DSR 过线")) +
              keynum(pct(a.false_pass / n, 2), t("DSR pass rate", "DSR 通过率"))
            : keynum(count(a.selected), t("Signal selected", "选对信号")) +
              keynum(count(a.selected - a.kept), t("Lost at screening", "被门槛筛掉")) +
              keynum(count(a.kept), t("Signal retained", "保留信号"))) +
          "</div>";
        caption.textContent =
          t(
            `${a.t} periods · ${count(focus)} / ${count(n)} ${nullCase ? "noise winners passed" : "searches retained the signal"} (${pct(focus / n, 2)}, 95% interval ${pct(a.all_ci[0], 2)}–${pct(a.all_ci[1], 2)}). ${nullCase ? "All candidates are noise." : ""}`,
            `${a.t} 期 · ${count(n)} 次中有 ${count(focus)} 次${nullCase ? "噪声过线" : "选对且过线"}（${pct(focus / n, 2)}，95% 区间 ${pct(a.all_ci[0], 2)}–${pct(a.all_ci[1], 2)}）。`,
          ) +
          (nullCase
            ? ""
            : t(
                ` Holding the selected candidate fixed, undoing the known shift for the spread calculation changes the count to ${count(a.matched_kept)}. ${a.false_pass} noise winners also passed the original screen.`,
                `只在估算离散程度时撤去已知信号，保持冠军不变，保留数变为 ${count(a.matched_kept)}。另有 ${a.false_pass} 次噪声冠军通过原门槛。`,
              )) +
          (rho()
            ? t(" The multiplier still assumes independent trials.", " 门槛系数仍按独立试验计算。")
            : "");
      };
    },
    "model-selection": (data) => {
      const show = options(
        "tasks",
        t("Show", "显示"),
        [
          [0, t("Changed decisions", "选择改变的任务")],
          [1, t("All 32 tasks", "全部 32 个任务")],
        ],
        0,
      );
      const names = {
        "Random forest": t("Random forest", "随机森林"),
        "Extra trees": t("Extra Trees", "极端随机树"),
        "RBF SVM": "RBF SVM",
        "Logistic regression": t("Logistic", "逻辑回归"),
      };
      return () => {
        chart.innerHTML = table(
          [t("Task", "任务"), t("1 split", "一次划分"), t("5 splits", "五次划分"), "Δ AP"],
          data
            .filter((r) => show() || r.one !== r.five)
            .map((r) => [
              r.seed,
              names[r.one] + "<br>" + f(r.a, 4),
              names[r.five] + "<br>" + f(r.b, 4),
              `<span class="${r.a === r.b ? "muted" : r.b > r.a ? "positive" : "negative"}">${r.b > r.a ? "+" : ""}${f(r.b - r.a, 4)}</span>`,
            ]),
        );
        caption.textContent = t(
          "AP is measured on the same 480 held-out examples within each task. The first column identifies the generator seed. The mean over all 32 tasks includes 24 exact ties.",
          "每个任务用同一组留出的 480 个样本计算平均精确率 AP。第一列为数据生成种子。32 个任务的总体均值包含 24 次完全相同的结果。",
        );
      };
    },
    retail: (data) => {
      const item = options(
        "item",
        t("Product", "商品"),
        [
          [0, t("Rice bowl", "盖饭")],
          [1, t("Garden salad", "沙拉")],
          [2, t("Onigiri pair", "双饭团")],
        ],
        0,
      );
      const q = options(
        "order",
        t("Your order", "你的订货量"),
        Array.from({ length: 55 }, (_, i) => i),
        12,
      );
      return () => {
        const a = data[item()],
          loss = a.loss[q()],
          best = a.loss[a.robust];
        const max = Math.max(0.01, ...loss, ...best);
        chart.innerHTML =
          legend([
            [t(`Order ${q()}`, `订 ${q()} 份`), "cobalt"],
            [t(`Minimax order · ${a.robust}`, `最小最大遗憾 · ${a.robust} 份`), "sea"],
          ]) +
          [t("Rain", "雨天"), t("Normal", "正常"), t("Busy", "繁忙")]
            .map(
              (s, i) =>
                `<div class="paired"><div>${s}<small>${t("Best", "最优")} ${a.best[i]}</small></div><div>${[loss[i], best[i]].map((z, j) => `<div class="cost"><div>${bar(z / max, j ? "sea" : "cobalt")}</div><b>¥${f(z)}</b></div>`).join("")}</div></div>`,
            )
            .join("");
        caption.textContent = t(
          `Worst expected shortfall at ${q()} units is ¥${f(Math.max(...loss))}. Across all 55 orders the smallest worst shortfall is ¥${f(Math.max(...best))}. Opening stock 12, expiring stock 6, disposal ¥2 per unit.`,
          `订 ${q()} 份时，最大的预期损失为 ¥${f(Math.max(...loss))}。在 55 种订货量中，能把这个值压到的最低水平是 ¥${f(Math.max(...best))}。期初 12 份，其中 6 份到期，单份报废成本 ¥2。`,
        );
      };
    },
    sonovision: (data) => {
      const k = options(
        "mask",
        t("Region", "区域"),
        [
          [0, t("Whole sector", "整个扇区")],
          [1, t("Left rim", "左侧圆环")],
          [2, t("Left core", "左圆中心")],
        ],
        1,
      );
      return () => {
        const i = k(),
          min = Math.min(...data.map((d) => d.mean[i])),
          max = Math.max(...data.map((d) => d.mean[i]));
        chart.innerHTML =
          '<div class="hbars compact">' +
          data
            .map(
              (d) =>
                `<div class="hrow ${min === d.mean[i] ? "chosen" : ""}"><span>${d.r} px</span><div class="htrack">${bar(d.mean[i] / max, min === d.mean[i] ? "sea" : "cobalt")}</div><b>${f(d.mean[i])}</b></div>`,
            )
            .join("") +
          "</div>";
        const r = data.find((d) => d.mean[i] === min);
        caption.textContent = t(
          `Lowest mean RMSE here is ${f(min)} at radius ${r.r} px. Standard error across 24 images is ${f(r.se[i], 3)}. The horizontal scale adjusts to the region.`,
          `该区域的最低平均均方根误差为 ${f(min)}，半径 ${r.r} 像素。24 张图间的标准误为 ${f(r.se[i], 3)}。横轴按当前区域缩放。`,
        );
      };
    },
    "tile-coverage": () => {
      const step = options(
        "stride",
        t("Step", "步长"),
        Array.from({ length: 12 }, (_, i) => i + 1),
        3,
      );
      const side = options(
        "passes",
        t("Number of passes", "扫描次数"),
        [1, 2, 3, 4, 6, 12].map((d) => [d, d * d]),
        3,
      );
      return () => {
        const labels = [
          t("Repeat", "原地重复"),
          t("Diagonal", "对角平移"),
          t("Offset grid", "双轴平移"),
        ];
        chart.innerHTML =
          '<div class="tiles">' +
          ["repeat", "diagonal", "grid"]
            .map((mode, j) => {
              const p = phases(step(), side(), mode);
              return `<div><b>${labels[j]}</b><div class="tile">${p.counts.map((x) => `<i class="${x ? "cobalt" : "fog"}" title="${x}"></i>`).join("")}</div><span>${p.unique} / 144</span></div>`;
            })
            .join("") +
          "</div>";
        caption.textContent = t(
          `Each pass scans ${12 / side()} × ${12 / side()} cells. Blue marks a position seen at least once. Moving both coordinates by the same amount ties them together.`,
          `每次扫描 ${12 / side()} × ${12 / side()} 个位置。蓝色表示至少出现一次。两个方向平移相同距离，会把它们的取值绑定起来。`,
        );
      };
    },
    humanoid: (rows) => {
      const env = options(
        "start",
        t("Test environment", "测试环境"),
        [
          [0, "Humanoid-v4"],
          [1, "HumanoidStandup-v4"],
        ],
        0,
      );
      return () => {
        const z = env();
        chart.innerHTML =
          '<div class="hbars compact">' +
          rows
            .map((a) => {
              const times = [...a.durations].sort((a, b) => a - b);
              const v = z ? a.peak : (times[9] + times[10]) / 2;
              return `<div class="hrow"><span>${a.steps ? count(a.steps) : t("Zero", "零动作")}</span><div class="htrack">${bar(v / (z ? 0.16 : 80), a.steps ? (z ? "apricot" : "cobalt") : "fog")}</div><b>${z ? f(v, 3) : v}</b></div>`;
            })
            .join("") +
          "</div>";
        caption.textContent = z
          ? t(
              "Highest torso position in metres across 20 starts at each checkpoint. Scale ends at 0.16 m. Every run lasted 1,000 steps.",
              "各检查点 20 个初态下躯干达到的最大高度，单位为米，横轴上限 0.16 米。每次回放均持续 1,000 步。",
            )
          : t(
              "Median steps until the episode ends from 20 standing starts. The left column counts recorded training steps. Zero uses no motor commands.",
              "从站姿开始，20 次回放到回合结束的步数中位数。左边为模型内部记录的训练步数。零动作基线不施加电机指令。",
            );
      };
    },
    "index-ownership": (data) => {
      const fund = options(
        "series",
        t("SEC fund series", "SEC 基金系列"),
        [
          [0, t("All nine series", "全部九个系列")],
          ...[...new Set(data.map((r) => r[1]))].sort().map((v) => [+v.slice(1), v]),
        ],
        0,
      );
      return () => {
        const rows = data.filter((a) => !fund() || +a[1].slice(1) === fund());
        const delays = rows.map((r) => r[4]).sort((a, b) => a - b);
        let bins = Array.from({ length: 9 }, (_, i) => delays.filter((v) => v === 53 + i).length);
        chart.innerHTML =
          '<div class="hbars compact">' +
          bins
            .map(
              (n, i) =>
                `<div class="hrow"><span>${53 + i} ${t("days", "天")}</span><div class="htrack">${bar(n / Math.max(...bins), "cobalt")}</div><b>${n}</b></div>`,
            )
            .join("") +
          "</div>";
        const median =
          (delays[Math.floor((delays.length - 1) / 2)] + delays[Math.floor(delays.length / 2)]) / 2;
        caption.textContent = t(
          `${rows.length} filings. The median gap was ${median} calendar days. Counts use accession numbers, so share classes within one filing do not add extra observations.`,
          `共 ${rows.length} 份申报，间隔中位数为 ${median} 个自然日。按申报编号计数，同一申报中的份额类别不会增加观测数。`,
        );
      };
    },
  };
  function mount(data) {
    const update = plot[slug](data);
    inputs.addEventListener("change", update);
    update();
  }
  if (plot[slug]) {
    if (source)
      fetch(source)
        .then((r) => {
          if (!r.ok) throw Error();
          return r.json();
        })
        .then(mount)
        .catch(() => {
          caption.textContent = t(
            "The chart data could not be loaded. The findings and data links are below.",
            "图表载入失败，下方有结果与数据链接。",
          );
        });
    else mount();
  }
})();
