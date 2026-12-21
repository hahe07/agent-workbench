(function () {
  "use strict";

  const sleep = (ms) => new Promise((resolve) => window.setTimeout(resolve, ms));

  const createId = () => {
    if (window.crypto && typeof window.crypto.randomUUID === "function") {
      return `run-${window.crypto.randomUUID()}`;
    }
    return `run-${Date.now()}-${Math.random().toString(16).slice(2, 8)}`;
  };

  const topicMap = [
    { keys: ["java"], label: "Java" },
    { keys: ["python"], label: "Python" },
    { keys: ["数据结构"], label: "数据结构" },
    { keys: ["机器学习"], label: "机器学习" },
    { keys: ["智能体", "agent"], label: "智能体" },
    { keys: ["数据库", "sql"], label: "数据库" },
    { keys: ["c语言", "c 语言"], label: "C 语言" }
  ];

  function topicFromText(text) {
    const lower = String(text || "").toLowerCase();
    const matched = topicMap.find((item) => item.keys.some((key) => lower.includes(key)));
    return matched ? matched.label : "";
  }

  function extractExpression(message) {
    const candidates = (String(message || "").match(/[-+*/()%\d.\s]{3,}/g) || [])
      .map((item) => item.trim())
      .filter((item) => /\d/.test(item) && /[+\-*/%]/.test(item));
    candidates.sort((a, b) => b.length - a.length);
    return candidates[0] || "";
  }

  function parseChineseNumber(text) {
    const digits = { 一: 1, 二: 2, 三: 3, 四: 4, 五: 5, 六: 6, 七: 7, 八: 8, 九: 9, 十: 10 };
    if (text === "十") return 10;
    if (text.length === 1) return digits[text] || 0;
    if (text.startsWith("十")) return 10 + (digits[text.slice(1)] || 0);
    if (text.endsWith("十")) return (digits[text[0]] || 0) * 10;
    return Number(text) || 0;
  }

  function parseDays(text) {
    const message = String(text || "");
    if (/两周|14\s*天|十四天/.test(message)) return 14;
    if (/一周|7\s*天|七天/.test(message)) return 7;
    const numeric = message.match(/(\d+)\s*(天|日)/);
    if (numeric) return Math.min(14, Math.max(1, Number(numeric[1])));
    const chinese = message.match(/([一二三四五六七八九十]+)\s*(天|日)/);
    if (chinese) return Math.min(14, Math.max(1, parseChineseNumber(chinese[1])));
    return 7;
  }

  function cleanScheduleGoal(message) {
    const topic = topicFromText(message);
    if (topic) return topic;
    return String(message || "")
      .replace(/帮我|请|规划|安排|制定|生成|一个|一份|学习|计划|几天|几天内|一周|两周|天|日/g, " ")
      .replace(/\s+/g, " ")
      .trim() || "学习";
  }

  function classify(message) {
    const text = String(message || "").trim();
    if (/总结|摘要|概括/.test(text)) {
      const parts = text.split(/[:：]/);
      const body = parts.length > 1 ? parts.slice(1).join("：").trim() : text.replace(/^(帮我)?(总结|摘要|概括)(一下)?/g, "").trim();
      return { type: "summarize", text: body || text };
    }

    if (/计划|规划|安排|一周|几天|两周/.test(text)) {
      return {
        type: "schedule",
        goal: cleanScheduleGoal(text),
        days: parseDays(text)
      };
    }

    const expression = extractExpression(text);
    if (expression && (/计算|算|等于|多少|结果/.test(text) || /[+\-*/%]/.test(expression))) {
      return { type: "calculate", expression };
    }

    if (/查|知识|重点|复习|学习|了解/.test(text)) {
      return {
        type: "search",
        query: topicFromText(text) || text.replace(/查一下|帮我查|查询|知识点|重点|有哪些|关于|的/g, " ").replace(/\s+/g, " ").trim()
      };
    }

    return { type: "search", query: topicFromText(text) || text };
  }

  function planFor(type) {
    if (type === "calculate") return ["识别计算表达式", "调用计算器工具", "整理计算结果"];
    if (type === "schedule") return ["解析学习目标与天数", "生成每日学习计划", "整理输出"];
    if (type === "summarize") return ["读取待总结文本", "提取关键信息", "生成摘要"];
    return ["识别查询主题", "检索本地知识库", "提炼重点"];
  }

  function toolLabel(name) {
    const tool = window.AgentTools.meta.find((item) => item.name === name);
    return tool ? tool.label : name;
  }

  function buildLocalAnswer(intent, result) {
    if (!result.ok) return `工具执行失败：${String(result.output && result.output.error ? result.output.error : "未知错误")}`;
    if (intent.type === "calculate") {
      const value = result.output.value;
      return `计算完成：${result.output.expression} = ${value}。\n\n已通过本地安全计算器完成求值，没有使用 eval。`;
    }
    if (intent.type === "schedule") {
      return `学习计划已生成：\n\n${result.display}`;
    }
    if (intent.type === "summarize") {
      return result.display;
    }
    return `检索完成：\n\n${result.display}`;
  }

  function snapshot(run) {
    return {
      ...run,
      plan: [...run.plan],
      steps: run.steps.map((step) => ({ ...step }))
    };
  }

  async function runLocal(message, onUpdate) {
    const started = performance.now();
    const intent = classify(message);
    const toolName = intent.type === "calculate"
      ? "calculate"
      : intent.type === "schedule"
        ? "make_schedule"
        : intent.type === "summarize"
          ? "summarize"
          : "search_notes";

    const args = intent.type === "calculate"
      ? { expression: intent.expression }
      : intent.type === "schedule"
        ? { goal: intent.goal, days: intent.days }
        : intent.type === "summarize"
          ? { text: intent.text }
          : { query: intent.query };

    const run = {
      id: createId(),
      userMessage: message,
      mode: "local",
      model: "本地规则 Agent",
      plan: planFor(intent.type),
      steps: [],
      answer: "",
      status: "running",
      createdAt: Date.now(),
      elapsed: 0
    };

    if (onUpdate) onUpdate(snapshot(run));
    await sleep(260);

    const result = window.AgentTools.execute(toolName, args);
    run.steps.push({
      type: "tool",
      name: toolName,
      label: toolLabel(toolName),
      input: args,
      output: result.output,
      display: result.display,
      ok: result.ok
    });
    if (onUpdate) onUpdate(snapshot(run));
    await sleep(260);

    run.answer = buildLocalAnswer(intent, result);
    run.status = "done";
    run.elapsed = Math.round(performance.now() - started);
    if (onUpdate) onUpdate(snapshot(run));
    return run;
  }

  function endpointFromBase(baseUrl) {
    const trimmed = String(baseUrl || "").trim().replace(/\/+$/, "");
    if (!trimmed) throw new Error("请先填写 API 地址");
    return /\/chat\/completions$/.test(trimmed) ? trimmed : `${trimmed}/chat/completions`;
  }

  function parseToolArguments(raw) {
    if (!raw) return {};
    if (typeof raw === "object") return raw;
    try {
      return JSON.parse(raw);
    } catch (error) {
      return {};
    }
  }

  async function fetchWithTimeout(url, options, timeout = 60000) {
    const controller = new AbortController();
    const timer = window.setTimeout(() => controller.abort(), timeout);
    try {
      return await fetch(url, { ...options, signal: controller.signal });
    } finally {
      window.clearTimeout(timer);
    }
  }

  async function runAPI(message, settings, onUpdate) {
    if (!settings || !settings.apiKey) throw new Error("请先在设置中填写 API Key");
    if (!settings.model) throw new Error("请先在设置中填写模型名称");

    const started = performance.now();
    const endpoint = endpointFromBase(settings.baseUrl);
    const run = {
      id: createId(),
      userMessage: message,
      mode: "api",
      model: settings.model,
      plan: ["理解任务", "决定是否调用工具", "汇总工具结果并回答"],
      steps: [],
      answer: "",
      status: "running",
      createdAt: Date.now(),
      elapsed: 0
    };

    if (onUpdate) onUpdate(snapshot(run));

    const messages = [
      {
        role: "system",
        content:
          "你是一个面向大学生的智能体工作台助手。你可以使用 calculate、search_notes、make_schedule、summarize 四个工具。需要计算、检索、规划或总结时，优先调用工具；得到工具结果后，再用中文给出清晰、简洁、结构化的最终回答。不要编造工具没有返回的信息。"
      },
      { role: "user", content: message }
    ];

    try {
      for (let turn = 0; turn < 6; turn += 1) {
        const response = await fetchWithTimeout(endpoint, {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${settings.apiKey}`
          },
          body: JSON.stringify({
            model: settings.model,
            messages,
            tools: window.AgentTools.definitions,
            tool_choice: "auto",
            temperature: 0.4
          })
        });

        const raw = await response.text();
        let data;
        try {
          data = JSON.parse(raw);
        } catch (error) {
          throw new Error(`接口返回的不是 JSON：${raw.slice(0, 160)}`);
        }

        if (!response.ok) {
          const detail = data && data.error ? (data.error.message || JSON.stringify(data.error)) : raw.slice(0, 200);
          throw new Error(`API 请求失败（${response.status}）：${detail}`);
        }

        const assistant = data.choices && data.choices[0] && data.choices[0].message;
        if (!assistant) throw new Error("API 返回中没有 message");

        if (Array.isArray(assistant.tool_calls) && assistant.tool_calls.length) {
          messages.push(assistant);
          for (const call of assistant.tool_calls) {
            const name = call.function && call.function.name;
            const args = parseToolArguments(call.function && call.function.arguments);
            const result = window.AgentTools.execute(name, args);
            run.steps.push({
              type: "tool",
              name,
              label: toolLabel(name),
              input: args,
              output: result.output,
              display: result.display,
              ok: result.ok
            });
            messages.push({
              role: "tool",
              tool_call_id: call.id,
              content: JSON.stringify(result.output)
            });
            if (onUpdate) onUpdate(snapshot(run));
          }
          continue;
        }

        run.answer = assistant.content || "模型没有返回最终回答。";
        break;
      }

      if (!run.answer) run.answer = "模型在限定轮次内没有给出最终回答。";
      run.status = "done";
      run.elapsed = Math.round(performance.now() - started);
      if (onUpdate) onUpdate(snapshot(run));
      return run;
    } catch (error) {
      run.status = "error";
      run.error = error && error.message ? error.message : String(error);
      run.elapsed = Math.round(performance.now() - started);
      if (onUpdate) onUpdate(snapshot(run));
      return run;
    }
  }

  window.AgentEngine = {
    runLocal,
    runAPI,
    classify,
    extractExpression,
    topicFromText
  };
})();
