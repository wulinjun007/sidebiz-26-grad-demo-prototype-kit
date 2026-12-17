/* 方向 26 工具页：原型台 + 答辩页序生成器 */
(function () {
  "use strict";
  var PC = window.ProtoCore, $ = function (id) { return document.getElementById(id); };
  var SAMPLE = JSON.parse(JSON.stringify(window.SAMPLE_PROTO));
  var def = JSON.parse(JSON.stringify(SAMPLE)), P = null;
  function download(name, text, type) {
    var blob = new Blob([text], { type: type || "text/plain;charset=utf-8" });
    var a = document.createElement("a"); a.href = URL.createObjectURL(blob); a.download = name; a.textContent = "下载 " + name; a.hidden = true;
    document.body.appendChild(a); a.click(); setTimeout(function () { URL.revokeObjectURL(a.href); a.remove(); }, 1500);
  }
  function syncNarrButtons() {
    var on = P.narration.active();
    $("nstart").disabled = on; $("nprev").disabled = !on || P.narration.index() <= 0; $("nnext").disabled = !on; $("nstop").disabled = !on;
    $("nnext").textContent = on && P.narration.index() === P.narration.total() - 1 ? "结束（最后一步）" : "下一步";
  }
  function onRender(s, n) {
    if (!P) return;
    $("where").textContent = "当前：" + s.title + " / " + P.proto.stateName(s.state) + (n ? " · 讲解第 " + (n.index + 1) + " 步，共 " + n.total + " 步（合计约 " + P.narration.seconds() + " 秒）" : "");
    var box = $("states"); box.innerHTML = "";
    P.proto.states().forEach(function (k) {
      var b = document.createElement("button"); b.type = "button"; b.textContent = P.proto.stateName(k);
      b.setAttribute("aria-pressed", String(k === s.state)); b.dataset.state = k;
      b.disabled = !!n;
      b.addEventListener("click", function () { P.proto.setState(k); });
      box.appendChild(b);
    });
    syncNarrButtons();
  }
  function mount() {
    if (P) P.destroy();
    P = null;
    P = window.mountPlayer($("player"), def, { onRender: onRender, hot: $("hot").getAttribute("aria-pressed") === "true" });
    onRender(P.proto.snapshot(), null);
    P.setHot($("hot").getAttribute("aria-pressed") === "true");
    $("json").value = JSON.stringify(def, null, 2);
  }
  mount();
  $("hot").addEventListener("click", function () { var v = this.getAttribute("aria-pressed") !== "true"; this.setAttribute("aria-pressed", String(v)); P.setHot(v); });
  $("nstart").addEventListener("click", function () { P.narration.start(); });
  $("nnext").addEventListener("click", function () { if (!P.narration.next()) P.narration.stop(); });
  $("nprev").addEventListener("click", function () { P.narration.prev(); });
  $("nstop").addEventListener("click", function () { P.narration.stop(); });
  $("back").addEventListener("click", function () { if (!P.narration.active()) P.proto.back(); });
  $("reset").addEventListener("click", function () { P.narration.stop(); P.proto.reset(); });
  $("apply").addEventListener("click", function () {
    var nd;
    try { nd = JSON.parse($("json").value); } catch (e) { $("jerr").textContent = "JSON 格式错误：" + e.message; return; }
    var errs = PC.validate(nd);
    if (errs.length) { $("jerr").textContent = "没有应用，发现 " + errs.length + " 个问题：\n· " + errs.slice(0, 8).join("\n· "); return; }
    def = nd; $("jerr").textContent = ""; mount(); $("where").textContent += " · 已应用修改";
  });
  $("restore").addEventListener("click", function () { def = JSON.parse(JSON.stringify(SAMPLE)); $("jerr").textContent = ""; mount(); });
  $("ex-json").addEventListener("click", function () { download("prototype.json", JSON.stringify(def, null, 2), "application/json"); });
  $("ex-html").addEventListener("click", function () { download("prototype-standalone.html", buildStandalone(def), "text/html;charset=utf-8"); });

  function esc(s) { return String(s).replace(/[&<>"]/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]; }); }
  function buildStandalone(d) {
    var S = window.PLAYER_SRC, data = JSON.stringify(d).replace(/</g, "\\u003c");
    var t = (d.meta && d.meta.title) || "交互原型";
    return '<!doctype html>\n<html lang="zh-CN"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>' + esc(t) + '</title><style>' + S.css +
      'body{margin:0;background:#c7a06f;font-family:"PingFang SC","Noto Sans CJK SC","Microsoft YaHei",sans-serif;color:#23211d}main{max-width:1000px;margin:20px auto;padding:16px;background:#fbfaf6}h1{font-size:22px;margin:0 0 4px}p.m{font-size:13px;color:#5d574d;margin:0 0 12px}.c{display:flex;flex-wrap:wrap;gap:6px;margin-top:12px}.c button{font:600 14px sans-serif;padding:8px 12px;border:1px solid #23211d;background:#fbfaf6;color:#23211d;cursor:pointer;min-height:38px}.c button[aria-pressed=true]{background:#23211d;color:#fbfaf6}</style></head><body><main><h1>' + esc(t) + '</h1><p class="m">' + esc((d.meta && d.meta.note) || "") + ' · ← → 翻讲解，Esc 退出</p><div id="p"></div><div class="c" role="group" aria-label="原型操作"><button type="button" id="hot" aria-pressed="false">显示热区</button><button type="button" id="ns">开始讲解</button><button type="button" id="nn">下一步</button><button type="button" id="ne">结束讲解</button><button type="button" id="bk">后退</button><button type="button" id="rs">回到起点</button><select id="st" aria-label="切换状态"></select></div></main><script>' +
      S.core + '<\/script><script>' + S.player + '<\/script><script>var DEF=' + data + ';var P=mountPlayer(document.getElementById("p"),DEF,{onRender:function(s){var e=document.getElementById("st");if(!e)return;e.innerHTML="";P&&P.proto.states().forEach(function(k){var o=document.createElement("option");o.value=k;o.textContent=P.proto.stateName(k);o.selected=k===s.state;e.appendChild(o);});}});P.proto.reset();' +
      'document.getElementById("st").onchange=function(){P.proto.setState(this.value)};document.getElementById("hot").onclick=function(){var v=this.getAttribute("aria-pressed")!=="true";this.setAttribute("aria-pressed",String(v));P.setHot(v)};document.getElementById("ns").onclick=function(){P.narration.start()};document.getElementById("nn").onclick=function(){if(!P.narration.next())P.narration.stop()};document.getElementById("ne").onclick=function(){P.narration.stop()};document.getElementById("bk").onclick=function(){P.proto.back()};document.getElementById("rs").onclick=function(){P.narration.stop();P.proto.reset()};<\/script></body></html>\n';
  }
  window.__buildStandalone = buildStandalone;

  // ---------- 答辩页序 ----------
  var plan = null;
  function opts() { return { kind: $("d-kind").value, minutes: Number($("d-min").value), topic: $("d-topic").value, demo: $("d-demo").checked, data: $("d-data").checked, team: $("d-team").checked }; }
  function renderPlan() {
    plan = PC.planDeck(opts());
    $("d-team").parentNode.hidden = plan.kind !== "contest";
    var tb = document.querySelector("#dtable tbody"); tb.innerHTML = "";
    plan.pages.forEach(function (p, i) {
      var tr = document.createElement("tr");
      [String(i + 1), PC.fmt(p.start), p.seconds + " 秒", p.title, p.say, p.need].forEach(function (v, j) { var td = document.createElement("td"); td.textContent = v; if (j < 3) td.className = "num"; tr.appendChild(td); });
      tb.appendChild(tr);
    });
    $("dcap").textContent = plan.topic + " · " + plan.kindName + " · " + plan.pages.length + " 页 · 合计 " + plan.totalSeconds + " 秒";
    var tl = $("tl"); tl.innerHTML = "";
    plan.pages.forEach(function (p, i) { var s = document.createElement("span"); s.style.width = (p.seconds / plan.totalSeconds * 100) + "%"; s.textContent = String(i + 1); s.title = p.title + " " + p.seconds + " 秒"; tl.appendChild(s); });
    $("tl-end").textContent = PC.fmt(plan.totalSeconds);
    $("dropped").textContent = plan.dropped.length ? "时长较短，删去：" + plan.dropped.join("、") : (plan.kind === "thesis" && !$("d-team").checked ? "" : "");
  }
  ["d-kind", "d-min", "d-topic", "d-demo", "d-data", "d-team"].forEach(function (id) { $(id).addEventListener(id === "d-topic" ? "input" : "change", renderPlan); });
  renderPlan();
  $("ex-md").addEventListener("click", function () { download("defense-outline.md", PC.deckMarkdown(plan), "text/markdown;charset=utf-8"); $("dstat").textContent = "已导出 Markdown"; });
  $("ex-djson").addEventListener("click", function () { download("defense-plan.json", JSON.stringify(plan, null, 2), "application/json"); $("dstat").textContent = "已导出 JSON"; });
  function loadPptx(cb) {
    if (window.PptxGenJS) return cb();
    var s = document.createElement("script"); s.src = "vendor/pptxgen.bundle.js"; s.onload = cb; s.onerror = function () { $("dstat").textContent = "PPTX 组件加载失败，请改用 Markdown 导出"; }; document.head.appendChild(s);
  }
  $("ex-pptx").addEventListener("click", function () {
    $("dstat").textContent = "正在生成 PPTX…";
    loadPptx(function () {
      var p = new window.PptxGenJS(); p.layout = "LAYOUT_WIDE"; p.title = plan.topic + " 答辩页序骨架";
      var F = "Microsoft YaHei";
      plan.pages.forEach(function (pg, i) {
        var s = p.addSlide(); s.background = { color: "FBFAF6" };
        s.addText(String(i + 1).padStart(2, "0") + "  ·  " + PC.fmt(pg.start) + " 起  ·  建议 " + pg.seconds + " 秒", { x: 0.5, y: 0.3, w: 9, h: 0.4, fontSize: 12, color: "C62F1F", fontFace: "Consolas" });
        s.addText(i === 0 ? plan.topic : pg.title, { x: 0.5, y: 0.8, w: 12.3, h: 0.9, fontSize: 30, bold: true, color: "23211D", fontFace: F });
        s.addShape(p.ShapeType.line, { x: 0.5, y: 1.8, w: 12.3, h: 0, line: { color: "C62F1F", width: 0.75 } });
        s.addShape(p.ShapeType.rect, { x: 0.5, y: 2.1, w: 7.6, h: 4.6, fill: { color: "FFFFFF" }, line: { color: "E4DED2", width: 1 } });
        s.addText("［占位］" + pg.need, { x: 0.7, y: 2.3, w: 7.2, h: 0.8, fontSize: 14, color: "8A8378", fontFace: F });
        s.addText("这一页讲什么", { x: 8.5, y: 2.1, w: 4.3, h: 0.4, fontSize: 13, bold: true, color: "23211D", fontFace: F });
        s.addText(pg.say, { x: 8.5, y: 2.5, w: 4.3, h: 2.2, fontSize: 13, color: "5D574D", fontFace: F, valign: "top" });
        s.addText("模板占位：请替换为你本人原创的内容", { x: 0.5, y: 6.95, w: 8, h: 0.3, fontSize: 10, color: "8A8378", fontFace: F });
        s.addNotes(pg.title + "｜" + pg.say + "｜建议 " + pg.seconds + " 秒");
      });
      plan.backup.forEach(function (b) { var s = p.addSlide(); s.background = { color: "F3EFE6" }; s.addText(b.title, { x: 0.5, y: 0.8, w: 12.3, h: 0.9, fontSize: 26, bold: true, color: "23211D", fontFace: F }); s.addText(b.say, { x: 0.5, y: 2, w: 12, h: 1, fontSize: 16, color: "5D574D", fontFace: F }); });
      p.writeFile({ fileName: "defense-skeleton.pptx" }).then(function () { $("dstat").textContent = "已导出 PPTX：" + plan.pages.length + " 页正文 + " + plan.backup.length + " 页备用"; });
    });
  });
})();
