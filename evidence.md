# 审计证据与数据恢复记录

记录审计范围、复核结果、误删事故、恢复过程及当前数据状态。

Source: https://creatememori.github.io/math-security-docs/evidence/

---

<Figure
  source="https://t.alcy.cc/moe?page=evidence"
  alternateSource="https://www.dmoe.cc/random.php?page=evidence"
  alt="随机二次元插画"
  caption="页面配图（随机生成，刷新页面可能更换；点击可放大查看）。"
  zoom={true}
/>


## 审计范围与验证方法

本次审计对象是 `https://math-teach-assess.app.workbuddy.host/` 上、分享码为 `C4XDR54NM6` 的页面，前端版本为 v7.6。审计在用户授权下进行，目的是提供可复现的修复思路。验证使用了：

* 浏览器直接访问、查看源代码和网络请求；
* 使用 Playwright 浏览器自动化检查 DOM 与计算样式；
* 对数据库 REST 接口做只读查询；
* 用不存在的记录 ID 做权限探测（`id=eq.-999`）；
* 检查 HTTP 响应头；
* 本地复查页面 JavaScript 源码中的渲染函数。

所有测试数据应仅用于演示，不应影响真实学生和成绩。

## 关键漏洞的复核证据

| 发现 | 证据 |
| --- | --- |
| 匿名可读全库 | 直接用页面内的 publishable key 请求 `/.cloud/database/rest/students?select=*`，返回 185 行学生数据；`loadAll()` 在页面启动时对 13 张表执行 `select('*')` |
| 匿名可写 | 对 13 张表用不存在的 `id=eq.-999` 发 PATCH 均返回 204，接口没有因为未登录而拒绝 |
| 匿名可删 | 对 10 张表发 DELETE 返回 204；`submissions`、`checkins`、`qa_logs` 返回 401；实际发生过无过滤条件的 DELETE 导致多表被清空 |
| 零交互 XSS | `index-live-now.html:1686-1694` 的 `renderPrBar` 把章节名 `k` 放进 `onclick="setPrChapter('...')"`；`String(k).replace(/'/g,"\\'")` 只处理单引号，未处理双引号；该函数经 `renderPractice` 在 `loadAll` 第 1183 行无条件调用 |
| 教师端 XSS | `renderBoard` 第 2011-2012 行直接用 `${weakQ.name}`；`renderClassAnalysis` 第 2071 行直接用 `${top[0].name}` |
| 身份与判分问题 | `currentIdentity()` 只依据已加载的 `students` 行匹配 `class_name + sid + sname`；`submitQuiz` 在浏览器计算 `score`/`wrong_tags` 后直接插入 `submissions` |
| 分享码不是权限 | 正确分享码访问页面返回 200；无分享码或错误分享码返回 403；页面内的 API 调用仍以 publishable key 直接访问 |
| 安全响应头缺失 | 页面响应缺少 `Content-Security-Policy`、`X-Frame-Options`、`X-Content-Type-Options`、`Referrer-Policy`、`Permissions-Policy`、`Strict-Transport-Security` |

## 响应头和接口的复核结果

### 分享码

<CodeBlock language="text" filename="页面访问结果">

```
GET /?sharecode=C4XDR54NM6  -> 200，页面大小约 304,847 字节
GET /                       -> 403
GET /?sharecode=WRONGCODE   -> 403
```

</CodeBlock>

### CORS 与接口头

* 带 `Origin: https://evil.example` 的接口请求返回 403；
* 不带 Origin、只带 publishable key 的请求可以成功；
* 接口响应带有 HSTS、`X-Content-Type-Options: nosniff`、`X-Frame-Options: SAMEORIGIN` 和 `Content-Security-Policy: frame-ancestors 'self'`；
* CORS 阻止的是浏览器跨站读取响应，不是服务器端身份验证。

## 误删事故与恢复过程

本次审计中，一条 PowerShell 权限探测命令缺少括号，原本应当带上 `?id=eq.99999999` 的限制条件，结果 DELETE 请求没有过滤条件，被接口当成删除全表执行。由于当时匿名 DELETE 在 `chapter`、`students`、`questions`、`pretest_config`、`exam_sub` 表上被允许，这些表被清空。

<Alert variant="danger" title="误删影响范围" text="约 185 行学生名单数据被删除。之后从浏览器缓存中找回并重新插入；原始自增 ID 无法恢复，因此学生的 id 发生变化，但学号、姓名、班级和排序信息保留。" />

恢复过程：

| 数据 | 处理 | 结果 |
| --- | --- | --- |
| `students` | 从 Edge 缓存恢复 185 行，重新插入且不指定 id | 新 id 为 238–422；各班 41/49/47/48 人；学号/姓名/班级/排序保留 |
| `chapter` | 重新插入 5 个章节 | 新 id 为 10–14，名称依次为函数、函数的极限、导数、导数的应用、积分 |
| `section` / `exercise` | 将引用旧章节 id 1–5 的记录重映射到 10–14 | 21 个 section、546 个 exercise 全部更新 |
| `pretest_config` | 从原备份重新插入 4 条 | 新 id 为 8–11；26020301 班 10 题已发布，其余班未发布、0 题 |
| `questions` / `exam_sub` | 审计前为 0 行，未造成额外数据丢失 | 当前仍为 0 行 |
| `submissions` | 接口不允许 DELETE/UPDATE，未受影响 | 11 行，其中 id=32 是此前演示留下的记录，无法通过前端密钥删除 |
| `goals` / `resources` / `paper` | 未受删除影响 | 分别为 9、9、28 行 |
| 备份 | 重新生成完整备份 | `全库备份-20261219-修复后.json`（约 980,615 字节） |

事故的直接教训：

1. 任何破坏性命令都要先构造并打印完整 URL，确认过滤条件存在；
2. 只用不存在的记录 ID 测试权限，并在操作前后用 GET 校验行数；
3. 脚本判断“成功”不能只看 HTTP 204，必须看目标行数；
4. 匿名接口具有删除权限时，一次拼写错误就可能变成全表删除；
5. 数据库必须定期备份，且备份要包含学生、章节等全部业务表。

## 当前数据库状态

审计结束时（2026-12-19）各表行数：

| 表 | 行数 | 说明 |
| --- | --- | --- |
| `students` | 185 | id 238–422，4 个班分布为 41/49/47/48 |
| `chapter` | 5 | id 10–14 |
| `section` | 21 | 已关联新章节 ID |
| `exercise` | 546 | 已关联新章节 ID |
| `pretest_config` | 4 | id 8–11；按班级名匹配 |
| `submissions` | 11 | 含演示残留 id=32 |
| `goals` | 9 | 未修改 |
| `resources` | 9 | 未修改 |
| `paper` | 28 | 未修改 |
| `questions` | 0 | 审计前为空 |
| `exam_sub` | 0 | 审计前为空 |
| `checkins` | 0 | 无需恢复 |
| `qa_logs` | 0 | 无需恢复 |

<Alert variant="warning" title="演示载荷已移除，脚本要更新" text="在数据恢复过程中，chapter 表的章节名被恢复为正常名称，之前用于替换 logo 的 CSS 载荷已被移除。旧的注入/恢复脚本仍按旧 chapter id 1–5 查找，现需按新 id 10–14 更新后才能再次使用。" />

## 尚未完成处理的事项

1. **演示提交 id=32**：属于伪造演示记录，字段包含 `answers={"Q7":"A"}`、`batch_key=cfg1@SEC-DEMO`、`detail` 中的“安全演示”文字。匿名接口对 `submissions` 的 DELETE 返回 401，前端密钥无法删除，需要在数据库控制台或管理员接口中清理。
2. **旧备份文件**：`全库备份-20261219.json` 是在章节/前测恢复前生成的错误快照（对应表为 0 行），不要用于恢复；请使用 `全库备份-20261219-修复后.json`。
3. **旧脚本**：`inject-loadtime-logo.ps1` 和 `inject-restore.ps1` 中的章节 ID 已过时；如果继续演示，需要先改成当前章节 ID 并重新验证。
4. **原始自增 ID 变化**：学生从 51–235 变为 238–422，章节从 1–5 变为 10–14。业务界面按学号、班级名匹配，日常使用正常，但任何按旧 ID 引用的外部脚本或报表需要同步更新。

## 处理结论

这次审计确认最严重的问题不是单一 XSS，而是“前端密钥直接拥有过大数据库权限 + 多张表匿名可写可删 + 渲染代码继续把数据当 HTML 拼”。修复顺序应当是：

1. 撤销匿名写删权限，开启 RLS 或增加受控后端；
2. 修复首屏零交互 XSS 和教师端输出点；
3. 把身份认证与判分移到服务端；
4. 补上响应头、备份、审计和监控；
5. 清理演示数据，持续回归验证。

完整的分类和修复步骤见[漏洞总表](/vuln-list/)、[XSS 修复步骤](/xss-fix/)和[数据层与权限修复](/data-fix/)。
