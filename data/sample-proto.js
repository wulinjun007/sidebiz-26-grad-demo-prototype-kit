window.SAMPLE_PROTO = {
 "meta": {
  "title": "虚构课题《车内遗留提醒》中控屏原型",
  "note": "演示用虚构课题和虚构数据；替换成你自己的原创课题后再用于答辩。",
  "frame": "landscape"
 },
 "start": "park",
 "screens": {
  "park": {
   "title": "01 熄火停车",
   "blocks": [
    {
     "id": "gear",
     "type": "title",
     "text": "P 档 · 已熄火",
     "x": 6,
     "y": 8,
     "w": 50,
     "h": 14
    },
    {
     "id": "tip",
     "type": "text",
     "text": "下车前，系统会检测后排座椅",
     "x": 6,
     "y": 26,
     "w": 55,
     "h": 10
    },
    {
     "id": "seat",
     "type": "card",
     "text": "后排 · 2 个座位传感器在线",
     "x": 6,
     "y": 42,
     "w": 48,
     "h": 22
    },
    {
     "id": "lock",
     "type": "btn",
     "text": "锁车并检测后排",
     "x": 62,
     "y": 66,
     "w": 32,
     "h": 18,
     "to": "scan",
     "state": "loading"
    }
   ]
  },
  "scan": {
   "title": "02 后排检测",
   "blocks": [
    {
     "id": "result",
     "type": "title",
     "text": "后排无人",
     "x": 6,
     "y": 10,
     "w": 50,
     "h": 14
    },
    {
     "id": "detail",
     "type": "text",
     "text": "座位压力与雷达均未检测到活动",
     "x": 6,
     "y": 28,
     "w": 60,
     "h": 10
    },
    {
     "id": "confirm",
     "type": "btn",
     "text": "确认锁车",
     "x": 62,
     "y": 66,
     "w": 32,
     "h": 18,
     "to": "done"
    }
   ],
   "states": {
    "loading": {
     "hide": [
      "result",
      "detail",
      "confirm"
     ],
     "after": {
      "ms": 6000,
      "to": "scan",
      "state": "timeout"
     },
     "blocks": [
      {
       "id": "spin",
       "type": "title",
       "text": "正在检测后排…",
       "x": 6,
       "y": 10,
       "w": 60,
       "h": 14
      },
      {
       "id": "bar",
       "type": "meter",
       "text": "",
       "x": 6,
       "y": 32,
       "w": 60,
       "h": 6
      },
      {
       "id": "sim-ok",
       "type": "btn",
       "text": "模拟：无人",
       "x": 6,
       "y": 66,
       "w": 26,
       "h": 18,
       "to": "scan",
       "state": "normal"
      },
      {
       "id": "sim-kid",
       "type": "btn",
       "text": "模拟：检测到活动",
       "x": 36,
       "y": 66,
       "w": 32,
       "h": 18,
       "to": "alert"
      }
     ]
    },
    "timeout": {
     "hide": [
      "result",
      "detail",
      "confirm"
     ],
     "blocks": [
      {
       "id": "to-title",
       "type": "warn",
       "text": "检测超时：传感器 6 秒无响应",
       "x": 6,
       "y": 10,
       "w": 70,
       "h": 16
      },
      {
       "id": "to-tip",
       "type": "text",
       "text": "请回头确认后排，再决定是否锁车",
       "x": 6,
       "y": 32,
       "w": 60,
       "h": 10
      },
      {
       "id": "manual",
       "type": "btn",
       "text": "我已确认后排无人",
       "x": 6,
       "y": 66,
       "w": 36,
       "h": 18,
       "to": "done"
      },
      {
       "id": "retry",
       "type": "btn",
       "text": "重新检测",
       "x": 62,
       "y": 66,
       "w": 32,
       "h": 18,
       "to": "scan",
       "state": "loading"
      }
     ]
    },
    "error": {
     "hide": [
      "result",
      "detail",
      "confirm"
     ],
     "blocks": [
      {
       "id": "err",
       "type": "warn",
       "text": "后排传感器故障",
       "x": 6,
       "y": 10,
       "w": 60,
       "h": 16
      },
      {
       "id": "err-tip",
       "type": "text",
       "text": "本次无法自动检测，已记录故障码，下车前请人工确认",
       "x": 6,
       "y": 32,
       "w": 70,
       "h": 10
      },
      {
       "id": "err-ok",
       "type": "btn",
       "text": "我已人工确认",
       "x": 62,
       "y": 66,
       "w": 32,
       "h": 18,
       "to": "done"
      }
     ]
    }
   }
  },
  "alert": {
   "title": "03 检测到遗留",
   "blocks": [
    {
     "id": "warn",
     "type": "warn",
     "text": "后排检测到活动，暂不锁车",
     "x": 6,
     "y": 8,
     "w": 70,
     "h": 16
    },
    {
     "id": "why",
     "type": "text",
     "text": "座位 2 压力变化 + 雷达微动",
     "x": 6,
     "y": 30,
     "w": 50,
     "h": 10
    },
    {
     "id": "vent",
     "type": "btn",
     "text": "开窗通风",
     "x": 6,
     "y": 66,
     "w": 24,
     "h": 18,
     "state": "venting"
    },
    {
     "id": "notify",
     "type": "btn",
     "text": "通知车主手机",
     "x": 34,
     "y": 66,
     "w": 28,
     "h": 18,
     "to": "phone"
    },
    {
     "id": "false",
     "type": "btn",
     "text": "误报，人工复核",
     "x": 66,
     "y": 66,
     "w": 28,
     "h": 18,
     "to": "review"
    }
   ],
   "states": {
    "venting": {
     "blocks": [
      {
       "id": "vent-on",
       "type": "card",
       "text": "车窗已开 3 cm，空调保持运行",
       "x": 6,
       "y": 44,
       "w": 52,
       "h": 16
      }
     ]
    }
   }
  },
  "review": {
   "title": "04 人工复核（退回分支）",
   "blocks": [
    {
     "id": "rv-title",
     "type": "title",
     "text": "请回头查看后排",
     "x": 6,
     "y": 10,
     "w": 60,
     "h": 14
    },
    {
     "id": "rv-tip",
     "type": "text",
     "text": "复核结果会回传，用于降低误报",
     "x": 6,
     "y": 28,
     "w": 60,
     "h": 10
    },
    {
     "id": "rv-back",
     "type": "btn",
     "text": "确有乘员，退回提醒",
     "x": 6,
     "y": 66,
     "w": 38,
     "h": 18,
     "to": "alert"
    },
    {
     "id": "rv-ok",
     "type": "btn",
     "text": "确认误报，锁车",
     "x": 62,
     "y": 66,
     "w": 32,
     "h": 18,
     "to": "done"
    }
   ]
  },
  "phone": {
   "title": "05 车主手机",
   "blocks": [
    {
     "id": "push",
     "type": "warn",
     "text": "车内后排有活动 · 车门未锁",
     "x": 6,
     "y": 8,
     "w": 70,
     "h": 16
    },
    {
     "id": "cam",
     "type": "btn",
     "text": "查看车内画面",
     "x": 6,
     "y": 66,
     "w": 30,
     "h": 18,
     "to": "phone",
     "state": "empty"
    },
    {
     "id": "unlock",
     "type": "btn",
     "text": "已回到车旁",
     "x": 62,
     "y": 66,
     "w": 32,
     "h": 18,
     "to": "done"
    }
   ],
   "states": {
    "empty": {
     "blocks": [
      {
       "id": "nocam",
       "type": "card",
       "text": "未开通车内摄像头：只显示传感器状态",
       "x": 6,
       "y": 34,
       "w": 60,
       "h": 18
      }
     ]
    }
   }
  },
  "done": {
   "title": "06 已处理",
   "blocks": [
    {
     "id": "fin",
     "type": "title",
     "text": "已锁车 · 事件已记录",
     "x": 6,
     "y": 10,
     "w": 60,
     "h": 14
    },
    {
     "id": "log",
     "type": "card",
     "text": "记录：时间、检测结果、谁确认",
     "x": 6,
     "y": 32,
     "w": 52,
     "h": 18
    },
    {
     "id": "home",
     "type": "btn",
     "text": "回到起点",
     "x": 62,
     "y": 66,
     "w": 32,
     "h": 18,
     "to": "park"
    }
   ]
  }
 },
 "narration": [
  {
   "screen": "park",
   "target": "lock",
   "title": "起点：一个按钮触发检测",
   "say": "用户下车前只做一件事：锁车。检测是顺带发生的，不额外增加步骤。",
   "seconds": 20
  },
  {
   "screen": "scan",
   "state": "loading",
   "target": "bar",
   "title": "加载态要有上限",
   "say": "检测最多等 6 秒。超过就进入超时分支，不让用户站在车外干等。",
   "seconds": 20
  },
  {
   "screen": "scan",
   "state": "timeout",
   "target": "manual",
   "title": "超时分支：交还给人",
   "say": "传感器没回应时，系统不替用户做决定，而是请他回头确认。",
   "seconds": 25
  },
  {
   "screen": "alert",
   "target": "warn",
   "title": "正常发现：先不锁车",
   "say": "检测到活动时，默认动作是“不锁车”，这是安全方向的默认值。",
   "seconds": 25
  },
  {
   "screen": "review",
   "target": "rv-back",
   "title": "人工退回分支",
   "say": "复核人认为确有乘员，可以退回提醒流程；误报会被记录，用来调阈值。",
   "seconds": 25
  },
  {
   "screen": "done",
   "target": "log",
   "title": "收尾：留下记录",
   "say": "每次处理都记下时间和确认人，答辩时可以回答“出了事怎么追溯”。",
   "seconds": 15
  }
 ],
 "stateNames": {
  "venting": "已开窗"
 }
};
