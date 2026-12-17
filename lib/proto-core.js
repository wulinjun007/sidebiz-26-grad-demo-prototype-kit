/* 方向 26 原型内核：状态机式页面跳转 + 状态切换 + 讲解步骤 + 答辩页序规划。
   机制移植自 xstate（显式状态 + 事件表 + after 定时转移）和 driver.js（步骤 = 目标元素 + 讲解卡 + 上一步/下一步）。
   无依赖，浏览器和 Node 都能用。MIT。 */
(function (root, factory) {
  if (typeof module === "object" && module.exports) module.exports = factory();
  else root.ProtoCore = factory();
})(typeof self !== "undefined" ? self : this, function () {
  "use strict";
  var STATE_NAMES = { normal: "正常", loading: "加载中", empty: "空状态", error: "出错", timeout: "超时" };

  function validate(def) {
    var errs = [];
    if (!def || typeof def !== "object") return ["数据不是对象"];
    if (!def.screens || typeof def.screens !== "object") errs.push("缺少 screens");
    var ids = def.screens ? Object.keys(def.screens) : [];
    if (!ids.length) errs.push("screens 至少 1 个");
    if (def.start && ids.indexOf(def.start) < 0) errs.push("start 指向不存在的页面：" + def.start);
    ids.forEach(function (id) {
      var s = def.screens[id];
      if (!s.title) errs.push(id + " 缺少 title");
      (s.blocks || []).forEach(function (b, i) {
        ["x", "y", "w", "h"].forEach(function (k) { if (typeof b[k] !== "number" || b[k] < 0 || b[k] > 100) errs.push(id + ".blocks[" + i + "]." + k + " 应为 0–100 的数字"); });
        if (b.to && ids.indexOf(b.to) < 0) errs.push(id + " 的热区 " + (b.id || i) + " 指向不存在的页面：" + b.to);
        if (b.state && s.states && b.to && def.screens[b.to] && !(def.screens[b.to].states || {})[b.state] && b.state !== "normal") errs.push(id + " 的热区 " + (b.id || i) + " 指向不存在的状态：" + b.to + "/" + b.state);
      });
      Object.keys(s.states || {}).forEach(function (st) {
        var a = s.states[st] && s.states[st].after;
        if (a && a.to && ids.indexOf(a.to) < 0) errs.push(id + "/" + st + " 的 after 指向不存在的页面：" + a.to);
      });
    });
    (def.narration || []).forEach(function (n, i) {
      if (ids.indexOf(n.screen) < 0) errs.push("讲解第 " + (i + 1) + " 步的页面不存在：" + n.screen);
      else if (n.target && !(def.screens[n.screen].blocks || []).some(function (b) { return b.id === n.target; }) && !extraIds(def.screens[n.screen], n.state).includes(n.target)) errs.push("讲解第 " + (i + 1) + " 步的目标不存在：" + n.target);
    });
    return errs;
  }
  function extraIds(s, st) { var x = (s.states || {})[st || "normal"]; return ((x && x.blocks) || []).map(function (b) { return b.id; }); }

  function createProto(def) {
    var errs = validate(def);
    if (errs.length) throw new Error(errs.join("；"));
    var cur = { screen: def.start || Object.keys(def.screens)[0], state: "normal" };
    var history = [], listeners = [], timer = null, clock = { set: function (f, ms) { return setTimeout(f, ms); }, clear: function (t) { clearTimeout(t); } };
    var paused = false;
    function emit() { listeners.forEach(function (f) { f(snapshot()); }); }
    function snapshot() { return { screen: cur.screen, state: cur.state, title: def.screens[cur.screen].title, depth: history.length }; }
    function schedule() {
      if (timer) { clock.clear(timer); timer = null; }
      var st = (def.screens[cur.screen].states || {})[cur.state];
      if (!paused && st && st.after && st.after.ms) {
        timer = clock.set(function () { timer = null; go(st.after.to || cur.screen, st.after.state || "normal", "after"); }, st.after.ms);
      }
    }
    function go(screen, state, why) {
      if (!def.screens[screen]) return false;
      var sts = def.screens[screen].states || {};
      state = state || "normal";
      if (state !== "normal" && !sts[state]) return false;
      history.push({ screen: cur.screen, state: cur.state });
      cur = { screen: screen, state: state, why: why };
      schedule(); emit(); return true;
    }
    function blocksOf(screen, state) {
      var s = def.screens[screen], st = (s.states || {})[state || "normal"] || {};
      var hide = st.hide || [];
      return (s.blocks || []).filter(function (b) { return hide.indexOf(b.id) < 0; }).concat(st.blocks || []);
    }
    return {
      def: def,
      snapshot: snapshot,
      tap: function (blockId) {
        var b = blocksOf(cur.screen, cur.state).filter(function (x) { return x.id === blockId; })[0];
        if (!b || (!b.to && !b.state)) return false;
        return go(b.to || cur.screen, b.state || "normal", "tap:" + blockId);
      },
      setState: function (state) { return go(cur.screen, state, "state"); },
      goto: function (screen, state) { return go(screen, state, "goto"); },
      back: function () { var h = history.pop(); if (!h) return false; cur = { screen: h.screen, state: h.state, why: "back" }; schedule(); emit(); return true; },
      reset: function () { history = []; cur = { screen: def.start || Object.keys(def.screens)[0], state: "normal" }; schedule(); emit(); },
      pause: function (p) { paused = !!p; schedule(); },
      useClock: function (c) { clock = c; },
      stateName: function (k) { return (def.stateNames && def.stateNames[k]) || STATE_NAMES[k] || k; },
      states: function () { return ["normal"].concat(Object.keys(def.screens[cur.screen].states || {}).filter(function (k) { return k !== "normal"; })); },
      blocks: function () { return blocksOf(cur.screen, cur.state); },
      hotspots: function () { return blocksOf(cur.screen, cur.state).filter(function (b) { return b.to || b.state; }); },
      onChange: function (f) { listeners.push(f); return function () { listeners = listeners.filter(function (g) { return g !== f; }); }; }
    };
  }

  function createNarration(proto, steps) {
    var i = -1, listeners = [];
    function emit() { listeners.forEach(function (f) { f(i < 0 ? null : { index: i, total: steps.length, step: steps[i] }); }); }
    function show(k) {
      if (k < 0 || k >= steps.length) return false;
      i = k; var s = steps[i];
      proto.pause(true);
      proto.goto(s.screen, s.state || "normal");
      emit(); return true;
    }
    return {
      start: function () { return show(0); },
      next: function () { return show(i + 1); },
      prev: function () { return show(i - 1); },
      stop: function () { i = -1; proto.pause(false); emit(); },
      active: function () { return i >= 0; },
      index: function () { return i; },
      total: function () { return steps.length; },
      seconds: function () { return steps.reduce(function (a, s) { return a + (s.seconds || 0); }, 0); },
      onChange: function (f) { listeners.push(f); }
    };
  }

  // ---------- 答辩页序生成器 ----------
  // 每页：key、标题、权重（分时间）、优先级（时长短时先删 3，再删 2）、讲什么、需要你自己准备什么
  var PAGES = {
    thesis: [
      { k: "cover", t: "封面：课题名 / 姓名 / 指导老师", w: 0, fixed: 12, p: 1, say: "一句话说清做了什么：给谁、解决什么问题。", need: "课题名、学院专业、指导老师姓名" },
      { k: "bg", t: "选题背景与问题", w: 2, p: 1, say: "从一个具体场景切入，再给问题的范围，别从行业大背景讲起。", need: "你自己的调研来源（注明出处）" },
      { k: "user", t: "用户与场景研究", w: 2.5, p: 1, say: "访谈 / 观察了谁、几个人、发现了哪 3 个关键事实。", need: "你的访谈记录或问卷原始数据" },
      { k: "comp", t: "现状与竞品分析", w: 1.5, p: 2, say: "列 2–3 个现有方案，各缺什么，你的切入点在哪。", need: "竞品截图需自行截取并注明来源" },
      { k: "goal", t: "设计目标与评估指标", w: 1.5, p: 1, say: "写成能检验的句子：例如 3 步内完成某任务、误操作率下降。", need: "你定的指标和理由" },
      { k: "ia", t: "概念与信息架构", w: 2, p: 2, say: "一张结构图讲清页面关系，标出主路径。", need: "你的信息架构图" },
      { k: "flow", t: "关键流程与异常处理", w: 2.5, p: 1, say: "主流程 + 至少一个异常：超时、出错、被打断时怎么办。", need: "流程图（含异常分支）" },
      { k: "demo", t: "原型现场演示", w: 4, p: 1, when: "demo", say: "按讲解模式走 3–5 步；准备录屏兜底，现场网络或设备出问题就切录屏。", need: "可点击原型 + 备用录屏" },
      { k: "test", t: "可用性测试与迭代", w: 2.5, p: 2, when: "data", say: "几个人、什么任务、发现了什么、改了什么。数字要和原始记录对得上。", need: "测试记录原件（不可编造）" },
      { k: "detail", t: "视觉与交互细节规范", w: 1.5, p: 3, say: "挑 2 个细节讲为什么这样设计，不要逐页翻界面。", need: "你的规范页 / 组件表" },
      { k: "sum", t: "总结、不足与下一步", w: 1.5, p: 1, say: "主动说出 1–2 个不足，比被老师问出来好。", need: "你的反思" },
      { k: "end", t: "致谢 / 进入问答", w: 0, fixed: 8, p: 1, say: "停在这页等提问，别放「谢谢观看」大字后关屏。", need: "无" }
    ],
    contest: [
      { k: "cover", t: "封面：作品名 + 一句话价值", w: 0, fixed: 10, p: 1, say: "作品名后面紧跟一句「为谁解决什么」。", need: "作品名、团队名" },
      { k: "pain", t: "痛点故事", w: 2.5, p: 1, say: "用一个人的一次经历讲痛点，30 秒内讲完。", need: "你调研到的真实场景（可匿名）" },
      { k: "insight", t: "洞察与机会", w: 1.5, p: 2, say: "别人没注意到的一点是什么。", need: "调研依据" },
      { k: "solution", t: "方案概览", w: 2, p: 1, say: "一张图讲清方案由哪几部分组成。", need: "方案总图" },
      { k: "demo", t: "原型演示", w: 4, p: 1, when: "demo", say: "只演示最打动人的一条路径；备好录屏。", need: "可点击原型 + 备用录屏" },
      { k: "innov", t: "关键创新点", w: 2, p: 1, say: "最多 3 点，每点对应一个画面。", need: "你的设计稿" },
      { k: "proof", t: "验证与数据", w: 2, p: 2, when: "data", say: "测试或调研数据，注明样本量和方法。", need: "原始记录（不可编造）" },
      { k: "feas", t: "可行性与落地路径", w: 1.5, p: 3, say: "技术可行性、成本、下一步。", need: "你的评估" },
      { k: "team", t: "团队与分工", w: 1, p: 3, when: "team", say: "每人一句话分工。", need: "成员名单（征得同意）" },
      { k: "end", t: "收尾：回到那个人", w: 0, fixed: 10, p: 1, say: "回到开头那个人，说方案让他的哪件事变了。", need: "无" }
    ]
  };

  function planDeck(opt) {
    opt = opt || {};
    var kind = opt.kind === "contest" ? "contest" : "thesis";
    var minutes = Math.max(3, Math.min(30, Number(opt.minutes) || 10));
    var total = Math.round(minutes * 60);
    var flags = { demo: !!opt.demo, data: !!opt.data, team: !!opt.team };
    var pages = PAGES[kind].filter(function (p) { return !p.when || flags[p.when]; });
    var maxP = minutes <= 5 ? 1 : minutes <= 8 ? 2 : 3;
    var dropped = pages.filter(function (p) { return p.p > maxP; }).map(function (p) { return p.t; });
    pages = pages.filter(function (p) { return p.p <= maxP; });
    var fixed = pages.reduce(function (a, p) { return a + (p.fixed || 0); }, 0);
    var wsum = pages.reduce(function (a, p) { return a + p.w; }, 0);
    var left = total - fixed, acc = 0, out = [];
    pages.forEach(function (p) {
      var sec = p.fixed || Math.max(15, Math.round(left * p.w / wsum / 5) * 5);
      out.push({ key: p.k, title: p.t, seconds: sec, say: p.say, need: p.need });
    });
    // 把取整误差补到权重最大的页上，保证总时长精确等于设定
    var sum = out.reduce(function (a, p) { return a + p.seconds; }, 0);
    var big = out.reduce(function (m, p, i) { var w = pages[i].w; return w > m.w ? { w: w, i: i } : m; }, { w: -1, i: 0 });
    out[big.i].seconds += total - sum;
    out.forEach(function (p) { p.start = acc; acc += p.seconds; });
    var topic = String(opt.topic || "").trim() || (kind === "thesis" ? "（你的毕设课题名）" : "（你的参赛作品名）");
    var backup = [
      { title: "备用页：为什么不用现成方案？", say: "准备 1 张对比表。" },
      { title: "备用页：样本量是不是太少？", say: "承认局限，说明下一步怎么补。" },
      { title: "备用页：原型里哪些是真实现、哪些是演示？", say: "如实说明，演示数据是虚构的。" }
    ];
    return { kind: kind, kindName: kind === "thesis" ? "毕业设计答辩" : "设计大赛路演", topic: topic, minutes: minutes, totalSeconds: total, pages: out, dropped: dropped, backup: backup };
  }

  function deckMarkdown(plan) {
    var L = ["# " + plan.topic + " · " + plan.kindName + "页序（" + plan.minutes + " 分钟）", "", "> 模板只给结构和时间分配。每一页的内容需要你本人原创完成。", "", "| # | 起始 | 时长 | 页面 | 讲什么 | 你需要准备 |", "|---|---|---|---|---|---|"];
    plan.pages.forEach(function (p, i) { L.push("| " + (i + 1) + " | " + fmt(p.start) + " | " + p.seconds + " 秒 | " + p.title + " | " + p.say + " | " + p.need + " |"); });
    L.push("", "合计 " + plan.totalSeconds + " 秒。");
    if (plan.dropped.length) L.push("", "因时长较短而删去：" + plan.dropped.join("、"));
    L.push("", "## 备用页（不计时，问答时用）"); plan.backup.forEach(function (b) { L.push("- " + b.title + "：" + b.say); });
    return L.join("\n") + "\n";
  }
  function fmt(s) { return Math.floor(s / 60) + ":" + String(s % 60).padStart(2, "0"); }

  return { STATE_NAMES: STATE_NAMES, validate: validate, createProto: createProto, createNarration: createNarration, planDeck: planDeck, deckMarkdown: deckMarkdown, fmt: fmt, PAGES: PAGES };
});
