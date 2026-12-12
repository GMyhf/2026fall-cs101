# 第14周 AI 素养、12 月月考讲评与综合复习

*Updated 2026-12-12 GMT+8*
 *Compiled by Hongfei Yan (2026 Fall)*
https://github.com/GMyhf/2026fall-cs101

> **课程安排对应**：第 14 周
> **主题与学习重点**：AI 素养、12 月月考讲评与综合复习。

**知识点**：大语言模型的工作原理（分词 / 词向量 / 注意力 / 下一词预测）、幻觉的成因与识别、提示词的有效结构、AI 辅助编程的边界与学术诚信、12 月两场考试讲评（12-03 月考 6 题、12-10 模考 6 题，Python / C++ 双解，含易错点）、让 AI 做同一套题的结果、综合复习清单。

---

# 1 AI 素养

## 1.1 大语言模型在做什么

一句话：**给定前面的文字，预测下一个词（token）**。

下面是一个 0.8B 的小模型（Qwen3.5-0.8B，普通笔记本的 CPU 就能跑）给出的真实概率，词表共 248,320 个候选，只列前三名：

| 给定的前文 | 第 1 名 | 第 2 名 | 第 3 名 |
| ---- | ---- | ---- | ---- |
| 床前明月光，疑是地上 | 霜 97.8% | 月 0.4% | 月光 0.2% |
| 今天天气真 | 不错 26.4% | 棒 8.1% | 热 7.7% |
| 中国的首都是 | 哪个 18.6% | 北京 18.6% | 哪里 6.9% |

模型按概率抽取一个，拼回输入，再预测下一个。

- 背过的诗，答案几乎唯一；"今天天气真"后面有很多合理的接法，所以**同一个问题问两遍，回答可以不同**。
- "中国的首都是"后面，"哪个"和"北京"一样高：训练文本里既有陈述句，也有"中国的首都是哪个城市？"这样的考题。**模型学的是文字怎么接，不是在查事实。**

> 代码和完整输出见 `202612_DSA_AI_literacy.md` 第 6.1 节，可以自己换几句话试试。

反复执行这一步，就生成了一整段话。**没有"理解"，只有"在海量文本上学到的统计规律"。**

## 1.2 四个关键部件

### （1）分词 Tokenization

文字先被切成 **token**（子词单元）：

```python
def naive_tokenize(text):
    """一个极简的演示：按空白和标点切。真实的 BPE 分词要复杂得多。"""
    import re
    return [t for t in re.split(r'(\W)', text) if t.strip()]


print(naive_tokenize("Hello, 计算概论!"))
# ['Hello', ',', '计算概论', '!']
```

经验值：英文 1 个 token ≈ 0.75 个单词，中文 1 个汉字 ≈ 1–2 个 token。
**"上下文窗口 128K"说的是 token 数，不是字数。**

### （2）词向量 Embedding

每个 token 被映射成一个高维向量，**语义相近的向量方向相近**：

```python
import math


def cosine(u, v):
    """余弦相似度：两个向量夹角的余弦，范围 [-1, 1]。"""
    dot = sum(a * b for a, b in zip(u, v))
    nu = math.sqrt(sum(a * a for a in u))
    nv = math.sqrt(sum(b * b for b in v))
    return dot / (nu * nv)


# 玩具例子：三维"语义空间"（前两维 ≈ "王室/人"，第三维 ≈ "食物"）
king = [0.9, 0.8, 0.1]
queen = [0.85, 0.75, 0.2]
apple = [0.1, 0.15, 0.95]

print(f"king-queen  {cosine(king, queen):.3f}")   # 0.996  语义相近 -> 方向几乎重合
print(f"king-apple  {cosine(king, apple):.3f}")   # 0.261  语义无关 -> 接近正交
```

> 真实模型的向量是几千维、由训练学出来的。这里只是让你看到"**语义 = 向量的几何关系**"这件事。

### （3）注意力 Attention

生成每个新 token 时，模型要决定"**前文里哪些词更重要**"。
注意力就是给前文的每个位置算一个权重，再做加权求和。

```python
import math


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
print([f"{x:.3f}" for x in w], f"{o[0]:.3f}")
# ['0.474', '0.174', '0.351'] 18.771  —— 与 query 越像的 key，权重越大
```

**"Attention is All You Need"（2017）**提出的 Transformer 架构，正是今天所有大模型的基础。
第 15 周会把神经网络的其余部分补齐。

### （4）训练与对齐

```
   预训练 Pre-training       在海量文本上学"下一个词"      -> 会说话
        ↓
   监督微调 SFT              在人写的问答对上学            -> 会答题
        ↓
   人类反馈强化学习 RLHF     按人的偏好排序打分            -> 答得有用、无害
```

## 1.3 幻觉：为什么它会编

**训练目标是"合理"，不是"正确"。**模型没有事实数据库，
它输出的是"在训练数据的统计规律下，这里最可能出现什么"。

**最容易出错的四类**：

| 类别 | 例子 | 为什么 |
| ---- | ---- | ---- |
| **精确标识符** | OJ 题号、论文编号、API 版本号 | 格式规律强、具体值随机，模型只能"编一个像的" |
| **时效信息** | 最新版本、今年的规定 | 训练数据有截止时间 |
| **小众细节** | 冷门函数的参数顺序 | 训练数据里样本太少 |
| **算术与计数** | 大数乘法、字符计数 | 逐 token 生成，不做真正的计算 |

> **本课的实测经验**：让 AI 报 OpenJudge 题号，**错误率很高**。
> 讲义里的每一个题号都必须**自己打开链接确认**。

**自检方法**：

1. **换个问法再问一遍**——答案不稳定的地方，多半是编的；
2. **要求给出处**——给不出可核验的出处就当作没有；
3. **凡是数字、编号、链接，一律自己验证**。

**把资料交给它，比让它"回忆"可靠**。问 Qwen4"闫老师 2026 年秋季《计算概论 B》期末机考有几道题"，
它只能说不知道，换个模型就可能编一个；把"期末机考共 6 题，时长 112 分钟"贴进提示词再问时长，
它答"112 分钟"。前者是**闭卷**，后者是**开卷**，第 15 周的 RAG 做的就是自动开卷。

## 1.4 提示词：有效的结构

```
【角色】你是一位帮助大一学生的编程助教。
【背景】我在做 OpenJudge 上的一道题，n ≤ 10^5，时限 1 秒。
【我的尝试】（贴上代码）
【现象】样例过了，提交后 TLE。
【问题】我的复杂度是多少？瓶颈在哪一行？请只指出问题，不要直接给完整代码。
```

五个要素：**角色、背景（含约束）、已有尝试、观察到的现象、明确的问题**。

**最后一句是关键**：`不要直接给完整代码`。
让 AI **指路而不是代跑**，你才在学习。

## 1.5 AI 辅助编程：能与不能

**能（推荐）**：

1. **解释报错**：把 traceback 贴给它，让它翻译成人话；
2. **审查代码**：问"这段代码在什么输入下会出错"——这是 AI 最有价值的用法；
3. **补测试数据**：让它构造边界情况，然后你自己验证；
4. **解释算法**：让它用比喻和小例子讲一个你不懂的概念；
5. **写样板代码**：读入模板、格式化输出这类没有思维含量的部分。

**不能（红线）**：

1. ❌ 让它写作业代码然后原样提交；
2. ❌ 相信它给的题号、链接、成绩规则、考试安排；
3. ❌ **考试中使用任何 AI 工具**——包括本地模型和 IDE 的智能补全插件。

## 1.6 学术诚信

> ⚠️ **期末上机考试禁止任何 AI 工具。**
> ⚠️ **无法解释自己提交的代码，按学术不端处理，成绩记 0。**

这不是一条可以商量的文案，而是**考核制度**。它也直接决定了你平时该怎么学：

**自检**：每完成一道题，关掉所有窗口，从空文件重写一遍。
写不出来，说明这道题**你没有做**，只是围观了 AI 做题。

---

# 2 12 月两场考试讲评

12 月有两场练兵，规格都和期末上机考试一样：**6 题 / 112 分钟**。

| 场次 | 出题思路 | 难度标记 |
| ---- | ---- | ---- |
| **12-03 月考** | 主考 DP（T4–T6），前三题复习排序、贪心、枚举 | E E M M M T |
| **12-10 模考** | 六道流传多年的经典题，每题对应一个模板 | M M M M M T |

> 每题给出 **Python 与 C++** 两份参考代码，都通过了样例，并与暴力程序随机对拍。完整题面以 OpenJudge 页面为准。
> 各题的"易错点"是从题目和代码分析出来的，不是本次考试的得分统计。**请对照自己的提交记录，看看你属于哪一条。**

## 2.1 12-03 月考

| 题号 | 题名 | 主要考点 | 题面 |
| --- | --- | --- | --- |
| E28699 | 买水果 | 计数 · 排序 · 贪心 | [28699](http://cs101.openjudge.cn/practice/28699/) |
| E30085 | 纪念品分组 | 排序 · 双指针贪心 | [30085](http://cs101.openjudge.cn/practice/30085/) |
| M30442 | 上课赶时间 | 枚举 · 一遍扫描 | [30442](http://cs101.openjudge.cn/practice/30442/) |
| M28970 | 预测赢家 | 区间 DP · 博弈 | [28970](http://cs101.openjudge.cn/practice/28970/) |
| M30220 | 星际贸易航线 | 网格 DP · 加一维状态 | [30220](http://cs101.openjudge.cn/practice/30220/) |
| T27307 | 大佬相助 | 0-1 背包建模 | [27307](http://cs101.openjudge.cn/practice/27307/) |

**难度梯度**：

| 题 | 难度 | 考点 |
| --- | --- | --- |
| T1 | ★☆☆☆☆ | 计数 · 排序 · 贪心 |
| T2 | ★★☆☆☆ | 排序 · 双指针贪心 |
| T3 | ★★☆☆☆ | 枚举 · 一遍扫描 |
| T4 | ★★★☆☆ | 区间 DP · 博弈 |
| T5 | ★★★☆☆ | 网格 DP · 加一维状态 |
| T6 | ★★★★☆ | 0-1 背包建模 |

后三题是同一种能力的三级台阶：**会定义状态**（T4）→ **状态不够就加一维**（T5）→ **把题面翻译成学过的模型**（T6）。

---

## T1. E28699 买水果

**题意复述**：n 个价格标签、一张 m 行的购物清单（同一种水果可以出现多次，种类数不超过 n）。标签可以任意贴到水果上，求清单总价的最小值和最大值（n, m ≤ 100）。

**样例 1**

```text
输入
5 3
4 2 1 10 5
apple
orange
mango
输出
7 19
```

**样例 2**

```text
输入
6 5
3 5 1 6 8 1
peach
grapefruit
banana
orange
orange
输出
11 30
```

**思路**：先数出每种水果买几个，按个数**从多到少**排。要总价最小，买得最多的配最便宜的标签；要总价最大，买得最多的配最贵的标签。这就是排序不等式，和第 6 周的交换论证是同一个道理。

Python：

```python
import sys
from collections import Counter
data = sys.stdin.read().split()
n, m = int(data[0]), int(data[1])
prices = sorted(map(int, data[2:2 + n]))
freq = sorted(Counter(data[2 + n:2 + n + m]).values(), reverse=True)
lo = sum(f * p for f, p in zip(freq, prices))                 # 买得多的配便宜的
hi = sum(f * p for f, p in zip(freq, reversed(prices)))       # 买得多的配贵的
print(lo, hi)
```

C++：

```cpp
#include <bits/stdc++.h>
using namespace std;
int main() {
    int n, m;
    cin >> n >> m;
    vector<int> p(n);
    for (auto &x : p) cin >> x;
    map<string, int> cnt;
    for (int i = 0; i < m; i++) { string s; cin >> s; cnt[s]++; }
    vector<int> f;
    for (auto &kv : cnt) f.push_back(kv.second);
    sort(p.begin(), p.end());
    sort(f.rbegin(), f.rend());
    long long lo = 0, hi = 0;
    for (int i = 0; i < (int)f.size(); i++) {
        lo += 1LL * f[i] * p[i];
        hi += 1LL * f[i] * p[n - 1 - i];
    }
    cout << lo << " " << hi << endl;
}
```

**易错点**：

- 同名水果没有合并计数：样例 2 里 `orange` 出现两次，要按 2 个算；
- 标签比水果种类多时，求最大值要取**最贵的 k 个**（k 为种类数），不是把前 k 便宜的倒过来。

题目：[E28699 买水果](http://cs101.openjudge.cn/practice/28699/)。

## T2. E30085 纪念品分组

**题意复述**：n 件纪念品（n ≤ 3×10⁴），每组最多 2 件且价格之和不超过 w，求最少分几组。

**样例**

```text
输入
100
9
90
20
20
30
50
60
70
80
90
输出
6
```

**思路**：排序后左右各放一个指针。最贵的那件无论如何要占一组，能带上最便宜的就带上，带不上就单独成组。为什么对：如果最贵的能和别的某件配对，那换成和最便宜的配对也一定可行，而且把更贵的那件留给别人，不会更差。

Python：

```python
import sys
data = list(map(int, sys.stdin.read().split()))
w, n = data[0], data[1]
p = sorted(data[2:2 + n])
i, j, groups = 0, n - 1, 0
while i <= j:
    if i < j and p[i] + p[j] <= w:   # 最便宜的能和最贵的配一组
        i += 1
    j -= 1                           # 最贵的总要单独或配对成一组
    groups += 1
print(groups)
```

C++：

```cpp
#include <bits/stdc++.h>
using namespace std;
int main() {
    int w, n;
    cin >> w >> n;
    vector<int> p(n);
    for (auto &x : p) cin >> x;
    sort(p.begin(), p.end());
    int i = 0, j = n - 1, groups = 0;
    while (i <= j) {
        if (i < j && p[i] + p[j] <= w) i++;
        j--;
        groups++;
    }
    cout << groups << endl;
}
```

**易错点**：

- 剩最后一件时 `i == j`，不能自己和自己配对，所以条件里有 `i < j`；
- 想用 `list.pop(0)` 取最便宜的：能过，但每次 O(n)，数据再大就超时。

题目：[E30085 纪念品分组](http://cs101.openjudge.cn/practice/30085/)。

## T3. M30442 上课赶时间

**题意复述**：一串楼层 a₁…aₙ，总时间是相邻两层之差的绝对值之和。最多可以跳过其中一层，求最短时间。多组数据，n 的总和不超过 2×10⁵。

**样例**

```text
输入
3
5
4 15 1 7 9
3
2 4 8
6
11 13 17 19 23 29
输出
11
2
12
```

**思路**：先算总和，再枚举删哪一个**能省多少**。删中间的 a[k]，两段 `|a[k]-a[k-1]| + |a[k+1]-a[k]|` 换成一段 `|a[k+1]-a[k-1]|`；删两端，直接省掉一段。取最大的节省量，每个 k 只算 O(1)，总共 O(n)。

Python：

```python
import sys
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
print('\n'.join(map(str, out)))
```

C++：

```cpp
#include <bits/stdc++.h>
using namespace std;
int main() {
    ios::sync_with_stdio(false); cin.tie(nullptr);
    int t;
    cin >> t;
    while (t--) {
        int n;
        cin >> n;
        vector<int> a(n);
        for (auto &x : a) cin >> x;
        long long total = 0;
        for (int i = 1; i < n; i++) total += abs(a[i] - a[i - 1]);
        int save = max(abs(a[1] - a[0]), abs(a[n - 1] - a[n - 2]));
        for (int k = 1; k + 1 < n; k++)
            save = max(save, abs(a[k] - a[k - 1]) + abs(a[k + 1] - a[k]) - abs(a[k + 1] - a[k - 1]));
        cout << total - save << "\n";
    }
}
```

**易错点**：

- "删一个，再从头算一遍"是 O(n²)，n = 2×10⁵ 时约 4×10¹⁰ 次，必然超时；
- 漏掉删两端的情况：样例第 2 组 `2 4 8` 就是删最后一个最优。

题目：[M30442 上课赶时间](http://cs101.openjudge.cn/practice/30442/)。

## T4. M28970 预测赢家

**题意复述**：两人轮流从数组**两端**取一个数，都按最优策略玩。玩家 1 先手，得分不低于对手（平局也算赢）就输出 `true`，否则输出 `false`（m ≤ 20）。

**样例**

```text
输入
7
3 1 5 2
4 1 5 233 7
5 242 353 531 22 231
8 231 343 63 543 54 332 541 674
3 423 552 653
11 231 343 63 543 54 332 541 674 423 552 653
6 1 1 1 1 1 1
输出
false
true
false
true
true
false
true
```

**思路**：设 `dp[i][j]` 为只剩 a[i..j] 时，**轮到取数的那个人最多能领先对手多少分**。取左端得 a[i]，然后轮到对手，对手在剩下的区间里能领先 `dp[i+1][j]`，所以净领先 `a[i] - dp[i+1][j]`；取右端同理。两者取大：

`dp[i][j] = max(a[i] - dp[i+1][j], a[j] - dp[i][j-1])`，答案看 `dp[0][m-1] >= 0`。

状态里存的是**分差**，所以不用区分现在轮到谁，这是这题最巧的地方。大区间依赖小区间，`i` 要从大到小填。

Python：

```python
import sys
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
    print('true' if dp[0][m - 1] >= 0 else 'false')
```

C++：

```cpp
#include <bits/stdc++.h>
using namespace std;
int main() {
    int T;
    cin >> T;
    while (T--) {
        int m;
        cin >> m;
        vector<long long> a(m);
        for (auto &x : a) cin >> x;
        vector<vector<long long>> dp(m, vector<long long>(m, 0));
        for (int i = m - 1; i >= 0; i--) {
            dp[i][i] = a[i];
            for (int j = i + 1; j < m; j++)
                dp[i][j] = max(a[i] - dp[i + 1][j], a[j] - dp[i][j - 1]);
        }
        cout << (dp[0][m - 1] >= 0 ? "true" : "false") << "\n";
    }
}
```

**易错点**：

- 把状态定义成"我的得分"，转移时说不清对手会怎么取；
- 贪心"每次拿较大的一端"是错的：样例第 2 组 `1 5 233 7`，先手要先拿 1，才能拿到 233；
- 最后的判断写错，见 2.3 节：有个大模型就错在这一行。

题目：[M28970 预测赢家](http://cs101.openjudge.cn/practice/28970/)。

## T5. M30220 星际贸易航线

**题意复述**：N×M 网格（N, M ≤ 500），从左上角走到右下角，只能向右或向下。可以在路径上的**一个**负数格开护盾，把 x 变成 −x。求最大路径和。

**样例 1**

```text
输入
2 3
1 -5 3
-2 4 -1
输出
9
```

**样例 2**

```text
输入
5 5
34 -64 -66 35 -84
42 67 -61 -76 -11
-91 -99 -89 -50 -15
-87 -84 -75 -95 52
-33 -7 -79 -36 -96
输出
128
```

**思路**：普通的网格路径 DP 说不清"护盾用过没有"，那就**给状态加一维**：`f0` 是走到这格、护盾还没用的最大和，`f1` 是已经用过的最大和。`f1` 有两个来源：以前就用过，从上或左的 `f1` 加上 v；现在这个负数格才用，从上或左的 `f0` 减去 v。答案是 `max(f0, f1)`。这里按行滚动，只存一行。

Python：

```python
import sys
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
print(max(f0[-1], f1[-1]))
```

C++：

```cpp
#include <bits/stdc++.h>
using namespace std;
int main() {
    int n, m;
    scanf("%d %d", &n, &m);
    const int NEG = INT_MIN / 2;
    vector<int> f0(m, NEG), f1(m, NEG);
    for (int i = 0; i < n; i++)
        for (int j = 0; j < m; j++) {
            int v;
            scanf("%d", &v);
            int b0, b1;
            if (i == 0 && j == 0) { b0 = 0; b1 = NEG; }
            else {
                b0 = max(f0[j], j ? f0[j - 1] : NEG);
                b1 = max(f1[j], j ? f1[j - 1] : NEG);
            }
            f0[j] = b0 + v;
            f1[j] = b1 + v;
            if (v < 0) f1[j] = max(f1[j], b0 - v);
        }
    printf("%d\n", max(f0[m - 1], f1[m - 1]));
}
```

**易错点**：

- "先找出和最大的路径，再把上面最小的负数翻过来"是错的。样例 1 中原图的最大路径是 1→−2→4→−1，和为 2，翻 −2 得 6；正确答案是 9，走 1→−5→4→−1 并翻 −5；
- 起点本身也可能是负数，也可以在起点开护盾；
- 还没用过护盾时 `f1` 应是负无穷，不能初始化成 0。

题目：[M30220 星际贸易航线](http://cs101.openjudge.cn/practice/30220/)。

## T6. T27307 大佬相助

**题意复述**：n 只怪物（n ≤ 200）。小 A 打第 i 只要花 hp[i] 生命值和 time[i] 时间；小 B 每单位时间打一只，不花生命值，但**只能在小 A 打怪的同时打**。求消灭全部怪物时小 A 最少消耗多少生命值。

**样例 1**

```text
输入
4
1 2 3 2
1 2 3 2
输出
3
```

**样例 2**

```text
输入
4
2 3 4 2
1 1 1 1
输出
4
```

**思路**：难点在翻译题意。小 A 打怪物 i 的 time[i] 时间里，小 B 能打掉 time[i] 只，加上小 A 自己这只，**一次解决 time[i]+1 只**。于是题目变成：选若干只给小 A，使 Σ(time[i]+1) ≥ n，并让 Σhp[i] 最小。这就是"至少装满 n"的 0-1 背包：`dp[j]` 为已解决 j 只的最小消耗，超过 n 的部分都记在 n 上。O(n²)。

Python：

```python
import sys
data = list(map(int, sys.stdin.read().split()))
n = data[0]; hp = data[1:1 + n]; tm = data[1 + n:1 + 2 * n]
INF = float('inf')
# 小A打怪物 i：花 time[i]，小B同时能打 time[i] 只 → 共"解决" time[i]+1 只
# dp[j]：已解决 j 只（超过 n 记作 n）的最小生命值 —— 0-1 背包，容量封顶 n
dp = [0] + [INF] * n
for h, t in zip(hp, tm):
    for j in range(n, -1, -1):          # 倒序：每只怪物只用一次
        if dp[j] < INF:
            k = min(n, j + t + 1)
            if dp[j] + h < dp[k]:
                dp[k] = dp[j] + h
print(dp[n])
```

C++：

```cpp
#include <bits/stdc++.h>
using namespace std;
int main() {
    int n;
    cin >> n;
    vector<long long> hp(n);
    vector<int> tm(n);
    for (auto &x : hp) cin >> x;
    for (auto &x : tm) cin >> x;
    const long long INF = LLONG_MAX / 4;
    vector<long long> dp(n + 1, INF);
    dp[0] = 0;
    for (int i = 0; i < n; i++)
        for (int j = n; j >= 0; j--)
            if (dp[j] < INF) {
                int k = min(n, j + tm[i] + 1);
                dp[k] = min(dp[k], dp[j] + hp[i]);
            }
    cout << dp[n] << endl;
}
```

**易错点**：

- 看不出背包，去模拟两个人的时间线，越写越乱；
- 容量不封顶，数组要开到 Σtime，最大 10⁵；
- 容量写成正序，同一只怪物会被小 A 打好几次。反例：n = 4，hp 为 1 5 5 5，time 全是 1，正确答案 6，正序会算出 2。

题目：[T27307 大佬相助](http://cs101.openjudge.cn/practice/27307/)。

---

## 2.2 12-10 模考

| 题号 | 题名 | 主要考点 | 题面 |
| --- | --- | --- | --- |
| M01088 | 滑雪 | 记忆化搜索 / 按高度 DP | [01088](http://cs101.openjudge.cn/practice/01088/) |
| M05444 | 堆栈基本操作 | 栈 · 模拟 | [05444](http://cs101.openjudge.cn/practice/05444/) |
| M05472 | 求逆序对数 | 归并排序 | [05472](http://cs101.openjudge.cn/practice/05472/) |
| M18250 | 冰阔落 I | 并查集 | [18250](http://cs101.openjudge.cn/practice/18250/) |
| M21509 | 序列的中位数 | 对顶堆 | [21509](http://cs101.openjudge.cn/practice/21509/) |
| T21515 | 电话线路 | 二分答案 + 0-1 BFS | [21515](http://cs101.openjudge.cn/practice/21515/) |

这六题不难在"想不到"，难在**模板能不能默写出来、细节守不守得住**。

| 题 | 用到的模板 | 题目额外加的一个要求 |
| ---- | ---- | ---- |
| M01088 滑雪 | 记忆化搜索（W8） | 高度严格下降 |
| M05444 堆栈基本操作 | 合法出栈序列（W7） | 输出操作过程，无解时不能留下半截输出 |
| M05472 求逆序对数 | 归并排序（W6） | 合并时顺便计数 |
| M18250 冰阔落 I | 并查集（W9） | 合并有方向，要输出根的编号 |
| M21509 序列的中位数 | 堆 | 两个堆保持个数平衡 |
| T21515 电话线路 | 二分答案 + BFS（W12） | 边权只有 0 和 1 |

### 模考 1｜M01088 滑雪

**题意复述**：R×C 的高度图（R, C ≤ 100），每步只能滑到上下左右中**更低**的格子，求最长滑道经过多少格。

**样例**

```text
输入
5 5
1 2 3 4 5
16 17 18 19 6
15 24 25 20 7
14 23 22 21 8
13 12 11 10 9
输出
25
```

**思路**：从一格出发的最长滑道 = 1 + 更低邻居中最长的那个。两种写法：Python 版**按高度从低到高**处理，轮到某格时更低的邻居都已算好；C++ 版用**递归 + 记忆化**，第 8 周讲过。高度严格下降，所以不会绕圈，也就不需要 `visited`。

Python：

```python
import sys
data = list(map(int, sys.stdin.read().split()))
r, c = data[0], data[1]
h = [data[2 + i * c:2 + (i + 1) * c] for i in range(r)]
best = [[1] * c for _ in range(r)]        # best[i][j]：从 (i,j) 出发的最长滑道
cells = sorted((h[i][j], i, j) for i in range(r) for j in range(c))
for v, i, j in cells:                     # 从低到高：要用到的邻居都已算好
    for x, y in ((i - 1, j), (i + 1, j), (i, j - 1), (i, j + 1)):
        if 0 <= x < r and 0 <= y < c and h[x][y] < v:
            best[i][j] = max(best[i][j], best[x][y] + 1)
print(max(map(max, best)))
```

C++：

```cpp
#include <bits/stdc++.h>
using namespace std;
int r, c, h[105][105], memo[105][105];
int dx[] = {-1, 1, 0, 0}, dy[] = {0, 0, -1, 1};
int dfs(int i, int j) {  // 从 (i,j) 出发的最长滑道，记忆化
    if (memo[i][j]) return memo[i][j];
    int best = 1;
    for (int d = 0; d < 4; d++) {
        int x = i + dx[d], y = j + dy[d];
        if (x >= 0 && x < r && y >= 0 && y < c && h[x][y] < h[i][j])
            best = max(best, dfs(x, y) + 1);
    }
    return memo[i][j] = best;
}
int main() {
    cin >> r >> c;
    for (int i = 0; i < r; i++)
        for (int j = 0; j < c; j++) cin >> h[i][j];
    int ans = 0;
    for (int i = 0; i < r; i++)
        for (int j = 0; j < c; j++) ans = max(ans, dfs(i, j));
    cout << ans << endl;
}
```

**易错点**：

- 只写递归不记忆化，同一格被反复计算，会超时；
- Python 递归版在 100×100 的蛇形图上要递归一万层，必须先调大递归上限，按高度排序就没有这个问题；
- 高度相等不能滑，比较要用严格小于。

题目：[M01088 滑雪](http://cs101.openjudge.cn/practice/01088/)。

### 模考 2｜M05444 堆栈基本操作

**题意复述**：1..n 依次进栈，每进一个都可以选择弹栈。给出一个出栈序列，可行就输出全部操作，否则输出 `NO`。

**样例**

```text
输入
7
4 5 3 6 2 7 1
输出
PUSH 1
PUSH 2
PUSH 3
PUSH 4
POP 4
PUSH 5
POP 5
POP 3
PUSH 6
POP 6
POP 2
PUSH 7
POP 7
POP 1
```

**思路**：第 7 周的"合法出栈序列"。对目标序列里的每个 x：栈顶不是 x 就继续进栈，直到栈顶是 x 为止，然后弹出；都进完了栈顶还不是 x，就无解。每个数至多进出各一次，O(n)。

Python：

```python
import sys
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
print('\n'.join(ops))
```

C++：

```cpp
#include <bits/stdc++.h>
using namespace std;
int main() {
    int n, nxt = 1;
    cin >> n;
    stack<int> st;
    ostringstream ops;  // 先攒着，确认可行才输出
    for (int k = 0; k < n; k++) {
        int x;
        cin >> x;
        while (nxt <= n && (st.empty() || st.top() != x)) {
            st.push(nxt);
            ops << "PUSH " << nxt++ << "\n";
        }
        if (st.empty() || st.top() != x) {
            cout << "NO" << endl;
            return 0;
        }
        st.pop();
        ops << "POP " << x << "\n";
    }
    cout << ops.str();
}
```

**易错点**：

- 边模拟边输出，发现无解时前面的 `PUSH` 已经印出去了。操作要**先攒着**，最后一起输出；
- 提示里说序列中可能有不在 1..n 的数：循环条件必须带上 `nxt <= n`，否则会一直进下去。

题目：[M05444 堆栈基本操作](http://cs101.openjudge.cn/practice/05444/)。

### 模考 3｜M05472 求逆序对数

**题意复述**：多组数据，每组一个长为 N 的序列（N ≤ 20000），求有多少对 i < j 满足 Aᵢ > Aⱼ。N 为 0 时结束。

**样例**

```text
输入
5
1 2 3 4 5
5
5 4 3 2 1
1
1
0
输出
0
10
0
```

**思路**：第 6 周的归并排序。合并时左右两半都已有序，取右半的 v 时，左半里**还没取走的都比 v 大**，它们和 v 各构成一个逆序对，一次加上 `len(left) - i`。O(N log N)。

Python：

```python
import sys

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
    pos += 1 + n
```

C++：

```cpp
#include <bits/stdc++.h>
using namespace std;
vector<int> a, t;
long long sortCount(int l, int r) {  // 把 a[l..r) 排好序，返回逆序对数
    if (r - l <= 1) return 0;
    int m = (l + r) / 2, i = l, j = m, k = l;
    long long cnt = sortCount(l, m) + sortCount(m, r);
    while (i < m || j < r) {
        if (j == r || (i < m && a[i] <= a[j])) t[k++] = a[i++];
        else {
            cnt += m - i;  // 左半剩下的都比 a[j] 大
            t[k++] = a[j++];
        }
    }
    copy(t.begin() + l, t.begin() + r, a.begin() + l);
    return cnt;
}
int main() {
    int n;
    while (scanf("%d", &n) == 1 && n) {
        a.resize(n);
        t.resize(n);
        for (auto &x : a) scanf("%d", &x);
        printf("%lld\n", sortCount(0, n));
    }
}
```

**易错点**：

- 两重循环枚举，每组约 2×10⁸ 对，Python 必然超时；
- 相等不算逆序，合并时左边用 `<=` 先取；写成 `<`，序列 `2 2` 会多算 1 对；
- C++ 的答案最大约 2×10⁸，这题 `int` 够用，但 N 到 10⁵ 就会溢出，习惯用 `long long`。

题目：[M05472 求逆序对数](http://cs101.openjudge.cn/practice/05472/)。

### 模考 4｜M18250 冰阔落 I

**题意复述**：n 杯饮料，m 次操作（n, m ≤ 50000）。每次给 x、y：已在同一杯输出 `Yes`；否则把 y 所在的那杯全部倒进 x 所在的那杯，输出 `No`。最后输出还有饮料的杯子数量和编号。多组数据。

**样例**

```text
输入
3 2
1 2
2 1
4 2
1 2
4 3
输出
No
Yes
2
1 3
No
No
2
1 4
```

**思路**：标准并查集，多了一个要求：最后要输出**杯子的编号**，所以合并有方向，`p[find(y)] = find(x)`，集合的根就是真正装着饮料的杯子。最后数 `p[i] == i` 的 i。

Python：

```python
import sys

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
print('\n'.join(out))
```

C++：

```cpp
#include <bits/stdc++.h>
using namespace std;
int p[50005];
int find(int x) {
    while (p[x] != x) x = p[x] = p[p[x]];
    return x;
}
int main() {
    int n, m;
    while (scanf("%d %d", &n, &m) == 2) {
        for (int i = 1; i <= n; i++) p[i] = i;
        while (m--) {
            int x, y;
            scanf("%d %d", &x, &y);
            x = find(x), y = find(y);
            puts(x == y ? "Yes" : "No");
            p[y] = x;  // y 那杯倒进 x 那杯
        }
        vector<int> cups;
        for (int i = 1; i <= n; i++)
            if (p[i] == i) cups.push_back(i);
        printf("%d\n", (int)cups.size());
        for (int c : cups) printf("%d ", c);
        puts("");
    }
}
```

**易错点**：

- 合并方向写反，或者顺手写成"按大小合并"：`Yes` / `No` 都对，最后的编号错；
- 没有给出数据组数，要读到文件末尾；
- 数"还有几杯"要看 `p[i] == i`。

题目：[M18250 冰阔落 I](http://cs101.openjudge.cn/practice/18250/)。

### 模考 5｜M21509 序列的中位数

**题意复述**：长为 N 的序列（N ≤ 10⁵），依次输出前 1、3、5、… 个数的中位数。

**样例**

```text
输入
7
1 3 5 7 9 11 6
输出
1
3
5
6
```

**思路**：用两个堆把数分成两半：`low` 放较小的一半（大根堆），`high` 放较大的一半（小根堆），始终保持 **`low` 的个数等于 `high`，或者比它多 1**。个数为奇数时，中位数就是 `low` 的堆顶。每来一个数只动几次堆，总共 O(N log N)。Python 的 `heapq` 只有小根堆，存相反数就能当大根堆用。

Python：

```python
import sys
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
print('\n'.join(map(str, out)))
```

C++：

```cpp
#include <bits/stdc++.h>
using namespace std;
int main() {
    int n;
    scanf("%d", &n);
    priority_queue<int> low;                             // 较小的一半，大根堆
    priority_queue<int, vector<int>, greater<int>> high;  // 较大的一半，小根堆
    for (int i = 0; i < n; i++) {
        int x;
        scanf("%d", &x);
        if (low.empty() || x <= low.top()) low.push(x);
        else high.push(x);
        if (low.size() > high.size() + 1) high.push(low.top()), low.pop();
        else if (high.size() > low.size()) low.push(high.top()), high.pop();
        if (i % 2 == 0) printf("%d\n", low.top());
    }
}
```

**易错点**：

- 每次都重新 `sort`，约 5 万次排序，太慢；
- 两个堆的个数约定没守住。允许 `high` 比 `low` 多 1 时，中位数就不在 `low` 的堆顶了，见 2.3 节。

题目：[M21509 序列的中位数](http://cs101.openjudge.cn/practice/21509/)。

### 模考 6｜T21515 电话线路

**题意复述**：N 个点、P 条带权无向边（N ≤ 1000，P ≤ 2000）。选一条 1 到 N 的路径，其中至多 K 条边免费，费用是**剩下的边里最贵的一条**。求最小费用，不连通输出 −1。

**样例**

```text
输入
5 7 1
1 2 5
3 1 4
2 4 8
3 2 3
5 2 9
3 4 7
4 5 6
输出
4
```

**思路**："最大的最小"，第 12 周的二分答案。假设只肯付 x 元：贵于 x 的边必须用免费名额。把贵于 x 的边权看成 1，其余看成 0，问 1 到 N 的最短路是不是 ≤ K。边权只有 0 和 1，用双端队列：走 0 边放队头，走 1 边放队尾。x 越大越容易满足，所以可以二分。

Python：

```python
import sys
from collections import deque
INF = float('inf')
data = list(map(int, sys.stdin.buffer.read().split()))
n, p, k = data[:3]
g = [[] for _ in range(n + 1)]
for i in range(3, 3 + 3 * p, 3):
    a, b, w = data[i:i + 3]
    g[a].append((b, w))
    g[b].append((a, w))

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
    print(lo)
```

C++：

```cpp
#include <bits/stdc++.h>
using namespace std;
int n, p, k;
vector<pair<int, int>> g[1005];
bool ok(int x) {  // 只付 x 元够不够：1 到 n 最少经过几条"贵于 x"的边
    vector<int> dist(n + 1, INT_MAX);
    deque<int> q = {1};
    dist[1] = 0;
    while (!q.empty()) {
        int u = q.front();
        q.pop_front();
        for (auto [v, w] : g[u]) {
            int d = dist[u] + (w > x);
            if (d < dist[v]) {
                dist[v] = d;
                if (w > x) q.push_back(v);
                else q.push_front(v);
            }
        }
    }
    return dist[n] <= k;
}
int main() {
    cin >> n >> p >> k;
    int lo = 0, hi = 0;
    for (int i = 0; i < p; i++) {
        int a, b, w;
        cin >> a >> b >> w;
        g[a].push_back({b, w});
        g[b].push_back({a, w});
        hi = max(hi, w);
    }
    if (!ok(hi)) {
        cout << -1 << endl;
        return 0;
    }
    while (lo < hi) {
        int mid = (lo + hi) / 2;
        if (ok(mid)) hi = mid;
        else lo = mid + 1;
    }
    cout << lo << endl;
}
```

**易错点**：

- 把费用当成边权之和去跑最短路，题意就错了；
- 答案可以是 0：整条路径不超过 K 条边，全部免费，所以二分下界从 0 开始；
- "到不了"的初始距离要用真正的无穷大。图省事写成 P+1，遇到 K > P 时会把**不连通误判成可行**，本讲义的代码初稿就错在这里，是和暴力程序对拍时发现的。

题目：[T21515 电话线路](http://cs101.openjudge.cn/practice/21515/)。

---

## 2.3 让 AI 做同一套题

本学期的三次月考和 12-10 模考共 24 题，也交给了几个大模型。题面、提示词、判题流程都相同：
第一次没过，就把判题结果发回去，让它改一次。

| 模型 | 第一次通过 | 改一次后 | 每题用时（中位数） |
| ---- | ---- | ---- | ---- |
| Qwen4（笔记本，8 位量化） | 23 / 24 | 24 / 24 | 12 秒 |
| Qwen4（服务器，一张 4090 D） | 22 / 24 | 24 / 24 | 8 秒 |
| Claude Opus 5.5 | 24 / 24 | 24 / 24 | 7 秒 |
| GPT-6.2 Sol | 24 / 24 | 24 / 24 | 5 秒 |

完整记录（思考过程、代码、判题结果）：<https://infomall.zhengmao.ltd/cs101-monthly-eval/>

> **怎么读这张表**：每题只跑了一轮，生成时带随机性，差一两题说明不了高低；
> 12-10 的六题在网上流传多年，模型很可能见过，"做对"不等于"想出来"。

### 三次答错，错在哪

Qwen4 一共有三次首次答错，三份代码的**算法都选对了**，错的都是一个小地方：

| 题 | 算法 | 错的那一行 | 应该是 |
| ---- | ---- | ---- | ---- |
| M28970 预测赢家 | 区间 DP，正确 | `2 * diff >= total` | `diff >= 0` |
| M21509 序列的中位数 | 对顶堆，正确 | `len(high) > len(low) + 1` 才调整 | `len(high) > len(low)` 就调整 |
| T31534 括号区间审计（11 月） | 前缀和 + 区间最小值，正确 | 最小值 `> base` 判 NO | 最小值 `< base` 判 NO |

第一处错得很典型：`diff` 已经是**分差**，它却按"自己的得分要过半"来判断，两种想法混在了一起。

**更值得注意的是：这三份代码，连题面给的样例都过不了。**
也就是说，交之前花十秒跑一遍样例，三次错误都能当场发现。

### 这对你意味着什么

1. **代码像模像样，不等于对。**先跑样例，再造边界数据，最后和暴力程序对拍。这套功夫对自己写的代码、对 AI 写的代码同样有效。
2. **反馈比重写有用。**三次都是看到"错在第几组、期望什么、实际什么"之后一次改对。你订正时也该这样：先找到一组出错的数据，再去改代码。
3. **题面错一句，谁都会错。**11 月的 M31531 箭头迷阵，有一份旧题面多写了"没有格子能逃出时输出 −1"，拿它测试，三种模型都答错；换成平台现行题面，都一次通过。所以做题以 OpenJudge 页面为准。
4. **AI 能做对，不代表你不用会。**考场上没有 AI。这些题的价值，在于做的过程中你学会了定义状态、守住不变量。

<!-- 历史草稿原文保留在本文件此处，仅供审计，不属于当前样卷正文。

### 历史草稿：2025-12-04 模考（下元节）讲评，2026-12-12 起由 2026 年的两场考试取代

> **T-028 更正（2026-09-22）**：下方原 T1–T6 是未标来源的草稿题，已废弃。2025-12-04 实际比赛“20251204 cs101 Mock Exam下元节”的真实题目如下；完整题面、约束和提交入口以 OpenJudge 页面为准。

| 题号 | 题名 | 主要考点 | 题面 |
| --- | --- | --- | --- |
| E29945 | 神秘数字的宇宙旅行 | 模拟、Collatz 轨迹输出 | [29945](http://cs101.openjudge.cn/practice/29945/) |
| E29946 | 删数问题 | 单调栈、贪心 | [29946](http://cs101.openjudge.cn/practice/29946/) |
| E30091 | 缺德的图书馆管理员 | 模拟 / 贪心、碰撞等价 | [30091](http://cs101.openjudge.cn/practice/30091/) |
| M27371 | Playfair密码 | 字符串、矩阵模拟 | [27371](http://cs101.openjudge.cn/practice/27371/) |
| T30201 | 旅行售货商问题 | 状态压缩 DP | [30201](http://cs101.openjudge.cn/practice/30201/) |
| T30204 | 小P的LLM推理加速 | 贪心、周期能耗 | [30204](http://cs101.openjudge.cn/practice/30204/) |

以下旧 T1–T6 内容仅保留作历史审计，不再作为真题讲解。

12 月月考是期末上机考试的**同构演练**：**6 题 / 112 分钟**，
题量、时长与难度梯度全部按机考设置。
本节给出一套样卷，并对每题做**错误归因**——比讲解正确解法更重要的，
是搞清楚**大家为什么会错**。

**难度梯度**：★★ → ★★★ → ★★★ → ★★★★ → ★★★★ → ★★★★★。

---

### 2025 模考 T1：E29945 神秘数字的宇宙旅行

**题意复述**：从正整数 `n <= 2,000,000` 开始，偶数变为 `n/2`，奇数变为 `3n+1`，逐步输出到 `1` 的每次跳跃表达式，最后输出 `End`。

```python
n = int(input())
while n != 1:
    if n % 2:
        print(f'{n}*3+1={3*n+1}')
        n = 3 * n + 1
    else:
        print(f'{n}/2={n//2}')
        n //= 2
print('End')
```

题目：[E29945 神秘数字的宇宙旅行](http://cs101.openjudge.cn/practice/29945/)。

### 2025 模考 T2：E29946 删数问题

**题意复述**：给定最多 250 位的正整数，删除恰好 `k` 位并保持剩余数字顺序，使所得非负整数最小。使用单调栈：当前数字小于栈顶时删除栈顶。

```python
n = input().strip()
k = int(input())
stack = []
for ch in n:
    while k and stack and stack[-1] > ch:
        stack.pop(); k -= 1
    stack.append(ch)
if k:
    stack = stack[:-k]
print(("".join(stack)).lstrip('0') or '0')
```

题目：[E29946 删数问题](http://cs101.openjudge.cn/practice/29946/)。

### 2025 模考 T3：E30091 缺德的图书馆管理员

**题意复述**：走廊坐标为 `1..L`，学生以速度 1 行走，相向相遇就同时转身；输入初始位置，求在未知初始方向下全部离开的最短和最长可能时间。相遇可视为交换身份，故最短取各位置到最近出口的最大值，最长取到最远出口的最大值。

```python
L = int(input())
n = int(input())
pos = list(map(int, input().split())) if n else []
print(max(min(x, L + 1 - x) for x in pos) if pos else 0,
      max(max(x, L + 1 - x) for x in pos) if pos else 0)
```

题目：[E30091 缺德的图书馆管理员](http://cs101.openjudge.cn/practice/30091/)。

### 2025 模考 T4：M27371 Playfair密码

**题意复述**：用去重后的密钥和去掉 `j` 的字母表构造 5×5 矩阵；明文按字母对分组，重复字母间插入 `x`（首字母为 `x` 时插入 `q`），奇数长度末尾补同样字符，再按同行右移、同列下移、矩形换列加密。

```python
import string
key = input().strip(); q = int(input())
seq = []
for ch in key + string.ascii_lowercase.replace('j', ''):
    ch = 'i' if ch == 'j' else ch
    if ch not in seq: seq.append(ch)
at = {ch: divmod(i, 5) for i, ch in enumerate(seq)}
def enc_pair(a, b):
    ra, ca = at[a]; rb, cb = at[b]
    if ra == rb: return seq[ra*5+(ca+1)%5] + seq[rb*5+(cb+1)%5]
    if ca == cb: return seq[((ra+1)%5)*5+ca] + seq[((rb+1)%5)*5+cb]
    return seq[ra*5+cb] + seq[rb*5+ca]
for _ in range(q):
    s = input().strip().replace('j', 'i'); out = []
    i = 0
    while i < len(s):
        a = s[i]; b = s[i+1] if i+1 < len(s) else ('q' if a == 'x' else 'x')
        if a == b: b = 'q' if a == 'x' else 'x'
        else: i += 1
        out.append(enc_pair(a, b)); i += 1
    print(''.join(out))
```

题目：[M27371 Playfair密码](http://cs101.openjudge.cn/practice/27371/)。

### 2025 模考 T5：T30201 旅行售货商问题

**题意复述**：`3 <= n <= 18` 个城市完全连通，从任意城市出发访问每城恰好一次并回到起点，求最小总费用。用集合状态压缩 DP。

```python
n = int(input()); c = [list(map(int, input().split())) for _ in range(n)]
INF = 10**18
dp = [[INF] * n for _ in range(1 << n)]
dp[1][0] = 0
for mask in range(1 << n):
    for u in range(n):
        if dp[mask][u] == INF: continue
        for v in range(n):
            if not mask >> v & 1:
                nm = mask | (1 << v)
                dp[nm][v] = min(dp[nm][v], dp[mask][u] + c[u][v])
full = (1 << n) - 1
print(min(dp[full][u] + c[u][0] for u in range(1, n)))
```

题目：[T30201 旅行售货商问题](http://cs101.openjudge.cn/practice/30201/)。

### 2025 模考 T6：T30204 小P的LLM推理加速

**题意复述**：第 `i` 个核的能耗按 `x_i,y_i,x_i,y_i,...` 交替；总预算为 `m`，任意分配任务，求最多完成周期数。完成 `2q+1` 个周期的成本是 `q(x_i+y_i)+x_i`。

**参考解答**：设 `pair=min(x_i+y_i)`。固定总周期数 `k` 时，若选择 `odd` 个核完成奇数个周期（`odd` 与 `k` 同奇偶），其余周期以最便宜的二周期组完成，成本为 `(k-odd)//2*pair + 最小 odd 个 x 的和`。枚举 `odd` 的前缀最优值即可判定 `k` 是否可行，再二分答案。

```python
import sys

data = list(map(int, sys.stdin.buffer.read().split()))
n, budget = data[:2]
x = sorted(data[i] for i in range(2, 2 * n + 2, 2))
pair = min(data[i] + data[i + 1] for i in range(2, 2 * n + 2, 2))
prefix = [0]
for v in x:
    prefix.append(prefix[-1] + v)

def feasible(k):
    start = k & 1
    best = 10**30
    for odd in range(start, min(n, k) + 1, 2):
        best = min(best, (k - odd) // 2 * pair + prefix[odd])
    return best <= budget

lo, hi = 0, 2 * budget // pair + n + 1
while lo + 1 < hi:
    mid = (lo + hi) // 2
    if feasible(mid):
        lo = mid
    else:
        hi = mid
print(lo)
```

题目：[T30204 小P的LLM推理加速](http://cs101.openjudge.cn/practice/30204/)。

---

### 历史草稿 T1：课程互选统计

**考点**：字典、集合、排序（W4）　　**难度**：★★☆☆☆

### 题面

n 个学生各选了若干门课。求**选课人数最多**的课程；若有并列，输出课程名字典序最小的那个。
再求有多少对学生**至少共选了一门课**。

**输入**：第一行整数 n（1 ≤ n ≤ 1000）；接下来 n 行，每行先是一个整数 kᵢ，
然后 kᵢ 个课程名（小写字母，长度 ≤ 10）。保证 Σkᵢ ≤ 10⁴。

**输出**：两行——最热门课程名；共选过课的学生对数。

**样例输入**
```
3
2 math physics
2 math chemistry
1 physics
```

**样例输出**
```
math
2
```

**样例解释**：math 与 physics 都是 2 人，取字典序小的 `math`；
共选过课的学生对是 (1,2)（同选 math）与 (1,3)（同选 physics），共 2 对。

### 参考解答

```python
import sys
from collections import defaultdict


def solve(lines):
    n = int(lines[0])
    students = []
    course_students = defaultdict(list)
    for i in range(1, n + 1):
        parts = lines[i].split()
        courses = parts[1:1 + int(parts[0])]
        students.append(set(courses))
        for c in courses:
            course_students[c].append(i - 1)

    hottest = min(course_students, key=lambda c: (-len(course_students[c]), c))

    pairs = set()
    for c, ss in course_students.items():
        for a in range(len(ss)):
            for b in range(a + 1, len(ss)):
                pairs.add((ss[a], ss[b]))
    return hottest, len(pairs)


print(solve(["3", "2 math physics", "2 math chemistry", "1 physics"]))
# ('math', 2)
```

> **并列时取字典序最小**：physics 也是 2 人，但 `math < physics`。
> `min(..., key=lambda c: (-len(...), c))` 一行同时处理了"人数降序"和"名字升序"。

### 错误归因

| 错法 | 后果 |
| ---- | ---- |
| 只按人数取 `max`，没处理并列 | 并列时输出不确定 → WA |
| 用 `max(..., key=len)` 后再比字典序 | 逻辑绕，容易写反 |
| 数学生对时对每对学生求集合交集（O(n²·k)） | n=1000 时 10⁷ 次集合运算 → TLE |
| 用 list 存 pairs 再去重 | O(n⁴) → TLE |

> **正确的复杂度**：按课程枚举学生对，总数 ≤ Σ C(cᵢ, 2)。
> 题目保证 Σkᵢ ≤ 10⁴，所以最坏情况仍可控。**先算复杂度再动手。**

---

### 历史草稿 T2：最优装载顺序

**考点**：贪心 + 交换论证（W6、W10）　　**难度**：★★★☆☆

### 题面

有 n 个货箱，第 i 个重 wᵢ、卸货耗时 tᵢ。卡车按某个顺序装货，
到站后**按装货的逆序**卸货（后装的先卸）。第 i 个被卸的货箱的"等待成本" = 它前面所有被卸货箱的耗时之和 × 它的重量。求最小总成本。

**输入**：第一行 n（1 ≤ n ≤ 10⁵）；接下来 n 行，每行 wᵢ tᵢ（1 ≤ wᵢ, tᵢ ≤ 10⁴）。

**输出**：最小总成本。

**样例输入**
```
3
1 3
2 1
3 2
```

**样例输出**
```
6
```

**样例解释**：按 t/w 升序卸货，顺序为 (w=2,t=1) → (w=3,t=2) → (w=1,t=3)：
成本 = 0×2 + 1×3 + 3×1 = 6。

### 参考解答

**关键**：设卸货顺序里相邻两个是 a、b。

- a 在前：额外成本 = tₐ · w_b
- b 在前：额外成本 = t_b · wₐ

所以 **a 应排在 b 前面 ⟺ tₐ · w_b < t_b · wₐ ⟺ tₐ / wₐ < t_b / w_b**。
即**按 t/w 升序**（等价于按 `t * w_other` 的交叉比较）。

```python
def min_cost(boxes):
    """boxes: [(重量, 耗时)]；按 t/w 升序卸货。"""
    order = sorted(boxes, key=lambda b: (b[1] * 1.0 / b[0]))
    elapsed, total = 0, 0
    for w, t in order:
        total += elapsed * w          # 前面的耗时之和 × 本箱重量
        elapsed += t
    return total


print(min_cost([(1, 3), (2, 1), (3, 2)]))     # 6
```

**用整数交叉相乘避免浮点**（推荐写法）：

```python
import functools


def min_cost_int(boxes):
    def cmp(x, y):
        # x 在前更优 <=> t_x * w_y < t_y * w_x
        left, right = x[1] * y[0], y[1] * x[0]
        return -1 if left < right else (1 if left > right else 0)

    order = sorted(boxes, key=functools.cmp_to_key(cmp))
    elapsed, total = 0, 0
    for w, t in order:
        total += elapsed * w
        elapsed += t
    return total


print(min_cost_int([(1, 3), (2, 1), (3, 2)]))    # 6
```

### 错误归因

| 错法 | 后果 |
| ---- | ---- |
| 按 w 降序（"重的先卸"） | 反例：(1,100) 与 (100,1) → WA |
| 按 t 升序（"快的先卸"） | 同样有反例 → WA |
| 用 `t / w` 浮点排序 | 大数据下相等值的浮点误差导致顺序不稳 → 偶发 WA |
| 每次重算前缀和 | O(n²) → TLE |

> **这是本卷区分度最高的一题**：多数人能想到"要排序"，但排序键靠猜。
> **交换论证是唯一可靠的推导方法**——比较相邻两项交换前后的代价差。

---

### 历史草稿 T3：网格中的宝藏

**考点**：带状态 BFS（W12）　　**难度**：★★★☆☆

### 题面

n×m 网格，`.` 可走、`#` 是墙、`K` 是钥匙、`D` 是上锁的门（拿到钥匙后才能通过）、
`S` 起点、`T` 终点。**钥匙可以有多把，门也可以有多道，但一把钥匙开所有门**。
求从 S 到 T 的最少步数。

**输入**：第一行 n m（1 ≤ n, m ≤ 500）；接下来 n 行网格。

**输出**：最少步数；不可达输出 `-1`。

**样例输入**
```
3 5
S.D.T
.#.#.
..K..
```

**样例输出**
```
8
```

### 参考解答

**关键**：状态是 `(x, y, 是否已拿到钥匙)`——**两层网格**。

```python
from collections import deque


def treasure(grid):
    n, m = len(grid), len(grid[0])
    sx = sy = tx = ty = -1
    for i in range(n):
        for j in range(m):
            if grid[i][j] == 'S':
                sx, sy = i, j
            elif grid[i][j] == 'T':
                tx, ty = i, j
    DIRS = ((-1, 0), (1, 0), (0, -1), (0, 1))
    # dist[has_key][x][y]
    dist = [[[-1] * m for _ in range(n)] for _ in range(2)]
    start_key = 1 if grid[sx][sy] == 'K' else 0
    dist[start_key][sx][sy] = 0
    q = deque([(sx, sy, start_key)])
    while q:
        x, y, k = q.popleft()
        if (x, y) == (tx, ty):
            return dist[k][x][y]
        for dx, dy in DIRS:
            nx, ny = x + dx, y + dy
            if not (0 <= nx < n and 0 <= ny < m):
                continue
            cell = grid[nx][ny]
            if cell == '#':
                continue
            if cell == 'D' and k == 0:        # 没钥匙，过不去
                continue
            nk = 1 if cell == 'K' else k       # 踩到钥匙就拿上
            if dist[nk][nx][ny] >= 0:
                continue
            dist[nk][nx][ny] = dist[k][x][y] + 1
            q.append((nx, ny, nk))
    return -1


g = ["S.D.T",
     ".#.#.",
     "..K.."]
print(treasure(g))          # 8
print(treasure(["S#T"]))    # -1
```

### 错误归因

| 错法 | 后果 |
| ---- | ---- |
| `visited[x][y]` 只有一层 | 拿钥匙前访问过的格子，拿钥匙后进不去 → WA（答案偏大或 -1） |
| 用 DFS 求最短步数 | 第一次到达不是最短 → WA |
| 用 `list.pop(0)` | 500×500×2 = 5×10⁵ 状态 → TLE |
| 忘了起点本身可能是钥匙 | 边界 WA |

> **"状态里要不要加一维"是 BFS 题的核心判断**：
> 如果"同一个格子，在不同情况下能做的事不同"，就必须加维。

---

### 历史草稿 T4：分组考试

**考点**：DP + 前缀和（W10、W11）　　**难度**：★★★★☆

### 题面

n 个学生按学号顺序排成一列，成绩为 a₁..aₙ。要把他们切成**恰好 k 段**连续区间，
每段的"不平衡度"= 段内最大值 − 最小值。求所有分法中**总不平衡度的最小值**。

**输入**：第一行 n k（1 ≤ k ≤ n ≤ 300）；第二行 n 个整数（1 ≤ aᵢ ≤ 10⁹）。

**输出**：最小总不平衡度。

**样例输入**
```
5 2
1 3 5 5 9
```

**样例输出**
```
4
```

**样例解释**：切成 `[1,3,5,5]`（不平衡度 4）与 `[9]`（0），总计 4。

### 参考解答

- **状态**：`dp[i][j]` = 前 i 个学生分成 j 段的最小总不平衡度；
- **转移**：`dp[i][j] = min(dp[t][j-1] + cost(t+1, i))`，t 从 j−1 到 i−1；
- **边界**：`dp[0][0] = 0`，其余 `+inf`；答案 `dp[n][k]`。

`cost(l, r)` 是区间最大减最小，预处理成二维表 O(n²)。

```python
def group_exam(a, k):
    n = len(a)
    INF = float('inf')
    # cost[l][r]：a[l..r]（0-indexed 闭区间）的最大值减最小值
    cost = [[0] * n for _ in range(n)]
    for l in range(n):
        mx = mn = a[l]
        for r in range(l, n):
            mx = max(mx, a[r])
            mn = min(mn, a[r])
            cost[l][r] = mx - mn

    dp = [[INF] * (k + 1) for _ in range(n + 1)]
    dp[0][0] = 0
    for i in range(1, n + 1):
        for j in range(1, min(i, k) + 1):
            best = INF
            for t in range(j - 1, i):            # 上一段结束于 t
                if dp[t][j - 1] < INF:
                    v = dp[t][j - 1] + cost[t][i - 1]
                    if v < best:
                        best = v
            dp[i][j] = best
    return dp[n][k]


print(group_exam([1, 3, 5, 5, 9], 2))       # 4
print(group_exam([1, 3, 5, 5, 9], 1))       # 8
print(group_exam([1, 3, 5, 5, 9], 5))       # 0
```

**复杂度**：预处理 O(n²)，DP 状态 O(nk)、每个转移 O(n) → 总 **O(n²k)**。
n = 300、k ≤ 300 时约 2.7×10⁷，可以过。

### 错误归因

| 错法 | 后果 |
| ---- | ---- |
| `dp` 全初始化为 0 | "恰好 k 段"退化成"至多 k 段" → 答案偏小 WA |
| 忘了 `j ≤ i`（段数不能超过人数） | 越界或错解 |
| 每次转移现算 `cost(t+1, i)` | O(n³k) → TLE |
| 用贪心"每次切最大间隙" | 这道题贪心不成立（不平衡度不是可加的间隙）→ WA |

> **"恰好 k 段"必须用 `+inf` 初始化**——这是第 11 周 1.5 节讲过的坑，
> 在这里再犯一次的人非常多。

---

### 历史草稿 T5：书架分层

**考点**：二分答案 + 贪心校验（W12、W13）　　**难度**：★★★★☆

### 题面

n 本书按顺序排成一列，第 i 本厚 aᵢ。要把它们放进**恰好 k 层**书架，
每层放**连续的一段**（不能调换顺序，每层至少一本）。
一层的"承重"是该层所有书的厚度之和。求所有放法中**最大承重的最小值**。

**输入**：第一行 n k（1 ≤ k ≤ n ≤ 10⁵）；第二行 n 个整数 aᵢ（1 ≤ aᵢ ≤ 10⁴）。

**输出**：最大承重的最小值。

**样例输入**
```
5 3
1 2 3 4 5
```

**样例输出**
```
6
```

**样例解释**：切成 `[1,2,3] [4] [5]`，三层承重 6、4、5，最大为 6；
任何其它切法的最大承重都不小于 6。

### 参考解答

答案具有**单调性**：承重上限 cap 越大，需要的层数越少。
于是"最小的可行 cap"可以二分——这就是**二分答案**的标准形状。

```python
import sys

def solve():
    data = sys.stdin.buffer.read().split()
    n, k = int(data[0]), int(data[1])
    a = list(map(int, data[2:2 + n]))

    def shelves(cap):                    # 贪心：装不下就换下一层
        cnt, cur = 1, 0
        for x in a:
            if cur + x > cap:
                cnt += 1
                cur = x
            else:
                cur += x
        return cnt

    lo, hi = max(a), sum(a)              # 下界必须是 max(a)：单本书也要放得下
    while lo < hi:
        mid = (lo + hi) // 2
        if shelves(mid) <= k:            # 层数够少 → 承重还能再压
            hi = mid
        else:
            lo = mid + 1
    print(lo)

solve()
```

复杂度 O(n log Σaᵢ)。注意判据是 `shelves(mid) <= k` 而不是 `== k`：
层数比 k 少时，把任意一层再切一刀就能补到 k，**承重只会更小，不会更大**。

### 错误归因

| 错法 | 后果 |
| ---- | ---- |
| 二分下界写 0 或 1 | `cur + x > cap` 恒成立，`shelves` 返回 n+1，永远不可行 → 答案错或死循环 |
| `mid = (lo + hi + 1) // 2` 配 `hi = mid` | 取整方向与收缩方向不匹配 → **死循环 TLE** |
| 判据写成 `shelves(mid) == k` | 恰好 k 层的最优解被误判为不可行 → 答案偏大 WA |
| 从 max(a) 起逐个试 | O(Σaᵢ · n) → TLE |

> **二分答案的两个固定动作**：先确认单调性，再把下界取成"平凡可行的最小值"。
> 这道题的下界是 `max(a)` 而不是 0——**下界写错时，错的不是效率，是正确性**。

---

### 历史草稿 T6：敌友阵营

**考点**：扩展域并查集（W09）　　**难度**：★★★★★

### 题面

n 个人编号 1..n，给出 m 条关系，按输入顺序生效：

- `F a b`：a 与 b 是朋友；
- `E a b`：a 与 b 是敌人。

规则：**朋友的朋友是朋友，敌人的敌人是朋友，朋友的敌人是敌人**。

若某条关系与它之前**已采纳**的关系矛盾，则**跳过这条关系**（不采纳），继续处理后面的。

**输入**：第一行 n m（1 ≤ n ≤ 10⁵，0 ≤ m ≤ 10⁵）；接下来 m 行，每行一条关系，a ≠ b。

**输出**：两行——第一行是**第一条矛盾关系的编号**（从 1 开始；没有矛盾输出 `0`）；
第二行是全部处理完后**朋友团体的个数**（互为朋友的人算同一团体，落单的人各算一个）。

**样例输入**
```
5 4
F 1 2
E 2 3
E 3 4
F 4 5
```

**样例输出**
```
0
2
```

**样例解释**：`E 2 3` 与 `E 3 4` 让 2、4 成为"敌人的敌人"即朋友，
于是 1、2、4、5 是一个团体，3 独自一个，共 2 个。

### 参考解答

```python
import sys

def solve():
    data = sys.stdin.buffer.read().split()
    n, m = int(data[0]), int(data[1])
    p = list(range(2 * n + 1))           # i 与 i+n 互为对立域

    def find(x):
        while p[x] != x:
            p[x] = p[p[x]]               # 路径压缩：不写这行，10^5 条关系就 TLE
            x = p[x]
        return x

    def union(x, y):
        rx, ry = find(x), find(y)
        if rx != ry:
            p[rx] = ry

    idx, bad = 2, 0
    for i in range(1, m + 1):
        op = data[idx].decode()
        a, b = int(data[idx + 1]), int(data[idx + 2]); idx += 3
        if op == 'F':
            conflict = find(a) == find(b + n)     # 说好是朋友，却已推出是敌人
        else:
            conflict = find(a) == find(b)         # 说好是敌人，却已推出是朋友
        if conflict:
            if bad == 0:
                bad = i
            continue                              # 矛盾的关系不采纳
        if op == 'F':
            union(a, b); union(a + n, b + n)
        else:
            union(a, b + n); union(a + n, b)
    print(bad)
    print(len({find(i) for i in range(1, n + 1)}))

solve()
```

**扩展域**的写法：给每个人开两个点——`i`（本人）和 `i + n`（"i 的对立面"）。
朋友就把两个域**同向**合并，敌人就**交叉**合并。
最后数团体，只数 `1..n` 这半边的根。

### 错误归因

| 错法 | 后果 |
| ---- | ---- |
| `find` 里不写路径压缩 | 链式数据退化成 O(n)，10⁵ 条关系 → TLE |
| 只开 n 个点，另用"敌人表"记录 | 推不出"敌人的敌人是朋友" → WA |
| `E a b` 只写 `union(a, b + n)`，漏了 `union(a + n, b)` | 对称性丢失，部分矛盾查不出来 → WA |
| 判出矛盾后照样合并 | 错误信息污染后续判断 → 团体数 WA |
| 数团体时把 `1..2n` 全数一遍 | 对立域被当成真人 → 个数翻倍 WA |

> **"要不要开对立域"的判据**：关系里出现了**否定**（敌人、异类、不同侧），
> 且否定之间还能推理，就开。这与 T3 的"状态要不要加一维"是同一类判断——
> **信息装不进现有的状态，就扩状态**。

---

-->

# 3 综合复习清单

## 3.1 必须能默写的 12 个模板

| # | 模板 | 周次 | 12 月考到 |
| - | ---- | ---- | ---- |
| 1 | 快速输入 `sys.stdin.read().split()` | W4 | |
| 2 | 埃氏筛 | W4 | |
| 3 | 一维 / 二维前缀和 + 差分 | W6、W10 | |
| 4 | 多关键字排序 `key=lambda x: (a, -b)` | W6 | |
| 5 | 归并排序的合并（求逆序对） | W6 | M05472 |
| 6 | 单调栈（下一个更大元素） | W7 | |
| 7 | 回溯模板（选择 → 递归 → 撤销） | W9 | |
| 8 | 并查集（路径压缩 + 按大小合并） | W9 | M18250 |
| 9 | 0-1 背包（倒序）/ 完全背包（正序） | W11 | T27307 |
| 10 | LIS 的 O(n log n) 写法 | W11 | |
| 11 | BFS（deque + 入队标记） | W12 | T21515（0-1 边权） |
| 12 | 二分答案（判定 + 上 / 下取整） | W12 | T21515 |

12 月两场还考了四个**不在表里**的写法，也请各默写一遍：
区间 DP（M28970）、带状态的网格 DP（M30220）、出栈序列模拟（M05444）、对顶堆（M21509）。

## 3.2 高频陷阱清单

- [ ] 忘 `int()` / 忘 `strip()`
- [ ] `[[0]*n]*m` 的别名陷阱
- [ ] `x in list` 是 O(n)；`list.pop(0)` 是 O(n)
- [ ] 浮点用 `==` 比较；`int(x**0.5)` 差 1
- [ ] 回溯忘 `path[:]` 拷贝 / 忘还原状态
- [ ] 0-1 背包写成正序
- [ ] "恰好装满"没用 `±inf` 初始化
- [ ] BFS 出队时才标记 visited
- [ ] 带状态的搜索少加了一维
- [ ] 二分答案的取整方向写反导致死循环
- [ ] 多关键字排序只写了一个 key
- [ ] 输出格式：多余空格 / 换行 / 精度
- [ ] "到不了"的初值不够大，把不连通判成了可行
- [ ] 题目要输出根的编号，并查集却按大小合并
- [ ] **没跑样例就提交**

## 3.3 复习节奏建议（本周到机考）

| 天数 | 任务 |
| ---- | ---- |
| 第 1–2 天 | 默写 3.1 的 12 个模板，写不出的回去看对应周讲义 |
| 第 3–4 天 | 重做月考错题（关题解、从空文件写） |
| 第 5–6 天 | 按题型各刷 2 题（贪心 / DP / BFS / 回溯 / 并查集 / 二分） |
| 第 7 天 | 限时模拟一整套（112 分钟 6 题），只看时间不看对错 |
| 考前一天 | 只整理 cheat sheet，不做新题 |

---

# 4 本周作业

| # | 任务 | 说明 |
| - | ---- | ---- |
| 1 | 订正 12-03 月考和 12-10 模考全部未 AC 题 | 三分类 + 关题解重写（W5 第 5 节） |
| 2 | 默写 3.1 的 12 个模板 | 不看讲义 |
| 3 | 完成十页 A4 cheat sheet | 双面，手写或打印 |
| 4 | 用 AI 审查自己的一份 WA 代码 | 记录它指出的问题里有几条是对的 |
| 5 | 找出 AI 的一次幻觉并记录 | 例如让它报 5 个 OJ 题号，逐个验证 |
| 6 | 完成综合练习 6 题 | 从 W13 第 5.2 节的 B / C 组选 |

**思考题**：

1. 为什么 LLM 在"数一句话里有几个字母 r"这类任务上容易出错？（提示：token 不是字符）
2. 提示词里加上"不要直接给完整代码"，对你的学习效果有什么影响？试两周再回答。
3. T4 预测赢家里，`dp` 为什么存分差而不存得分？已知总分 S 和分差 d，玩家 1 得了多少分？
4. T5 如果护盾可以用 2 次，状态要怎么改？用 k 次呢？
5. T6 大佬相助里，"超过 n 的部分都记在 n 上"为什么不会丢掉最优解？
6. 冰阔落 I 如果一定要按大小合并，怎样还能输出正确的杯子编号？（提示：给每个根多记一个值）
7. 序列的中位数：2.3 节那份错误代码在样例上输出 `1 1 3 5`，手推找出它从第几个数开始出错。
8. 注意力机制里的 `softmax` 为什么要减去最大值？不减会怎样？

---

# 5 小结

1. LLM = **在海量文本上学"下一个 token"的统计规律**；四个部件是
   **分词、词向量、注意力、训练对齐**。
2. **幻觉源于"训练目标是合理而非正确"**；最易错的是**精确标识符**（题号、版本号）。
   **凡是数字、编号、链接一律自己验证。**
3. 提示词五要素：角色、背景、已有尝试、现象、明确问题；
   加一句"**只指出问题，不要给完整代码**"。
4. **考试禁用任何 AI 工具；讲不清自己的代码 = 学术不端。**
   平时的自检方法：关掉窗口，从空文件重写。
5. 12-03 月考考**建模**：会定义状态 → 状态不够就加一维 → 把题面翻译成背包。
   12-10 模考考**模板**：六题六个模板，失分多在题目额外加的那一个要求上。
6. 大模型三次首次答错，**算法都对，样例都没过**：先跑样例，再提交。
7. 复习就做两件事：**默写 12 个模板** + **重做错题**。

**下周预告**：AI 专题的正片——**知识图谱与神经网络**：从图的表示到反向传播，用 60 行代码手写一个能学习的网络。
