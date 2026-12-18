# 身份认证、判分逻辑与业务权限缺陷

分析学号姓名冒用、前端判分、教师功能缺少服务端校验及上传接口滥用问题，并给出整改方案。

Source: https://creatememori.github.io/math-security-docs/business-logic/

---

<Figure
  source="https://t.alcy.cc/moe?page=business-logic"
  alternateSource="https://www.dmoe.cc/random.php?page=business-logic"
  alt="随机二次元插画"
  caption="页面配图（随机生成，刷新页面可能更换；点击可放大查看）。"
  zoom={true}
/>


## 身份认证缺陷：仅凭学号与姓名即可冒用身份

页面关于“我是谁”的判断集中在几个函数里：

<CodeBlock language="javascript" filename="site-src/index-live-now.html 1368-1387 行（简化）">

```
function onSidInput() {
  const sid = $('stuSid').value.trim();
  const s = students.find(x => x.sid === sid);
  if (s) $('stuName').value = s.sname;
}

function currentIdentity() {
  const cls = $('stuClass').value;
  const sid = $('stuSid').value.trim();
  const sname = $('stuName').value.trim();
  if (!cls || !sid || !sname) return null;
  if (!students.some(x => x.class_name === cls && x.sid === sid && x.sname === sname)) return null;
  return { cls, sid, sname };
}
```

</CodeBlock>

这段逻辑有几个特点：

* 它只是在本地数组 `students` 里查一查，没有向服务器验证身份；
* 输入学号会自动填上姓名，等于把“姓名”这个验证要素也交给了攻击者；
* 学生名单在页面打开时就已经全部下载到了浏览器；
* 任何能修改 DOM 或直接构造请求的人都可以提交任意班级、学号、姓名的组合。

### 利用方式

* **冒充同学**：知道对方的学号姓名后，用对方身份提交作业、前测、打卡或提问。
* **隐藏自身记录**：修改本人学号或姓名，使教师无法对应记录。
* **污染名单**：匿名插入虚假学生或修改真实学生的班级。
* **查看他人记录**：页面先将全部提交和作业下载到本地，再按当前身份展示；接口层没有“仅可查看本人”的限制。

<Alert variant="warning" title="自动填充姓名表明名单可公开查询" text="页面能根据学号找到姓名，仅说明名单可被公开查询，不能证明输入者本人身份。身份认证至少需要一个仅本人知晓的凭证，并由服务端验证。" />

## 前端判分：修改接口数据即可篡改成绩

前测提交代码在浏览器里完成判分：

<CodeBlock language="javascript" filename="site-src/index-live-now.html 1823-1852 行（简化）">

```
let ok = 0, score = 0;
// 逐题比较作答与答案
// ...
const wrongTags = [];
// 根据错题生成标签
const payload = {
  answers: JSON.stringify(ans),
  correct_count: ok,
  score,
  detail: JSON.stringify(detail),
  wrong_tags: JSON.stringify(wrongTags),
  // ...
};
// 直接向 submissions 表插入
```

</CodeBlock>

作业提交、AI 评分展示、教师批阅等流程也有类似问题：客户端持有标准答案，判分结果直接随请求提交。攻击者可以：

* 修改脚本或重放请求，写入任意 `score`、`correct_count`；
* 伪造 `wrong_tags`，把教师学情分析引向错误结论；
* 构造不存在的提交记录，污染平均分、及格率和班级看板；
* 将本人或他人的历史成绩修改为满分。

这些数据一旦写入，老师看到的统计结果就是“伪造后的数据”。对于一个教学评价平台，这直接影响成绩可信度和教学决策。

## 作业与教师批阅逻辑的权限缺陷

作业流程同样把关键内容放在客户端：

* `paper.ex_snapshot` 保存题目和答案快照，浏览器可以读到；
* `exam_sub` 保存学生答案、图片、AI 评分和教师评分；
* 批阅页面由前端计算总分、统计待批数量；
* 教师评语和分数通过匿名接口写回。

这意味着攻击者可以：

* 修改本人作业分数或教师评语；
* 插入虚假作业提交，增加教师批改负担；
* 修改 `images` 字段，在教师打开答卷时触发图片地址类 XSS；
* 修改 `wrong_tags`，污染作业分析和图表。

## 教师 OAuth 的适用范围

页面确实实现了教师 OAuth 登录，但只在大文件上传时使用：

* 上传小文件（小于等于 8MB）时，页面把文件读成 data URL，直接匿名写入 `resources`；
* 只有大文件才要求 OAuth 会话，通过云端对象存储获取有效期约 1 小时的签名地址；
* 普通的题目编辑、章节编辑、学生管理、成绩修改、前测配置都不要求 OAuth。

所以“教师登录”并没有成为数据修改的安全边界。即使 OAuth 本身实现正确，攻击者也可以绕过它直接操作数据库表。

## 上传接口的滥用风险

`uploadResourceFile()` 允许匿名把 8MB 以内的文件转成 data URL 写入数据库。攻击者可以：

* 写入大量垃圾文件，快速增大数据库体积；
* 上传伪装成教学资源的 HTML 或脚本内容；
* 把资源链接改成 `javascript:` 或钓鱼网址，诱导教师或学生点击；
* 通过修改资源标题和描述插入恶意内容。

这不是最高的风险点，但属于“匿名写权限”的下游后果，修复权限后应自然消失。

## 整改方案：身份认证、判分与教师功能迁移至服务端

### 身份：增加服务端会话

1. 使用服务端签发的会话或令牌，不能只靠“班级 + 学号 + 姓名”；
2. 学生登录后由服务端将身份绑定到数据库策略，例如 `student_id` 仅可读写本人记录；
3. 教师身份使用服务端校验的 role/claim，而不是网址参数；
4. 学号输入自动填充姓名可以作为便利功能，但不能作为认证依据。

### 判分：服务端计算分数

1. 标准答案和解析不要发到学生端；判分在服务端完成；
2. 判分结果、错题标签、成绩由服务端函数写入，浏览器不能直接写入这些字段；
3. 服务端校验题目是否属于当前试卷、学生是否已完成作答、重复提交如何覆盖；
4. 为提交操作增加幂等键和频率限制，防止批量伪造。

### 教师功能：服务端校验角色

1. 把教师 CRUD 改为受保护的接口或服务端函数；
2. 数据库表对匿名用户撤销 INSERT、UPDATE、DELETE；
3. 教师 OAuth 成功后签发可验证的会话，所有教师操作都检查；
4. 资源上传统一走服务端，限制类型、大小、数量，并做内容类型检测。

### 业务数据：按角色最小权限

1. 对分数、评语、统计结果增加服务端计算和交叉核对；
2. 对学生提交记录保留原始答案与修改历史，便于追溯；
3. 对异常分数（例如满分但答案为空）建立告警。

<Alert variant="danger" title="前端计算的分数不能作为最终成绩" text="浏览器中计算的分数、生成的标签和判断的身份仅属于界面状态，不能作为最终数据。必须由服务端重新计算并验证后写入。" />
