(function () {
  "use strict";

  const STORAGE_KEYS = {
    runs: "agent-workbench-runs-v1",
    settings: "agent-workbench-settings-v1",
    apiKey: "agent-workbench-api-key"
  };

  const DEFAULT_SETTINGS = {
    mode: "local",
    baseUrl: "https://api.openai.com/v1",
    model: "gpt-4o-mini",
    apiKey: ""
  };

  const EXAMPLES = [
    { label: "规划一周 Java 学习计划", prompt: "帮我规划一周的 Java 学习计划" },
    { label: "计算 3.5 * 12 + 8", prompt: "3.5 * 12 + 8 等于多少？" },
    { label: "查询数据结构重点", prompt: "查一下数据结构里有哪些重点" },
    {
      label: "总结智能体基础说明",
      prompt:
        "总结一下：智能体通常由模型、规划、记忆、工具调用和执行反馈等部分组成。大模型负责理解任务、拆解步骤和生成决策，工具负责连接计算器、搜索引擎、数据库等外部能力。记忆模块用于保存对话上下文和关键事实，RAG 通过检索外部知识增强回答的准确性。实际应用中还需要关注成本、延迟、安全与评估，避免模型编造工具没有返回的信息。"
    }
  ];

  const $ = (selector, root = document) => root.querySelector(selector);
  const $$ = (selector, root = document) => Array.from(root.querySelectorAll(selector));

  const elements = {
    chat: $("#chat"),
    exampleList: $("#exampleList"),
    toolList: $("#toolList"),
    historyList: $("#historyList"),
    clearHistoryBtn: $("#clearHistoryBtn"),
    messageInput: $("#messageInput"),
    sendBtn: $("#sendBtn"),
    modePill: $("#modePill"),
    modeHint: $("#modeHint"),
    runStatus: $("#runStatus"),
    trace: $("#trace"),
    settingsBtn: $("#settingsBtn"),
    settingsModal: $("#settingsModal"),
    settingsForm: $("#settingsForm"),
    baseUrlInput: $("#baseUrlInput"),
    modelInput: $("#modelInput"),
    apiKeyInput: $("#apiKeyInput"),
    clearKeyBtn: $("#clearKeyBtn"),
    toast: $("#toast")
  };

  let settings = loadSettings();
  let runs = loadRuns();
  let currentRunId = runs.length ? runs[runs.length - 1].id : null;
  let isRunning = false;
  let pendingRuns = new Map();
  let toastTimer = null;
  let modalTimer = null;
  let lastFocused = null;

  function escapeHTML(value) {
    return String(value == null ? "" : value).replace(/[&<>"']/g, (char) => ({
      "&": "&amp;",
      "<": "&lt;",
      ">": "&gt;",
      '"': "&quot;",
      "'": "&#39;"
    }[char]));
  }

  function loadSettings() {
    try {
      const saved = JSON.parse(localStorage.getItem(STORAGE_KEYS.settings) || "{}");
      const apiKey = sessionStorage.getItem(STORAGE_KEYS.apiKey) || "";
      return {
        mode: saved.mode === "api" ? "api" : "local",
        baseUrl: saved.baseUrl || DEFAULT_SETTINGS.baseUrl,
        model: saved.model || DEFAULT_SETTINGS.model,
        apiKey
      };
    } catch (error) {
      return { ...DEFAULT_SETTINGS };
    }
  }

  function saveSettings() {
    try {
      localStorage.setItem(STORAGE_KEYS.settings, JSON.stringify({
        mode: settings.mode,
        baseUrl: settings.baseUrl,
        model: settings.model
      }));
      if (settings.apiKey) sessionStorage.setItem(STORAGE_KEYS.apiKey, settings.apiKey);
      else sessionStorage.removeItem(STORAGE_KEYS.apiKey);
    } catch (error) {
      showToast("浏览器存储不可用，设置只在本次页面有效");
    }
  }

  function loadRuns() {
    try {
      const saved = JSON.parse(localStorage.getItem(STORAGE_KEYS.runs) || "[]");
      if (!Array.isArray(saved)) return [];
      return saved.filter((run) => run && run.id && run.userMessage).slice(-12);
    } catch (error) {
      return [];
    }
  }

  function saveRuns() {
    try {
      localStorage.setItem(STORAGE_KEYS.runs, JSON.stringify(runs.slice(-12)));
    } catch (error) {
      // Storage is optional for the demo.
    }
  }

  function formatTime(timestamp) {
    try {
      return new Date(timestamp).toLocaleTimeString("zh-CN", { hour: "2-digit", minute: "2-digit" });
    } catch (error) {
      return "";
    }
  }

  function formatInput(input) {
    try {
      return JSON.stringify(input, null, 2);
    } catch (error) {
      return String(input);
    }
  }

  function inlineFormat(text) {
    return text
      .replace(/\*\*(.+?)\*\*/g, "<strong>$1</strong>")
      .replace(/`([^`]+)`/g, "<code>$1</code>");
  }

  function renderMarkdown(text) {
    const safe = escapeHTML(text || "");
    const lines = safe.split("\n");
    const html = [];
    let listType = null;

    const closeList = () => {
      if (listType) {
        html.push(`</${listType}>`);
        listType = null;
      }
    };

    for (const line of lines) {
      const unordered = line.match(/^\s*[-•]\s+(.*)$/);
      const ordered = line.match(/^\s*\d+\.\s+(.*)$/);
      if (unordered) {
        if (listType !== "ul") {
          closeList();
          html.push("<ul>");
          listType = "ul";
        }
        html.push(`<li>${inlineFormat(unordered[1])}</li>`);
      } else if (ordered) {
        if (listType !== "ol") {
          closeList();
          html.push("<ol>");
          listType = "ol";
        }
        html.push(`<li>${inlineFormat(ordered[1])}</li>`);
      } else {
        closeList();
        if (line.trim()) html.push(`<p>${inlineFormat(line)}</p>`);
      }
    }
    closeList();
    return html.join("");
  }

  function showToast(message) {
    if (!elements.toast) return;
    elements.toast.textContent = message;
    elements.toast.classList.add("is-visible");
    window.clearTimeout(toastTimer);
    toastTimer = window.setTimeout(() => elements.toast.classList.remove("is-visible"), 2400);
  }

  function modeLabel(mode) {
    return mode === "api" ? "API" : "本地演示";
  }

  function shortId(id) {
    return String(id || "").slice(-4);
  }

  function toolIcon(name) {
    const tool = window.AgentTools.meta.find((item) => item.name === name);
    return tool ? tool.icon : "";
  }

  function toolLabel(name) {
    const tool = window.AgentTools.meta.find((item) => item.name === name);
    return tool ? tool.label : name;
  }

  function renderExamples() {
    elements.exampleList.innerHTML = EXAMPLES.map((example, index) => `
      <button class="example-item" type="button" data-prompt="${escapeHTML(example.prompt)}">
        <span class="example-item__index">${String(index + 1).padStart(2, "0")}</span>
        <span>${escapeHTML(example.label)}</span>
      </button>
    `).join("");
  }

  function renderTools() {
    elements.toolList.innerHTML = window.AgentTools.meta.map((tool) => `
      <li class="tool-item">
        <span class="tool-item__icon">${tool.icon}</span>
        <span class="tool-item__text">
          <strong>${escapeHTML(tool.label)}</strong>
          <small>${escapeHTML(tool.description)}</small>
        </span>
      </li>
    `).join("");
  }

  function renderHistory() {
    if (!runs.length) {
      elements.historyList.innerHTML = '<div class="empty-state">还没有运行记录</div>';
      return;
    }
    elements.historyList.innerHTML = runs.slice().reverse().map((run) => `
      <button class="history-item${run.id === currentRunId ? " is-active" : ""}" type="button" data-run-id="${escapeHTML(run.id)}">
        <span class="history-item__top">
          <span class="history-item__mode">${modeLabel(run.mode)}</span>
          <span>${formatTime(run.createdAt)}</span>
        </span>
        <span class="history-item__title">${escapeHTML(run.userMessage)}</span>
      </button>
    `).join("");
  }

  function renderToolCard(step, compact) {
    return `
      <div class="tool-card${compact ? " tool-card--compact" : ""}">
        <div class="tool-card__head">
          <span class="tool-card__icon">${toolIcon(step.name)}</span>
          <span class="tool-card__name"><strong>${escapeHTML(step.label || toolLabel(step.name))}</strong><small>${escapeHTML(step.name)}</small></span>
          <span class="tool-card__status ${step.ok === false ? "is-error" : ""}">${step.ok === false ? "ERR" : "OK"}</span>
        </div>
        <div class="tool-card__row">
          <span class="tool-card__label">Input</span>
          <pre class="tool-card__io">${escapeHTML(formatInput(step.input))}</pre>
        </div>
        <div class="tool-card__row">
          <span class="tool-card__label">Observation</span>
          <div class="tool-card__output">${renderMarkdown(step.display || "")}</div>
        </div>
      </div>
    `;
  }

  function renderRunCard(run) {
    const steps = Array.isArray(run.steps) ? run.steps : [];
    const plan = Array.isArray(run.plan) ? run.plan : [];
    const toolCards = steps.map((step) => renderToolCard(step, false)).join("");
    const running = run.status === "running";
    const error = run.status === "error";
    const answer = run.answer ? renderMarkdown(run.answer) : "";
    const loading = running && !steps.length
      ? '<div class="thinking"><span></span><span></span><span></span><em>正在分析任务...</em></div>'
      : "";

    return `
      <div class="run-card" id="run-card-${escapeHTML(run.id)}">
        <div class="run-card__head">
          <div class="run-card__title"><span class="run-card__spark">✦</span> Agent Run <span>#${escapeHTML(shortId(run.id))}</span></div>
          <div class="run-card__meta">
            <span class="badge badge--${escapeHTML(run.mode)}">${modeLabel(run.mode)}</span>
            <span>${formatTime(run.createdAt)}</span>
          </div>
        </div>
        ${plan.length ? `<div class="run-card__plan"><h4>Plan</h4><ol>${plan.map((item) => `<li>${escapeHTML(item)}</li>`).join("")}</ol></div>` : ""}
        ${loading}
        ${toolCards ? `<div class="run-card__tools">${toolCards}</div>` : ""}
        ${error ? `<div class="run-error"><strong>运行失败</strong><p>${escapeHTML(run.error || "未知错误")}</p></div>` : ""}
        ${answer ? `<div class="run-card__answer"><h4>Answer</h4>${answer}</div>` : ""}
        ${run.status === "done" ? `<div class="run-card__footer"><span>${steps.length} 次工具调用</span><span>${run.elapsed || 0} ms</span><span>${escapeHTML(run.model || "")}</span></div>` : ""}
      </div>
    `;
  }

  function renderTrace(run) {
    if (!run) {
      elements.trace.innerHTML = '<div class="trace__empty">运行一次任务后，这里会显示计划、工具调用和观察结果。</div>';
      return;
    }
    const steps = Array.isArray(run.steps) ? run.steps : [];
    const plan = Array.isArray(run.plan) ? run.plan : [];
    const stepHtml = steps.map((step) => `
      <div class="trace-tool">
        <span class="trace-tool__dot"></span>
        <div class="trace-tool__body">
          <div class="trace-tool__head"><strong>${escapeHTML(step.label || toolLabel(step.name))}</strong><code>${escapeHTML(step.name)}</code></div>
          <div class="trace-tool__output">${renderMarkdown(step.display || "")}</div>
        </div>
      </div>
    `).join("");

    elements.trace.innerHTML = `
      <div class="trace__head">
        <div class="trace__run">RUN <span>#${escapeHTML(shortId(run.id))}</span><span class="badge badge--${escapeHTML(run.mode)}">${modeLabel(run.mode)}</span></div>
        <p class="trace__user">${escapeHTML(run.userMessage)}</p>
      </div>
      ${plan.length ? `<div class="trace__plan"><h4>Plan</h4><ol>${plan.map((item) => `<li>${escapeHTML(item)}</li>`).join("")}</ol></div>` : ""}
      ${stepHtml ? `<div class="trace__tools">${stepHtml}</div>` : (run.status === "running" ? '<div class="thinking"><span></span><span></span><span></span><em>正在执行...</em></div>' : "")}
      ${run.status === "error" ? `<div class="run-error"><strong>运行失败</strong><p>${escapeHTML(run.error || "未知错误")}</p></div>` : ""}
      ${run.answer ? `<div class="trace__answer"><h4>Answer</h4>${renderMarkdown(run.answer)}</div>` : ""}
    `;
  }

  function addWelcome() {
    elements.chat.insertAdjacentHTML("beforeend", `
      <div class="message message--assistant">
        <div class="welcome">
          <span class="welcome__icon" aria-hidden="true">✦</span>
          <div>
            <h3>你好，我是 Agent Workbench。</h3>
            <p>我可以把任务拆成步骤，调用本地工具，展示执行轨迹和最终结果。当前是本地演示模式；你也可以在设置中填写 API Key，切换到真实模型。</p>
          </div>
        </div>
      </div>
    `);
  }

  function appendUserMessage(text) {
    elements.chat.insertAdjacentHTML("beforeend", `<div class="message message--user"><div class="user-bubble">${escapeHTML(text)}</div></div>`);
    scrollChat();
  }

  function appendRunCard(run) {
    const container = document.createElement("div");
    container.className = "message message--agent";
    container.id = `run-${run.id}`;
    container.innerHTML = renderRunCard(run);
    elements.chat.appendChild(container);
    scrollChat();
  }

  function updateRunCard(run) {
    const container = document.getElementById(`run-${run.id}`);
    if (container) {
      container.innerHTML = renderRunCard(run);
    } else {
      appendRunCard(run);
    }
    scrollChat();
  }

  function scrollChat() {
    window.requestAnimationFrame(() => {
      elements.chat.scrollTop = elements.chat.scrollHeight;
    });
  }

  function updateModeUI() {
    const apiMode = settings.mode === "api";
    elements.modePill.textContent = apiMode ? "API MODE" : "LOCAL DEMO";
    elements.modePill.classList.toggle("mode-pill--api", apiMode);
    elements.modeHint.textContent = apiMode ? "当前：API 模式" : "当前：本地演示模式";
  }

  function setRunning(running) {
    isRunning = running;
    elements.sendBtn.disabled = running;
    elements.runStatus.textContent = running ? "运行中" : "就绪";
    elements.runStatus.classList.toggle("is-running", running);
  }

  function handleUpdate(run) {
    const known = pendingRuns.has(run.id) || runs.some((item) => item.id === run.id);
    if (!known) {
      appendRunCard(run);
      pendingRuns.set(run.id, true);
    } else {
      updateRunCard(run);
    }
    currentRunId = run.id;
    renderTrace(run);
  }

  async function sendMessage(rawMessage) {
    const message = String(rawMessage == null ? "" : rawMessage).trim();
    if (!message || isRunning) return;

    if (settings.mode === "api" && !settings.apiKey) {
      showToast("API 模式需要先填写 API Key");
      openSettings();
      return;
    }

    setRunning(true);
    elements.messageInput.value = "";
    autoResize();
    appendUserMessage(message);

    const handleUpdateWithPlaceholder = (run) => {
      handleUpdate(run);
    };

    try {
      const runner = settings.mode === "api"
        ? window.AgentEngine.runAPI(message, settings, handleUpdateWithPlaceholder)
        : window.AgentEngine.runLocal(message, handleUpdateWithPlaceholder);
      const run = await runner;

      pendingRuns.delete(run.id);
      if (!runs.some((item) => item.id === run.id)) {
        runs.push(run);
        runs = runs.slice(-12);
        saveRuns();
      }
      currentRunId = run.id;
      updateRunCard(run);
      renderHistory();
      renderTrace(run);
      if (run.status === "error") showToast("运行失败，详情见执行轨迹");
    } catch (error) {
      showToast(`运行失败：${error && error.message ? error.message : String(error)}`);
    } finally {
      pendingRuns.clear();
      setRunning(false);
      elements.messageInput.focus();
    }
  }

  function autoResize() {
    const input = elements.messageInput;
    input.style.height = "auto";
    input.style.height = `${Math.min(160, input.scrollHeight)}px`;
  }

  function selectRun(runId) {
    const run = runs.find((item) => item.id === runId);
    if (!run) return;
    currentRunId = run.id;
    renderHistory();
    renderTrace(run);
    const target = document.getElementById(`run-${run.id}`);
    if (target) target.scrollIntoView({ behavior: "smooth", block: "center" });
  }

  function openSettings() {
    lastFocused = document.activeElement;
    elements.baseUrlInput.value = settings.baseUrl;
    elements.modelInput.value = settings.model;
    elements.apiKeyInput.value = settings.apiKey || "";
    $$('input[name="mode"]', elements.settingsForm).forEach((radio) => {
      radio.checked = radio.value === settings.mode;
    });
    window.clearTimeout(modalTimer);
    elements.settingsModal.hidden = false;
    window.requestAnimationFrame(() => {
      elements.settingsModal.classList.add("is-open");
      elements.baseUrlInput.focus();
    });
    document.body.classList.add("modal-open");
  }

  function closeSettings() {
    elements.settingsModal.classList.remove("is-open");
    document.body.classList.remove("modal-open");
    window.clearTimeout(modalTimer);
    modalTimer = window.setTimeout(() => {
      elements.settingsModal.hidden = true;
    }, 240);
    if (lastFocused && typeof lastFocused.focus === "function") lastFocused.focus();
  }

  function init() {
    renderExamples();
    renderTools();
    updateModeUI();
    renderHistory();
    addWelcome();
    runs.forEach((run) => {
      appendUserMessage(run.userMessage);
      appendRunCard(run);
    });
    renderTrace(runs.length ? runs[runs.length - 1] : null);
    setRunning(false);

    elements.sendBtn.addEventListener("click", () => sendMessage(elements.messageInput.value));
    elements.messageInput.addEventListener("keydown", (event) => {
      if (event.key === "Enter" && !event.shiftKey) {
        event.preventDefault();
        sendMessage(elements.messageInput.value);
      }
    });
    elements.messageInput.addEventListener("input", autoResize);

    elements.exampleList.addEventListener("click", (event) => {
      const button = event.target.closest("[data-prompt]");
      if (!button) return;
      sendMessage(button.dataset.prompt);
    });

    elements.historyList.addEventListener("click", (event) => {
      const button = event.target.closest("[data-run-id]");
      if (!button) return;
      selectRun(button.dataset.runId);
    });

    elements.clearHistoryBtn.addEventListener("click", () => {
      if (!window.confirm("确定清空所有运行记录吗？")) return;
      runs = [];
      currentRunId = null;
      pendingRuns.clear();
      saveRuns();
      elements.chat.innerHTML = "";
      addWelcome();
      renderHistory();
      renderTrace(null);
      showToast("运行记录已清空");
    });

    elements.settingsBtn.addEventListener("click", openSettings);
    elements.modePill.addEventListener("click", openSettings);
    elements.settingsModal.addEventListener("click", (event) => {
      if (event.target.closest("[data-close-settings]")) closeSettings();
    });
    document.addEventListener("keydown", (event) => {
      if (event.key === "Escape" && !elements.settingsModal.hidden) closeSettings();
    });

    elements.settingsForm.addEventListener("submit", (event) => {
      event.preventDefault();
      const mode = new FormData(elements.settingsForm).get("mode") === "api" ? "api" : "local";
      const baseUrl = elements.baseUrlInput.value.trim() || DEFAULT_SETTINGS.baseUrl;
      const model = elements.modelInput.value.trim() || DEFAULT_SETTINGS.model;
      const apiKey = elements.apiKeyInput.value.trim();
      if (mode === "api" && !apiKey) {
        showToast("API 模式需要填写 API Key");
        elements.apiKeyInput.focus();
        return;
      }
      settings = { mode, baseUrl, model, apiKey };
      saveSettings();
      updateModeUI();
      closeSettings();
      showToast("设置已保存");
    });

    elements.clearKeyBtn.addEventListener("click", () => {
      elements.apiKeyInput.value = "";
      settings.apiKey = "";
      try {
        sessionStorage.removeItem(STORAGE_KEYS.apiKey);
      } catch (error) {
        // ignore
      }
      showToast("已清除当前会话的 API Key");
    });

    autoResize();
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init, { once: true });
  } else {
    init();
  }
})();
