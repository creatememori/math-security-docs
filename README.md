# 数学平台安全审计与修复手册

面向高职数学教学评一体化平台 v7.6 的安全审计文档站点，使用 Astro 与 Stratus 文档模板构建。内容涵盖已确认漏洞、影响范围、修复步骤、验证方法、补充风险与数据恢复记录。

## 本地预览

```bash
npm ci
npm run dev
```

打开 <http://127.0.0.1:4321/math-security-docs/>。Windows 也可直接双击 `start-preview.cmd`。

## 构建与检查

```bash
npm run build
npm run check
npm run preview
```

构建产物输出到 `dist/`，包含静态页面、Pagefind 搜索索引、`sitemap-index.xml`、`robots.txt`、`llms.txt` 与 Markdown 版本页面。`npm run preview` 默认在 <http://localhost:4321/math-security-docs/> 提供预览。

## 内容结构

- `src/content/docs/`：15 篇中文文档。
- `src/content/pages/index.md`：中文首页。
- `src/data/sidebar.json`：侧边栏分组与排序。
- `src/data/theme.json`：主题配色（粉色与紫色）。
- `src/data/header.json`、`footer.json`、`seo.json`：站点标识、页脚与 SEO。
- `src/assets/images/logo/qq-logo.jpg`、`public/favicon.*`：站点图标。

## 部署到 GitHub Pages

站点按项目仓库路径配置，仓库名为 `math-security-docs`，公开访问地址为 <https://creatememori.blog/math-security-docs/>（`creatememori.github.io/math-security-docs/` 会跳转到该地址）：

- `site.config.mjs` 中的 `SITE_URL` 和 `BASE_PATH` 控制站点地址与子路径。
- 构建产物发布到 `gh-pages` 分支，仓库在 GitHub Settings → Pages 中将 Source 设为 **Deploy from a branch**，分支选择 `gh-pages`、目录选择 `/ (root)`。
- 更新内容后执行 `npm run build`，再把 `dist/` 中的文件提交并推送到 `gh-pages` 分支即可。分支根目录需要保留 `.nojekyll` 文件。

## 模板来源

基于 CloudCannon 的 Stratus Astro 文档模板，保留原有 MIT 许可。
