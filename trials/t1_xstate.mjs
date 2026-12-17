// t1：用 xstate v5 跑一个毕设原型状态机（页面 + 状态 + 三分支：正常 / 超时 / 人工退回）
import { createMachine, createActor } from "xstate";
import fs from "node:fs";
const checks = [];
const ok = (name, cond, detail="") => checks.push({ name, pass: !!cond, detail });
const proto = createMachine({
  id: "demo", initial: "home",
  states: {
    home: { on: { TAP_START: "scan" } },
    scan: { initial: "loading", states: {
      loading: { after: { 80: "timeout" }, on: { DONE: "normal", FAIL: "error" } },
      normal: { on: { TAP_CONFIRM: "#demo.review" } },
      error: { on: { RETRY: "loading" } },
      timeout: { on: { RETRY: "loading" } } } },
    review: { on: { APPROVE: "done", REJECT: "scan" } },
    done: { type: "final" }
  }
});
const a = createActor(proto); a.start();
ok("初始在首页", a.getSnapshot().matches("home"));
a.send({ type: "TAP_START" });
ok("热区跳到 scan.loading", a.getSnapshot().matches({ scan: "loading" }));
a.send({ type: "DONE" }); ok("正常分支 → normal", a.getSnapshot().matches({ scan: "normal" }));
a.send({ type: "TAP_CONFIRM" }); ok("确认后进入人工审核", a.getSnapshot().matches("review"));
a.send({ type: "REJECT" }); ok("人工退回 → 回到 scan.loading", a.getSnapshot().matches({ scan: "loading" }));
await new Promise(r => setTimeout(r, 140));
ok("超时分支：80ms 无响应 → timeout", a.getSnapshot().matches({ scan: "timeout" }));
a.send({ type: "RETRY" }); a.send({ type: "DONE" }); a.send({ type: "TAP_CONFIRM" }); a.send({ type: "APPROVE" });
ok("通过后到达 final", a.getSnapshot().status === "done");
a.send({ type: "TAP_START" }); ok("final 后忽略事件（不会误跳）", a.getSnapshot().status === "done");
const b = createActor(proto); b.start(); b.send({ type: "APPROVE" });
ok("非法事件在首页被忽略", b.getSnapshot().matches("home"));
const pass = checks.filter(c => c.pass).length;
const res = { tool: "xstate", version: JSON.parse(fs.readFileSync("node_modules/xstate/package.json")).version, pass, total: checks.length, checks };
fs.writeFileSync("t1_result.json", JSON.stringify(res, null, 2));
console.log("t1:", pass + "/" + checks.length);
