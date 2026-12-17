# 方向 26｜毕设与设计大赛：交互演示原型 + 答辩页序

- 在线页面：https://wulinjun007.github.io/sidebiz-26-grad-demo-prototype-kit/
- 工具：https://wulinjun007.github.io/sidebiz-26-grad-demo-prototype-kit/app.html
- 完整报告：report.md；去 AI 味记录：iterations/ROUND_LOG.md；测试：trials/

## 里面有什么

- **演示原型台**（app.html）：热区跳转、状态切换、讲解模式（← → Esc），JSON 可编辑并校验；可导出不联网的单文件 HTML。
- **答辩页序生成器**：毕设 / 大赛 × 5–20 分钟，按秒分配每页，导出 PPTX（含备注）/ Markdown / JSON。
- **原型内核** lib/proto-core.js：无依赖，Node 和浏览器都能用。

## 边界

只提供模板和演示载体，不代做毕设、作业或设计内容，不承诺成绩或获奖。样例课题《车内遗留提醒》和其中数据均为虚构。

## 重新生成

```bash
python3 _build.py            # 生成 index.html、report.md、diagrams/、assets/
cd trials && npm i && node t1_xstate.mjs && node t3_pptx.mjs && node t2_driver.mjs && node t5_app.mjs
```

代码 MIT。vendor/pptxgen.bundle.js 来自 PptxGenJS（MIT，见 vendor/LICENSE-pptxgenjs.txt）。
