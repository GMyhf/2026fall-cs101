// 第 14 周 AI 素养、12 月月考讲评与综合复习 —— 由 202612_ADS_W14_AI_Literacy_Exam_Recap.md 整理成的讲课 PPT。
// 生成：cd courseware/pptx_builder && node decks/w14_ai_literacy_exam_recap.js ../202612_ADS_W14_AI_Literacy_Exam_Recap.pptx
// 页上所有的运行结果都在 Python 3.12 下实跑核对过；改代码时连同结果一起改。
const path = require("path");
const { createDeck } = require("../lib");

const OUT = process.argv[2] || path.join(__dirname, "..", "out", "202612_ADS_W14_AI_Literacy_Exam_Recap.pptx");

(async () => {
  const D = createDeck({ title: "计算概论（B）第 14 周 AI 素养、12 月月考讲评与综合复习", author: "Hongfei Yan" });
  const {
    pres, C, FONT, MONO, runs, text, bullets, card, codeBlock, consoleBlock, callout, table,
    cells, arrowLabel, pill, numCircle, titleSlide, sectionSlide, content, summarySlide,
  } = D;

// ---- slides（顶层不缩进，避免改动模板字符串里的代码缩进）----
// =====================================================================
// Cover
titleSlide({
  kicker: "计算概论（B） · 第 14 周 · 2026 Fall",
  title: "AI 素养、12 月月考讲评",
  subtitle: "与综合复习",
  topics: "大语言模型的工作原理：分词 · 词向量 · 注意力 · 训练对齐\n幻觉的成因与识别 · 提示词的有效结构 · AI 辅助编程的边界与学术诚信\n12 月两场考试讲评：12-03 月考 6 题 + 12-10 模考 6 题 · 让 AI 做同一套题\n综合复习清单：12 个模板 · 高频陷阱 · 复习节奏",
  footer: "Compiled by Hongfei Yan · 2026 Fall · github.com/GMyhf/2026fall-cs101",
});

// Three questions
{
  const s = content("?", "本周导引", "本周要回答三个问题");
  const qs = [
    ["AI 帮我写题解，算不算我做的？", "能不能讲清楚自己交的每一行代码，是**唯一**的判据；讲不清楚 = 学术不端。"],
    ["AI 说的都对吗？", "**训练目标是「合理」，不是「正确」**——题号、版本号这类精确标识符最容易被编。"],
    ["月考没考好，问题出在哪？", "两场 12 题，先分清是**建模**没想到，还是**模板**没默出来，或是**样例都没跑**。对症才有用。"],
  ];
  qs.forEach((q, i) => {
    const x = 0.5 + i * 3.05;
    card(s, x, 1.15, 2.85, 2.55, C.code);
    numCircle(s, i + 1, x + 0.2, 1.32, 0.46, C.dark);
    text(s, q[0], x + 0.2, 1.92, 2.5, 0.7, { fontSize: 14, bold: true, color: C.dark, margin: 0 });
    text(s, q[1], x + 0.2, 2.65, 2.5, 0.95, { fontSize: 11.5, margin: 0, lsm: 1.2 });
  });
  card(s, 0.5, 3.95, 9.0, 1.1, C.dark);
  text(s, "一句话概括", 0.75, 4.05, 3, 0.3, { fontSize: 11, bold: true, color: C.gold, margin: 0 });
  s.addText([
    ...runs("AI 是**工具**，不是**代考**：", { color: C.white, boldColor: C.gold }),
    { text: "怎么用它不违反诚信、怎么防它把你带偏，", options: { color: C.white } },
    { text: "是本周真正要学的东西。", options: { color: C.white } },
  ], { x: 0.75, y: 4.38, w: 8.6, h: 0.5, fontFace: FONT, fontSize: 14.5, margin: 0, isTextBox: true, valign: "middle" });
}

// Roadmap
{
  const s = content("≡", "本周导引", "内容地图");
  const cols = [
    ["1  AI 素养", ["1.1 LLM 在做什么", "1.2 四个关键部件：分词/词向量/注意力/训练", "1.3 幻觉：为什么会编、怎么自检", "1.4 提示词的有效结构", "1.5–1.6 能与不能、学术诚信"]],
    ["2  月考讲评", ["2.1 12-03 月考：从定义状态到翻译题面", "2.2 12-10 模考：六道老题，六个模板", "2.3 让 AI 做同一套题：错在哪、说明什么"]],
    ["3  综合复习", ["3.1 必须默写的 12 个模板", "3.2 高频陷阱清单", "3.3 到机考前的复习节奏", "本周作业 · 思考题 · 小结"]],
  ];
  cols.forEach((c, i) => {
    const x = 0.5 + i * 3.05;
    card(s, x, 1.15, 2.85, 3.9, i === 1 ? C.cream : C.code);
    text(s, c[0], x + 0.2, 1.3, 2.5, 0.45, { fontSize: 18, bold: true, color: C.dark, margin: 0 });
    bullets(s, c[1], x + 0.15, 1.9, 2.6, 3.0, { fontSize: 11.5, gap: 9 });
  });
}

// ============================ PART 1 ============================
sectionSlide("Part 1", "AI 素养", "大语言模型在做什么、为什么会编、怎么用才不越线\n分词 · 词向量 · 注意力 · 幻觉 · 提示词 · 学术诚信");

// 1.1 LLM 在做什么
{
  const s = content("1.1", "1 AI 素养", "大语言模型在做什么");
  text(s, "一句话：**给定前面的文字，预测下一个词（token）**。下面是一个 0.8B 小模型给出的真实概率（词表共 248,320 个候选）：", 0.5, 1.02, 9, 0.5, { fontSize: 12.5, lsm: 1.15 });
  table(s, [
    ["给定的前文", "第 1 名", "第 2 名", "第 3 名"],
    [{ t: "床前明月光，疑是地上", bold: true }, "霜　97.8%", "月　0.4%", "月光　0.2%"],
    [{ t: "今天天气真", bold: true }, "不错　26.4%", "棒　8.1%", "热　7.7%"],
    [{ t: "中国的首都是", bold: true }, "哪个　18.6%", "北京　18.6%", "哪里　6.9%"],
  ], 0.5, 1.6, 9.0, [3.6, 1.8, 1.8, 1.8], { fontSize: 12.5, rowH: 0.42 });
  text(s, "按概率**抽一个**，拼回输入，再预测下一个。所以同一个问题问两遍，回答可以不同。", 0.5, 3.38, 9, 0.35, { fontSize: 12 });
  callout(s, "反复执行这一步，就生成了一整段话", "「中国的首都是」后面，「哪个」和「北京」一样高：训练文本里既有陈述句，也有考题。**模型学的是文字怎么接，不是在查事实。**", 0.5, 3.85, 9.0, 1.2, { fontSize: 12.5, fill: C.mint, tcolor: C.dark });
}

// 1.2(1) tokenization
{
  const s = content("1.2", "1 AI 素养 · 四个关键部件", "（1）分词 Tokenization");
  text(s, "文字先被切成 **token**（子词单元）；一句话被拆成 token 序列后，模型才能逐个处理。", 0.5, 1.05, 9, 0.5, { fontSize: 12.5, lsm: 1.2 });
  codeBlock(s, `def naive_tokenize(text):
    """一个极简的演示：按空白和标点切。真实的 BPE 分词要复杂得多。"""
    import re
    return [t for t in re.split(r'(\\W)', text) if t.strip()]


print(naive_tokenize("Hello, 计算概论!"))
# ['Hello', ',', '计算概论', '!']`, 0.5, 1.7, 5.3, 1.9, { fontSize: 11, lang: "py" });
  callout(s, "经验值", [
    "英文 1 个 token ≈ 0.75 个单词；",
    "中文 1 个汉字 ≈ 1–2 个 token；",
    { t: "「上下文窗口 128K」说的是 **token 数**，不是字数。", plain: true },
  ], 6.0, 1.7, 3.5, 1.9, { fontSize: 11.5 });
}

// 1.2(2) embedding
{
  const s = content("1.2", "1 AI 素养 · 四个关键部件", "（2）词向量 Embedding");
  text(s, "每个 token 被映射成一个高维向量，**语义相近的向量方向相近**。", 0.5, 1.05, 9, 0.35, { fontSize: 12.5 });
  codeBlock(s, `import math


def cosine(u, v):
    """余弦相似度：两个向量夹角的余弦，范围 [-1, 1]。"""
    dot = sum(a * b for a, b in zip(u, v))
    nu = math.sqrt(sum(a * a for a in u))
    nv = math.sqrt(sum(b * b for b in v))
    return dot / (nu * nv)


# 玩具例子：三维"语义空间"（前两维≈"王室/人"，第三维≈"食物"）
king = [0.9, 0.8, 0.1]
queen = [0.85, 0.75, 0.2]
apple = [0.1, 0.15, 0.95]

print(f"king-queen  {cosine(king, queen):.3f}")
print(f"king-apple  {cosine(king, apple):.3f}")`, 0.5, 1.5, 5.6, 2.85, { fontSize: 10, lang: "py" });
  consoleBlock(s, "king-queen  0.996  语义相近 -> 方向几乎重合\nking-apple  0.261  语义无关 -> 接近正交", 6.25, 1.5, 3.25, 1.05, 10.5);
  callout(s, "记住", "真实模型的向量是几千维、由训练学出来的。这里只是让你看到「**语义 = 向量的几何关系**」这件事。", 6.25, 2.7, 3.25, 1.65, { fontSize: 11.5, fill: C.mint, tcolor: C.dark });
}

// 1.2(3) attention concept
{
  const s = content("1.2", "1 AI 素养 · 四个关键部件", "（3）注意力 Attention：概念");
  text(s, "生成每个新 token 时，模型要决定「**前文里哪些词更重要**」。注意力就是给前文的每个位置算一个权重，再做加权求和。", 0.5, 1.1, 9, 0.6, { fontSize: 13, lsm: 1.25 });
  const steps = [
    ["Query", "当前要生成的位置，「我在找什么」"],
    ["Key", "前文每个位置，「我是什么」"],
    ["点积 + softmax", "算出一组和为 1 的权重"],
    ["加权求和 Value", "权重大的位置贡献更多"],
  ];
  steps.forEach((st, i) => {
    const x = 0.5 + i * 2.3;
    card(s, x, 2.0, 2.05, 1.7, i % 2 === 0 ? C.code : C.cream);
    numCircle(s, i + 1, x + 0.18, 2.16, 0.4, C.dark);
    text(s, st[0], x + 0.15, 2.65, 1.8, 0.4, { fontSize: 13.5, bold: true, color: C.dark, margin: 0 });
    text(s, st[1], x + 0.15, 3.05, 1.8, 0.6, { fontSize: 10.5, margin: 0, lsm: 1.15 });
  });
  callout(s, "「Attention is All You Need」（2017）", "提出的 **Transformer** 架构，正是今天所有大模型的基础。第 15 周会把神经网络的其余部分补齐。", 0.5, 3.95, 9.0, 1.1, { fontSize: 12, fill: C.mint, tcolor: C.dark });
}

// 1.2(3) attention code
{
  const s = content("1.2", "1 AI 素养 · 四个关键部件", "（3）注意力 Attention：最小实现");
  codeBlock(s, `import math


def softmax(xs):
    m = max(xs)
    exps = [math.exp(x - m) for x in xs]          # 减最大值防溢出
    total = sum(exps)
    return [e / total for e in exps]


def attention(query, keys, values):
    """最简形式的注意力：用点积算相关度，softmax 归一化，再加权求和。"""
    scores = [sum(q * k for q, k in zip(query, key)) for key in keys]
    weights = softmax(scores)
    dim = len(values[0])
    out = [sum(w * v[d] for w, v in zip(weights, values)) for d in range(dim)]
    return weights, out


q = [1.0, 0.0]
keys = [[1.0, 0.0], [0.0, 1.0], [0.7, 0.7]]
values = [[10.0], [20.0], [30.0]]
w, o = attention(q, keys, values)
print([f"{x:.3f}" for x in w], f"{o[0]:.3f}")`, 0.5, 1.1, 5.8, 3.35, { fontSize: 8.6, lang: "py" });
  consoleBlock(s, "['0.474', '0.174', '0.351'] 18.771", 6.45, 1.1, 3.05, 0.75, 10.5);
  callout(s, "怎么读这行输出", "与 query = [1,0] 越像的 key，权重越大：第一个 key = [1,0] 权重 0.474 最高；第三个 key = [0.7,0.7] 次之；第二个 key = [0,1] 与 query 正交，权重最小。", 6.45, 2.0, 3.05, 2.45, { fontSize: 11, lsm: 1.2 });
}

// 1.2(4) training
{
  const s = content("1.2", "1 AI 素养 · 四个关键部件", "（4）训练与对齐");
  const stages = [
    ["预训练 Pre-training", "在海量文本上学「下一个词」", "→ 会说话"],
    ["监督微调 SFT", "在人写的问答对上学", "→ 会答题"],
    ["人类反馈强化学习 RLHF", "按人的偏好排序打分", "→ 答得有用、无害"],
  ];
  stages.forEach((st, i) => {
    const y = 1.2 + i * 1.15;
    card(s, 0.8, y, 8.2, 0.95, i === 2 ? C.mint : C.code);
    text(s, st[0], 1.05, y + 0.12, 3.0, 0.35, { fontSize: 14, bold: true, color: C.dark, margin: 0 });
    text(s, st[1], 1.05, y + 0.5, 3.6, 0.35, { fontSize: 11, color: C.muted, margin: 0 });
    text(s, st[2], 5.6, y, 3.2, 0.95, { fontSize: 15, bold: true, color: C.goldText, valign: "middle", margin: 0 });
    if (i < 2) s.addShape(pres.shapes.LINE, { x: 4.9, y: y + 0.95, w: 0, h: 0.2, line: { color: C.green, width: 1.5, endArrowType: "triangle" } });
  });
}

// 1.3 hallucination table
{
  const s = content("1.3", "1 AI 素养", "幻觉：为什么它会编");
  text(s, "**训练目标是「合理」，不是「正确」。**模型没有事实数据库，它输出的是「在训练数据的统计规律下，这里最可能出现什么」。", 0.5, 1.05, 9, 0.55, { fontSize: 12.5, lsm: 1.2 });
  table(s, [
    ["类别", "例子", "为什么"],
    [{ t: "精确标识符", bold: true }, "OJ 题号、论文编号、API 版本号", "格式规律强、具体值随机，模型只能「编一个像的」"],
    [{ t: "时效信息", bold: true }, "最新版本、今年的规定", "训练数据有截止时间"],
    [{ t: "小众细节", bold: true }, "冷门函数的参数顺序", "训练数据里样本太少"],
    [{ t: "算术与计数", bold: true }, "大数乘法、字符计数", "逐 token 生成，不做真正的计算"],
  ], 0.5, 1.7, 9.0, [1.7, 3.2, 4.1], { fontSize: 11, rowH: 0.42 });
  callout(s, "本课的实测经验", "让 AI 报 OpenJudge 题号，**错误率很高**。讲义里的每一个题号都必须**自己打开链接确认**。", 0.5, 4.05, 9.0, 1.0, { fill: "FDF0EE", tcolor: C.bad, fontSize: 12.5 });
}

// 1.3 self-check
{
  const s = content("1.3", "1 AI 素养", "自检方法");
  const items = [
    ["换个问法再问一遍", "答案不稳定的地方，多半是编的。"],
    ["要求给出处", "给不出可核验的出处就当作没有。"],
    ["凡是数字、编号、链接", "一律自己验证。"],
  ];
  items.forEach((it, i) => {
    const y = 1.2 + i * 1.15;
    card(s, 0.5, y, 9.0, 0.95, i % 2 === 0 ? C.code : C.cream);
    numCircle(s, i + 1, 0.75, y + 0.28, 0.4, C.dark);
    text(s, it[0], 1.35, y, 3.6, 0.95, { fontSize: 14.5, bold: true, color: C.dark, valign: "middle", margin: 0 });
    text(s, it[1], 5.1, y, 4.1, 0.95, { fontSize: 12.5, valign: "middle", margin: 0 });
  });
}

// 1.4 prompt template
{
  const s = content("1.4", "1 AI 素养", "提示词：有效的结构");
  card(s, 0.5, 1.1, 9.0, 2.15, "1B2B24");
  const tpl = [
    "【角色】你是一位帮助大一学生的编程助教。",
    "【背景】我在做 OpenJudge 上的一道题，n ≤ 10^5，时限 1 秒。",
    "【我的尝试】（贴上代码）",
    "【现象】样例过了，提交后 TLE。",
    "【问题】我的复杂度是多少？瓶颈在哪一行？请只指出问题，不要直接给完整代码。",
  ];
  tpl.forEach((l, i) => {
    text(s, l, 0.75, 1.28 + i * 0.36, 8.5, 0.34, { fontSize: 11.5, fontFace: MONO, color: i === 4 ? C.gold : C.mint, bold: i === 4, margin: 0 });
  });
  text(s, "五个要素：**角色、背景（含约束）、已有尝试、观察到的现象、明确的问题**。", 0.5, 3.45, 9, 0.4, { fontSize: 12.5 });
  callout(s, "最后一句是关键", '`不要直接给完整代码`——让 AI **指路而不是代跑**，你才在学习。', 0.5, 3.95, 9.0, 1.0, { fontSize: 13, fill: C.mint, tcolor: C.dark });
}

// 1.5 AI-assisted coding: can / cannot
{
  const s = content("1.5", "1 AI 素养", "AI 辅助编程：能与不能");
  card(s, 0.5, 1.1, 4.4, 3.9, C.mint);
  text(s, "能（推荐）", 0.75, 1.25, 3.5, 0.35, { fontSize: 15, bold: true, color: C.dark, margin: 0 });
  bullets(s, [
    "**解释报错**：把 traceback 贴给它，让它翻译成人话",
    "**审查代码**：问「这段代码在什么输入下会出错」——这是 AI 最有价值的用法",
    "**补测试数据**：让它构造边界情况，然后你自己验证",
    "**解释算法**：让它用比喻和小例子讲一个你不懂的概念",
    "**写样板代码**：读入模板、格式化输出这类没有思维含量的部分",
  ], 0.75, 1.7, 4.0, 3.2, { fontSize: 11.5, gap: 8 });
  card(s, 5.1, 1.1, 4.4, 3.9, "FDF0EE");
  text(s, "不能（红线）", 5.35, 1.25, 3.5, 0.35, { fontSize: 15, bold: true, color: C.bad, margin: 0 });
  bullets(s, [
    "❌ 让它写作业代码然后原样提交",
    "❌ 相信它给的题号、链接、成绩规则、考试安排",
    "❌ **考试中使用任何 AI 工具**——包括本地模型和 IDE 的智能补全插件",
  ], 5.35, 1.7, 4.0, 2.0, { fontSize: 12, gap: 12 });
}

// 1.6 academic integrity
{
  const s = content("1.6", "1 AI 素养", "学术诚信");
  card(s, 0.5, 1.1, 9.0, 1.5, C.dark);
  text(s, "⚠️ 期末上机考试禁止任何 AI 工具。", 0.8, 1.3, 8.4, 0.45, { fontSize: 16, bold: true, color: C.gold, margin: 0 });
  text(s, "⚠️ 无法解释自己提交的代码，按学术不端处理，成绩记 0。", 0.8, 1.85, 8.4, 0.45, { fontSize: 16, bold: true, color: C.gold, margin: 0 });
  text(s, "这不是一条可以商量的文案，而是**考核制度**。它也直接决定了你平时该怎么学：", 0.5, 2.85, 9, 0.4, { fontSize: 12.5 });
  callout(s, "自检", "每完成一道题，关掉所有窗口，从空文件重写一遍。写不出来，说明这道题**你没有做**，只是围观了 AI 做题。", 0.5, 3.35, 9.0, 1.6, { fontSize: 13.5, fill: C.mint, tcolor: C.dark, lsm: 1.25 });
}

// ============================ PART 2 ============================
sectionSlide("Part 2", "12 月两场考试讲评", "12-03 月考 + 12-10 模考，各 6 题 / 112 分钟，与期末机考同一规格\n对照自己的提交记录，看看你属于哪一条易错点");

// 两场总览
{
  const s = content("2", "2 月考讲评", "两场练兵，同一规格");
  table(s, [
    ["场次", "出题思路", "难度标记", "考到的内容"],
    [{ t: "12-03 月考", bold: true }, "主考 DP，前三题复习基本功", "E E M M M T", "计数排序、双指针、枚举；区间 DP、带状态网格 DP、0-1 背包"],
    [{ t: "12-10 模考", bold: true }, "六道流传多年的经典题", "M M M M M T", "记忆化搜索、栈、归并、并查集、堆、二分答案 + BFS"],
  ], 0.5, 1.1, 9.0, [1.4, 2.5, 1.5, 3.6], { fontSize: 12, rowH: 0.72 });
  callout(s, "12-03 考「建模」", "会定义状态 → 状态不够就加一维 → 把题面翻译成学过的模型。", 0.5, 3.45, 4.4, 1.1, { fontSize: 12, fill: C.mint, tcolor: C.dark });
  callout(s, "12-10 考「模板」", "六题六个模板，难在默写得出来，并守住题目额外加的那一个要求。", 5.1, 3.45, 4.4, 1.1, { fontSize: 12 });
  text(s, "易错点是从题目和代码分析出来的，不是本次考试的得分统计。", 0.5, 4.75, 9, 0.3, { fontSize: 10.5, color: C.muted });
}

// 12-03 总览
{
  const s = content("2.1", "2 月考讲评 · 12-03 月考", "六题的难度台阶");
  const probs = [
    ["E28699", "买水果", "计数 · 排序 · 贪心", "★☆☆☆☆"],
    ["E30085", "纪念品分组", "排序 · 双指针贪心", "★★☆☆☆"],
    ["M30442", "上课赶时间", "枚举 · 一遍扫描", "★★☆☆☆"],
    ["M28970", "预测赢家", "区间 DP · 博弈", "★★★☆☆"],
    ["M30220", "星际贸易航线", "网格 DP · 加一维状态", "★★★☆☆"],
    ["T27307", "大佬相助", "0-1 背包建模", "★★★★☆"],
  ];
  probs.forEach((p, i) => {
    const y = 1.1 + i * 0.6;
    card(s, 0.5, y, 9.0, 0.5, i % 2 === 0 ? C.code : "FFFFFF");
    pill(s, p[0], 0.65, y + 0.07, 0.9, 0.36, C.dark, C.gold, 11);
    text(s, p[1], 1.75, y, 2.4, 0.5, { fontSize: 13, bold: true, color: C.dark, valign: "middle", margin: 0 });
    text(s, p[2], 4.25, y, 3.15, 0.5, { fontSize: 11.5, color: C.muted, valign: "middle", margin: 0 });
    text(s, p[3], 7.55, y, 1.8, 0.5, { fontSize: 13, color: C.goldText, bold: true, valign: "middle", margin: 0 });
  });
  text(s, "后三题是同一种能力的三级台阶：**定义状态 → 加一维 → 翻译题面**。", 0.5, 4.78, 9, 0.35, { fontSize: 12 });
}

// ---- T1 ----
{
  const s = content("T1", "2 月考讲评 · T1 E28699 买水果", "排序不等式：买得多的配便宜的");
  text(s, "n 个价格标签随意贴到水果上，清单里同一种水果可以出现多次。求总价的最小值和最大值（n, m ≤ 100）。", 0.5, 1.0, 9, 0.52, { fontSize: 11.5, lsm: 1.1 });
  codeBlock(s, `import sys
from collections import Counter
data = sys.stdin.read().split()
n, m = int(data[0]), int(data[1])
prices = sorted(map(int, data[2:2 + n]))
freq = sorted(Counter(data[2 + n:2 + n + m]).values(), reverse=True)
lo = sum(f * p for f, p in zip(freq, prices))                 # 买得多的配便宜的
hi = sum(f * p for f, p in zip(freq, reversed(prices)))       # 买得多的配贵的
print(lo, hi)`, 0.5, 1.6, 6.3, 3.35, { fontSize: 9.2, lang: "py" });
  consoleBlock(s, "样例 1：7 19\n样例 2：11 30", 6.95, 1.6, 2.55, 0.75, 10.5);
  callout(s, "思路", "先数每种买几个，从多到少排。最小：配最便宜的；最大：配最贵的。", 6.95, 2.47, 2.55, 1.12, { fontSize: 10.5, fill: C.mint, tcolor: C.dark, lsm: 1.12 });
  callout(s, "易错点", ["同名水果要**合并计数**", "求最大值取**最贵的 k 个**，k 是水果种类数"], 6.95, 3.71, 2.55, 1.24, { fontSize: 10.5, fill: "FDF0EE", tcolor: C.bad, lsm: 1.12 });
}

// ---- T2 ----
{
  const s = content("T2", "2 月考讲评 · T2 E30085 纪念品分组", "双指针：最贵的带上最便宜的");
  text(s, "n 件纪念品（n ≤ 3×10⁴），每组最多 2 件且价格之和不超过 w，求最少分几组。", 0.5, 1.0, 9, 0.52, { fontSize: 11.5, lsm: 1.1 });
  codeBlock(s, `import sys
data = list(map(int, sys.stdin.read().split()))
w, n = data[0], data[1]
p = sorted(data[2:2 + n])
i, j, groups = 0, n - 1, 0
while i <= j:
    if i < j and p[i] + p[j] <= w:   # 最便宜的能和最贵的配一组
        i += 1
    j -= 1                           # 最贵的总要单独或配对成一组
    groups += 1
print(groups)`, 0.5, 1.6, 6.0, 3.2, { fontSize: 10.2, lang: "py" });
  consoleBlock(s, "样例输出：6", 6.65, 1.6, 2.85, 0.55, 10.5);
  callout(s, "为什么对", "最贵的无论如何占一组。能配别人就一定能配最便宜的，换过来不会更差。", 6.65, 2.27, 2.85, 1.12, { fontSize: 10.5, fill: C.mint, tcolor: C.dark, lsm: 1.12 });
  callout(s, "易错点", ["只剩一件时 i 等于 j，**不能自己配自己**，所以要判 `i < j`"], 6.65, 3.51, 2.85, 1.29, { fontSize: 10.5, fill: "FDF0EE", tcolor: C.bad, lsm: 1.12 });
}

// ---- T3 ----
{
  const s = content("T3", "2 月考讲评 · T3 M30442 上课赶时间", "枚举删哪一个，只算省下多少");
  text(s, "一串楼层，总时间是相邻差的绝对值之和，最多跳过一层，求最短时间。多组数据，n 的总和 ≤ 2×10⁵。", 0.5, 1.0, 9, 0.52, { fontSize: 11.5, lsm: 1.1 });
  codeBlock(s, `import sys
data = sys.stdin.buffer.read().split()
t, pos, out = int(data[0]), 1, []
for _ in range(t):
    n = int(data[pos]); a = list(map(int, data[pos + 1:pos + 1 + n])); pos += 1 + n
    total = sum(abs(a[i] - a[i - 1]) for i in range(1, n))
    save = max(abs(a[1] - a[0]), abs(a[-1] - a[-2]))          # 删两端
    for k in range(1, n - 1):                                   # 删中间
        s = abs(a[k] - a[k - 1]) + abs(a[k + 1] - a[k]) - abs(a[k + 1] - a[k - 1])
        if s > save:
            save = s
    out.append(total - save)
print('\\n'.join(map(str, out)))`, 0.5, 1.6, 6.55, 3.3, { fontSize: 8.6, lang: "py" });
  consoleBlock(s, "样例输出：11  2  12", 7.20, 1.6, 2.3, 0.55, 10);
  callout(s, "思路", "删中间的 k：两段换成一段；删两端：直接省一段。每个 k 只算 O(1)。", 7.20, 2.27, 2.3, 1.12, { fontSize: 10.5, fill: C.mint, tcolor: C.dark, lsm: 1.12 });
  callout(s, "易错点", ["删一个再重算一遍是 **O(n²)**，约 4×10¹⁰ 次", "别漏掉**删两端**"], 7.20, 3.51, 2.3, 1.39, { fontSize: 10.5, fill: "FDF0EE", tcolor: C.bad, lsm: 1.12 });
}

// ---- T4 ----
{
  const s = content("T4", "2 月考讲评 · T4 M28970 预测赢家", "区间 DP：状态存「分差」");
  text(s, "两人轮流从数组两端取数，都按最优策略。先手得分不低于对手就输出 true（m ≤ 20）。", 0.5, 1.0, 9, 0.52, { fontSize: 11.5, lsm: 1.1 });
  codeBlock(s, `import sys
data = list(map(int, sys.stdin.read().split()))
T, pos = data[0], 1
for _ in range(T):
    m = data[pos]; a = data[pos + 1:pos + 1 + m]; pos += 1 + m
    # dp[i][j]：只剩 a[i..j] 时，当前先手能领先对手的最大分差
    dp = [[0] * m for _ in range(m)]
    for i in range(m - 1, -1, -1):
        dp[i][i] = a[i]
        for j in range(i + 1, m):
            dp[i][j] = max(a[i] - dp[i + 1][j], a[j] - dp[i][j - 1])
    print('true' if dp[0][m - 1] >= 0 else 'false')`, 0.5, 1.6, 6.2, 3.3, { fontSize: 9.3, lang: "py" });
  consoleBlock(s, "样例前 4 组：\nfalse true false true", 6.85, 1.6, 2.65, 0.75, 10.5);
  callout(s, "最巧的一步", "dp[i][j] 是**轮到取数的人最多领先多少**。对手的领先减掉就行，不用管轮到谁。", 6.85, 2.47, 2.65, 1.12, { fontSize: 10.5, fill: C.mint, tcolor: C.dark, lsm: 1.12 });
  callout(s, "易错点", ["「每次拿大的」是错的：1 5 233 7 要先拿 1", "平局也算赢，判断是 **>= 0**"], 6.85, 3.71, 2.65, 1.19, { fontSize: 10.5, fill: "FDF0EE", tcolor: C.bad, lsm: 1.12 });
}

// ---- T5 ----
{
  const s = content("T5", "2 月考讲评 · T5 M30220 星际贸易航线", "网格 DP：护盾用没用，加一维");
  text(s, "网格只能向右或向下走（N, M ≤ 500），路径上可以把一个负数格 x 变成 −x，求最大路径和。", 0.5, 1.0, 9, 0.52, { fontSize: 11.5, lsm: 1.1 });
  codeBlock(s, `import sys
data = list(map(int, sys.stdin.buffer.read().split()))
n, m = data[0], data[1]
NEG = float('-inf')
f0 = [NEG] * m   # 到 (i,j) 尚未用护盾的最大收益（滚动一行）
f1 = [NEG] * m   # 到 (i,j) 已经用过护盾的最大收益
for i in range(n):
    row = data[2 + i * m:2 + (i + 1) * m]
    for j in range(m):
        v = row[j]
        if i == 0 and j == 0:
            b0, b1 = 0, NEG
        else:
            b0 = max(f0[j], f0[j - 1] if j else NEG)   # 上 / 左
            b1 = max(f1[j], f1[j - 1] if j else NEG)
        f0[j] = b0 + v
        f1[j] = b1 + v
        if v < 0 and b0 - v > f1[j]:                   # 在这格开护盾
            f1[j] = b0 - v
print(max(f0[-1], f1[-1]))`, 0.5, 1.6, 6.2, 3.5, { fontSize: 8.3, lang: "py" });
  consoleBlock(s, "样例 1：9\n样例 2：128", 6.85, 1.6, 2.65, 0.75, 10.5);
  callout(s, "加一维状态", "f0：护盾还没用；f1：已经用过。f1 来自以前用过的 f1，或者现在才用的 f0 − v。", 6.85, 2.47, 2.65, 1.12, { fontSize: 10.5, fill: C.mint, tcolor: C.dark, lsm: 1.12 });
  callout(s, "易错点", ["先找最大路径再翻负数，**样例 1 就错**：得 6，正确是 9", "f1 初值是负无穷，不是 0"], 6.85, 3.71, 2.65, 1.39, { fontSize: 10.5, fill: "FDF0EE", tcolor: C.bad, lsm: 1.12 });
}

// ---- T6 ----
{
  const s = content("T6", "2 月考讲评 · T6 T27307 大佬相助", "翻译题面：一次解决 time + 1 只");
  text(s, "小 A 打第 i 只花 hp 生命、time 时间；小 B 每单位时间打一只，但只能在小 A 打怪时打。求小 A 最小消耗（n ≤ 200）。", 0.5, 1.0, 9, 0.52, { fontSize: 11.5, lsm: 1.1 });
  codeBlock(s, `import sys
data = list(map(int, sys.stdin.read().split()))
n = data[0]; hp = data[1:1 + n]; tm = data[1 + n:1 + 2 * n]
INF = float('inf')
# dp[j]：已解决 j 只（超过 n 记作 n）的最小消耗
dp = [0] + [INF] * n
for h, t in zip(hp, tm):
    for j in range(n, -1, -1):          # 倒序：每只怪物只用一次
        if dp[j] < INF:
            k = min(n, j + t + 1)
            if dp[j] + h < dp[k]:
                dp[k] = dp[j] + h
print(dp[n])`, 0.5, 1.6, 6.0, 3.35, { fontSize: 10, lang: "py" });
  consoleBlock(s, "样例 1：3\n样例 2：4", 6.65, 1.6, 2.85, 0.75, 10.5);
  callout(s, "原来是 0-1 背包", "选一些怪给小 A，使 Σ(time+1) ≥ n 且 Σhp 最小。超过 n 的都记在 n 上。", 6.65, 2.47, 2.85, 1.12, { fontSize: 10.5, fill: C.mint, tcolor: C.dark, lsm: 1.12 });
  callout(s, "易错点", ["去模拟时间线，越写越乱", "容量**正序**会重复用：hp 为 1 5 5 5、time 全 1，得 2，正确是 6"], 6.65, 3.71, 2.85, 1.24, { fontSize: 10.5, fill: "FDF0EE", tcolor: C.bad, lsm: 1.12 });
}

// 12-10 总览
{
  const s = content("2.2", "2 月考讲评 · 12-10 模考", "六道老题，六个模板");
  table(s, [
    ["题", "用到的模板", "题目额外加的一个要求"],
    [{ t: "M01088 滑雪", bold: true }, "记忆化搜索（W8）", "高度严格下降"],
    [{ t: "M05444 堆栈基本操作", bold: true }, "合法出栈序列（W7）", "输出过程，无解时不能留下半截输出"],
    [{ t: "M05472 求逆序对数", bold: true }, "归并排序（W6）", "合并时顺便计数"],
    [{ t: "M18250 冰阔落 I", bold: true }, "并查集（W9）", "合并有方向，要输出根的编号"],
    [{ t: "M21509 序列的中位数", bold: true }, "两个堆", "两个堆保持个数平衡"],
    [{ t: "T21515 电话线路", bold: true }, "二分答案 + BFS（W12）", "边权只有 0 和 1"],
  ], 0.5, 1.1, 9.0, [2.9, 2.7, 3.4], { fontSize: 12.5, rowH: 0.46 });
  text(s, "不难在「想不到」，难在**模板能不能默写、细节守不守得住**。", 0.5, 4.6, 9, 0.35, { fontSize: 13 });
}

// ---- ① ----
{
  const s = content("①", "2 月考讲评 · 模考 1 M01088 滑雪", "按高度从低到高填表");
  text(s, "高度图（R, C ≤ 100），每步只能滑到上下左右中更低的格子，求最长滑道经过多少格。", 0.5, 1.0, 9, 0.52, { fontSize: 11.5, lsm: 1.1 });
  codeBlock(s, `import sys
data = list(map(int, sys.stdin.read().split()))
r, c = data[0], data[1]
h = [data[2 + i * c:2 + (i + 1) * c] for i in range(r)]
best = [[1] * c for _ in range(r)]        # best[i][j]：从 (i,j) 出发的最长滑道
cells = sorted((h[i][j], i, j) for i in range(r) for j in range(c))
for v, i, j in cells:                     # 从低到高：要用到的邻居都已算好
    for x, y in ((i - 1, j), (i + 1, j), (i, j - 1), (i, j + 1)):
        if 0 <= x < r and 0 <= y < c and h[x][y] < v:
            best[i][j] = max(best[i][j], best[x][y] + 1)
print(max(map(max, best)))`, 0.5, 1.6, 6.3, 3.4, { fontSize: 9.2, lang: "py" });
  consoleBlock(s, "样例输出：25", 6.95, 1.6, 2.55, 0.55, 10.5);
  callout(s, "思路", "一格的答案 = 1 + 更低邻居里最长的。从低到高处理，邻居都已算好。也可以递归加记忆化。", 6.95, 2.27, 2.55, 1.05, { fontSize: 10, fill: C.mint, tcolor: C.dark, lsm: 1.12 });
  callout(s, "易错点", ["递归不记忆化会**超时**", "递归版可能深到一万层，Python 要调上限", "相等不能滑"], 6.95, 3.44, 2.55, 1.56, { fontSize: 10, fill: "FDF0EE", tcolor: C.bad, lsm: 1.12 });
}

// ---- ② ----
{
  const s = content("②", "2 月考讲评 · 模考 2 M05444 堆栈基本操作", "栈顶不是它，就继续进栈");
  text(s, "1..n 依次进栈，随时可以弹栈。给出一个出栈序列，可行就输出全部操作，否则输出 NO。", 0.5, 1.0, 9, 0.52, { fontSize: 11.5, lsm: 1.1 });
  codeBlock(s, `import sys
data = list(map(int, sys.stdin.read().split()))
n, target = data[0], data[1:1 + data[0]]
stack, ops, nxt = [], [], 1
for x in target:
    while nxt <= n and (not stack or stack[-1] != x):
        stack.append(nxt)                 # 栈顶不是 x，只能继续进栈
        ops.append(f'PUSH {nxt}')
        nxt += 1
    if not stack or stack[-1] != x:       # 都进完了，栈顶还不是 x
        ops = ['NO']
        break
    stack.pop()
    ops.append(f'POP {x}')
print('\\n'.join(ops))`, 0.5, 1.6, 6.0, 3.4, { fontSize: 9.8, lang: "py" });
  consoleBlock(s, "样例 4 5 3 6 2 7 1：\nPUSH 1 … POP 1", 6.65, 1.6, 2.85, 0.75, 10.5);
  callout(s, "思路", "对每个 x：进栈直到栈顶是 x，再弹出。都进完了还不是 x，就无解。", 6.65, 2.47, 2.85, 1.12, { fontSize: 10.5, fill: C.mint, tcolor: C.dark, lsm: 1.12 });
  callout(s, "易错点", ["操作要**先攒着**，边做边印会留下半截输出", "给的数可能大于 n，循环要判 `nxt <= n`"], 6.65, 3.71, 2.85, 1.29, { fontSize: 10.5, fill: "FDF0EE", tcolor: C.bad, lsm: 1.12 });
}

// ---- ③ ----
{
  const s = content("③", "2 月考讲评 · 模考 3 M05472 求逆序对数", "归并排序，合并时顺便数");
  text(s, "多组数据，每组长 N ≤ 20000，求有多少对 i < j 满足 Aᵢ > Aⱼ。N 为 0 时结束。", 0.5, 1.0, 9, 0.52, { fontSize: 11.5, lsm: 1.1 });
  codeBlock(s, `import sys

def sort_count(a):                        # 返回（排好序的 a，逆序对数）
    if len(a) <= 1:
        return a, 0
    mid = len(a) // 2
    left, x = sort_count(a[:mid])
    right, y = sort_count(a[mid:])
    merged, i, cnt = [], 0, x + y
    for v in right:
        while i < len(left) and left[i] <= v:     # 相等不算逆序
            merged.append(left[i])
            i += 1
        cnt += len(left) - i              # 左半剩下的都比 v 大
        merged.append(v)
    return merged + left[i:], cnt

data = list(map(int, sys.stdin.buffer.read().split()))
pos = 0
while pos < len(data) and data[pos] != 0:
    n = data[pos]
    print(sort_count(data[pos + 1:pos + 1 + n])[1])
    pos += 1 + n`, 0.5, 1.6, 6.1, 3.5, { fontSize: 8.7, lang: "py" });
  consoleBlock(s, "样例输出：0  10  0", 6.75, 1.6, 2.75, 0.55, 10.5);
  callout(s, "思路", "取右半的 v 时，左半**没取走的都比 v 大**，一次加上它们的个数。", 6.75, 2.27, 2.75, 1.12, { fontSize: 10.5, fill: C.mint, tcolor: C.dark, lsm: 1.12 });
  callout(s, "易错点", ["两重循环每组约 2×10⁸ 对，超时", "**相等不算**：左边用 <= 先取，写成 < 会多算"], 6.75, 3.51, 2.75, 1.59, { fontSize: 10.5, fill: "FDF0EE", tcolor: C.bad, lsm: 1.12 });
}

// ---- ④ ----
{
  const s = content("④", "2 月考讲评 · 模考 4 M18250 冰阔落 I", "并查集：合并有方向");
  text(s, "n 杯饮料，m 次操作（≤ 50000）。x、y 同杯输出 Yes，否则把 y 那杯倒进 x 那杯，输出 No。最后输出剩下的杯子。", 0.5, 1.0, 9, 0.52, { fontSize: 11.5, lsm: 1.1 });
  codeBlock(s, `import sys

def find(x):                              # 循环写法，路径减半
    while p[x] != x:
        p[x] = p[p[x]]
        x = p[x]
    return x

data = list(map(int, sys.stdin.buffer.read().split()))
pos, out = 0, []
while pos < len(data):                    # 多组数据，读到文件末尾
    n, m = data[pos], data[pos + 1]
    pos += 2
    p = list(range(n + 1))
    for _ in range(m):
        a, b = find(data[pos]), find(data[pos + 1])
        pos += 2
        if a == b:
            out.append('Yes')
        else:
            out.append('No')
            p[b] = a                      # y 那杯倒进 x 那杯，方向不能反
    cups = [i for i in range(1, n + 1) if p[i] == i]
    out.append(str(len(cups)))
    out.append(' '.join(map(str, cups)))
print('\\n'.join(out))`, 0.5, 1.6, 6.1, 3.6, { fontSize: 8.1, lang: "py" });
  consoleBlock(s, "样例第 1 组：\nNo Yes 2 杯：1 3", 6.75, 1.6, 2.75, 0.75, 10.5);
  callout(s, "根就是真正的杯子", "p[b] = a：y 的根指向 x 的根。最后数 p[i] == i 的 i。", 6.75, 2.47, 2.75, 1.12, { fontSize: 10.5, fill: C.mint, tcolor: C.dark, lsm: 1.12 });
  callout(s, "易错点", ["方向写反，或写成**按大小合并**：Yes / No 都对，编号错", "没给组数，要**读到文件末尾**"], 6.75, 3.71, 2.75, 1.49, { fontSize: 10.5, fill: "FDF0EE", tcolor: C.bad, lsm: 1.12 });
}

// ---- ⑤ ----
{
  const s = content("⑤", "2 月考讲评 · 模考 5 M21509 序列的中位数", "两个堆，各管一半");
  text(s, "长 N ≤ 10⁵ 的序列，依次输出前 1、3、5、… 个数的中位数。", 0.5, 1.0, 9, 0.52, { fontSize: 11.5, lsm: 1.1 });
  codeBlock(s, `import sys
from heapq import heappush, heappop
data = list(map(int, sys.stdin.buffer.read().split()))
n, a = data[0], data[1:1 + data[0]]
low, high, out = [], [], []               # low：较小的一半（存相反数当大根堆）
for i, x in enumerate(a):
    if not low or x <= -low[0]:
        heappush(low, -x)
    else:
        heappush(high, x)
    if len(low) > len(high) + 1:
        heappush(high, -heappop(low))
    elif len(high) > len(low):            # low 的个数等于 high 或比它多 1
        heappush(low, -heappop(high))
    if i % 2 == 0:
        out.append(-low[0])               # 奇数个数时，中位数就是 low 的堆顶
print('\\n'.join(map(str, out)))`, 0.5, 1.6, 6.45, 3.4, { fontSize: 8.8, lang: "py" });
  consoleBlock(s, "样例输出：1 3 5 6", 7.10, 1.6, 2.4, 0.55, 10);
  callout(s, "守住一条约定", "low 放较小的一半，个数**等于 high 或多 1**。个数为奇数时，中位数就是 low 的堆顶。", 7.10, 2.27, 2.4, 1.12, { fontSize: 10.5, fill: C.mint, tcolor: C.dark, lsm: 1.12 });
  callout(s, "易错点", ["每次重新排序，约 5 万次，太慢", "允许 high 多 1，中位数就**不在 low 堆顶**了"], 7.10, 3.51, 2.4, 1.49, { fontSize: 10.5, fill: "FDF0EE", tcolor: C.bad, lsm: 1.12 });
}

// ---- ⑥ ----
{
  const s = content("⑥", "2 月考讲评 · 模考 6 T21515 电话线路", "二分答案 + 0-1 BFS");
  text(s, "从 1 到 N 选一条路径，至多 K 条边免费，费用是剩下的边里最贵的一条，求最小费用；不连通输出 −1。", 0.5, 1.0, 9, 0.52, { fontSize: 11.5, lsm: 1.1 });
  codeBlock(s, `# 读入、建图见讲义；g[u] 存 (邻点, 价格)
def ok(x):                                # 只付 x 元够不够
    dist = [INF] * (n + 1)                # 到每点最少经过几条"贵于 x"的边
    dist[1] = 0
    q = deque([1])
    while q:
        u = q.popleft()
        for v, w in g[u]:
            d = dist[u] + (w > x)
            if d < dist[v]:
                dist[v] = d
                if w > x:
                    q.append(v)           # 边权 1，放队尾
                else:
                    q.appendleft(v)       # 边权 0，放队头
    return dist[n] <= k

lo, hi = 0, max(data[5:3 + 3 * p:3])
if not ok(hi):                            # 全都付得起仍不行：不连通
    print(-1)
else:
    while lo < hi:
        mid = (lo + hi) // 2
        if ok(mid):
            hi = mid
        else:
            lo = mid + 1
    print(lo)`, 0.5, 1.6, 6.1, 3.75, { fontSize: 7.9, lang: "py" });
  consoleBlock(s, "样例输出：4", 6.75, 1.6, 2.75, 0.55, 10.5);
  callout(s, "问题换个问法", "肯付 x 元，贵于 x 的边要用免费名额。边权记 1 或 0，问**最短路是否 ≤ K**。", 6.75, 2.27, 2.75, 1.12, { fontSize: 10.5, fill: C.mint, tcolor: C.dark, lsm: 1.12 });
  callout(s, "易错点", ["答案可以是 0，下界从 0 开始", "「到不了」要用**真正的无穷大**；写成 P+1，K 较大时会误判连通"], 6.75, 3.51, 2.75, 1.84, { fontSize: 10.5, fill: "FDF0EE", tcolor: C.bad, lsm: 1.12 });
}

// 2.3 AI 做同一套题
{
  const s = content("2.3", "2 月考讲评 · 让 AI 做同一套题", "24 题，四组对照");
  table(s, [
    ["模型", "第一次通过", "改一次后", "每题用时（中位数）"],
    [{ t: "Qwen4（笔记本，8 位量化）", bold: true }, "23 / 24", "24 / 24", "12 秒"],
    [{ t: "Qwen4（服务器，一张 4090 D）", bold: true }, "22 / 24", "24 / 24", "8 秒"],
    [{ t: "Claude Opus 5.5", bold: true }, "24 / 24", "24 / 24", "7 秒"],
    [{ t: "GPT-6.2 Sol", bold: true }, "24 / 24", "24 / 24", "5 秒"],
  ], 0.5, 1.1, 9.0, [3.6, 1.7, 1.7, 2.0], { fontSize: 12.5, rowH: 0.44 });
  text(s, "三次月考 + 12-10 模考。题面、提示词、判题流程都相同；第一次没过，把判题结果发回去，改一次。", 0.5, 3.42, 9, 0.35, { fontSize: 11, color: C.muted });
  callout(s, "怎么读这张表", ["每题只跑一轮，带随机性，差一两题**说明不了高低**", "12-10 的老题模型很可能见过，「做对」**不等于**「想出来」", "完整记录：infomall.zhengmao.ltd/cs101-monthly-eval"], 0.5, 3.85, 9.0, 1.2, { fontSize: 11.5, gap: 3 });
}

// 2.3 三次答错
{
  const s = content("2.3", "2 月考讲评 · 让 AI 做同一套题", "三次答错：算法都对，错一个小地方");
  table(s, [
    ["题", "算法", "错的那一行", "应该是"],
    [{ t: "M28970 预测赢家", bold: true }, "区间 DP，正确", { t: "2 * diff >= total", mono: true, color: C.bad }, { t: "diff >= 0", mono: true, color: C.ok }],
    [{ t: "M21509 序列的中位数", bold: true }, "对顶堆，正确", { t: "len(high) > len(low) + 1", mono: true, color: C.bad }, { t: "len(high) > len(low)", mono: true, color: C.ok }],
    [{ t: "T31534 括号区间审计", bold: true }, "前缀和 + 区间最小值，正确", { t: "a > base or b > base", mono: true, color: C.bad }, { t: "a < base or b < base", mono: true, color: C.ok }],
  ], 0.5, 1.1, 9.0, [2.3, 2.1, 2.4, 2.2], { fontSize: 10.5, rowH: 0.58 });
  callout(s, "第一处最典型", "diff 已经是**分差**，它却按「自己的得分要过半」来判断，两种想法混在了一起。", 0.5, 3.6, 4.4, 1.35, { fontSize: 12 });
  callout(s, "三份代码，连样例都没过", "交之前花十秒跑一遍样例，三次错误都能**当场发现**。", 5.1, 3.6, 4.4, 1.35, { fontSize: 13, fill: "FDF0EE", tcolor: C.bad });
}

// 2.3 启示
{
  const s = content("2.3", "2 月考讲评 · 让 AI 做同一套题", "这对你意味着什么");
  const items = [
    ["像模像样 ≠ 对", "先跑样例，再造边界数据，最后和暴力程序对拍。对自己和对 AI 写的代码都一样。"],
    ["反馈比重写有用", "三次都是看到「错在第几组、期望什么、实际什么」后一次改对。先找到出错的数据，再改代码。"],
    ["题面错一句，谁都会错", "11 月的箭头迷阵有份旧题面多写了一句，三种模型都答错；换成现行题面都一次过。以平台为准。"],
    ["AI 能做对，不代表你不用会", "考场上没有 AI。你要带走的是定义状态、守住约定的能力。"],
  ];
  items.forEach((it, i) => {
    const y = 1.1 + i * 0.98;
    card(s, 0.5, y, 9.0, 0.86, i % 2 === 0 ? C.code : C.cream);
    numCircle(s, i + 1, 0.7, y + 0.23, 0.4, C.dark);
    text(s, it[0], 1.3, y, 2.75, 0.86, { fontSize: 13.5, bold: true, color: C.dark, valign: "middle", margin: 0 });
    text(s, it[1], 4.15, y, 5.2, 0.86, { fontSize: 11.5, valign: "middle", margin: 0, lsm: 1.12 });
  });
}

// ============================ PART 3 ============================
sectionSlide("Part 3", "综合复习清单", "到机考前该做的两件事\n默写 12 个模板 · 重做错题");

// 3.1 templates
{
  const s = content("3.1", "3 综合复习", "必须能默写的 12 个模板");
  table(s, [
    ["#", "模板", "周次", "12 月考到"],
    ["1", "快速输入 sys.stdin.read().split()", "W4", ""],
    ["2", "埃氏筛", "W4", ""],
    ["3", "一维/二维前缀和 + 差分", "W6、W10", ""],
    ["4", "多关键字排序 key=lambda x:(a,-b)", "W6", ""],
    ["5", "归并排序的合并（求逆序对）", "W6", "M05472"],
    ["6", "单调栈（下一个更大元素）", "W7", ""],
    ["7", "回溯模板（选择→递归→撤销）", "W9", ""],
    ["8", "并查集（路径压缩+按大小合并）", "W9", "M18250"],
    ["9", "0-1 背包（倒序）/ 完全背包（正序）", "W11", "T27307"],
    ["10", "LIS 的 O(n log n) 写法", "W11", ""],
    ["11", "BFS（deque + 入队标记）", "W12", "T21515（0-1 边权）"],
    ["12", "二分答案（判定 + 上/下取整）", "W12", "T21515"],
  ], 0.5, 1.0, 9.0, [0.5, 5.2, 1.3, 2.0], { fontSize: 9.8, rowH: 0.28, tight: true });
  text(s, "还考了四个不在表里的：**区间 DP、带状态的网格 DP、出栈序列模拟、对顶堆**，也各默写一遍。", 0.5, 4.75, 9, 0.35, { fontSize: 11.5 });
}

// 3.2 pitfalls
{
  const s = content("3.2", "3 综合复习", "高频陷阱清单");
  const left = [
    "忘 int() / 忘 strip()",
    "[[0]*n]*m 的别名陷阱",
    "x in list 是 O(n)；list.pop(0) 是 O(n)",
    "浮点用 == 比较；`int(x**0.5)` 差 1",
    "回溯忘 path[:] 拷贝 / 忘还原状态",
    "0-1 背包写成正序",
  ];
  const right = [
    "「恰好装满」没用 ±inf 初始化",
    "BFS 出队时才标记 visited",
    "带状态的搜索少加了一维",
    "二分答案的取整方向写反导致死循环",
    "多关键字排序只写了一个 key",
    "输出格式：多余空格 / 换行 / 精度",
    "「到不了」的初值不够大，误判成可行",
    "**没跑样例就提交**",
  ];
  card(s, 0.5, 1.1, 4.4, 3.9, C.code);
  bullets(s, left, 0.75, 1.3, 4.0, 3.5, { fontSize: 12, gap: 14 });
  card(s, 5.1, 1.1, 4.4, 3.9, C.code);
  bullets(s, right, 5.35, 1.25, 4.0, 3.65, { fontSize: 12, gap: 8 });
}

// 3.3 review schedule
{
  const s = content("3.3", "3 综合复习", "复习节奏建议（本周到机考）");
  table(s, [
    ["天数", "任务"],
    ["第 1–2 天", "默写 3.1 的 12 个模板，写不出的回去看对应周讲义"],
    ["第 3–4 天", "重做月考错题（关题解、从空文件写）"],
    ["第 5–6 天", "按题型各刷 2 题（贪心 / DP / BFS / 回溯 / 并查集 / 二分）"],
    ["第 7 天", "限时模拟一整套（112 分钟 6 题），只看时间不看对错"],
    ["考前一天", "只整理 cheat sheet，不做新题"],
  ], 0.5, 1.1, 9.0, [1.8, 7.2], { fontSize: 12.5, rowH: 0.62 });
}

// homework
{
  const s = content("✎", "本周练习", "本周作业");
  table(s, [
    ["#", "任务", "说明"],
    ["1", "订正 12 月两场全部未 AC 题", "三分类 + 关题解重写（W5 第 5 节）"],
    ["2", "默写 3.1 的 12 个模板", "不看讲义"],
    ["3", "完成十页 A4 cheat sheet", "双面，手写或打印"],
    ["4", "用 AI 审查自己的一份 WA 代码", "记录它指出的问题里有几条是对的"],
    ["5", "找出 AI 的一次幻觉并记录", "例如让它报 5 个 OJ 题号，逐个验证"],
    ["6", "完成综合练习 6 题", "从 W13 第 5.2 节的 B / C 组选"],
  ], 0.5, 1.05, 9.0, [0.5, 3.6, 4.9], { fontSize: 11.5, rowH: 0.5 });
}

// thinking questions (1/2)
{
  const s = content("?", "本周练习 · 思考题", "思考题（1/2）");
  const qs = [
    ["1", "为什么 LLM 在「数一句话里有几个字母 r」这类任务上容易出错？（提示：token 不是字符）"],
    ["2", "提示词里加上「不要直接给完整代码」，对你的学习效果有什么影响？试两周再回答。"],
    ["3", "T4 里 dp 为什么存分差而不存得分？已知总分 S 和分差 d，玩家 1 得了多少分？"],
    ["4", "T5 如果护盾可以用 2 次，状态要怎么改？用 k 次呢？"],
  ];
  qs.forEach((q, i) => {
    const x = 0.5 + (i % 2) * 4.6, y = 1.1 + Math.floor(i / 2) * 2.0;
    card(s, x, y, 4.4, 1.85, i % 3 === 0 ? C.code : C.cream);
    numCircle(s, Number(q[0]), x + 0.18, y + 0.15, 0.4, C.dark);
    s.addText(runs(q[1], { color: C.text }), { x: x + 0.2, y: y + 0.68, w: 4.0, h: 1.1, fontFace: FONT, fontSize: 11.5, margin: 0, isTextBox: true, valign: "top" });
  });
}
// thinking questions (2/2)
{
  const s = content("?", "本周练习 · 思考题", "思考题（2/2）");
  const qs = [
    ["5", "T6 里「超过 n 的部分都记在 n 上」，为什么不会丢掉最优解？"],
    ["6", "冰阔落 I 如果一定要按大小合并，怎样还能输出正确的杯子编号？（提示：给每个根多记一个值）"],
    ["7", "2.3 节那份错误的中位数代码在样例上输出 1 1 3 5，手推找出它从第几个数开始出错。"],
    ["8", "注意力机制里的 softmax 为什么要减去最大值？不减会怎样？"],
  ];
  qs.forEach((q, i) => {
    const x = 0.5 + (i % 2) * 4.6, y = 1.1 + Math.floor(i / 2) * 2.0;
    card(s, x, y, 4.4, 1.85, i % 3 === 0 ? C.code : C.cream);
    numCircle(s, Number(q[0]), x + 0.18, y + 0.15, 0.4, C.dark);
    s.addText(runs(q[1], { color: C.text }), { x: x + 0.2, y: y + 0.68, w: 4.0, h: 1.1, fontFace: FONT, fontSize: 12, margin: 0, isTextBox: true, valign: "top" });
  });
}

summarySlide("本周小结", [
  ["LLM", "在海量文本上学「下一个 token」的统计规律；四个部件是**分词、词向量、注意力、训练对齐**。"],
  ["幻觉", "源于「训练目标是合理而非正确」；最易错的是**精确标识符**。凡是数字、编号、链接**一律自己验证**。"],
  ["提示词", "五要素：角色、背景、已有尝试、现象、明确问题；加一句「**只指出问题，不要给完整代码**」。"],
  ["学术诚信", "**考试禁用任何 AI 工具；讲不清自己的代码 = 学术不端。**平时自检：关掉窗口，从空文件重写。"],
  ["两场考试", "12-03 考**建模**，12-10 考**模板**；AI 三次答错都是样例没过。**先跑样例**，默写模板，重做错题。"],
]);

// Next week
{
  const s = sectionSlide("下周预告", "知识图谱、神经网络等 AI 专题", "AI 专题的正片：从图的表示到反向传播\n用 60 行代码手写一个能学习的网络");
}

  await D.save(OUT);
})().catch((e) => { console.error(e); process.exit(1); });
