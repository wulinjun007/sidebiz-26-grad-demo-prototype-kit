import { chromium } from "playwright-core";
const br = await chromium.launch({ executablePath: process.env.HOME + "/.cache/ms-playwright/chromium-1259/chrome-linux64/chrome" });
const pg = await br.newPage({ viewport: { width: 1280, height: 900 } });
const B = process.env.BASE || "file://" + process.cwd() + "/../";
await pg.goto(B + "index.html"); await pg.waitForTimeout(600);
const ids = (process.argv[2] || "top").split(",");
for (const id of ids) { if (id !== "top") await pg.evaluate(i => document.getElementById(i).scrollIntoView(), id); await pg.waitForTimeout(200); await pg.screenshot({ path: "../screenshots/s-" + id + ".png" }); }
await pg.goto(B + "app.html"); await pg.waitForTimeout(400); await pg.click("#hot"); await pg.click("#nstart"); await pg.waitForTimeout(200); await pg.screenshot({ path: "../screenshots/s-app-narr.png" });
await pg.evaluate(() => document.getElementById("deck").scrollIntoView()); await pg.screenshot({ path: "../screenshots/s-app-deck.png" });
await br.close();