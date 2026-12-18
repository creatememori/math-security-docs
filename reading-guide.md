# 基础阅读指南

说明本手册涉及的浏览器、数据库、权限、XSS、RLS 等基础概念与术语。

Source: https://creatememori.github.io/math-security-docs/reading-guide/

---

<Figure
  source="https://t.alcy.cc/moe?page=reading-guide"
  alternateSource="https://www.dmoe.cc/random.php?page=reading-guide"
  alt="随机二次元插画"
  caption="页面配图（随机生成，刷新页面可能更换；点击可放大查看）。"
  zoom={true}
/>

## 系统组成：前端页面与云端数据

本平台由浏览器端页面和云端数据库两部分构成：

* **浏览器端页面**：HTML 定义内容结构，CSS 定义显示样式，JavaScript 处理用户操作和数据请求。
* **云端数据库**：存储学生名单、题目、成绩和资源文件。页面通过接口读取数据，并通过接口写回数据。

本平台未部署独立的业务后端服务器。浏览器直接使用发布密钥访问云端数据库，因此数据库侧的身份认证和行级权限控制尤为关键。

<Alert variant="note" title="界面可见性不等于权限控制" text="页面显示“教师专用”仅影响界面展示。真正的权限控制应在数据库策略或服务端完成：学生身份仅可读取规定数据，不得修改配置，也不得删除全表数据。" />

## 核心概念

### 1. 前端、后端与接口

* **前端**：在浏览器中运行的 HTML、CSS 和 JavaScript。
* **后端**：运行在服务器上的程序，负责验证身份、计算成绩和限制操作。本平台在业务层几乎没有后端，仅有云平台的数据库接口。
* **接口（API）**：前端与后端之间的访问通道。例如，读取 `students` 表时需要向指定地址发送请求，服务器返回 JSON 格式结果。

### 2. 数据表

数据库将同类数据存放在一张表中，结构类似 Excel 工作表：一行为一条记录，一列为字段。本手册涉及的 `students` 表包含 `sid`（学号）、`sname`（姓名）和 `class_name`（班级）等列。

### 3. 发布密钥（publishable key）

页面源码中包含以 `wbpk_` 开头的发布密钥。该密钥按设计允许被浏览器使用，**不能作为秘密信息**。看到密钥的人可以使用它调用接口。安全模型应为：即使密钥公开，数据库仍需依据访问者身份限制其操作范围。

### 4. 认证与授权

* **认证（Authentication）**：确认用户身份，例如账号密码、短信验证码或 OAuth 登录。
* **授权（Authorization）**：确认用户可执行的操作，例如可查看本人成绩但不能查看全班成绩，教师可编辑题目而学生不可。

本平台多处仅通过隐藏界面按钮实现控制，既缺少可靠的认证，也缺少服务端授权。

### 5. 行级安全策略（RLS）

RLS 是数据库提供的行级访问控制机制，可根据当前用户身份判断记录归属和允许操作。例如：学生仅可读取本人提交记录，教师可修改章节名，匿名用户不得删除任何行。未启用 RLS 时，数据库通常会按默认权限放行。

### 6. 分享码

分享码是访问入口的共享字符串，只能表明访问者获取了该入口，不能证明其身份。二维码、聊天记录和浏览器历史均可能泄露分享码。

### 7. 跨域资源共享（CORS）

CORS 是浏览器的跨域访问规则，用于限制其他网站读取当前域名的响应。**CORS 不是身份认证机制**。服务器可以拒绝携带陌生 `Origin` 的浏览器请求，同时仍允许直接发送 API 请求的访问者。本次测试中，携带陌生 `Origin` 的请求返回 403，但直接携带发布密钥的请求可以成功。

### 8. Web 应用防火墙（WAF）

WAF 通过规则拦截疑似攻击请求，存在误报和绕过空间。本次演示使用的纯 HTML 样式标签未被拦截；即使某种写法被拦截，攻击者仍可能更换编码或标签。**WAF 只能作为辅助防护，不能替代正确转义和服务端权限控制。**

## XSS 原理：数据被解析为代码

XSS 全称为跨站脚本攻击，是指本应作为文本处理的数据被浏览器解析为代码执行。

例如，页面显示章节名时使用了如下写法：

<CodeBlock language="javascript" filename="错误写法示意">

```
element.innerHTML = '<span>' + chapterName + '</span>'
```

</CodeBlock>

正常情况下，`chapterName` 为“函数”，浏览器显示文本“函数”。若数据库中的章节名为：

<CodeBlock language="html" filename="攻击者写入的值">

```
函数"><style>.logo{background-image:url(...)}</style><span x="
```

</CodeBlock>

则拼接后的 HTML 为：

<CodeBlock language="html" filename="浏览器解析的实际结构">

```
<span>函数"><style>.logo{background-image:url(...)}</style><span x="</span>
```

</CodeBlock>

浏览器解析时会先读取文本“函数”和提前结束的属性引号，随后将 `<style>` 标签解析为 CSS 规则并执行，从而替换页面原有 Logo。这是典型的存储型 XSS：恶意内容保存在数据库中，后续访问者打开页面时即执行，无需攻击者再次发送请求。

### 为什么 `esc()` 不足以覆盖全部场景

本平台包含 `esc()` 函数，用于将 `&`、`<`、`>`、`"` 替换为 HTML 实体，在将数据插入 HTML 文本或普通属性时有效。但 XSS 可能出现在不同输出上下文中：

| 输出位置 | 处理方式 |
| --- | --- |
| HTML 文本 | HTML 转义 |
| HTML 普通属性 | HTML 属性转义，并为属性值添加引号 |
| `<script>` 中的 JavaScript 字符串 | JavaScript 字符串转义，不能直接使用 HTML 转义 |
| 内联事件属性，如 `onclick="..."` | 同时进行 HTML 属性转义和 JavaScript 字符串转义；建议避免拼接事件处理器 |
| CSS 值 | CSS 转义，并限制允许的颜色、长度及单位等 |
| URL 的 `href`/`src` | 限制协议，禁止 `javascript:` 等危险协议 |

`esc()` 未转义单引号，也不识别 JavaScript 字符串边界。当输出位置处于引号包裹的 JavaScript 代码中时，单个引号即可提前结束字符串。更稳妥的实现是**不拼接事件处理器**，改用 `data-*` 属性保存数据，并通过统一点击监听器处理。

### 内联事件处理器的风险

`onclick="setPrChapter('章节名')"` 将数据和代码混合在同一属性中。数据中出现引号或尖括号时，可能跳出字符串或属性范围。更安全的写法如下：

<CodeBlock language="html" filename="安全的做法：只放数据，不放代码">

```
<button class="qchip" data-chapter="函数">函数</button>
```

</CodeBlock>

由 JavaScript 在父容器上添加一次事件监听：

<CodeBlock language="javascript" filename="统一事件处理">

```
bar.addEventListener('click', (event) => {
  const chip = event.target.closest('[data-chapter]')
  if (!chip) return
  setPrChapter(chip.dataset.chapter)
})
```

</CodeBlock>

此时，章节名无论包含何种字符，均仅作为 `dataset` 中的文本处理，不会被解析为可执行的 JavaScript 或 HTML。

## 浏览器端权限判断的局限性

浏览器中的 JavaScript 可被用户通过开发者工具查看、修改，或绕过页面直接发送请求。因此：

* `role=stu` 仅为网址参数，删除或修改后即可改变页面显示；
* 学生无法点击某个按钮，不代表无法直接调用相应接口；
* 前端计算的分数不可信，任何人都可以构造满分请求。

“谁可以修改哪些数据”应通过数据库策略或服务端函数实现；前端仅负责展示，不负责最终判定。

## 常见 XSS 类型与相关概念

* **存储型 XSS**：恶意数据保存至数据库，后续访问者加载页面时执行。
* **反射型 XSS**：恶意数据来自当前请求，服务端将其直接反射回页面。
* **DOM XSS**：前端 JavaScript 将不安全输入写入 `innerHTML` 等危险位置。
* **SQL 注入**：将 SQL 语句片段拼接至查询中，以操纵数据库查询。本次主要通过 REST 接口和前端渲染问题进行分析，未发现需要单独利用的 SQL 注入入口。
* **点击劫持**：将目标网站嵌入攻击者页面，诱导用户点击；缺少 `X-Frame-Options` 或 CSP `frame-ancestors` 时风险更高。

<Alert variant="tip" title="核心原则" text="发布密钥公开不代表数据库应公开；转义方式取决于输出上下文，应避免使用字符串拼接 HTML；所有可被浏览器修改的数据均不得作为权限或成绩的最终依据。" />
