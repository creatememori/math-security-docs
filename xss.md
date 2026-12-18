# 存储型 XSS 的触发位置与修复思路

分析章节名、看板、错题标签等数据被写入 HTML 的位置、执行条件及修复原则。

Source: https://creatememori.github.io/math-security-docs/xss/

---

<Figure
  source="https://t.alcy.cc/moe?page=xss"
  alternateSource="https://www.dmoe.cc/random.php?page=xss"
  alt="随机二次元插画"
  caption="页面配图（随机生成，刷新页面可能更换；点击可放大查看）。"
  zoom={true}
/>


## 结论：需处理的输出位置

本站的 XSS 不是“某个搜索框反射了一段脚本”，而是**数据库里的业务字段被直接拼接进 HTML**。攻击者只要找到允许匿名修改的字段，把一段 HTML/CSS 写进去，之后任何打开相关页面的访客都会执行它。根据触发条件，可以分为三类：

| 类型 | 入口 | 触发条件 | 受害者 |
| --- | --- | --- | --- |
| 零交互 | `chapter.name` 拼进 `renderPrBar()` 的 `onclick` | 打开页面即触发 | 所有访客、所有角色 |
| 看板/分析 | `questions` 的代码和知识块、`submissions.wrong_tags` | 教师打开对应班级看板或学情分析 | 教师 |
| 点击触发 | 题目代码、目标代码、学号、班级名、资源链接、作业图片地址等 | 用户点击或展开相关内容 | 学生、教师 |

“零交互”意味着访问者不需要点击任何按钮，也不需要先选择班级。页面加载时会执行 `loadAll()`，它在第 1183 行直接调用 `renderPractice()`，后者调用 `renderPrBar()`。因此只要 `chapter` 表里有一条带恶意名称的章节，并且该章节下存在选择题，按钮就会被渲染出来——即使按钮所在的区域在页面上是隐藏的，样式标签依然会生效。

## 无需用户交互的触发：章节名被拼入 onclick

### 存在问题的写法

`renderPrBar()` 在生成章节筛选按钮时，把章节名 `k` 直接拼进事件属性：

<CodeBlock language="javascript" filename="site-src/index-live-now.html 1686-1694 行（简化）">

```
const cs = prChapters()
bar.innerHTML = '<span class="lb">选章节</span>' +
  '<button class="qchip" onclick="setPrChapter(\'\')">全部</button>' +
  cs.map(([k]) => '<button class="qchip' + (prChapter === k ? ' on' : '') +
    '" onclick="setPrChapter(\'' + String(k).replace(/'/g, "\\'") + '\')">' +
    esc(k) + ' <span class="n">' + cnt(k) + '</span></button>').join('')
```

</CodeBlock>

此处同时存在三个问题：

1. **只处理单引号，没有处理双引号。** 虽然 `esc(k)` 在按钮文字里做了 HTML 转义，但事件属性里的 `k` 只是 `replace(/'/g, "\\'")`，双引号、尖括号等字符原样保留。
2. **把数据放进了代码上下文。** `onclick` 属性会先按 HTML 解析，再按 JavaScript 解析。一个双引号可以提前结束属性，一个单引号可以提前结束 JavaScript 字符串。
3. **没有白名单。** 章节名本来应该是“函数”“导数”这样的短文字，但代码没有限制长度、字符集或格式。

一个概念性的章节名值如果包含：

<CodeBlock language="text" filename="概念示意（不是可直接提交的完整载荷）">

```
函数"><style>页面样式规则</style><span 属性="
```

</CodeBlock>

那么浏览器会把原本准备放进 `onclick` 的值提前截断，后面的 `<style>...</style>` 成为页面的一部分。CSS 可以修改任意元素的样式、背景图、显示与隐藏，甚至用 `content` 插入文字。演示中正是利用这一点，把 `.logo` 元素的背景换成了指定图片，并隐藏了异常的章节按钮。

### 页面加载时执行的原因

`renderPractice()` 在 `loadAll()` 的固定流程里被调用，不依赖登录，也不依赖先选班级。它调用的 `prPool()` 会使用所有练习中的选择题，`prChapters()` 根据题目所属章节生成章节列表。因此：

* 新访客打开页面，哪怕什么都没点，章节按钮就已经被创建；
* 即使所在的面板处于隐藏状态，`<style>` 也会全局生效；
* 学生端和教师端都走同一套 `loadAll()`，所以“全员可见”。

此前演示仅在特定条件下触发，原因是它依赖选择班级或进入特定视图后才渲染；而实际风险在于所有访客在首屏加载时都会执行到 `renderPrBar()`。

### 同类问题：题库按钮存在相同缺陷

`renderQuizChapBar()`（约 1786 到 1796 行）在渲染前测章节栏时使用了同样的拼接方式：

<CodeBlock language="javascript" filename="site-src/index-live-now.html 1794 行附近（简化）">

```
'<button class="qchip" onclick="setQuizChapter(\'' +
String(k).replace(/'/g, "\\'") + '\')">' + esc(k) + '</button>'
```

</CodeBlock>

它只在 `questions` 不为空时渲染。由于 `questions` 表允许匿名写入，且前测配置可以指定题目，攻击者同样可以把恶意章节名或题目知识块放进去，在特定场景下触发。修复时必须和 `renderPrBar()` 一起改，不能只修一个。

## 教师看板：错题名与错因标签被直接写入 HTML

### 看板中的错题归因

`renderBoard()` 在生成教学建议时，把正确率最低的题目名称直接拼进了 HTML：

<CodeBlock language="javascript" filename="site-src/index-live-now.html 2009-2012 行（简化）">

```
const weakQ = [...qRate].sort((a, b) => a.rate - b.rate)[0] || { name: '暂无题目数据', rate: 0 };
$('advice').innerHTML = `<li>...${weakQ.name} 正确率仅 ${weakQ.rate}%...</li>`
```

</CodeBlock>

`weakQ.name` 由 `q.code + ' · ' + q.block` 组合而来，来自 `questions` 表。`questions` 可以匿名修改，所以攻击者可以写入恶意代码、知识块或题目名称，等教师打开班级看板时触发。触发还需要该班级有提交记录，但这个条件很容易满足。

### 学情分析中的高频错因

`renderClassAnalysis()` 的第 2071 行把 `top[0].name` 直接写进 KPI 卡片：

<CodeBlock language="javascript" filename="site-src/index-live-now.html 2038-2043、2071 行（简化）">

```
function wrongTop() {
  const cnt = {};
  latestSubs().forEach(r => {
    let tags = [];
    try { tags = JSON.parse(r.wrong_tags) || []; } catch (e) {}
    tags.forEach(t => cnt[t] = (cnt[t] || 0) + 1);
  });
  return Object.keys(cnt).map(k => ({ name: k, n: cnt[k] })).sort((a, b) => b.n - a.n).slice(0, 5);
}

$('analysisBody').innerHTML = `...
  <div class="kpi"><div class="v r">${top.length ? top[0].name : '—'}</div>...</div>`
```

</CodeBlock>

`wrong_tags` 来自提交记录。学生提交时由前端根据错题生成，但攻击者可以直接修改 `submissions` 行，或者伪造请求写入任意标签。老师只要打开“学情分析”，统计结果里排第一的标签就会作为 HTML 被解析。旁边 `diagClass()` 虽然用了 `esc()`，但 KPI 卡片这一处漏掉了。

### 部分转义无法阻止执行的原因

同一个页面上，有的地方用了 `esc()`，有的地方没有，开发者很容易以为“页面已经转义过”。但安全要看**每一个危险输出点**：

* 只要有一个字段没有转义，攻击者就只需要攻击这一个字段；
* `innerHTML` 是危险函数，给它传字符串就等于让浏览器解析 HTML；
* 使用模板字符串拼接 HTML 时，难以直接判断变量来源及其经过的处理层。

## 需要用户交互的入口：内联事件中的文件名

下面这些点需要用户点击或展开，虽然利用门槛比零交互高，但依然属于同一类问题。它们的共同根源是：**把数据库数据拼进内联事件处理器或 URL 属性，只做了 HTML 转义甚至没做转义。**

| 位置 | 源码位置 | 数据来源 | 触发方式 |
| --- | --- | --- | --- |
| 前测选项点击 | `renderQuiz()` 中 `onclick="pick('${esc(q.code)}', ...)"`，约 1813 行 | `pretest_config` 题目键或题目代码 | 点击选项 |
| 目标选择 | `renderGoals()` 中 `pickLevel('${esc(g.code)}', ...)`，约 1884 行 | `goals.code` | 点击目标 |
| 学生画像 | `renderScoreHub()` 中 `showPortrait('${esc(st.sid)}', ...)`，约 3771 行 | `students.sid` | 点击学生 |
| 批量选择班级 | `ptBatchBar()` 约 1581 行、`hwBatchBar()` 约 3913 行 | `students.class_name` | 改变复选框 |
| 资源管理链接 | `renderResourcesAdmin()` 约 2300 到 2308 行 | `resources.url` | 点击资源链接 |
| 作业批阅图片 | `reviewRowHTML()` 约 3551 行 | `exam_sub.images` | 教师展开答卷 |

例如 `esc()` 不转义单引号，所以即使 `onclick` 外层是双引号，只要数据里含单引号，就可能提前结束 JavaScript 字符串；而 `href` 属性只做了 HTML 转义，无法阻止 `javascript:` 协议。正确的修复方式是使用数据属性加事件委托，并对 URL 协议做白名单校验，而不是在这些位置继续增加转义函数。

## 防火墙未拦截的原因

页面接入的 Web 应用防火墙对带 `onerror`、`onload` 等事件属性的请求做过拦截，也拦截了部分带引号转义的探测载荷。但：

* 本次演示使用的是 `<style>` 标签和 CSS，规则没有拦截；
* HTML 允许的标签和属性很多，攻击者可以不断换写法、换编码、换标签；
* WAF 通常只能看见 HTTP 请求，无法理解页面里某段数据会被拼到哪个上下文；
* 即使 WAF 拦住了某个字面量，数据也可以通过另一个字段或另一个接口进入。

所以 WAF 可以作为临时缓解，但不能替代正确的渲染方式和服务端权限。真正有效的是：**不把数据拼进代码；必须拼接时按上下文做白名单和转义；再加 CSP 作为最后一道防线。**

## 未修复时的影响

一旦存储型 XSS 成功执行，攻击者的脚本就与网站同源，能做的事情包括：

* 读取页面已经加载的全部学生名单、成绩、提交记录和配置；
* 以当前访客的身份调用数据库接口，写入、修改或删除数据；
* 替换 Logo、标题、公告，制作仿冒的通知或登录框；
* 诱导教师输入 OAuth 登录信息或把页面重定向到钓鱼站点；
* 记录用户的输入、点击和页面浏览行为；
* 破坏教学秩序：伪造前测答案、篡改作业成绩、清空题库或章节。

更麻烦的是，这些操作发生在浏览器里，服务器看到的只是“正常页面发出的请求”，仅靠接口日志很难区分是谁在操作。

## 修复要点

1. **首屏安全优先：** 立即移除所有从数据库拼接到内联事件处理器的逻辑，改为 `data-*` 属性加统一事件监听。
2. **全面排查 `innerHTML`：** 所有 `innerHTML`、`outerHTML`、`insertAdjacentHTML`、`document.write` 的位置均需审计；应优先使用 `textContent`，避免 HTML 拼接。
3. **按上下文转义：** HTML 文本、HTML 属性、JavaScript 字符串、URL、CSS 各有转义规则；不要指望一个 `esc()` 解决全部问题。
4. **限制数据形状：** 章节名、题目代码、班级名等应有长度和字符集限制，例如只允许字母、数字、常见汉字和空格。
5. **添加 CSP：** 禁止内联脚本、限制脚本来源、禁止不必要的外部资源，即使出现漏网点也能大幅降低危害。
6. **修复数据库权限：** 即使页面转义存在遗漏，若匿名用户无数据库写入权限，攻击者也无法写入恶意内容。

<Alert variant="warning" title="排查范围应覆盖全站" text="报告列出的是审计时确认的入口，不代表全部潜在入口。排查范围应覆盖所有将数据库值写入 HTML 的代码，不能仅搜索特定函数名。" />
