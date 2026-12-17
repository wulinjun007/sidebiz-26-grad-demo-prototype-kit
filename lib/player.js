/* 方向 26 原型播放器：把 ProtoCore 的数据画成可点的屏幕，带热区标注和讲解卡。依赖 proto-core.js。MIT。 */
(function (root) {
  "use strict";
  function el(tag, cls, txt) { var e = document.createElement(tag); if (cls) e.className = cls; if (txt != null) e.textContent = txt; return e; }
  function mountPlayer(host, def, opts) {
    opts = opts || {};
    var PC = root.ProtoCore;
    var proto = PC.createProto(def);
    var narr = PC.createNarration(proto, def.narration || []);
    var wrap = el("div", "pp" + ((def.meta && def.meta.frame) === "phone" ? " phone" : ""));
    var frame = el("div", "pp-frame"); frame.setAttribute("role", "region"); frame.setAttribute("aria-label", "原型屏幕");
    var hd = el("div", "pp-hd"), body = el("div", "pp-body");
    var live = el("p", "pp-sr"); live.setAttribute("aria-live", "polite");
    frame.appendChild(hd); frame.appendChild(body); frame.appendChild(live); wrap.appendChild(frame); host.innerHTML = ""; host.appendChild(wrap);
    var showHot = !!opts.hot, nstate = null;
    function render() {
      var s = proto.snapshot();
      hd.innerHTML = ""; hd.appendChild(el("span", "", s.title)); hd.appendChild(el("span", "", "状态 · " + proto.stateName(s.state)));
      body.innerHTML = "";
      var focusId = nstate && nstate.step.target;
      proto.blocks().forEach(function (b) {
        var isHot = !!(b.to || b.state);
        var e = el(isHot ? "button" : "div", "pp-b " + (b.type || "text"), b.text);
        e.style.left = b.x + "%"; e.style.top = b.y + "%"; e.style.width = b.w + "%"; e.style.height = b.h + "%";
        e.dataset.id = b.id;
        if (isHot) { e.type = "button"; e.dataset.dim = "热区 " + b.id + " → " + (b.to || s.screen) + (b.state && b.state !== "normal" ? "/" + b.state : "") + " · " + b.w + "×" + b.h + "%";
          e.addEventListener("click", function () { if (narr.active()) return; proto.tap(b.id); }); }
        if (focusId && b.id === focusId) e.classList.add("focus");
        body.appendChild(e);
      });
      var old = wrap.querySelector(".pp-call"); if (old) old.remove();
      var oldL = frame.querySelector(".pp-lead"); if (oldL) oldL.remove();
      if (nstate) {
        var st = nstate.step, c = el("div", "pp-call"); c.setAttribute("role", "note");
        c.appendChild(el("span", "n", "讲解 " + (nstate.index + 1) + " / " + nstate.total + " · 建议 " + (st.seconds || 0) + " 秒"));
        c.appendChild(el("b", "", st.title)); c.appendChild(el("span", "", st.say));
        wrap.appendChild(c);
        var tgt = body.querySelector('[data-id="' + st.target + '"]');
        if (tgt) { var mk = el("span", "pp-mark", String(nstate.index + 1)); mk.setAttribute("aria-hidden", "true"); tgt.appendChild(mk); }
      }
      live.textContent = s.title + " · " + proto.stateName(s.state);
      if (opts.onRender) opts.onRender(s, nstate);
    }
    proto.onChange(render);
    narr.onChange(function (n) { nstate = n; render(); });
    function key(e) {
      if (!narr.active()) return;
      if (e.key === "ArrowRight" || e.key === " ") { e.preventDefault(); if (!narr.next()) narr.stop(); }
      else if (e.key === "ArrowLeft") { e.preventDefault(); narr.prev(); }
      else if (e.key === "Escape") { narr.stop(); }
    }
    document.addEventListener("keydown", key);
    render();
    return { proto: proto, narration: narr, frame: frame,
      setHot: function (v) { showHot = !!v; wrap.classList.toggle("hot", showHot); },
      destroy: function () { document.removeEventListener("keydown", key); proto.pause(true); } };
  }
  root.mountPlayer = mountPlayer;
})(typeof self !== "undefined" ? self : this);
