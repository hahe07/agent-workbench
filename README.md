# Agent Workbench · 智能体工作台

一个纯前端的智能体（Agent）工作台演示项目：输入任务后，展示 **任务规划 → 工具调用 → 观察反馈 → 最终回答** 的完整执行过程。

在线访问：<https://hahe07.github.io/agent-workbench/>

## 功能

- 本地演示模式：不联网也能运行，使用规则 Agent 完成任务分类和工具调用。
- API 模式：填写 OpenAI 兼容的 API Base URL、模型名称和 API Key 后，可调用真实大模型。
- 工具调用：计算器、本地知识库检索、学习计划、文本摘要。
- 执行轨迹：右侧面板展示计划、工具调用和观察结果。
- 运行记录：使用 localStorage 保存最近 12 条记录。
- 响应式布局：桌面端三栏，窄屏自动改为单栏。
- 安全计算：计算器使用自写的递归下降解析器，不使用 eval。
- API Key 仅保存在当前浏览器会话（sessionStorage）。

## 本地运行

直接双击 `index.html` 即可打开；也可以启动静态服务器：

```bash
python -m http.server 8080
```

然后访问 <http://127.0.0.1:8080/>。

## API 模式

点击右上角设置按钮：

- API Base URL：例如 `https://api.openai.com/v1`
- 模型名称：例如 `gpt-4o-mini`
- API Key：你的模型服务 Key

这是纯前端项目，API Key 只保存在当前浏览器会话。公开演示时建议使用后端代理，不要在公共设备上保存长期 Key。

## 目录结构

```text
agent-workbench/
├─ index.html
├─ assets/
│  ├─ css/style.css
│  ├─ img/favicon.svg
│  └─ js/
│     ├─ tools.js   本地工具与知识库
│     ├─ agent.js   本地 Agent 与 API Agent
│     └─ app.js     界面与交互
└─ README.md
```

## 技术点

- 原生 HTML / CSS / JavaScript，无框架、无 CDN。
- 经典脚本 + 全局命名空间，支持 file:// 离线打开。
- `IntersectionObserver` 之外的 UI 交互主要使用事件委托、模板字符串与状态管理。
- OpenAI 兼容的 `tools` / `tool_calls` 工具调用循环。
- localStorage 运行记录、sessionStorage API Key。
- prefers-reduced-motion 与响应式布局。
