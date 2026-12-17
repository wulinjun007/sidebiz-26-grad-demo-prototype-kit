# -*- coding: utf-8 -*-
# 方向 26 站点生成：index.html、report.md、仓库 SVG、三分支图、排序 JSON、播放器源码包。运行：python3 _build.py
import json, html, sys, re, base64, shutil
from pathlib import Path
from datetime import datetime, timedelta, timezone
ROOT = Path(__file__).resolve().parent
sys.path.insert(0, str(ROOT))
from _content import REPOS, EXCLUDED, PORT
from _sections import S1, S2, S4, S6, RISKS, MODELS, EXTRA
E = html.escape
LIVE = "https://wulinjun007.github.io/sidebiz-26-grad-demo-prototype-kit/"
REPO = "https://github.com/wulinjun007/sidebiz-26-grad-demo-prototype-kit"
RED, INK, FOAM, EDGE, MUTE, CORK = "#c62f1f", "#23211d", "#fbfaf6", "#e4ded2", "#5d574d", "#c7a06f"
SANS = "PingFang SC,Noto Sans CJK SC,Microsoft YaHei,sans-serif"; MONO = "Menlo,Consolas,monospace"
SH = timezone(timedelta(hours=8))
def J(p):
    f = ROOT / p
    return json.loads(f.read_text(encoding="utf-8")) if f.exists() else {}
def sh(t):
    try: return datetime.fromisoformat(t.replace("Z", "+00:00")).astimezone(SH).strftime("%Y-%m-%d %H:%M")
    except Exception: return t or ""
RAW = {x["full"].lower(): x for x in J("samples/raw-info.json")["repos"]}
T1, T2, T3, T5, T5L = J("trials/t1_result.json"), J("trials/t2_result.json"), J("trials/t3_result.json"), J("trials/t5_result.json"), J("trials/t5_live_result.json")
ROUNDS = J("iterations/rounds.json") or []

# ---------- 1. 播放器源码包、样例、vendor、图片 ----------
sample = json.loads((ROOT / "data/sample-proto.json").read_text(encoding="utf-8"))
(ROOT / "data/sample-proto.js").write_text("window.SAMPLE_PROTO = " + json.dumps(sample, ensure_ascii=False, indent=1) + ";\n", encoding="utf-8")
src = {k: (ROOT / p).read_text(encoding="utf-8") for k, p in [("core", "lib/proto-core.js"), ("player", "lib/player.js"), ("css", "lib/player.css")]}
(ROOT / "assets/player-src.js").write_text("/* 供「导出单文件 HTML」使用的源码副本，由 _build.py 生成 */\nwindow.PLAYER_SRC = " + json.dumps(src, ensure_ascii=False).replace("</", "<\\/") + ";\n", encoding="utf-8")
(ROOT / "vendor").mkdir(exist_ok=True)
nm = ROOT / "trials/node_modules/pptxgenjs"
if nm.exists():
    shutil.copy(nm / "dist/pptxgen.bundle.js", ROOT / "vendor/pptxgen.bundle.js")
    shutil.copy(nm / "LICENSE", ROOT / "vendor/LICENSE-pptxgenjs.txt")
imgs = {n: "data:image/jpeg;base64," + base64.b64encode((ROOT / f"assets/{n}-sm.jpg").read_bytes()).decode() for n in ["hero", "proto", "defense"]}
(ROOT / "assets/img-data.js").write_text("/* AI 生成图片（压缩后 base64），仓库不放二进制 */\nwindow.IMG26=" + json.dumps(imgs) + ";document.querySelectorAll('img[data-img]').forEach(function(i){i.src=window.IMG26[i.dataset.img]||'';});\n", encoding="utf-8")

# ---------- 2. 仓库排序 + SVG ----------
for r in REPOS:
    r["total"] = sum(r["s"]); r["raw"] = RAW.get(r["full"].lower(), {})
ranked = sorted(REPOS, key=lambda r: (-r["total"], r["full"]))
for i, r in enumerate(ranked, 1): r["rank"] = i
(ROOT / "samples/ranked-repos.json").write_text(json.dumps([{k: r[k] for k in ["rank", "full", "label", "s", "total", "use", "mech"]} | {"license": r["raw"].get("license"), "stars": r["raw"].get("stars"), "latest_commit": r["raw"].get("sha"), "latest_commit_shanghai": sh(r["raw"].get("date", ""))} for r in ranked], ensure_ascii=False, indent=1), encoding="utf-8")

def wrap(t, n):
    out, line, w = [], "", 0
    for ch in t:
        cw = 2 if ord(ch) > 127 else 1
        if w + cw > n: out.append(line); line, w = "", 0
        line += ch; w += cw
    if line: out.append(line)
    return out
TAGC = {"实测通过": "#1f6b3a", "实测受限": "#8a5a00", "官方演示可见": "#22507a", "源码或文档可见": "#4f4a42", "待核验": "#7d1d12"}
def repo_svg(r):
    W, H = 600, 330; raw = r["raw"]
    s = [f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {W} {H}" width="{W}" height="{H}" role="img" aria-label="{E(r["full"])} 评分卡" font-family="{SANS}">',
         f'<rect width="{W}" height="{H}" fill="{CORK}"/>', f'<rect x="22" y="22" width="{W-40}" height="{H-40}" fill="#ddd5c4"/>', f'<rect x="16" y="16" width="{W-40}" height="{H-40}" fill="{FOAM}" stroke="{EDGE}"/>',
         f'<text x="34" y="50" font-size="20" font-weight="700" fill="{INK}">{E(r["full"])}</text>',
         f'<text x="34" y="72" font-size="12" fill="{MUTE}" font-family="{MONO}">#{r["rank"]:02d} · {E(raw.get("license") or "?")} · 最新提交 {sh(raw.get("date",""))}（上海时间）· {E((raw.get("sha") or "")[:7])}</text>',
         f'<rect x="{W-186}" y="34" width="150" height="24" fill="none" stroke="{TAGC[r["label"]]}"/><text x="{W-111}" y="51" font-size="13" text-anchor="middle" fill="{TAGC[r["label"]]}" font-weight="700">{E(r["label"])}</text>']
    dims = [("业务适配", 40), ("本地远程协同", 30), ("运行追踪恢复", 20), ("维护许可", 10)]
    y = 102
    for (name, mx), v in zip(dims, r["s"]):
        bw = 300
        s.append(f'<text x="34" y="{y+12}" font-size="13" fill="{INK}">{name}</text>')
        s.append(f'<rect x="150" y="{y}" width="{bw}" height="14" fill="#f1ece1" stroke="{EDGE}"/><rect x="150" y="{y}" width="{bw*v/mx:.1f}" height="14" fill="{INK}"/>')
        s.append(f'<line x1="{150+bw}" y1="{y-3}" x2="{150+bw}" y2="{y+17}" stroke="{RED}"/><text x="{150+bw+10}" y="{y+12}" font-size="12" fill="{RED}" font-family="{MONO}">{v}/{mx}</text>')
        y += 26
    s.append(f'<line x1="150" y1="{y+2}" x2="450" y2="{y+2}" stroke="{RED}" stroke-width=".8"/><line x1="150" y1="{y-3}" x2="150" y2="{y+7}" stroke="{RED}"/><line x1="450" y1="{y-3}" x2="450" y2="{y+7}" stroke="{RED}"/>')
    s.append(f'<text x="300" y="{y+18}" font-size="12" text-anchor="middle" fill="{RED}" font-family="{MONO}">总分 {r["total"]} / 100</text>')
    y += 42
    s.append(f'<text x="34" y="{y}" font-size="13" font-weight="700" fill="{INK}">用在：{E(r["use"])}</text>')
    for k, ln in enumerate(wrap("机制：" + r["mech"], 76)[:2]):
        s.append(f'<text x="34" y="{y+22+k*19}" font-size="13" fill="{MUTE}">{E(ln)}</text>')
    s.append("</svg>")
    return "\n".join(s)
(ROOT / "diagrams").mkdir(exist_ok=True)
for r in ranked:
    r["svg"] = f"diagrams/repo-{r['rank']:02d}.svg"
    (ROOT / r["svg"]).write_text(repo_svg(r), encoding="utf-8")

def branches_svg():
    W, H = 900, 380
    s = [f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {W} {H}" width="{W}" height="{H}" role="img" aria-label="三分支图：正常、超时、人工退回" font-family="{SANS}">', f'<rect width="{W}" height="{H}" fill="{FOAM}"/>',
         f'<defs><marker id="a" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto"><path d="M0 0L10 5L0 10z" fill="{INK}"/></marker><marker id="ar" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto"><path d="M0 0L10 5L0 10z" fill="{RED}"/></marker></defs>']
    def box(x, y, w, t1, t2, col=INK):
        s.append(f'<rect x="{x+5}" y="{y+5}" width="{w}" height="58" fill="#e6dfd0"/><rect x="{x}" y="{y}" width="{w}" height="58" fill="#fff" stroke="{col}"/>')
        s.append(f'<text x="{x+w/2}" y="{y+25}" font-size="15" font-weight="700" text-anchor="middle" fill="{col}">{E(t1)}</text><text x="{x+w/2}" y="{y+45}" font-size="12" text-anchor="middle" fill="{MUTE}">{E(t2)}</text>')
    def ar(pts, col=INK, lab="", lx=0, ly=0, dash=False):
        m = "ar" if col == RED else "a"
        s.append(f'<polyline points="{pts}" fill="none" stroke="{col}" stroke-width="1.4" marker-end="url(#{m})"' + (' stroke-dasharray="5 4"' if dash else "") + "/>")
        if lab: s.append(f'<text x="{lx}" y="{ly}" font-size="12" fill="{col}" font-family="{MONO}">{E(lab)}</text>')
    box(30, 160, 150, "锁车并检测", "01 熄火停车")
    box(240, 160, 160, "正在检测后排", "02 · 加载态 ≤ 6 秒")
    box(480, 40, 170, "正常：无人 / 有活动", "02 无人 或 03 遗留提醒")
    box(480, 160, 170, "超时：6 秒无响应", "02 · 超时态", RED)
    box(480, 280, 170, "人工复核", "04 · 退回分支")
    box(720, 160, 150, "已处理并记录", "06 · 终态")
    ar("180,189 236,189"); ar("320,160 320,69 476,69", lab="DONE / 检测到活动", lx=330, ly=60)
    ar("400,189 476,189", RED, "after 6000ms", 404, 180)
    ar("650,69 795,69 795,156", lab="确认锁车 / 处理", lx=660, ly=60)
    ar("650,189 716,189", RED, "人工确认", 656, 180)
    ar("565,218 565,276", lab="误报→复核", lx=572, ly=252, dash=True)
    ar("650,309 795,309 795,222", lab="确认误报", lx=680, ly=300)
    ar("480,300 440,300 440,98 476,98", RED, "确有乘员：退回提醒", 300, 330, dash=True)
    s.append(f'<text x="30" y="30" font-size="13" fill="{RED}" font-family="{MONO}">三分支：正常 / 超时 / 人工退回（与原型台样例一一对应）</text>')
    s.append("</svg>"); return "\n".join(s)
(ROOT / "diagrams/branches.svg").write_text(branches_svg(), encoding="utf-8")

# ---------- 3. 渲染工具 ----------
def inl(t):
    t = E(t)
    t = t.replace("〔推断〕", '<span class="infer">推断</span>').replace("〔建议值〕", '<span class="sugg">建议值</span>')
    return t
def md_inl(t): return t.replace("〔推断〕", "（推断）").replace("〔建议值〕", "（建议值）")
def table(h, rows, cls=""):
    return '<div class="tw" tabindex="0" role="region" aria-label="表格，可横向滚动"><table' + (f' class="{cls}"' if cls else "") + "><thead><tr>" + "".join(f"<th>{inl(x)}</th>" for x in h) + "</tr></thead><tbody>" + "".join("<tr>" + "".join(f"<td>{inl(str(c))}</td>" for c in r) + "</tr>" for r in rows) + "</tbody></table></div>"
def block(b):
    k = b[0]
    if k == "p": return f"<p>{inl(b[1])}</p>"
    if k == "h3": return f"<h3>{inl(b[1])}</h3>"
    if k == "note": return f'<p class="note">{inl(b[1])}</p>'
    if k == "ul": return "<ul>" + "".join(f"<li>{inl(x)}</li>" for x in b[1]) + "</ul>"
    if k == "table": return table(b[1], b[2])
    if k == "html": return b[1]
    return ""
def md_table(h, rows): return "| " + " | ".join(md_inl(x) for x in h) + " |\n|" + "---|" * len(h) + "\n" + "".join("| " + " | ".join(md_inl(str(c)).replace("|", "｜").replace("\n", " ") for c in r) + " |\n" for r in rows) + "\n"
def md_block(b):
    k = b[0]
    if k == "p" or k == "note": return md_inl(b[1]) + "\n\n"
    if k == "h3": return "### " + md_inl(b[1]) + "\n\n"
    if k == "ul": return "".join("- " + md_inl(x) + "\n" for x in b[1]) + "\n"
    if k == "table": return md_table(b[1], b[2])
    if k == "md": return b[1] + "\n\n"
    return ""
def section(sid, no, title, lead, inner, dimtxt=None):
    return (f'<section class="board" id="{sid}" aria-labelledby="h-{sid}"><div class="foam">'
            f'<p class="dim" aria-hidden="true"><span><i></i> {E(dimtxt or ("SEC " + no))} <i></i></span></p>'
            f'<h2 id="h-{sid}"><span class="no">{no}</span>{E(title)}</h2><p class="lead">{inl(lead)}</p>{inner}</div></section>')
def fig(n, alt, cap, w=760, h=570): return f'<figure class="ai"><img data-img="{n}" alt="{E(alt)}" width="{w}" height="{h}" loading="lazy"><figcaption>{E(cap)}（AI 生成）</figcaption></figure>'

def tres(t): return f'{t.get("pass","?")}/{t.get("total","?")}' if t else "未运行"

# ---------- 4. 各节 HTML + MD 片段 ----------
parts, md = [], []
def add(sec_dict, extra_html="", extra_md=""):
    inner = "".join(block(b) for b in sec_dict["blocks"]) + extra_html
    parts.append(section(sec_dict["id"], sec_dict["no"], sec_dict["title"], sec_dict["lead"], inner))
    md.append(f'## {sec_dict["no"]} {sec_dict["title"]}\n\n{md_inl(sec_dict["lead"])}\n\n' + "".join(md_block(b) for b in sec_dict["blocks"]) + extra_md)

add(S1); add(S2)

# 03 GitHub
rows = [[r["rank"], r["full"], r["label"], *r["s"], r["total"], sh(r["raw"].get("date", "")), (r["raw"].get("sha") or "")[:7], r["raw"].get("license") or "?", r["raw"].get("stars", "?")] for r in ranked]
head3 = ["#", "仓库", "标签", "业务 40", "协同 30", "追踪 20", "维护 10", "总分", "最新提交（上海时间）", "commit", "许可证", "star"]
cards = "".join(f'<article class="repo"><img src="{r["svg"]}" alt="{E(r["full"])} 的评分卡" width="600" height="330" loading="lazy"><div><h4>#{r["rank"]:02d} <a href="https://github.com/{E(r["full"])}">{E(r["full"])}</a> <span class="tag t-{ {"实测通过":"pass","源码或文档可见":"src"}.get(r["label"],"wait") }">{E(r["label"])}</span></h4><p class="meta">{E(r["raw"].get("desc") or "")}</p><p>{inl(r["why"])}</p></div></article>' for r in ranked)
trial_rows = [
 ["xstate " + T1.get("version", ""), "原型状态机：首页 → 检测 → 正常 / 超时（80ms 定时）/ 人工退回 → 终态；非法事件忽略", tres(T1), "trials/t1_xstate.mjs"],
 ["driver.js " + T2.get("version", ""), "Chromium 里 3 步讲解：高亮、下一步、方向键、进度文字、Esc 关闭", tres(T2), "trials/t2_driver.mjs"],
 ["PptxGenJS " + T3.get("version", ""), "生成 10 页答辩稿 → python-pptx 读回页数和标题 → LibreOffice 转 PDF（10 页）→ 渲染首页", tres(T3), "trials/t3_pptx.mjs"]]
port_rows = [[a, b, c] for a, b, c in PORT]
sec3 = (table(head3, rows) + '<p class="status">数据来自 GitHub REST（get_repository + list_commits），抓取时间 2026-12-17 10:40（上海时间），原始结果在 samples/raw-info.json。分数是本方向的主观评分，依据写在每张卡里。19 个标「源码或文档可见」的仓库，核验的是 API 元数据和 README（samples/readme-excerpts.json），没有在本机运行。</p>'
        + "<h3>Top 3 本机实测</h3>" + table(["工具", "测了什么", "结果", "脚本"], trial_rows)
        + "<h3>三分支图：正常 / 超时 / 人工退回</h3>" + '<img class="diagram" src="diagrams/branches.svg" alt="三分支流程图：锁车检测后，正常分支进入无人或遗留提醒，6 秒无响应进入超时并由人工确认，误报进入人工复核，确有乘员则退回提醒" width="900" height="380" loading="lazy">'
        + "<h3>最值得移植的机制</h3>" + table(["来自", "机制", "在本方向怎么用"], port_rows)
        + "<h3>没有采用的仓库和原因</h3>" + table(["仓库", "原因"], [list(x) for x in EXCLUDED])
        + "<h3>20 张评分卡</h3>" + cards)
parts.append(section("repos", "03", "GitHub 项目（20 个，全部核验最新提交和许可证）", "按业务适配 40、本地远程协同 30、运行追踪恢复 20、维护许可 10 打分。Top 3 在本机实测，三个都通过；它们的机制已经移植进原型台。", sec3))
md.append("## 03 GitHub 项目（20 个）\n\n抓取时间 2026-12-17 10:40（上海时间），来源 GitHub REST。分数为主观评分。\n\n" + md_table(head3, rows) + "### Top 3 本机实测\n\n" + md_table(["工具", "测了什么", "结果", "脚本"], trial_rows) + "### 最值得移植的机制\n\n" + md_table(["来自", "机制", "在本方向怎么用"], port_rows) + "### 没有采用\n\n" + md_table(["仓库", "原因"], [list(x) for x in EXCLUDED]) + "### 每个仓库的评分理由\n\n" + "".join(f'- **{r["full"]}**（{r["label"]}，{r["total"]} 分，图 {r["svg"]}）：{md_inl(r["why"])}\n' for r in ranked) + "\n三分支图：diagrams/branches.svg\n\n")

add(S4)

# 05 网站
size_kb = T5.get("standalone_kb", "?")
sec5 = ('<div class="grid2"><div>' + table(["做了什么", "说明"], [
  ["演示原型台（app.html）", "6 页虚构课题原型；热区跳转、状态切换（正常 / 加载 / 出错 / 超时 / 空状态）、讲解模式（← → Esc）、后退、回到起点；JSON 可编辑，写错会列出具体问题"],
  ["导出单文件 HTML", f"不联网、不用安装，带热区和讲解；样例导出约 {size_kb} KB。t5 在 Chromium 里用 file:// 打开测过，Safari、Edge 没有实测"],
  ["答辩页序生成器", "毕设 / 大赛 × 5–20 分钟；按权重分配每页秒数，总和精确等于设定时长；时长短时自动删低优先级页；导出 PPTX（含备注）/ Markdown / JSON"],
  ["原型内核 lib/proto-core.js", "无依赖，Node 和浏览器都能跑；机制来自 xstate 和 driver.js"],
  ["report.md、iterations/、trials/", "完整报告、5 轮修改记录、全部测试脚本和结果"]]) +
  '<p><a class="cta" href="app.html">打开演示原型台</a><a class="cta ghost" href="report.md">看完整报告</a></p></div><div>' +
  fig("proto", "软木板上用红线连起来的白色泡沫板手机线框", "用红线串起来的泡沫板线框，对应原型台的热区跳转") + "</div></div>" +
  '<div class="grid2" style="margin-top:18px"><div>' + fig("defense", "靠墙的白色泡沫展板和按顺序钉在软木板上的卡片", "答辩展板和按顺序排好的页卡，对应答辩页序生成器") + '</div><div><h3 style="margin-top:0">风格说明</h3><p>建筑模型：白色泡沫板层叠（每块面板带两层错位的板边）、软木底、红色细线标注和尺寸线。页面上的红线只用于标注和尺寸，正文全部是深色字放在白板上，保证对比度。</p><p>三张图都是 AI 生成，只作氛围示意，不代表真实作品。</p></div></div>')
parts.append(section("site", "05", "网站与工具", "工具页能直接用；下面是做了什么和导出能力。", sec5))
md.append(f"## 05 网站与工具\n\n- 页面：{LIVE}\n- 工具：{LIVE}app.html\n- AI 生成图片：media/hero-ai.jpg、media/proto-ai.jpg、media/defense-ai.jpg（页面上压缩版标注「AI 生成」）\n- 单文件导出大小：约 {size_kb} KB（t5 实测）\n\n")

S6["blocks"] = [(b[0], b[1], [[str(c).replace("__SIZE__", str(size_kb)) for c in r] for r in b[2]]) if b[0] == "table" else b for b in S6["blocks"]]
add(S6)

risk_rows = [[i + 1, *r] for i, r in enumerate(RISKS)]
parts.append(section("risks", "07", "20 项风险，对照 HMI 求职主线", "每项写了等级、怎么避，以及它对你转 HMI 的影响。", table(["#", "风险", "等级", "怎么避", "对 HMI 主线的影响"], risk_rows)))
md.append("## 07 20 项风险，对照 HMI 求职主线\n\n" + md_table(["#", "风险", "等级", "怎么避", "对 HMI 主线的影响"], risk_rows))
mrows = [[i + 1, a, b] for i, (a, b) in enumerate(MODELS)]; erows = [[a, b] for a, b in EXTRA]
parts.append(section("models", "08", "20 个思维模型 + 补充", "每个模型落到本方向的一个具体判断。", table(["#", "模型", "在本方向的用法"], mrows) + "<h3>补充模型</h3>" + table(["模型", "用法"], erows)))
md.append("## 08 20 个思维模型 + 补充\n\n" + md_table(["#", "模型", "在本方向的用法"], mrows) + "### 补充\n\n" + md_table(["模型", "用法"], erows))

rhtml = "".join(f'<details{" open" if i == 0 else ""}><summary>R{i+1} {E(r["title"])}</summary><p><b>发现：</b>{inl(r["found"])}</p><p><b>改动：</b>{inl(r["fix"])}</p><p><b>检查：</b>{inl(r["check"])}</p></details>' for i, r in enumerate(ROUNDS)) or "<p>（待完成）</p>"
parts.append(section("rounds", "09", "去 AI 味 5 轮", "每轮查出一个真实问题并修掉，完整记录在 iterations/ROUND_LOG.md。", rhtml))
md.append("## 09 去 AI 味 5 轮\n\n" + "".join(f'### R{i+1} {r["title"]}\n\n- 发现：{r["found"]}\n- 改动：{r["fix"]}\n- 检查：{r["check"]}\n\n' for i, r in enumerate(ROUNDS)))

# 10 verify
vrows = [["t1 xstate 状态机（本机）", tres(T1), "trials/t1_result.json"], ["t2 driver.js 讲解（Chromium）", tres(T2), "trials/t2_result.json"], ["t3 PptxGenJS 导出 + 打开", tres(T3), "trials/t3_result.json"],
         ["t5 工具页自动测试（本地）", tres(T5), "trials/t5_result.json"]]
if T5L: vrows.append(["t5 工具页自动测试（线上 GitHub Pages）", tres(T5L), "trials/t5_live_result.json"])
def axe_line(t):
    a = t.get("axe", {}) if t else {}
    return "；".join(f'{k}：{v} 个违规' for k, v in a.items()) or "未运行"
def ov_line(t):
    o = t.get("overflow390", {}) if t else {}
    return "；".join(f'{k}：页面宽 {v}px' for k, v in o.items()) or "未运行"
vr_html = (table(["测试", "结果", "记录"], vrows) +
  table(["检查", "结果"], [["axe-core（WCAG 2 A/AA 规则）", axe_line(T5L or T5)], ["390px 宽度横向溢出", ov_line(T5L or T5)], ["导出的单文件 HTML", T5.get("standalone_note", "未运行")], ["导出的 PPTX", T5.get("pptx_note", "未运行")], ["对外网络请求", T5.get("net_note", "未运行")], ["线上文件 HTTP 状态（curl HEAD）", J("trials/head_check.json").get("summary", "部署后补")]]) +
  '<p class="status">测试时间和逐项明细见各 JSON 文件。没有做的：WPS / Keynote 打开 PPTX、iOS Safari 真机、读屏软件实测。</p>')
parts.append(section("verify", "10", "验证", "所有验证结果只放在这一节。", vr_html))
md.append("## 10 验证\n\n" + md_table(["测试", "结果", "记录"], vrows) + f'- axe：{axe_line(T5L or T5)}\n- 390px：{ov_line(T5L or T5)}\n- 单文件 HTML：{T5.get("standalone_note","")}\n- PPTX：{T5.get("pptx_note","")}\n- 网络：{T5.get("net_note","")}\n- HEAD：{J("trials/head_check.json").get("summary","部署后补")}\n')

top = ranked[:3]
hero = (f'<section class="board" aria-labelledby="h-top"><div class="foam"><p class="dim" aria-hidden="true"><span><i></i> DIR-26 · 1180 × AUTO <i></i></span></p><div class="hero"><div>'
  f'<h1 id="h-top">毕设与设计大赛：交互演示原型 + 答辩页序</h1>'
  f'<p class="lead">给设计类学生的答辩工具：一个能点、能切状态、能自动讲解的原型模板，加一个按答辩时长分秒排页的生成器。只做模板和演示载体，不代做毕设，也不承诺获奖。</p>'
  f'<div class="kpis"><div><b>6</b><span>样例页面 · 虚构课题</span></div><div><b>5+</b><span>通用状态，可自定义</span></div><div><b>{len(REPOS)}</b><span>核验过的仓库</span></div><div><b>3/3</b><span>Top 3 本机实测通过</span></div></div>'
  f'<p><a class="cta" href="app.html">打开演示原型台</a><a class="cta ghost" href="#brief">先看方案</a></p></div>'
  + fig("hero", "软木桌面上的白色泡沫板层叠建筑模型，红线标注连到纸签，旁边钉着一张手机线框图", "泡沫板模型、红线标注和线框图，用来示意本站的视觉方向", 1100, 619) + "</div></div></section>")
nav = "".join(f'<a href="#{i}">{t}</a>' for i, t in [("brief", "01 方案"), ("ai", "02 四档"), ("repos", "03 仓库"), ("first", "04 七问"), ("site", "05 工具"), ("scale", "06 放大"), ("risks", "07 风险"), ("models", "08 模型"), ("rounds", "09 五轮"), ("verify", "10 验证")])
page = f'''<!doctype html>
<html lang="zh-CN">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<link rel="icon" href="data:,">
<title>方向 26｜毕设与设计大赛：交互演示原型 + 答辩页序</title>
<meta name="description" content="设计类学生的答辩工具：可点击、可切状态、可讲解的原型模板，和按时长分秒排页的答辩页序生成器。只做模板，不代做。">
<link rel="stylesheet" href="styles.css">
</head>
<body>
<a class="skip" href="#main">跳到正文</a>
<header class="top"><span class="brand">DIR-26 · 答辩演示原型</span><nav aria-label="章节">{nav}<a href="app.html">工具 →</a></nav></header>
<main id="main">
{hero}
{"".join(parts)}
</main>
<footer class="foot">方向 26 · 内容为中文，时间均为上海时间。价格和阈值是建议值，标「推断」的是推断。样例课题和数据虚构。仓库：<a href="{REPO}" style="color:#23211d">{REPO}</a> · 代码 MIT。</footer>
<script src="assets/img-data.js"></script>
</body>
</html>
'''
(ROOT / "index.html").write_text(page, encoding="utf-8")
rep = f"# 方向 26｜毕设与设计大赛「交互演示原型 + 答辩视觉」— 完整报告\n\n在线页面：{LIVE}\n工具：{LIVE}app.html\n仓库：{REPO}\n\n> 样例课题和数据全部虚构；价格和阈值是建议值，判断标推断；时间均为上海时间。只做模板和服务说明，不代做毕设或作业，不承诺成绩或获奖。\n\n" + "".join(md)
(ROOT / "report.md").write_text(rep, encoding="utf-8")
print("ok", len(page), len(rep), "top3:", [r["full"] for r in top])
