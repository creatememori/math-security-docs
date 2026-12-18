# XSS 修复：替换不安全的 HTML 拼接

按步骤修改 esc、renderPrBar、看板输出和内联事件处理，并补充 CSP 安全响应头。

Source: https://creatememori.github.io/math-security-docs/xss-fix/

---

<Figure
  source="https://t.alcy.cc/moe?page=xss-fix"
  alternateSource="https://www.dmoe.cc/random.php?page=xss-fix"
  alt="随机二次元插画"
  caption="页面配图（随机生成，刷新页面可能更换；点击可放大查看）。"
  zoom={true}
/>


## 修复原则

XSS 的本质是“数据进入了代码上下文”。修复时按下面的顺序做：

1. **优先避免 HTML 拼接。** 纯文本使用 `textContent`，不使用 `innerHTML`。
2. **必须拼接时按上下文转义。** HTML 文本、HTML 属性、JavaScript 字符串、URL、CSS 各有规则。
3. **不生成内联事件处理器。** 使用 `data-*` 属性保存数据，并通过事件委托统一处理点击。
4. **对 URL 实施协议白名单。** 仅允许 `http:`、`https:`；需要图片时再允许经过校验的 `data:image/`。
5. **对输入实施约束。** 限制章节名、题目代码和班级名的长度与字符集。
6. **使用 CSP 实施纵深防御。** 即使遗漏一个转义点，也应尽量避免内联脚本执行。

<Alert variant="warning" title="分阶段实施时的优先范围" text="若暂时无法修改全部页面，应优先修复首屏无交互入口和所有教师端看板入口；这些入口影响范围最大，也最易被利用。" />

## 第一步：加固 `esc()`，补一个属性转义函数

当前 `esc()` 只处理 `&`、`<`、`>`、`"`，没有处理单引号，也不适合放入 JavaScript 字符串。建议补充一个面向 HTML 文本/属性的转义函数，并统一使用：

<CodeBlock language="javascript" filename="安全工具函数示例">

```
function escHtml(value) {
  return String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function safeUrl(value, allowDataImage = false) {
  const raw = String(value ?? '').trim();
  if (!raw) return '';
  try {
    const url = new URL(raw, window.location.origin);
    if (url.protocol === 'https:' || url.protocol === 'http:') return url.href;
    if (allowDataImage && url.protocol === 'data:' && /^image\/(png|jpeg|gif|webp);/i.test(url.pathname.slice(0, 40))) {
      return url.href;
    }
  } catch (e) {
    return '';
  }
  return '';
}
```

</CodeBlock>

`escHtml()` 用于 HTML 文本或带引号的普通 HTML 属性。它不能直接放进 `onclick` 或 `<script>` 里当作 JavaScript 转义。

## 第二步：把章节按钮改成 data-* + 事件委托

### 具体改法

不要生成 `onclick="setPrChapter('...')"`。把章节名放在 `data-chapter` 属性中，并用 HTML 属性转义。事件监听只绑定一次，放在容器初始化时。

<CodeBlock language="javascript" filename="修复后的章节栏（简化）">

```
function renderPrBar() {
  const bar = $('prBar');
  const cs = prChapters();
  bar.innerHTML = '<span class="lb">选章节</span>' +
    '<button class="qchip' + (prChapter === '' ? ' on' : '') + '" data-pr-chapter="">全部</button>' +
    cs.map(([k, n]) =>
      '<button class="qchip' + (prChapter === k ? ' on' : '') +
      '" data-pr-chapter="' + escHtml(k) + '">' +
      escHtml(k) + ' <span class="n">' + Number(n) + '</span></button>'
    ).join('');

  if (!bar.dataset.bound) {
    bar.dataset.bound = '1';
    bar.addEventListener('click', (event) => {
      const chip = event.target.closest('[data-pr-chapter]');
      if (!chip) return;
      setPrChapter(chip.dataset.prChapter || '');
    });
  }
}
```

</CodeBlock>

上述 `dataset` 读取到的是浏览器解码后的原始字符串，因此无论章节名包含引号还是尖括号都不会变成代码。`renderQuizChapBar()` 按同样方式处理：改为 `data-quiz-chapter` 属性并添加统一监听。

### 同步修改样式选择器

演示中用 CSS 的 `[onclick$=x]` 选择器隐藏了异常按钮。修复后按钮不再有 `onclick` 属性，相关选择器也应删除。任何依赖内联事件属性的样式或脚本都要一起检查。

## 第三步：看板和学情分析的输出统一转义

### `renderBoard()` 的错题归因

把 `${weakQ.name}` 改为 `escHtml(weakQ.name)`：

<CodeBlock language="javascript" filename="renderBoard 修复示例">

```
$('advice').innerHTML = `
  <li><b>重点精讲：</b>${escHtml(weakBlock.b)} 掌握率最低（${Number(weakBlock.rate)}%）...</li>
  <li><b>错题归因：</b>${escHtml(weakQ.name)} 正确率仅 ${Number(weakQ.rate)}%...</li>`
```

</CodeBlock>

更好的做法是用 `document.createElement('li')` 和 `textContent` 逐项构建，避免以后又有人误把未经处理的值拼进模板字符串。

### `renderClassAnalysis()` 的 KPI

把 `${top.length ? top[0].name : '—'}` 改为：

<CodeBlock language="javascript" filename="学情分析 KPI 修复示例">

```
const topName = top.length ? escHtml(top[0].name) : '—';
// 模板中只输出 topName
```

</CodeBlock>

同时检查 `wrong_tags` 的数据来源：服务端应对标签做白名单和默认值处理，不应接受任意字符串。

## 第四步：点击事件里的文件名也要走 data 属性

需要改的位置包括：

| 当前位置 | 推荐改法 |
| --- | --- |
| 前测选项 `pick('${esc(q.code)}')` | `data-code` 属性 + 题目容器事件委托 |
| 目标 `pickLevel('${esc(g.code)}')` | `data-goal-code` 属性 + 目标列表事件委托 |
| 学生画像 `showPortrait('${esc(st.sid)}')` | `data-sid` 属性 + 学生列表事件委托 |
| 批量选择班级 `ptToggleBatch` / `hwToggleBatch` | 用 `<input type="checkbox" data-class="...">` + `change` 事件委托 |
| 资源链接 `href="${esc(r.url)}"` | `safeUrl(r.url)`；非 http(s) 则不生成链接或显示纯文本 |
| 批阅图片 `src="'+img+'"` | `safeUrl(img, true)` 写入 DOM 属性，禁止 `javascript:` 等协议 |

统一模式如下：

<CodeBlock language="html" filename="数据属性 + 事件委托模板">

```
<ul id="goalList">
  <!-- 由脚本生成，只包含数据属性，不含内联事件 -->
  <li><button type="button" data-goal-code="目标编码">目标名称</button></li>
</ul>
```

</CodeBlock>

<CodeBlock language="javascript" filename="绑定事件">

```
document.getElementById('goalList').addEventListener('click', (event) => {
  const button = event.target.closest('[data-goal-code]');
  if (!button) return;
  pickLevel(button.dataset.goalCode);
});
```

</CodeBlock>

## 第五步：全站排查 innerHTML 并逐项修复

在源码中搜索所有可能把字符串变成 HTML 或脚本的位置：

* `innerHTML`
* `outerHTML`
* `insertAdjacentHTML`
* `document.write`
* `eval` / `new Function`
* `setTimeout` / `setInterval` 的字符串参数
* 模板字符串生成的 `onclick`、`onerror` 等属性
* `href`、`src`、`action` 等 URL 属性

处理办法：

1. 纯文字一律 `textContent`；
2. 需要结构时用 `createElement` 和 `append`；
3. 确实需要 `innerHTML` 时，只拼接固定标签和白名单组件，所有动态值都经过对应上下文的转义；
4. 不应依赖“过滤 `alert`”之类的黑名单，攻击者可通过其他方式执行脚本。

## 第六步：章节名只允许普通名字

数据库层和后端接口应对允许写入的字段做约束，例如：

* 章节名长度 1 到 40 个字符；
* 只允许汉字、字母、数字、空格和少量标点；
* 不允许 `<`、`>`、`"`、`'`、`&` 等 HTML 敏感字符；
* 题目代码只允许大写字母、数字和连字符。

即使前端已经安全渲染，服务端校验仍然必要：它可以减少数据污染，也保护其他可能读取这些字段的地方。

## 第七步：补 CSP 和安全响应头

本站页面当前没有 `Content-Security-Policy`。建议先在 Report-Only 模式观察，再逐步收紧：

<CodeBlock language="text" filename="CSP 示例（需按实际资源调整）">

```
Content-Security-Policy: default-src 'self';
  script-src 'self';
  style-src 'self' 'unsafe-inline';
  img-src 'self' data: https://q.qlogo.cn;
  connect-src 'self' https://<你的数据接口域名>;
  frame-ancestors 'none';
  base-uri 'self';
  form-action 'self'
```

</CodeBlock>

注意：

* 如果页面大量使用内联事件处理器，收紧 `script-src` 后它们会全部失效，所以必须先完成“数据属性 + 事件委托”改造；
* 应尽量移除 `'unsafe-inline'`，给必要的内联脚本加 nonce 或 hash；
* `frame-ancestors 'none'` 防点击劫持；
* 再加 `X-Content-Type-Options: nosniff`、`Referrer-Policy: strict-origin-when-cross-origin`、`Permissions-Policy` 等响应头；
* CSP 是纵深防御，不能替代修复 XSS 根因。

## 修复后的回归验证

1. 用带引号、尖括号、`</style>`、`javascript:` 等字符的测试数据，确认页面只显示文字、不改变结构；
2. 用无脚本的纯浏览器手动操作，确认章节按钮、选项、目标、学生选择功能正常；
3. 检查 Console 是否出现 CSP 报错或未捕获异常；
4. 用自动化测试或浏览器开发者工具确认 `.logo` 等关键元素没有被测试数据改变；
5. 在教师端分别打开看板、学情分析、作业批阅，确认没有新脚本执行；
6. 运行[修复验证清单](/verify/)中的全部项目。

<Alert variant="tip" title="修复建议" text="将字符串拼接 HTML 改为“数据属性 + 事件委托 + textContent”的组合，可以同时解决此类 XSS 问题并提高可维护性。不应继续通过修补内联事件处理器的方式规避问题。" />
