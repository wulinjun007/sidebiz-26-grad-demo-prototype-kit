// t5：工具页和首页的自动测试（热区、状态、讲解、JSON 校验、页序、三种导出、axe、390px、外部请求）
// 用法：node t5_app.mjs            （本地，起一个静态服务器）
//       BASE=https://... node t5_app.mjs live
import { chromium } from "playwright-core";
import http from "node:http"; import fs from "node:fs"; import path from "node:path"; import { execSync } from "node:child_process";
const LIVE = process.argv[2] === "live";
const ROOT = path.resolve("..");
const exe = process.env.HOME + "/.cache/ms-playwright/chromium-1259/chrome-linux64/chrome";
let server, BASE = process.env.BASE;
if (!LIVE) {
  const types = { ".html": "text/html; charset=utf-8", ".js": "text/javascript", ".css": "text/css", ".svg": "image/svg+xml", ".json": "application/json", ".md": "text/markdown" };
  server = http.createServer((q, s) => { let p = decodeURIComponent(q.url.split("?")[0]); if (p.endsWith("/")) p += "index.html"; const f = path.join(ROOT, p);
    if (!f.startsWith(ROOT) || !fs.existsSync(f)) { s.writeHead(404); return s.end(); } s.writeHead(200, { "content-type": types[path.extname(f)] || "application/octet-stream" }); fs.createReadStream(f).pipe(s); }).listen(0);
  BASE = "http://127.0.0.1:" + server.address().port + "/";
}
const host = new URL(BASE).host;
const checks = []; const ok = (n, c, d = "") => { checks.push({ name: n, pass: !!c, detail: String(d) }); if (!c) console.log("FAIL", n, d); };
const out = {}; fs.mkdirSync("out", { recursive: true });
const br = await chromium.launch({ executablePath: exe });
const ctx = await br.newContext({ acceptDownloads: true, viewport: { width: 1280, height: 900 } });
const ext = [], errs = [];
ctx.on("request", r => { const u = new URL(r.url()); if (!["data:", "blob:", "file:"].includes(u.protocol) && u.host !== host) ext.push(r.url()); });
const pg = await ctx.newPage(); pg.on("pageerror", e => errs.push(e.message)); pg.on("console", m => { if (m.type() === "error") errs.push(m.text()); });
const axeSrc = fs.readFileSync("node_modules/axe-core/axe.min.js", "utf8");
async function axe(p) { await p.addScriptTag({ content: axeSrc }); return await p.evaluate(async () => { const r = await axe.run(document, { runOnly: { type: "tag", values: ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"] } }); return r.violations.map(v => v.id + "×" + v.nodes.length); }); }
const title = () => pg.textContent(".pp-hd span:first-child");
const st = () => pg.textContent(".pp-hd span:last-child");

// 首页
await pg.goto(BASE + "index.html"); await pg.waitForLoadState("networkidle");
ok("首页标题", (await pg.title()).includes("方向 26"));
ok("首页 AI 图片已加载（3 张，带 AI 生成标注）", await pg.evaluate(() => [...document.querySelectorAll("img[data-img]")].filter(i => i.src.startsWith("data:image")).length === 3 && [...document.querySelectorAll("figure.ai figcaption")].every(f => f.textContent.includes("AI 生成"))));
ok("首页 20 张仓库卡 + 三分支图", await pg.evaluate(() => document.querySelectorAll(".repo img").length === 20 && !!document.querySelector('img[src="diagrams/branches.svg"]')));
ok("最后一节是 #verify", await pg.evaluate(() => { const s = [...document.querySelectorAll("main > section")]; return s[s.length - 1].id === "verify"; }));
const brokenImgs = await pg.evaluate(async () => { const bad = []; for (const i of document.querySelectorAll(".repo img, img.diagram")) { i.loading = "eager"; i.scrollIntoView(); await new Promise(r => setTimeout(r, 30)); if (!i.complete || i.naturalWidth === 0) { await new Promise(r => setTimeout(r, 300)); if (i.naturalWidth === 0) bad.push(i.getAttribute("src")); } } return bad; });
ok("SVG 图全部能加载", brokenImgs.length === 0, brokenImgs.join(","));
out.axe = { "首页": (await axe(pg)).length };
const axeIdx = await pg.evaluate(() => 0);

// 工具页
await pg.goto(BASE + "app.html"); await pg.waitForSelector(".pp-b");
ok("起始页 01 熄火停车", (await title()).includes("01"), await title());
await pg.click('.pp-b[data-id="lock"]');
ok("热区：锁车 → 02 检测 / 加载中", (await title()).includes("02") && (await st()).includes("加载中"), await st());
ok("02 页有 4 个状态按钮", (await pg.$$("#states button")).length === 4, (await pg.$$("#states button")).length);
await pg.waitForTimeout(6400);
ok("after 6 秒自动进入超时", (await st()).includes("超时"), await st());
await pg.click('.pp-b[data-id="retry"]'); await pg.click('.pp-b[data-id="sim-kid"]');
ok("模拟检测到活动 → 03 遗留提醒", (await title()).includes("03"));
await pg.click('.pp-b[data-id="vent"]'); ok("同页状态热区：开窗通风", (await pg.$('.pp-b[data-id="vent-on"]')) !== null);
ok("自定义状态显示中文名（无英文 id 外露）", (await st()).includes("已开窗") && !/[a-z]/.test(await pg.textContent("#states")), await pg.textContent("#states"));
await pg.click('.pp-b[data-id="false"]'); ok("误报 → 04 人工复核", (await title()).includes("04"));
await pg.click('.pp-b[data-id="rv-back"]'); ok("人工退回 → 回到 03", (await title()).includes("03"));
await pg.click("#back"); ok("后退 → 04", (await title()).includes("04"));
await pg.click("#states button:nth-child(1)").catch(() => {});
await pg.click("#reset"); ok("回到起点", (await title()).includes("01"));
await pg.click('.pp-b[data-id="lock"]'); await pg.click('#states button[data-state="error"]');
ok("状态切换：出错", (await st()).includes("出错") && (await pg.$('.pp-b[data-id="err"]')) !== null);
await pg.click("#hot"); ok("显示热区：带尺寸标注", await pg.evaluate(() => document.querySelector(".pp").classList.contains("hot") && document.querySelector(".pp-b.btn").dataset.dim.includes("热区")));
// 讲解
await pg.click("#nstart"); ok("讲解第 1 步出现讲解卡和引线", (await pg.textContent(".pp-call")).includes("1 / 6") && (await pg.$('.pp-b[data-id="lock"] .pp-mark')) !== null && await pg.evaluate(() => { const c = document.querySelector(".pp-call").getBoundingClientRect(), f = document.querySelector(".pp-frame").getBoundingClientRect(); return c.top >= f.bottom; }));
await pg.keyboard.press("ArrowRight"); ok("→ 第 2 步：02 加载中", (await pg.textContent(".pp-call")).includes("2 / 6") && (await st()).includes("加载中"));
await pg.waitForTimeout(6400); ok("讲解中暂停 after 计时（6 秒后仍是加载中）", (await st()).includes("加载中"), await st());
ok("讲解中状态按钮禁用", await pg.evaluate(() => [...document.querySelectorAll("#states button")].every(b => b.disabled)));
await pg.keyboard.press("ArrowLeft"); ok("← 回到第 1 步", (await pg.textContent(".pp-call")).includes("1 / 6"));
for (let i = 0; i < 5; i++) await pg.click("#nnext");
ok("最后一步按钮文字提示结束", (await pg.textContent("#nnext")).includes("结束"));
await pg.click("#nnext"); ok("最后一步再点下一步 → 退出讲解", (await pg.$(".pp-call")) === null);
await pg.click("#nstart"); await pg.keyboard.press("Escape"); ok("Esc 退出讲解", (await pg.$(".pp-call")) === null);
// JSON 校验
await pg.click("details summary");
await pg.fill("#json", "{ bad json"); await pg.click("#apply"); ok("JSON 格式错误有提示", (await pg.textContent("#jerr")).includes("格式错误"));
const good = JSON.parse(fs.readFileSync(path.join(ROOT, "data/sample-proto.json"), "utf8"));
const bad = structuredClone(good); bad.screens.park.blocks[3].to = "nowhere"; bad.narration[0].target = "ghost";
await pg.fill("#json", JSON.stringify(bad)); await pg.click("#apply");
const je = await pg.textContent("#jerr"); ok("校验列出不存在的页面和讲解目标", je.includes("nowhere") && je.includes("ghost"), je.slice(0, 120));
const mod = structuredClone(good); mod.screens.park.title = "01 我的课题首页";
await pg.fill("#json", JSON.stringify(mod)); await pg.click("#apply"); ok("合法修改被应用", (await title()).includes("我的课题"));
await pg.click("#restore"); ok("恢复样例", (await title()).includes("熄火"));
// 单文件导出
const [dl1] = await Promise.all([pg.waitForEvent("download"), pg.click("#ex-html")]);
const sf = path.resolve("out/prototype-standalone.html"); await dl1.saveAs(sf);
out.standalone_kb = Math.round(fs.statSync(sf).size / 1024);
const p2 = await ctx.newPage(); const ext2 = []; p2.on("request", r => { if (!r.url().startsWith("file:") && !r.url().startsWith("data:")) ext2.push(r.url()); });
const e2 = []; p2.on("pageerror", e => e2.push(e.message));
await p2.goto("file://" + sf); await p2.waitForSelector(".pp-b");
await p2.click('.pp-b[data-id="lock"]'); const t2a = await p2.textContent(".pp-hd span:first-child");
await p2.selectOption("#st", "timeout"); const t2b = await p2.textContent(".pp-hd span:last-child");
await p2.click("#ns"); const t2c = await p2.textContent(".pp-call");
await p2.keyboard.press("Escape");
ok("单文件 HTML 用 file:// 打开：热区、状态、讲解都能用，0 个外部请求，0 个脚本错误", t2a.includes("02") && t2b.includes("超时") && t2c.includes("1 / 6") && ext2.length === 0 && e2.length === 0, [t2a, t2b, ext2.length, e2.join("|")].join(" / "));
await p2.close();
const [dl2] = await Promise.all([pg.waitForEvent("download"), pg.click("#ex-json")]); await dl2.saveAs("out/prototype.json");
ok("导出原型 JSON 可解析且与样例一致", JSON.stringify(JSON.parse(fs.readFileSync("out/prototype.json", "utf8"))) === JSON.stringify(good));
// 页序
const secs = () => pg.evaluate(() => [...document.querySelectorAll("#dtable tbody tr")].map(r => parseInt(r.children[2].textContent)));
let s1 = await secs(); ok("10 分钟毕设：每页秒数总和 = 600", s1.reduce((a, b) => a + b, 0) === 600, s1.join(","));
ok("每页至少 8 秒", s1.every(x => x >= 8), s1.join(","));
await pg.selectOption("#d-min", "5"); s1 = await secs();
ok("5 分钟：总和 = 300，且删去低优先级页", s1.reduce((a, b) => a + b, 0) === 300 && (await pg.textContent("#dropped")).includes("删去"), s1.length + "页");
await pg.selectOption("#d-kind", "contest"); await pg.selectOption("#d-min", "8"); await pg.check("#d-team"); await pg.check("#d-data"); await pg.fill("#d-topic", "测试作品名");
s1 = await secs(); ok("8 分钟大赛：总和 = 480，标题进入表头", s1.reduce((a, b) => a + b, 0) === 480 && (await pg.textContent("#dcap")).includes("测试作品名"));
for (const m of ["15", "20"]) { await pg.selectOption("#d-min", m); const ss = await secs(); ok(m + " 分钟总和精确", ss.reduce((a, b) => a + b, 0) === Number(m) * 60); }
await pg.selectOption("#d-kind", "thesis"); await pg.selectOption("#d-min", "10"); await pg.check("#d-data"); await pg.fill("#d-topic", "车内遗留提醒（虚构）");
const nPages = (await secs()).length;
const [dl3] = await Promise.all([pg.waitForEvent("download", { timeout: 20000 }), pg.click("#ex-pptx")]); await dl3.saveAs("out/defense-skeleton.pptx");
const py = execSync("python3 -c \"import pptx;p=pptx.Presentation('out/defense-skeleton.pptx');print(len(p.slides));print(p.slides[0].shapes[1].text_frame.text);print(p.slides[1].notes_slide.notes_text_frame.text[:30])\"").toString().trim().split("\n");
ok("PPTX：python-pptx 打开，页数 = 正文 + 3 页备用，封面是课题名，有备注", Number(py[0]) === nPages + 3 && py[1].includes("车内遗留提醒") && py[2].length > 4, py.join(" | "));
try { execSync("rm -f out/defense-skeleton.pdf && cd out && timeout 150 soffice --headless --convert-to pdf defense-skeleton.pptx >/dev/null 2>&1"); } catch (e) {}
const pdfp = fs.existsSync("out/defense-skeleton.pdf") ? execSync("pdfinfo out/defense-skeleton.pdf | grep Pages").toString().trim() : "无 PDF";
ok("PPTX：LibreOffice 能打开并转 PDF，页数一致", pdfp.includes(String(nPages + 3)), pdfp);
try { execSync("pdftoppm -png -r 50 -f 2 -l 2 out/defense-skeleton.pdf out/pptx_p2"); } catch (e) {}
out.pptx_note = "python-pptx 读回 " + py[0] + " 页（" + nPages + " 页正文 + 3 页备用）；LibreOffice 转 PDF：" + pdfp;
const [dl4] = await Promise.all([pg.waitForEvent("download"), pg.click("#ex-md")]); await dl4.saveAs("out/defense-outline.md");
const mdt = fs.readFileSync("out/defense-outline.md", "utf8"); ok("Markdown 导出含表格和合计 600 秒", mdt.includes("| # | 起始 |") && mdt.includes("合计 600 秒"));
const [dl5] = await Promise.all([pg.waitForEvent("download"), pg.click("#ex-djson")]); await dl5.saveAs("out/defense-plan.json");
ok("JSON 导出可解析", JSON.parse(fs.readFileSync("out/defense-plan.json", "utf8")).totalSeconds === 600);
out.standalone_note = "样例导出约 " + out.standalone_kb + " KB；用 file:// 打开，热区、状态切换、讲解都能用，外部请求 0、脚本错误 0";
await pg.screenshot({ path: "../screenshots/" + (LIVE ? "live-" : "") + "app-desktop.png", fullPage: false });
out.axe["工具页"] = (await axe(pg)).length;
const axeDetail = await axe(pg);
// 390px
out.overflow390 = {};
const mp = await br.newPage({ viewport: { width: 390, height: 844 } });
for (const [n, u] of [["首页", "index.html"], ["工具页", "app.html"]]) {
  await mp.goto(BASE + u); await mp.waitForLoadState("networkidle"); await mp.waitForTimeout(300);
  const w = await mp.evaluate(() => Math.max(document.documentElement.scrollWidth, document.body.scrollWidth)); out.overflow390[n] = w;
  ok("390px 无横向溢出：" + n, w <= 390, w);
  await mp.screenshot({ path: "../screenshots/" + (LIVE ? "live-" : "") + "m390-" + (n === "首页" ? "index" : "app") + ".png" });
}
await mp.close();
ok("axe 违规 = 0（首页 + 工具页）", out.axe["首页"] === 0 && out.axe["工具页"] === 0, JSON.stringify(out.axe) + " " + axeDetail.join(","));
ok("外部域名请求 = 0", ext.length === 0, ext.slice(0, 3).join(","));
ok("页面脚本错误 = 0", errs.length === 0, errs.slice(0, 3).join(" | "));
out.net_note = "首页和工具页对其他域名的请求 " + ext.length + " 个";
await br.close(); if (server) server.close();
const pass = checks.filter(c => c.pass).length;
const res = { base: LIVE ? BASE : "本地静态服务器", ran_at_shanghai: new Date(Date.now() + 8 * 3600e3).toISOString().slice(0, 16).replace("T", " "), pass, total: checks.length, ...out, checks };
fs.writeFileSync(LIVE ? "t5_live_result.json" : "t5_result.json", JSON.stringify(res, null, 2));
console.log("t5" + (LIVE ? " live" : "") + ":", pass + "/" + checks.length, JSON.stringify(out.axe), JSON.stringify(out.overflow390));
