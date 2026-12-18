---
_schema: default
title: 数学平台安全漏洞修复手册
description: '高职数学教学评一体化平台 v7.6 安全漏洞修复手册：汇总匿名读写、存储型 XSS、身份冒用和客户端判分问题的成因、影响、整改顺序与验证方法。'
pageSections:
  - _component: page-sections/heroes/hero-center
    sectionLabel: 数学平台安全漏洞修复手册
    eyebrow: v7.6 漏洞修复与整改说明
    eyebrowShowDot: true
    heading: '安全漏洞修复与<span class="highlight">整改说明</span>'
    headingLevel: h1
    subtext: '本手册依据高职数学教学评一体化平台 v7.6 的审计结果，说明匿名数据库访问、存储型 XSS、身份冒用与客户端判分等问题的成因、影响和整改方法，并补充上线前的风险控制要求。'
    alignmentHorizontal: start
    buttonSections:
      - _component: building-blocks/core-elements/button
        text: 查看整改概要
        hideText: false
        link: /overview/
        iconName: arrow-right
        iconColor: default
        iconPosition: after
        variant: primary
        size: md
      - _component: building-blocks/core-elements/button
        text: 查阅基础概念
        hideText: false
        link: /reading-guide/
        iconName: ''
        iconColor: default
        iconPosition: before
        variant: secondary
        size: md
    maxContentWidth: 2xl
    paddingHorizontal: none
    paddingVertical: lg
    colorScheme: inherit
    lockColorScheme: false
    backgroundColor: base

  - _component: page-sections/explainers/stats
    sectionLabel: 关键数据
    eyebrow: ''
    heading: ''
    headingLevel: h2
    alignmentHorizontal: start
    subtext: ''
    stats:
      - number: 13
        prefix: ''
        suffix: ''
        label: 张业务表
        sublabel: 需收紧匿名读写删权限
      - number: 3
        prefix: ''
        suffix: ''
        label: 项 P0 级整改
        sublabel: 权限收紧、XSS 修复与整库备份
      - number: 185
        prefix: ''
        suffix: ''
        label: 条学生记录
        sublabel: 曾发生误删并恢复；整改前必须整库备份
      - number: 6
        prefix: ''
        suffix: ''
        label: 项安全响应头
        sublabel: CSP、X-Frame-Options 等
    layout: tiles
    dividers: false
    maxContentWidth: 2xl
    paddingHorizontal: none
    paddingVertical: lg
    colorScheme: inherit
    lockColorScheme: false
    backgroundColor: base

  - _component: page-sections/collections/card-collection
    sectionLabel: 手册目录
    eyebrow: ''
    heading: 文档结构
    headingLevel: h2
    alignmentHorizontal: start
    subtext: ''
    items:
      - image: ''
        imageAlt: ''
        link: /overview/
        contentSections:
          - _component: building-blocks/core-elements/heading
            text: 安全漏洞与整改概要
            level: h3
            size: xs
            iconName: arrow-right
            iconPosition: after
          - _component: building-blocks/core-elements/simple-text
            text: 汇总漏洞、影响范围、整改优先级和验证要求。
            size: sm
      - image: ''
        imageAlt: ''
        link: /reading-guide/
        contentSections:
          - _component: building-blocks/core-elements/heading
            text: 基础阅读指南
            level: h3
            size: xs
            iconName: arrow-right
            iconPosition: after
          - _component: building-blocks/core-elements/simple-text
            text: 说明浏览器、数据库、XSS、权限和 RLS 等基础概念。
            size: sm
      - image: ''
        imageAlt: ''
        link: /vuln-list/
        contentSections:
          - _component: building-blocks/core-elements/heading
            text: 漏洞清单与风险分级
            level: h3
            size: xs
            iconName: arrow-right
            iconPosition: after
          - _component: building-blocks/core-elements/simple-text
            text: 按风险级别列出漏洞、影响内容及整改章节。
            size: sm
      - image: ''
        imageAlt: ''
        link: /other-risks/
        contentSections:
          - _component: building-blocks/core-elements/heading
            text: 补充风险与整改建议
            level: h3
            size: xs
            iconName: arrow-right
            iconPosition: after
          - _component: building-blocks/core-elements/simple-text
            text: 说明登录、越权、注入、上传、CSRF 和供应链等风险的整改建议。
            size: sm
      - image: ''
        imageAlt: ''
        link: /xss-fix/
        contentSections:
          - _component: building-blocks/core-elements/heading
            text: XSS 修复：替换不安全的 HTML 拼接
            level: h3
            size: xs
            iconName: arrow-right
            iconPosition: after
          - _component: building-blocks/core-elements/simple-text
            text: 将字符串拼接改为安全文本、data 属性和事件委托。
            size: sm
      - image: ''
        imageAlt: ''
        link: /data-fix/
        contentSections:
          - _component: building-blocks/core-elements/heading
            text: 数据库权限收紧、受控后端与服务端判分
            level: h3
            size: xs
            iconName: arrow-right
            iconPosition: after
          - _component: building-blocks/core-elements/simple-text
            text: 说明 RLS、受控后端、服务端判分和最小权限配置。
            size: sm
      - image: ''
        imageAlt: ''
        link: /operations/
        contentSections:
          - _component: building-blocks/core-elements/heading
            text: 上线前后的安全运维
            level: h3
            size: xs
            iconName: arrow-right
            iconPosition: after
          - _component: building-blocks/core-elements/simple-text
            text: 说明响应头、备份恢复、日志监控、发布和事件处置。
            size: sm
      - image: ''
        imageAlt: ''
        link: /verify/
        contentSections:
          - _component: building-blocks/core-elements/heading
            text: 修复验证方案
            level: h3
            size: xs
            iconName: arrow-right
            iconPosition: after
          - _component: building-blocks/core-elements/simple-text
            text: 按匿名、学生和教师三类身份逐项验证并记录证据。
            size: sm
      - image: ''
        imageAlt: ''
        link: /evidence/
        contentSections:
          - _component: building-blocks/core-elements/heading
            text: 审计证据与数据恢复记录
            level: h3
            size: xs
            iconName: arrow-right
            iconPosition: after
          - _component: building-blocks/core-elements/simple-text
            text: 记录审计复核、误删事故与恢复过程。
            size: sm
    layout: grid
    columns: 3
    gap: sm
    aspectRatio: none
    maxContentWidth: 2xl
    paddingHorizontal: none
    paddingVertical: lg
    colorScheme: inherit
    lockColorScheme: false
    backgroundColor: base

  - _component: page-sections/collections/feature-list
    sectionLabel: 整改前确认事项
    eyebrow: ''
    heading: 六项实施要求
    headingLevel: h2
    subtext: ''
    alignmentHorizontal: start
    items:
      - title: 整改前备份数据库
        description: 完整备份并进行恢复演练
        iconName: ''
        iconColor: default
      - title: 权限判断置于服务端
        description: 浏览器仅负责显示，不承担权限判定
        iconName: ''
        iconColor: default
      - title: 避免字符串拼接 HTML
        description: 文本、属性与事件处理分离
        iconName: ''
        iconColor: default
      - title: 撤销匿名写删权限
        description: 先撤销全局写权限，再按角色逐表开放
        iconName: ''
        iconColor: default
      - title: 分数由服务端计算
        description: 不信任客户端传入的分数和标签
        iconName: ''
        iconColor: default
      - title: 补充响应头与监控
        description: 配置 CSP、备份、日志和告警
        iconName: ''
        iconColor: default
    columns: 3
    gap: md
    rounded: true
    maxContentWidth: 2xl
    paddingHorizontal: lg
    paddingVertical: lg
    colorScheme: inherit
    lockColorScheme: false
    backgroundColor: surface

  - _component: page-sections/conversion/cta-split
    sectionLabel: 验证与交付
    heading: 修复完成后须逐项验证
    headingLevel: h2
    subtext: '整改顺序为：先撤销匿名写删权限，再修复 XSS 与判分逻辑，最后按验证方案逐项检查并留存证据。'
    imageSource: 'https://t.alcy.cc/pc?page=home'
    imageAlt: '随机二次元插画'
    buttonSections:
      - _component: building-blocks/core-elements/button
        text: 查看整改概要
        hideText: false
        link: /overview/
        iconName: ''
        iconColor: default
        iconPosition: before
        variant: primary
        size: md
      - _component: building-blocks/core-elements/button
        text: 查看验证方案
        hideText: false
        link: /verify/
        iconName: ''
        iconColor: default
        iconPosition: before
        variant: secondary
        size: md
    reverse: false
    maxContentWidth: 2xl
    paddingHorizontal: lg
    paddingVertical: xl
    colorScheme: inherit
    lockColorScheme: false
    backgroundColor: accent
    rounded: true
---
