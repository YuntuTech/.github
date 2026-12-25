# 云途科技 · GitHub 组织主页

[查看组织主页](https://github.com/YuntuTech) · [云途官网](https://www.yuntuagi.cn/) · [项目目录](profile/README.md)

这里维护云途团队的公开项目索引。项目代码、下载和反馈入口保留在作者的原仓库。

## 更新项目目录

每天北京时间 09:17 自动检查公开项目和 Star 变化。也可以在 Actions 中手动运行「更新公开项目」。数据未变时不会创建提交。

脚本从 GitHub 获取指定作者与本组织的公开仓库，按仓库 ID 去重。个人和组织主页仓库计入 Star 合计，但不计入工具和研究项目数量。该数字表示各仓库获得的 Star 之和，同一人给不同项目的 Star 分别计入。

在 `scripts/update.mjs` 的 `authors` 中维护作者名单。新项目默认使用仓库描述，可在 `catalog` 中按仓库 ID 配置中文名称、分类和简介。为避免被自动更新覆盖，请在脚本中调整页面文案。

本地检查需要 Node.js 22 或更高版本和已登录的 GitHub CLI。在仓库根目录运行以下命令。

```sh
node --test scripts/test.mjs
node scripts/update.mjs
```

## 使用许可

如果这些工具帮你赚到了钱，欢迎回来告诉我一声。我也挺想知道，大家用它们做出了什么有意思的东西。如果觉得好用，欢迎给项目点个 Star。

本仓库的原创脚本和文档采用[MIT 协议](LICENSE.txt)。链接到的项目、作者头像及第三方素材遵循各自的授权条件。
