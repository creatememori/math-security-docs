# 数据过度下发：前端可获取的敏感信息分析

列出页面启动时获取的学生名单、答案、成绩、评语和日志等数据，并说明最小化下发方案。

Source: https://creatememori.github.io/math-security-docs/exposure/

---

<Figure
  source="https://t.alcy.cc/moe?page=exposure"
  alternateSource="https://www.dmoe.cc/random.php?page=exposure"
  alt="随机二次元插画"
  caption="页面配图（随机生成，刷新页面可能更换；点击可放大查看）。"
  zoom={true}
/>


## 页面加载阶段获取多张业务表数据

`loadAll()` 在页面启动时并行读取 13 张表：

<CodeBlock language="javascript" filename="site-src/index-live-now.html 1173-1178 行（简化）">

```
const [qs, ss, stu, gl, ci, qa, rs, ch, se, ex, pa, es, ptc] = await Promise.all([
  safeQuery('questions', 'sort_no'),
  safeQuery('submissions', 'submitted_at'),
  safeQuery('students', 'sort_no'),
  safeQuery('goals', 'sort_no'),
  safeQuery('checkins', 'created_at'),
  safeQuery('qa_logs', 'created_at'),
  safeQuery('resources', 'id'),
  safeQuery('chapter', 'sort_no'),
  safeQuery('section', 'sort_no'),
  safeQuery('exercise', 'sort_no'),
  safeQuery('paper', 'id'),
  safeQuery('exam_sub', 'submitted_at'),
  safeQuery('pretest_config', 'id')
])
```

</CodeBlock>

对大多数表，`safeQuery()` 直接执行 `select('*')`，也就是把全部列、全部行取回来。只有 `exam_sub` 表为了首屏速度先取除了图片之外的列；但图片并没有被保护，页面在需要展示时仍可以按 `id` 单独读取 `images` 字段，而匿名用户同样拥有读取权限。

任何能够打开页面的人，其浏览器内存中均已包含**全部学生名单、历史提交、答案、分数、教师评语、学习目标、资源、题库和试卷**，区别仅在于页面是否将其显示。

## 可获取的数据范围

| 表 | 敏感字段 | 可能造成的后果 |
| --- | --- | --- |
| `students` | 学号、姓名、班级 | 身份信息泄露、被用于冒充、名单被批量收集 |
| `submissions` | 学号姓名、答案、正确题数、分数、错题详情、提交时间 | 成绩与学习情况暴露，可能被用于比较、羞辱或骚扰 |
| `exam_sub` | 作业答案、手写解答图片、AI 评分、教师评语、最终分数 | 作业与手写图片泄露，隐私风险更高 |
| `pretest_config` | 前测题目列表、发布状态、班级配置 | 考试安排提前泄露，可被恶意改题 |
| `exercise` / `questions` | 题干、选项、标准答案、解析 | 答案提前泄露，学习评价失效 |
| `paper` | 试卷题目、题目快照 | 作业与考试内容泄露 |
| `resources` | 资源标题、链接、描述、上传的文件数据 | 链接被替换、文件数据被读取 |
| `qa_logs` | 学生向 AI 助教提出的问题 | 提问内容可能包含个人信息或学习困难 |
| `checkins` | 打卡记录 | 学习行为与目标暴露 |

<Alert variant="warning" title="学生数据的隐私影响" text="学号、班级、成绩、作业图片、与 AI 助教的对话和教师评语组合后，可判断学生的学习情况、薄弱点和行为习惯。此类数据即使不含身份证号，也属于应受保护的敏感信息。" />

## 前端隐藏不能阻止客户端访问

页面通过 `role=stu` 隐藏教师功能，通过折叠面板隐藏分析图表。但开发者工具、浏览器内存、网络面板和页面脚本均可读取已获取的数据。基本原则是：**数据一旦发送至浏览器，访问者即可获取。**

因此，不应在获取全量数据后再通过 JavaScript 过滤“仅显示本人”。应在数据库层按用户返回数据，例如：

<CodeBlock language="sql" filename="RLS 策略思路（示意）">

```
-- 学生只能读取自己的提交
create policy "students read own submissions"
on submissions for select
using (auth.uid() = student_user_id);
```

</CodeBlock>

实际平台语法可能不同，但原则相同：**先验证身份，再决定返回哪些行和哪些列**，而非将整张表返回给所有访问者。

## 标准答案与判分规则直接下发至客户端

前测、练习和试卷会把标准答案、解析、选项一起返回给浏览器，因为前端需要即时判分：

* `exercise` 表包含 `answer`、`analysis`；
* `pretest_config.items` 中包含题目配置，前端据此显示；
* `paper.ex_snapshot` 保存试卷题目快照；
* 提交时由前端比较作答与答案，计算 `score`、`correct_count`、`wrong_tags`。

这带来三个问题：

1. 学生打开开发者工具即可查看答案和解析，考试失去意义；
2. 前端判分逻辑可被修改，或直接写数据库；
3. 错题标签由前端生成，可被伪造成任意内容，进而污染教师分析甚至触发 XSS。

## 分享码、二维码与 URL 不具备权限控制作用

入口网址中的分享码是共享字符串，可能出现在二维码、聊天记录、浏览器历史和截图中。分享码用于限制页面文件的获取，不能识别访问者身份。

需要明确：

* 分享码错误时页面返回 403，数据库接口不检查分享码；
* 正确分享码会返回完整 HTML，任何获取 HTML 的人员均可看到前端密钥和接口地址；
* 如果分享码泄露，应该轮换，但轮换分享码不能解决数据库权限问题。

## 日志与审计信息可被读取

当前没有一个可靠的“服务端操作日志”记录谁在什么时间改了什么数据。数据库只保存当前值，不保留修改历史。发生的篡改、误删或批量读取，事后很难追溯：

* 学生成绩被改，无法知道是谁在什么时候改的；
* 错题标签被污染，无法还原到修改前；
* 资源链接被替换，无法确定修改来源；
* 数据被批量导出，无法发现和阻断。

## 整改方案：最小化数据下发与字段级权限

1. **按需取数。** 学生端仅获取本人相关行和公开展示所需列；教师端也应按班级和权限取数，不得整库下发。
2. **敏感字段分级。** 答案、解析、教师评语、作业图片不应在未授权时返回。
3. **敏感操作走服务端。** 判分、成绩写入、错题标签生成由服务端完成，数据库限制浏览器直接写入。
4. **开启 RLS。** 至少在 `students`、`submissions`、`exam_sub` 等表上限制匿名读取。
5. **日志和告警。** 记录读取、修改、删除事件，异常批量请求触发告警。
6. **隐私最小化。** 页面不需要的字段不要查，不需要的图片不要加载，不需要保留的历史数据不要长期保留。

<Alert variant="note" title="页面加载性能不能以全量数据下发为代价" text="将 13 张表一次性读取到浏览器可能缩短首屏时间，但会显著增加安全风险。前端加载速度与数据最小化之间需要平衡；对敏感表，应以受控请求替代全量数据下发。" />
