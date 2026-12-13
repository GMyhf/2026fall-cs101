// 科普教程「看见大模型」—— 由 202612_ADS_Qwen4_35B_A3B_Tutorial.md 整理成的讲课 PPT。
// 生成：cd courseware && python3 build_all.py qwen
// 截图、动图在 courseware/assets/qwen4_atlas/，录自 https://sashasaw.github.io/qwen-atlas 。
// 动图是真 GIF：放映时会动；make_video.py 也会按它在页上的位置叠回视频。
const path = require("path");
const fs = require("fs");
const { createDeck } = require("../lib");

const OUT = process.argv[2] || path.join(__dirname, "..", "out", "202612_ADS_Qwen4_35B_A3B_Tutorial.pptx");
const IMG = path.join(__dirname, "..", "..", "assets", "qwen4_atlas");

(async () => {
  const D = createDeck({ title: "看见大模型：跟着一个词元走进 Qwen4-35B-A3B", author: "Hongfei Yan", imgDir: IMG });
  const { C, text, bullets, card, codeBlock, consoleBlock, callout, table, image, cells, numCircle,
    titleSlide, content, summarySlide } = D;

// GIF 的宽高写在文件头第 6–9 字节
function gif(s, name, x, y, w) {
  const file = path.join(IMG, name + ".gif");
  const b = fs.readFileSync(file);
  s.addImage({ path: file, x, y, w, h: (w * b.readUInt16LE(8)) / b.readUInt16LE(6), altText: name });
}
const SRC = "画面：Neural Atlas，sashasaw.github.io/qwen-atlas";
const credit = (s) => text(s, SRC, 0.4, 5.28, 6, 0.22, { fontSize: 8, color: C.muted, margin: 0 });

// ---- slides ----
// P1 封面
titleSlide({
  kicker: "计算概论（B） · 科普教程 · 2026 Fall",
  title: "看见大模型",
  subtitle: "跟着一个词元走进 Qwen4-35B-A3B",
  topics: "大模型怎样一个词元一个词元地写出一句话\n它是在查事实，还是在接文字\n注意力与混合专家 · 350 亿参数要多少内存",
  footer: "Compiled by Hongfei Yan · 2026 Fall · github.com/GMyhf/2026fall-cs101",
});

// P2
{
  const s = content("?", "导引", "这节课要回答四个问题");
  const qs = [
    ["大模型是怎么“写”出一句话的？", "第 1、2 节"],
    ["350 亿参数，为什么每步只用约 30 亿？", "第 4 节"],
    ["这么大的模型，要多少内存？", "第 5 节"],
    ["它说“巴黎是法国首都”，是查到的吗？", "第 3 节"],
  ];
  qs.forEach((q, i) => {
    const y = 1.15 + i * 0.72;
    card(s, 0.5, y, 9.0, 0.6, C.code);
    numCircle(s, i + 1, 0.68, y + 0.12, 0.36, C.dark);
    text(s, q[0], 1.25, y, 6.6, 0.6, { fontSize: 16, bold: true, color: C.dark, valign: "middle", margin: 0 });
    text(s, q[1], 7.9, y, 1.4, 0.6, { fontSize: 11, color: C.muted, valign: "middle", align: "right", margin: 0 });
  });
  callout(s, "和笔试的关系", "**在范围内**：逐个预测词元、幻觉、加权求和、权重占用内存的估算。\n**不考**：Qwen4 的层数、专家数等具体参数，以及 Transformer 细节，当科普来看。", 0.5, 4.1, 9.0, 1.05, { fontSize: 12 });
}

// P3
{
  const s = content("!", "导引", "先说清楚：看到的是什么");
  text(s, "三维可视化网页 **Neural Atlas**，作者 Sasha Saw。网页里**没有运行大模型**，是在**回放**事先录好的数据。", 0.5, 1.1, 9.0, 0.4, { fontSize: 13 });
  table(s, [
    ["画面上的东西", "是真实测量，还是示意"],
    ["下一个词元的概率", "真实，来自 4 位量化版的一次实际计算"],
    ["选中了哪 8 个专家、各占多少", "真实"],
    ["注意力权重", "真实"],
    ["飞舞的连线和光点", "示意"],
    ["播放速度", "为了看清楚，特意放慢"],
  ], 0.5, 1.65, 9.0, [3.6, 5.4], { fontSize: 13, rowH: 0.38 });
  callout(s, "自己动手", "打开 `sashasaw.github.io/qwen-atlas`，另存到本地，断网也能用。`空格` 播放，`F` 全屏，`R` 视角复位。", 0.5, 4.2, 9.0, 0.95, { fill: C.mint, fontSize: 12 });
}

// P4
{
  const s = content("1", "1 先看全貌", "一个词元穿过 40 层");
  gif(s, "anim_pass", 0.4, 1.0, 6.7);
  callout(s, "看什么", ["`fox` 从左边进去", "依次点亮 40 层", "右边出来 `jumps`", "`jumps` 回到左边，成为下一轮的输入"], 7.3, 1.0, 2.3, 2.6, { fontSize: 12, gap: 6 });
  callout(s, "规模", "每一片 32 × 64 格，共 2,048 个数，越亮绝对值越大。", 7.3, 3.8, 2.3, 1.38, { fill: C.mint, fontSize: 11.5 });
  credit(s);
}

// P5
{
  const s = content("1", "1 先看全貌", "从左到右，一共四步");
  table(s, [
    ["画面", "名称", "做什么"],
    ["左端 `fox`", "输入词元", "文字变成编号：` fox` 的编号是 37550（前面带一个空格）"],
    ["青色薄片", "词嵌入 Embedding", "拿编号当下标查表，取出 2,048 个数"],
    ["中间 40 片", "解码层 Decoder", "先看上下文，再请“专家”处理，做 40 遍"],
    ["金色薄片", "输出层 LM head", "给 248,320 个词元逐个打分，换算成概率"],
  ], 0.5, 1.15, 9.0, [1.6, 2.2, 5.2], { fontSize: 12.5, rowH: 0.46 });
  callout(s, "用本课的话说", "词嵌入就是一个 248,320 行、2,048 列的**二维列表**，`E[37550]` 取出其中一行。", 0.5, 3.85, 9.0, 1.0, { fontSize: 14 });
}

// P6
{
  const s = content("2", "2 一次只写一个词元", "写一句话，就是一个循环");
  image(s, "top10", 0.4, 1.0, 4.6, 4.2, false);
  codeBlock(s, `while 没写完:
    概率 = 模型(已有的全部词元)
    新词元 = 从概率里挑一个
    已有的词元.append(新词元)`, 5.0, 1.0, 4.6, 1.2, { fontSize: 12, lang: "text" });
  table(s, [
    ["fox 之后", "概率"],
    ["jumps", "51.3%"],
    ["jumped", "36.2%"],
    ["其余 24.8 万个", "12.5%"],
  ], 5.0, 2.4, 4.6, [2.8, 1.8], { fontSize: 12.5, rowH: 0.34 });
  callout(s, "这里每步都取第一名", "于是写出 `jumps over the lazy dog.`", 5.0, 4.1, 4.6, 1.0, { fontSize: 12 });
  credit(s);
}

// P7
{
  const s = content("2", "2 一次只写一个词元", "温度：越低越集中，越高越分散");
  table(s, [
    ["温度", "jumps", "jumped", "前 10 名以外的全部词元"],
    ["0.5", "66.6%", "33.1%", "0.01%"],
    ["1.0", "51.3%", "36.2%", "6.0%"],
    ["2.0", "2.8%", "2.4%", "92.2%"],
  ], 0.5, 1.15, 9.0, [1.5, 2.0, 2.0, 3.5], { fontSize: 15, rowH: 0.48, align: "center" });
  callout(s, "温度低", "概率集中到前几名，输出稳定。", 0.5, 3.35, 4.4, 0.85, { fill: C.mint, fontSize: 13 });
  callout(s, "温度高", "大量冷门词元分走概率，输出多样，也更容易跑偏。", 5.1, 3.35, 4.4, 0.85, { fontSize: 13 });
  text(s, "平时聊天时，模型**按概率抽取**，所以同一个问题每次的回答可以不同。\n（网页里调温度只改变表格，录好的句子不变。）", 0.5, 4.4, 9.0, 0.75, { fontSize: 13 });
}

// P8
{
  const s = content("2", "2 一次只写一个词元", "一个词，不一定是一个词元");
  text(s, "网页的第二个例子：`The sky is blue because` 后面，模型这样接：", 0.5, 1.1, 9.0, 0.35, { fontSize: 14 });
  cells(s, 1.4, 1.75, ["of", "Ray", "leigh", "scattering"], { cw: 1.8, ch: 0.7, fs: 18, fills: [C.code, C.cream, C.cream, C.code] });
  table(s, [
    ["已经写到", "下一个词元", "概率"],
    ["… because of", "Ray", "56.3%"],
    ["… because of Ray", "leigh", "99.9%"],
    ["… because of Rayleigh", "scattering", "94.8%"],
  ], 1.4, 2.75, 7.2, [3.4, 2.2, 1.6], { fontSize: 13, rowH: 0.36 });
  callout(s, "看 99.9% 那一步", "两个词元拼成 Rayleigh（瑞利）。写出 `Ray` 之后，`leigh` 几乎没有别的选择。", 0.5, 4.4, 9.0, 0.8, { fontSize: 13 });
}

// P9
{
  const s = content("3", "3 它是在查事实吗？", "猜一猜：Paris 的概率是多少？");
  card(s, 1.0, 1.3, 8.0, 1.2, C.dark);
  text(s, "The capital of France is ______", 1.0, 1.3, 8.0, 1.2, { fontSize: 28, bold: true, color: C.gold, align: "center", valign: "middle" });
  [["A", "99%"], ["B", "70%"], ["C", "40%"], ["D", "14%"]].forEach((o, i) => {
    const x = 1.0 + i * 2.05;
    card(s, x, 2.95, 1.85, 1.1, C.code);
    text(s, `${o[0]}   ${o[1]}`, x, 2.95, 1.85, 1.1, { fontSize: 24, bold: true, color: C.dark, align: "center", valign: "middle" });
  });
  text(s, "先选一个，再翻页。", 1.0, 4.4, 8.0, 0.4, { fontSize: 15, align: "center", color: C.muted });
}

// P10
{
  const s = content("3", "3 它是在查事实吗？", "答案：只有 14.3%");
  gif(s, "anim_france", 0.4, 1.0, 6.7);
  table(s, [
    ["下一个词元", "概率"],
    ["Paris", "14.3%"],
    ["__（填空线）", "13.1%"],
    ["known", "9.3%"],
  ], 7.3, 1.0, 2.3, [1.4, 0.9], { fontSize: 11.5, rowH: 0.34 });
  callout(s, "为什么", "模型学的是**文字怎么接**。训练文本里既有陈述句，也有“法国的首都是____”这样的填空题。", 7.3, 2.6, 2.3, 2.58, { fontSize: 12.5 });
  credit(s);
}

// P11
{
  const s = content("3", "3 它是在查事实吗？", "前文越具体，答案越集中");
  table(s, [
    ["已经写到", "第一名", "接下来的几名"],
    ["… the capital of", "England　24.9%", "the 12.7%　Italy 11.8%　Spain 11.6%"],
    ["… the capital of England is", "London　94.1%", "其余都不到 2%"],
  ], 0.5, 1.15, 9.0, [3.1, 2.1, 3.8], { fontSize: 13, rowH: 0.48 });
  callout(s, "幻觉从哪里来", "概率高只说明“**这样接很像训练文本**”，不等于“这是真的”。模型没有一个专门核对事实的步骤，这是幻觉的根源之一。", 0.5, 2.9, 4.4, 2.1, { fontSize: 14 });
  callout(s, "怎么办：把资料放进前文", "先检索可靠的资料，拼进提示词，再让模型接着写，就是**检索增强生成（RAG）**：闭卷变开卷。", 5.1, 2.9, 4.4, 2.1, { fill: C.mint, fontSize: 14 });
}

// P12
{
  const s = content("4", "4 走进一层", "拉开第 20 层");
  gif(s, "anim_open20", 0.4, 1.0, 6.7);
  callout(s, "左半边：看上下文", "**注意力**：前面的词元，各看多重？", 7.3, 1.0, 2.3, 1.3, { fill: C.mint, fontSize: 12 });
  callout(s, "右半边：请专家", "**混合专家**：256 个里挑 8 个来处理。", 7.3, 2.45, 2.3, 1.3, { fontSize: 12 });
  callout(s, "40 层都这样", "每一层都做这两件事，结果交给下一层。", 7.3, 3.9, 2.3, 1.28, { fill: C.code, fontSize: 12 });
  credit(s);
}

// P13
{
  const s = content("4.1", "4 走进一层", "注意力：前面的词元，各看多重");
  image(s, "attention20", 0.4, 1.0, 4.6, 4.2, false);
  text(s, "处理 `fox` 时，**一行是一个注意力头**，共 16 个；**一列是一个词元**；每行加起来是 100%。", 5.0, 1.0, 4.6, 0.8, { fontSize: 13 });
  table(s, [
    ["第 1 个头看", "The", "quick", "brown", "fox"],
    ["权重", "41.2%", "33.3%", "22.0%", "3.5%"],
  ], 5.0, 1.95, 4.6, [1.2, 0.85, 0.85, 0.85, 0.85], { fontSize: 11.5, rowH: 0.36 });
  callout(s, "打个比方", "16 个人读同一句话，各画各的重点。", 5.0, 2.95, 4.6, 0.85, { fill: C.mint, fontSize: 13 });
  callout(s, "不要过度解读", "这只是 40 层中一层、16 个头中一个头的一步计算，单凭它说明不了模型为什么选 `jumps`。", 5.0, 3.95, 4.6, 1.2, { fontSize: 12.5 });
  credit(s);
}

// P14
{
  const s = content("4.1", "4 走进一层", "40 层里，为什么只有 10 层回头看原文？");
  table(s, [
    ["", "翻原文", "记笔记"],
    ["层数", "10 层（稀疏注意力）", "30 层（Gated DeltaNet）"],
    ["做法", "逐个比较前面的词元", "一本固定大小的笔记，每读一个词元更新一次"],
    ["读 n 个词元", "两两比较是 O(n²)，所以长文先挑一部分再细看", "O(n)"],
  ], 0.5, 1.15, 9.0, [1.5, 3.9, 3.6], { fontSize: 12.5, rowH: 0.5 });
  callout(s, "搭配使用", "每 3 层记笔记，接 1 层翻原文。", 0.5, 3.45, 4.4, 1.5, { fill: C.mint, fontSize: 15 });
  callout(s, "复杂度的威力", "n 等于 100 万时，n² 是**一万亿**，n 还是 100 万。能读百万词元的长文，靠的是算法。", 5.1, 3.45, 4.4, 1.5, { fontSize: 13 });
}

// P15
{
  const s = content("4.2", "4 走进一层", "请专家：256 选 8");
  image(s, "experts20", 0.4, 1.0, 4.6, 4.2, false);
  bullets(s, [
    "每层有 **256 个专家**，每个是一个小神经网络",
    "**路由器**给 256 个专家打分，取前 8 名",
    "8 份结果**按比例加起来**：125 号占 18.3%，排第一",
    "另有 1 个**共享专家**，每次都参加",
  ], 5.0, 1.0, 4.6, 2.2, { fontSize: 13.5, gap: 8 });
  callout(s, "打个比方：医院挂号", "256 位医生，每位病人只挂 8 个号，外加一位人人都要见的全科医生。\n医院要**容得下所有医生**，但看一位病人只有 8 份多一点的工作量。", 5.0, 3.35, 4.6, 1.8, { fill: C.mint, fontSize: 13 });
  credit(s);
}

// P16
{
  const s = content("4.2", "4 走进一层", "有“动物专家”吗？用集合检验");
  codeBlock(s, `experts = {     # 第 20 层选中的 8 个专家
  "fox":   {125, 193, 20, 198, 148, 71, 131, 159},
  "jumps": {10, 228, 53, 44, 189, 84, 103, 119},
  "over":  {125, 71, 20, 27, 148, 193, 131, 253},
  "lazy":  {125, 90, 148, 198, 20, 253, 71, 193},
  "dog":   {44, 208, 90, 65, 211, 131, 85, 73},
}
for w in experts:
    common = experts["fox"] & experts[w]
    print(w, len(common))`, 0.5, 1.05, 5.7, 2.5, { fontSize: 11, lang: "py" });
  consoleBlock(s, "fox 8\njumps 0\nover 6\nlazy 6\ndog 1", 6.4, 1.05, 3.1, 2.5, 15);
  callout(s, "fox 和 dog 都是动物，只有 1 个专家相同；和介词 over 却有 6 个", "“专家”只是个名字，分工是训练中自己形成的，不按人的学科或词性来分。", 0.5, 3.7, 9.0, 0.85, { fontSize: 12.5 });
  text(s, "一句话、一层的数据很少：够推翻“按动物分工”这种简单猜想，不够总结出真正的规律。", 0.5, 4.7, 9.0, 0.4, { fontSize: 12, color: C.muted });
}

// P17
{
  const s = content("4.3", "4 走进一层", "拆到底，是乘法和加法");
  image(s, "dot_product", 0.4, 1.0, 4.6, 4.2, false);
  text(s, "路由器给 0 号专家打分：2,048 个输入，各乘一个权重，再全部加起来。", 5.0, 1.0, 4.6, 0.6, { fontSize: 13 });
  codeBlock(s, `score = sum(x[i] * w[i]
            for i in range(2048))`, 5.0, 1.7, 4.6, 0.75, { fontSize: 13, lang: "py" });
  text(s, "结果约 **−5.40**，在 256 个专家里排第 146，没有选上。", 5.0, 2.6, 4.6, 0.4, { fontSize: 13 });
  callout(s, "笔试会算的那个式子", "这就是**感知机的加权求和**，只是输入从两三个变成了 2,048 个。", 5.0, 3.15, 4.6, 0.95, { fontSize: 13 });
  callout(s, "大模型拆到底", "海量的乘法和加法，再配上少量非线性运算。", 5.0, 4.25, 4.6, 0.9, { fill: C.mint, fontSize: 13 });
  credit(s);
}

// P18
{
  const s = content("5", "5 算一算", "参数地图：面积就是参数个数");
  image(s, "params", 0.4, 1.0, 6.7, 4.2, false);
  callout(s, "怎么看", ["40 个大块是 40 层", "每块 256 格，一格一个专家", "亮的是当前词元用到的：40 × 8 = **320** 个"], 7.3, 1.0, 2.3, 2.45, { fontSize: 12, gap: 6 });
  callout(s, "专家占主体的 92%", "10,240 个专家里，每步只用 3.125%。", 7.3, 3.6, 2.3, 1.58, { fill: C.mint, fontSize: 12.5 });
  credit(s);
}

// P19
{
  const s = content("5", "5 算一算", "自己算：35B、3B 和内存");
  codeBlock(s, `one  = 3 * 2048 * 512      # 一个专家：3 个矩阵
bank = 40 * 256 * one      # 所有专家
used = 40 * 8 * one        # 一个词元用到的专家
core = 35_016_578_176      # 主体总参数

print(one, bank, used)
for bits in (16, 8, 4):
    gb = core * bits / 8 / 1e9
    print(bits, round(gb, 1), "GB")`, 0.5, 1.05, 5.3, 2.1, { fontSize: 11.5, lang: "py" });
  consoleBlock(s, "3145728 32212254720 1006632960\n16 70.0 GB\n8 35.0 GB\n4 17.5 GB", 6.0, 1.05, 3.5, 2.1, 11.5);
  callout(s, "吃内存，但算得快", "350 亿参数都要装进内存，因为不知道下一个词元挂哪 8 个号；每步只计算约 30 亿，不到十分之一。", 0.5, 3.3, 4.4, 1.75, { fontSize: 13.5 });
  callout(s, "量化省的是内存", "一张 48 GB 的显卡放不下 70 GB，放得下 35 GB。\n**权重占用 = 参数个数 × 每个参数的字节数**", 5.1, 3.3, 4.4, 1.75, { fill: C.mint, fontSize: 13.5 });
}

// P20
{
  const s = content("5", "5 算一算", "为什么有的地方写 56B、57B？");
  table(s, [
    ["部分", "参数量", "作用"],
    ["主体", "约 35B", "通常说的模型大小"],
    ["n-gram 表", "约 20B", "第 2 层用来直接查最近两三个词元的搭配"],
    ["图像编码器", "约 0.4B", "看图时才用"],
    ["MTP 模块", "约 2B", "加速生成；这个网页用的转换版里没有"],
  ], 0.5, 1.15, 9.0, [2.0, 1.8, 5.2], { fontSize: 14, rowH: 0.48 });
  callout(s, "比较模型大小时", "先问清楚**算了哪些部分**。前三项合计约 56B，就是这个网页的数字；官方模型页标的 57B，还算进了 MTP 模块。", 0.5, 3.9, 9.0, 1.15, { fontSize: 14 });
}

// P21
{
  const s = content("6", "6 小结", "四个容易误解的地方");
  table(s, [
    ["误解", "其实"],
    ["网页里在运行 Qwen4", "是回放录好的数据"],
    ["模型先想好整句话，再打出来", "一个词元一个词元地生成，后面的依赖前面已经选定的"],
    ["专家是各学科的专家", "分工是训练中形成的，不按人的分类"],
    ["概率 99% 就是正确率 99%", "是“接这个词元”的概率，不是“这句话是真的”的概率"],
  ], 0.5, 1.2, 9.0, [3.6, 5.4], { fontSize: 14, rowH: 0.62 });
}

// P22
{
  const s = content("✎", "6 小结", "思考与练习");
  const qs = [
    "`A neural network is` 的例子里，找出第一名概率最高和最低的位置。为什么有的地方几乎没有选择，有的地方选择很多？",
    "换成第 4 层或第 40 层，重新抄一遍 `fox`、`over`、`dog` 的专家编号，交集还是 6 个和 1 个吗？",
    "一个 70B 参数的模型，8 位量化约占多少内存？一张 48 GB 的显卡放得下吗？",
    "假如每层改成 256 选 16，权重占用的内存变不变？每步用到的专家参数变成多少？",
  ];
  qs.forEach((q, i) => {
    const y = 1.15 + i * 0.88;
    card(s, 0.5, y, 9.0, 0.76, C.code);
    numCircle(s, i + 1, 0.66, y + 0.2, 0.36, C.dark);
    text(s, q, 1.2, y, 8.15, 0.76, { fontSize: 13.5, valign: "middle", margin: 0 });
  });
  text(s, "参考答案在同名讲义的末尾。", 0.5, 4.75, 9.0, 0.3, { fontSize: 11, color: C.muted });
}

// P23
summarySlide("回到开头的四个问题", [
  ["怎么写一句话", "给所有词元算概率，挑一个接上，**再来一遍**"],
  ["为什么只用 3B", "混合专家，每层 **256 选 8**"],
  ["要多少内存", "**参数个数 × 每个参数的字节数**；所有专家都要装下"],
  ["是查到的吗", "不是，它在**接文字**，所以重要的事要核实"],
]);

// ---- end slides ----
  await D.save(OUT);
})().catch((e) => { console.error(e); process.exit(1); });
