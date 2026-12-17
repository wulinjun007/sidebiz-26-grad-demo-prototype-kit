// t2：在 Chromium 里跑 driver.js 讲解模式（3 步高亮 + 下一步 + Esc 关闭）
import { chromium } from "playwright-core";
import fs from "node:fs";
const exe = process.env.HOME + "/.cache/ms-playwright/chromium-1259/chrome-linux64/chrome";
const js = fs.readFileSync("node_modules/driver.js/dist/driver.js.iife.js", "utf8");
const css = fs.readFileSync("node_modules/driver.js/dist/driver.css", "utf8");
const html = '<!doctype html><meta charset=utf-8><style>' + css + 'button{margin:40px;padding:12px}</style><button id=a>开始扫描</button><button id=b>确认</button><button id=c>提交审核</button><script>' + js + '<\/script>';
const br = await chromium.launch({ executablePath: exe }); const pg = await br.newPage();
await pg.setContent(html);
const checks = []; const ok = (n, c, d="") => checks.push({ name: n, pass: !!c, detail: d });
await pg.evaluate(() => { const d = window.driver.js.driver({ showProgress: true, steps: [
  { element: "#a", popover: { title: "第 1 步", description: "点这里开始" } },
  { element: "#b", popover: { title: "第 2 步", description: "确认结果" } },
  { element: "#c", popover: { title: "第 3 步", description: "提交给老师" } } ] }); window._d = d; d.drive(); });
await pg.waitForSelector(".driver-popover");
ok("弹层出现，标题为第 1 步", (await pg.textContent(".driver-popover-title")).includes("第 1 步"));
ok("第 1 步高亮 #a", await pg.evaluate(() => document.querySelector("#a").classList.contains("driver-active-element")));
await pg.click(".driver-popover-next-btn"); await pg.waitForTimeout(400);
ok("下一步 → 第 2 步", (await pg.textContent(".driver-popover-title")).includes("第 2 步"));
ok("进度文字", (await pg.textContent(".driver-popover-progress-text")).includes("2"), await pg.textContent(".driver-popover-progress-text"));
await pg.keyboard.press("ArrowRight"); await pg.waitForTimeout(400);
ok("方向键 → 第 3 步", (await pg.textContent(".driver-popover-title")).includes("第 3 步"));
await pg.keyboard.press("Escape"); await pg.waitForTimeout(400);
ok("Esc 关闭讲解", (await pg.$(".driver-popover")) === null);
await br.close();
const pass = checks.filter(c => c.pass).length;
fs.writeFileSync("t2_result.json", JSON.stringify({ tool: "driver.js", version: JSON.parse(fs.readFileSync("node_modules/driver.js/package.json")).version, pass, total: checks.length, checks }, null, 2));
console.log("t2:", pass + "/" + checks.length);
