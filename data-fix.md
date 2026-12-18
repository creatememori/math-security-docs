# 数据库权限收紧、受控后端与服务端判分

从确认平台能力入手，逐步收紧字段与写入权限、迁移判分逻辑、处理上传和分享码。

Source: https://creatememori.github.io/math-security-docs/data-fix/

---

<Figure
  source="https://t.alcy.cc/moe?page=data-fix"
  alternateSource="https://www.dmoe.cc/random.php?page=data-fix"
  alt="随机二次元插画"
  caption="页面配图（随机生成，刷新页面可能更换；点击可放大查看）。"
  zoom={true}
/>


## 整改目标

修复后应该满足三句话：

1. 公开密钥可以继续出现在前端，但它只能读取公开内容；
2. 学生只能读写与本人相关的数据，而且成绩由服务端计算；
3. 教师操作必须经过服务端身份验证，匿名用户不能改任何业务数据。

可以用下面的权限矩阵作为目标，而不是当前的“匿名全部可改”：

| 数据表 | 匿名 | 已登录学生 | 已认证教师 |
| --- | --- | --- | --- |
| `students`（名单） | 不返回或只返回必要字段 | 读自己 | 读所带班级，写所带班级 |
| `submissions` | 无 | 读自己的，写自己的（仅答案字段） | 读班级，审核/批注 |
| `exam_sub` | 无 | 读自己的，创建自己的答案 | 读/评分/写评语 |
| `exercise` / `questions` | 只返回题目，不返回答案 | 只返回题目，不返回答案 | 增删改 |
| `paper` | 只返回已发布且不需要保密的字段 | 读当前作业的题目 | 增删改 |
| `pretest_config` | 不直接返回内部配置 | 只返回已发布前测的题面 | 增删改 |
| `chapter` / `section` | 只读公开名称 | 只读 | 增删改 |
| `resources` | 只读公开资源 | 只读公开资源 | 增删改，上传统一走服务端 |
| `goals` | 只读公开目标 | 只读 | 增删改 |
| `checkins` / `qa_logs` | 无 | 读写自己的 | 读班级，删除需审核 |
| `submissions.wrong_tags` / `score` | 无 | 不可直接写 | 只由服务端/教师写入 |

## 第一步：确认平台是否支持 RLS

如果云数据库支持行级安全策略（通常叫 RLS、Row Security、Row Permissions 或 Policy），应优先使用平台自带能力。不同产品语法不同，但核心是：

* 为每张表开启 RLS；
* 为“匿名”“学生”“教师”分别建策略；
* 默认拒绝，只有策略明确匹配的行才允许；
* 不要把策略写成 `true`，也不要用“当前用户不是空”作为唯一条件。

下面的 SQL 只是示意，具体请按平台文档调整：

<CodeBlock language="sql" filename="RLS 策略示例（示意，不可直接复制到任意平台）">

```
-- 1. 开启 RLS
alter table chapter enable row level security;

-- 2. 任何人都可以读章节名（这是公开数据）
create policy "chapter read"
on chapter for select
to anon, authenticated
using (true);

-- 3. 只有教师可以改章节
create policy "chapter teacher write"
on chapter for all
to authenticated
using (is_teacher())
with check (is_teacher());
```

</CodeBlock>

对 `students` 这类敏感表，匿名用户不应具备全表读取权限。如果学生登录使用独立账号体系，应将账号 ID 与 `students` 行绑定；如暂无账号体系，至少不得允许匿名用户读取名单。

## 第二步：如果平台不支持 RLS，增加受控后端

如果产品当前无法配置行级权限，那么不能继续让浏览器直接使用发布密钥操作数据库。可选方案：

1. **自建轻量 API 服务**：前端只调用自己的后端；后端持有服务角色密钥，按登录身份查询数据库；对写操作做校验后再执行。
2. **云函数**：把“提交作业、计算分数、修改配置、上传资源”等操作放进云函数，前端只调用函数入口。
3. **API 网关**：对数据库接口加身份认证、请求签名、字段白名单和频率限制。

无论哪种方案，都必须满足：

* 数据库的服务角色密钥只存在服务器环境变量里，绝不出现在网页源码；
* 前端请求必须携带可验证的会话令牌；
* 服务端按令牌解析用户，而不是相信前端传来的 `role`、`sid`、`class_name`；
* 写接口校验字段、范围、业务规则和幂等性。

<Alert variant="danger" title="不得在前端保存管理员密钥" text="service role key、数据库密码和私钥均属于服务端秘密。写入 HTML、JavaScript、localStorage 或公开环境变量即等同于公开。" />

## 第三步：将判分与成绩写入迁移至服务端

建议把提交流程改成：

1. 学生选择试卷或前测，前端只显示题目，不显示答案和解析；
2. 学生提交答案到服务端函数；
3. 服务端根据试卷 ID 读取题目和标准答案，重新计算正确答案、分数、错题标签；
4. 服务端确认提交者身份、是否重复提交、是否在有效时间内；
5. 服务端写入 `submissions` 或 `exam_sub`，返回不含答案的结果；
6. 前端只展示结果，不能用浏览器计算的分数覆盖服务端结果。

<CodeBlock language="javascript" filename="服务端判分思路（伪代码）">

```
async function submitPretest(sessionToken, configId, answers) {
  const user = await verifySession(sessionToken);
  if (!user || user.role !== 'student') throw new Error('未登录');

  const config = await loadPublishedConfig(configId);
  if (!config) throw new Error('前测未发布');

  const result = gradeAnswers(config.items, answers);
  await db.insert('submissions', {
    sid: user.sid,
    class_name: user.className,
    correct_count: result.correctCount,
    score: result.score,
    answers: JSON.stringify(answers),
    wrong_tags: JSON.stringify(result.wrongTags)
  });
  return { score: result.score, correctCount: result.correctCount };
}
```

</CodeBlock>

前端提交时只发送答案和题目/试卷标识，不发送 `score`、`correct_count`、`wrong_tags` 等由服务端决定的字段。即使有人绕过页面直接调用接口，也无法伪造这些字段。

## 第四步：收紧字段与写入权限

不要给匿名用户“整表更新”的能力。按需拆成最小权限：

* 学生提交作业时，只允许向 `exam_sub` 插入或更新自己的答案字段，不允许改 `ai_score`、`teacher_score`、`final_score`、`teacher_comment`；
* 学生只能更新自己的 `answers`，不能更新别人的行；
* 教师评分和评语必须经过身份校验；
* 题目、答案、章节、前测配置的写入必须由教师或管理员角色完成；
* `submissions` 的 `score`、`wrong_tags` 只允许服务端函数写入；浏览器没有直接 UPDATE 权限。

如果数据库产品支持列级权限，也应该使用；如果只能做到行级，可以把敏感列拆到单独的、仅服务端可访问的表或视图。

## 第五步：资源上传与链接安全

建议：

1. 资源上传统一走服务端接口，限制大小、类型、数量和频率；
2. 数据库只保存经过处理的资源元数据，不把 8MB 的 data URL 长期塞进行里；
3. 如果必须保存图片 data URL，应限制 MIME 类型为安全图片类型，并校验图片头；
4. 页面渲染 `href` 时只允许 `http:` 和 `https:`，禁止 `javascript:`、`data:`（非图片）和协议相对的危险地址；
5. 对外部链接加上 `rel="noopener noreferrer"`，防止新窗口反向控制页面。

## 第六步：将分享码从权限机制改为访问入口

分享码可以继续用于限制页面发放，但不能用于保护数据。建议：

* 明确分享码仅作入口筛选，不作为身份；
* 定期轮换分发给不同班级或场景的分享码；
* 如果分享码泄露，更新二维码和入口链接；
* 数据接口必须独立做认证和授权，不能因为页面有分享码就放宽权限。

## 分步迁移顺序

1. 先备份完整数据库，记录当前表结构和策略状态；
2. 在测试环境配置 RLS 或后端，至少覆盖 `students`、`submissions`、`exam_sub`、`chapter`、`pretest_config`；
3. 使用匿名、学生和教师三种身份分别执行[修复验证方案](/verify/)；
4. 确认正常业务不受影响后，再切换生产环境；
5. 旧数据中可能已存在恶意内容，切换后要一起清理和校验。

<Alert variant="warning" title="权限收紧前先在测试环境验证" text="启用 RLS 前，应先在测试环境检查页面加载是否正常。将可读表改为禁止读取可能导致学生端或教师端显示异常。应按业务表逐表收紧，并使用自动化测试覆盖。" />
