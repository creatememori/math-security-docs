# 修复验证方案

按匿名、学生、教师三类身份逐项验证权限、XSS、判分、上传、备份和发布流程，并记录证据。

Source: https://creatememori.github.io/math-security-docs/verify/

---

<Figure
  source="https://t.alcy.cc/moe?page=verify"
  alternateSource="https://www.dmoe.cc/random.php?page=verify"
  alt="随机二次元插画"
  caption="页面配图（随机生成，刷新页面可能更换；点击可放大查看）。"
  zoom={true}
/>


## 验证方案使用方法

下面每一组都应在**测试环境**先做。涉及写接口的检查只操作不存在的记录（例如 `id=eq.-999`），不要用真实数据做删除实验。每次操作后都用 GET 读取实际结果，不只看脚本打印的“成功”。

## 一、页面与响应头

* [ ] 打开正确分享码页面，浏览器控制台没有未捕获错误；
* [ ] 响应头存在 `Content-Security-Policy`、`X-Content-Type-Options`、`X-Frame-Options`、`Referrer-Policy`；
* [ ] 页面在 CSP Report-Only 模式下没有大量违规报告；
* [ ] 错误分享码或无分享码访问不会返回数据，且不会泄露内部报错；
* [ ] 页面资源加载正常，搜索、导航和返回按钮可用。

检查响应头的命令示例：

<CodeBlock language="bash" filename="检查响应头">

```
curl -I "https://your-site.example/?sharecode=YOUR_CODE"
```

</CodeBlock>

确认输出中有安全响应头。若站点部署在 CDN 后面，还要检查 CDN 是否覆盖了源站响应头。

## 二、无需用户交互的 XSS 入口

* [ ] 在章节名中写入测试字符串 `x"><style>body{outline:3px solid red}</style><span a="`，刷新页面后不出现红色边框或页面结构变化；
* [ ] 章节按钮点击正常，控制台没有脚本错误；
* [ ] 在题目代码、目标代码、学生学号等字段写入带引号/尖括号的测试值，页面只显示文字；
* [ ] 在教师看板添加一个测试错题标签（如 `"><img src=x onerror=alert(1)>`），页面不执行脚本；
* [ ] 在学情分析中检查 KPI 和图表标签只显示文本；
* [ ] 检查 `renderPrBar`、`renderQuizChapBar`、`renderBoard`、`renderClassAnalysis` 对应的源码已不再拼接可执行字符串；
* [ ] 所有内联事件属性已经移除，改用数据属性加事件委托。

更简单的验证方法：用浏览器开发者工具搜索页面 DOM 中是否出现用户数据带来的 `<script>`、`<style>`、`<img>` 或新的 `on*` 属性。

## 三、需要用户交互的 XSS 入口

* [ ] 前测选项、目标选择、学生画像三个入口点击正常，且没有脚本执行；
* [ ] 资源链接只接受 `http(s)://`，`javascript:` 链接点击无效；
* [ ] 批阅页的图片地址限制为安全图片协议，不加载未知脚本；
* [ ] 批量选择班级时不依赖内联 `onchange` 中的 JS 字符串；
* [ ] 在测试数据中加入 `');alert(1);//` 等字符串，确认只显示为文本。

## 四、数据权限

先确认匿名密钥是否存在：

<CodeBlock language="bash" filename="匿名写入探测示例（仅测试环境）">

```
curl -i -X PATCH "https://your-api.example/rest/students?id=eq.-999" \
  -H "x-wb-webapp-access-key: <publishable-key>" \
  -H "Content-Type: application/json" \
  --data '{"sname":"x"}'
```

</CodeBlock>

修复后预期：

* [ ] 匿名对 `students`、`chapter`、`pretest_config`、`exercise` 等保护表的写入被拒绝（401/403）；
* [ ] 匿名读取 `students` 名单被拒绝或只得到最少字段；
* [ ] 匿名读取 `submissions`、`exam_sub` 中他人数据被拒绝；
* [ ] 匿名删除任何业务表均被拒绝；
* [ ] 学生仅可读取本人记录，不得修改成绩、评语和标准答案；
* [ ] 教师接口要求有效会话令牌，伪造前端 `role=tea` 无效；
* [ ] RLS 已开启，且没有 `using (true)` 这类过度宽松策略；
* [ ] 数据库的行数在测试前后保持一致（除了预期插入的测试行）。

## 五、身份和判分逻辑

* [ ] 只输入学号不会自动显示姓名，或姓名仅作为显示提示而不作为认证依据；
* [ ] 不输入密码无法以他人身份提交；
* [ ] 提交答案时浏览器不发送正确答案、分数或错题标签；
* [ ] 修改请求中的 `score`、`correct_count`、`wrong_tags` 不会改变服务端评分；
* [ ] 重复提交有明确规则，不能无限刷分；
* [ ] 服务端返回的结果与手动计算一致。

## 六、上传与资源链接

* [ ] 匿名不能向 `resources` 写入数据；
* [ ] 上传接口限制文件大小、类型和频率；
* [ ] 图片 data URL 只允许安全图片 MIME 类型；
* [ ] 资源链接渲染后不出现 `javascript:` 协议；
* [ ] 删除资源需要教师权限。

## 七、备份与恢复

* [ ] 最新全量备份包含所有业务表，行数与在线数据一致；
* [ ] 备份文件加密且仅管理员可读取；
* [ ] 在测试环境恢复备份后，学生端和教师端都能正常加载；
* [ ] 恢复后检查章节、题目、试卷、前测配置的外键关系；
* [ ] 恢复脚本对“0 行受影响”给出明确失败提示；
* [ ] 定期演练，记录恢复耗时和负责人。

## 八、审计与运营

* [ ] 管理员登录、内容修改、提交和评分会产生日志；
* [ ] 大批量删除或导出触发告警；
* [ ] 分享码可以轮换，旧分享码失效；
* [ ] 教师权限按班级最小化；
* [ ] 第三方依赖没有已知高危漏洞。

## 九、回归验证与发布

* [ ] 自动化测试覆盖匿名/学生/教师三类身份；
* [ ] 发布前执行 `npm run check`（如果使用本模板文档站）；
* [ ] 生产发布前做数据库备份；
* [ ] 发布后 24 小时内关注控制台错误、CSP 报告和后端告警。

<Alert variant="tip" title="验证结果需留存证据" text="应记录每项检查的实际结果（状态码、行数、截图、日志），不能仅凭主观判断。修复报告需明确说明各项验证依据。" />
