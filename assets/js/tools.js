(function () {
  "use strict";

  const knowledgeBase = [
    {
      key: "java",
      title: "Java 程序设计",
      aliases: ["java", "面向对象", "集合", "异常", "多线程", "jdbc"],
      points: [
        "类、对象、封装、继承、多态是 Java 面向对象的核心。",
        "集合框架重点掌握 List、Map、Set 的差异与常用实现。",
        "异常处理要区分 checked / unchecked，并注意资源关闭。",
        "I/O、多线程、网络编程和 JDBC 是后续项目实践的基础。"
      ]
    },
    {
      key: "data-structure",
      title: "数据结构",
      aliases: ["数据结构", "链表", "栈", "队列", "树", "图", "排序", "查找"],
      points: [
        "线性结构：数组、链表、栈、队列，重点理解存储方式与操作复杂度。",
        "树：二叉树、二叉搜索树、堆，掌握遍历方式与递归写法。",
        "图：邻接表/邻接矩阵、BFS、DFS、最短路与最小生成树。",
        "排序与查找：比较常见算法的时间复杂度、稳定性和适用场景。"
      ]
    },
    {
      key: "database",
      title: "数据库原理",
      aliases: ["数据库", "sql", "mysql", "索引", "事务", "范式"],
      points: [
        "SQL 基础：查询、聚合、分组、排序、子查询与多表连接。",
        "表设计：主键、外键、范式与冗余的权衡。",
        "索引：B+ 树思想、联合索引、最左前缀原则。",
        "事务：ACID、隔离级别、并发问题与锁。"
      ]
    },
    {
      key: "machine-learning",
      title: "机器学习基础",
      aliases: ["机器学习", "模型", "监督学习", "无监督", "特征", "过拟合"],
      points: [
        "区分监督学习、无监督学习和强化学习的基本范式。",
        "常见模型：线性回归、逻辑回归、决策树、聚类、神经网络入门。",
        "模型评估：训练集/验证集/测试集、准确率、精确率、召回率、F1。",
        "特征工程与过拟合：归一化、正则化、交叉验证、数据增强。"
      ]
    },
    {
      key: "agent",
      title: "智能体（Agent）基础",
      aliases: ["智能体", "agent", "llm", "大模型", "工具调用", "规划", "记忆", "rag"],
      points: [
        "智能体通常由模型、规划、记忆、工具调用和执行反馈组成。",
        "工具调用（Tool Calling）让模型能够连接计算器、搜索、数据库和外部 API。",
        "规划（Planning）把多步骤任务拆成可执行步骤，并根据观察结果调整。",
        "记忆与上下文管理决定智能体能记住什么、如何压缩和检索历史信息。",
        "RAG 通过检索外部知识增强回答，评估时要关注准确性、成本和延迟。"
      ]
    },
    {
      key: "web",
      title: "Web 前端开发",
      aliases: ["web", "html", "css", "javascript", "dom", "事件", "响应式"],
      points: [
        "HTML 负责语义结构，CSS 负责布局与视觉，JavaScript 负责行为与交互。",
        "DOM 操作、事件委托、表单校验和异步请求是前端开发的基础。",
        "Flex/Grid、媒体查询、CSS 变量和组件化思维可以提升响应式开发效率。",
        "可访问性、性能优化和跨端适配是前端工程中不可忽视的部分。"
      ]
    },
    {
      key: "c",
      title: "C 语言程序设计",
      aliases: ["c语言", "c 语言", "指针", "内存", "结构体", "文件"],
      points: [
        "指针与内存管理是 C 语言的核心，也是后续学习操作系统的基础。",
        "结构体、数组、函数和文件读写是课程设计中的常用能力。",
        "注意数组越界、空指针、内存泄漏和缓冲区溢出等问题。"
      ]
    }
  ];

  const topicPlans = {
    java: [
      "Java 语法与开发环境",
      "面向对象：类、对象、继承、多态",
      "集合框架与泛型",
      "异常处理与 I/O",
      "多线程基础",
      "JDBC 与数据库操作",
      "综合项目：学生成绩管理系统"
    ],
    python: [
      "Python 基础语法",
      "函数、模块与包",
      "数据结构与文件操作",
      "面向对象编程",
      "常用标准库与第三方库",
      "数据分析入门",
      "综合项目实践"
    ],
    "data-structure": [
      "数组与链表",
      "栈与队列",
      "树与二叉树",
      "图与遍历",
      "排序与查找",
      "复杂度分析",
      "综合练习"
    ],
    "machine-learning": [
      "数学与统计基础",
      "监督学习",
      "模型评估",
      "特征工程",
      "无监督学习",
      "神经网络入门",
      "综合项目"
    ],
    agent: [
      "LLM 与 Prompt 基础",
      "工具调用（Tool Calling）",
      "任务规划与工作流",
      "记忆与上下文管理",
      "RAG 检索增强",
      "Agent 评估与安全",
      "综合项目：智能体工作台"
    ],
    database: [
      "SQL 基础",
      "表设计与范式",
      "索引与查询优化",
      "事务与并发",
      "连接、视图与存储过程",
      "数据库设计实践",
      "综合练习"
    ],
    default: [
      "基础概念与学习路线",
      "核心方法与常用工具",
      "动手练习与案例",
      "项目实践",
      "复盘与总结"
    ]
  };

  function resolveTopicKey(goal) {
    const lower = String(goal == null ? "" : goal).toLowerCase();
    const aliases = {
      "java": "java",
      "python": "python",
      "数据结构": "data-structure",
      "机器学习": "machine-learning",
      "智能体": "agent",
      "agent": "agent",
      "数据库": "database",
      "sql": "database"
    };
    for (const [alias, key] of Object.entries(aliases)) {
      if (lower.includes(alias)) return key;
    }
    return Object.keys(topicPlans).find((key) => key !== "default" && (lower.includes(key) || key.includes(lower))) || "default";
  }

  const toolMeta = [
    {
      name: "calculate",
      label: "计算器",
      description: "安全计算四则运算、括号和取模",
      icon: '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="4" y="2" width="16" height="20" rx="2"/><path d="M8 6h8M8 10h2M12 10h2M16 10h2M8 14h2M12 14h2M16 14h2M8 18h2M12 18h2M16 18h2"/></svg>'
    },
    {
      name: "search_notes",
      label: "知识检索",
      description: "在本地知识库中查找学习重点",
      icon: '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="11" cy="11" r="7"/><path d="m20 20-4.5-4.5"/></svg>'
    },
    {
      name: "make_schedule",
      label: "学习计划",
      description: "按目标生成多天学习安排",
      icon: '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="3" y="5" width="18" height="16" rx="2"/><path d="M8 3v4M16 3v4M3 10h18M8 14h2M12 14h2M16 14h2M8 18h2M12 18h2"/></svg>'
    },
    {
      name: "summarize",
      label: "文本摘要",
      description: "从长文本中提取关键句子",
      icon: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 4h14v16H5z"/><path d="M8 8h8M8 12h8M8 16h5"/></svg>'
    }
  ];

  function normalize(text) {
    return String(text == null ? "" : text).toLowerCase().replace(/\s+/g, " ").trim();
  }

  function tokenizeExpression(input) {
    const text = String(input == null ? "" : input).replace(/\s+/g, "");
    if (!text) throw new Error("表达式不能为空");
    if (text.length > 100) throw new Error("表达式过长");
    const tokens = [];
    let index = 0;
    while (index < text.length) {
      const char = text[index];
      if (/[0-9.]/.test(char)) {
        let value = "";
        while (index < text.length && /[0-9.]/.test(text[index])) {
          value += text[index];
          index += 1;
        }
        if ((value.match(/\./g) || []).length > 1 || value === ".") {
          throw new Error("数字格式不正确");
        }
        tokens.push(Number(value));
      } else if ("+-*/%()".includes(char)) {
        tokens.push(char);
        index += 1;
      } else {
        throw new Error(`不支持的字符：${char}`);
      }
    }
    return tokens;
  }

  function safeCalculate(expression) {
    const tokens = tokenizeExpression(expression);
    let position = 0;

    function peek() {
      return tokens[position];
    }

    function consume() {
      const token = tokens[position];
      position += 1;
      return token;
    }

    function parseExpression() {
      let value = parseTerm();
      while (peek() === "+" || peek() === "-") {
        const operator = consume();
        const right = parseTerm();
        value = operator === "+" ? value + right : value - right;
      }
      return value;
    }

    function parseTerm() {
      let value = parseUnary();
      while (peek() === "*" || peek() === "/" || peek() === "%") {
        const operator = consume();
        const right = parseUnary();
        if (operator === "*") {
          value *= right;
        } else if (operator === "/") {
          if (right === 0) throw new Error("除数不能为 0");
          value /= right;
        } else {
          value %= right;
        }
      }
      return value;
    }

    function parseUnary() {
      if (peek() === "+") {
        consume();
        return parseUnary();
      }
      if (peek() === "-") {
        consume();
        return -parseUnary();
      }
      return parsePrimary();
    }

    function parsePrimary() {
      const token = peek();
      if (token === "(") {
        consume();
        const value = parseExpression();
        if (consume() !== ")") throw new Error("括号不匹配");
        return value;
      }
      if (typeof token === "number") {
        consume();
        return token;
      }
      throw new Error("表达式不完整");
    }

    const result = parseExpression();
    if (position !== tokens.length) throw new Error("表达式无法解析");
    if (!Number.isFinite(result)) throw new Error("计算结果无效");
    return result;
  }

  function formatNumber(value) {
    if (!Number.isFinite(value)) return String(value);
    return String(Number(value.toFixed(10)));
  }

  function searchNotes(query) {
    const text = normalize(query);
    if (!text) {
      return { display: "请输入要检索的主题，例如：数据结构、Java、智能体。", output: { error: "empty query" } };
    }

    const scored = knowledgeBase.map((entry) => {
      const content = normalize([entry.title, entry.key, ...(entry.aliases || []), ...entry.points].join(" "));
      let score = 0;
      if (content.includes(text)) score += 6;
      for (const alias of entry.aliases || []) {
        const normalizedAlias = normalize(alias);
        if (text.includes(normalizedAlias)) score += 4;
        if (normalizedAlias.includes(text)) score += 2;
      }
      const chunks = text.match(/[\u4e00-\u9fa5]{2,}|[a-z0-9]{2,}/g) || [];
      for (const chunk of chunks) {
        if (content.includes(chunk)) score += 1;
      }
      return { entry, score };
    }).filter((item) => item.score > 0).sort((a, b) => b.score - a.score);

    const matches = (scored.length ? scored.slice(0, 2).map((item) => item.entry) : knowledgeBase.slice(0, 2));
    const lines = matches.map((entry) => `${entry.title}：\n${entry.points.map((point) => `• ${point}`).join("\n")}`);
    const prefix = scored.length ? `本地知识库检索结果（${scored.length} 个相关主题）：` : "本地知识库中没有直接匹配的内容，先推荐以下基础主题：";
    return {
      display: `${prefix}\n\n${lines.join("\n\n")}`,
      output: {
        matches: matches.map((entry) => ({ title: entry.title, points: entry.points }))
      }
    };
  }

  function makeSchedule(goal, days) {
    const cleanGoal = String(goal == null ? "" : goal).trim() || "学习";
    const totalDays = Math.min(14, Math.max(1, Number.parseInt(days, 10) || 7));
    const matchedKey = resolveTopicKey(cleanGoal);
    const base = topicPlans[matchedKey] || topicPlans.default;
    const plan = Array.from({ length: totalDays }, (_, index) => {
      const focus = base[index % base.length];
      return {
        day: index + 1,
        focus,
        task: `围绕「${focus}」完成学习、练习和笔记整理`
      };
    });
    return {
      display: `已生成 ${totalDays} 天「${cleanGoal}」学习计划：\n\n${plan.map((item) => `第 ${item.day} 天：${item.focus}\n  任务：${item.task}`).join("\n")}`,
      output: { goal: cleanGoal, days: totalDays, plan }
    };
  }

  function summarize(text) {
    const clean = String(text == null ? "" : text).replace(/\s+/g, " ").trim();
    if (!clean) {
      return { display: "没有可总结的文本。", output: { error: "empty text" } };
    }
    if (clean.length <= 120) {
      return { display: `摘要：${clean}`, output: { summary: clean } };
    }

    const sentences = clean.split(/[。！？!?；;\n]+/).map((item) => item.trim()).filter(Boolean);
    if (sentences.length <= 2) {
      return { display: `摘要：${clean}`, output: { summary: clean } };
    }

    const tokenize = (value) => {
      const tokens = [];
      const chinese = value.match(/[\u4e00-\u9fa5]{2,}/g) || [];
      for (const sequence of chinese) {
        for (let index = 0; index < sequence.length - 1; index += 1) {
          tokens.push(sequence.slice(index, index + 2));
        }
      }
      const latin = value.toLowerCase().match(/[a-z0-9]{2,}/g) || [];
      tokens.push(...latin);
      return tokens;
    };

    const frequency = {};
    tokenize(clean).forEach((token) => {
      frequency[token] = (frequency[token] || 0) + 1;
    });

    const scored = sentences.map((sentence, index) => {
      const tokens = tokenize(sentence);
      const score = tokens.reduce((sum, token) => sum + (frequency[token] || 0), 0) / Math.max(1, Math.sqrt(tokens.length));
      return { sentence, index, score };
    }).sort((a, b) => b.score - a.score).slice(0, 2).sort((a, b) => a.index - b.index);

    const summary = `${scored.map((item) => item.sentence).join("。")}。`;
    return { display: `摘要：${summary}`, output: { summary } };
  }

  function execute(name, args) {
    const input = args && typeof args === "object" ? args : {};
    try {
      if (name === "calculate") {
        const expression = String(input.expression == null ? "" : input.expression).trim();
        const value = safeCalculate(expression);
        return {
          ok: true,
          display: `计算结果：${formatNumber(value)}\n表达式：${expression} = ${formatNumber(value)}`,
          output: { expression, value }
        };
      }
      if (name === "search_notes") {
        const result = searchNotes(input.query);
        return { ok: true, ...result };
      }
      if (name === "make_schedule") {
        const result = makeSchedule(input.goal, input.days);
        return { ok: true, ...result };
      }
      if (name === "summarize") {
        const result = summarize(input.text);
        return { ok: true, ...result };
      }
      return { ok: false, display: `未知工具：${name}`, output: { error: `unknown tool ${name}` } };
    } catch (error) {
      return {
        ok: false,
        display: `工具执行失败：${error.message}`,
        output: { error: error.message }
      };
    }
  }

  const definitions = [
    {
      type: "function",
      function: {
        name: "calculate",
        description: "计算数学表达式，支持 + - * / % 和括号。",
        parameters: {
          type: "object",
          properties: {
            expression: { type: "string", description: "例如 3.5 * 12 + 8" }
          },
          required: ["expression"]
        }
      }
    },
    {
      type: "function",
      function: {
        name: "search_notes",
        description: "在本地知识库中检索某个学习主题的重点。",
        parameters: {
          type: "object",
          properties: {
            query: { type: "string", description: "学习主题或关键词" }
          },
          required: ["query"]
        }
      }
    },
    {
      type: "function",
      function: {
        name: "make_schedule",
        description: "根据学习目标和天数生成学习计划。",
        parameters: {
          type: "object",
          properties: {
            goal: { type: "string", description: "学习目标或主题" },
            days: { type: "integer", description: "计划天数，1 到 14" }
          },
          required: ["goal", "days"]
        }
      }
    },
    {
      type: "function",
      function: {
        name: "summarize",
        description: "对一段文本提取关键句子，生成摘要。",
        parameters: {
          type: "object",
          properties: {
            text: { type: "string", description: "需要总结的文本" }
          },
          required: ["text"]
        }
      }
    }
  ];

  window.AgentTools = {
    meta: toolMeta,
    definitions,
    execute,
    safeCalculate,
    searchNotes,
    makeSchedule,
    summarize,
    knowledgeBase
  };
})();
