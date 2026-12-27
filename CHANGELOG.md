# 更新日志

`dsh-opencode-quota-panel` 各已发布版本的改动。版本号遵循 semver：新功能进 minor，修复与兼容性升级进 patch。

## [1.1.1] - 2026-12-27

### 兼容性

- **修复 DSH 0.4 的加载兼容性并保留 0.3 支持**：`engines.dsh` 从 `^0.3.0-rc.1` 改为只保留下限的 `>=0.3.0-rc.1`。旧范围按 SemVer 的上界是 `<0.4.0`，所以 1.1.0 在 DSH 0.4 上因 `incompatible-version` 在加载 Host/Client 前就被跳过；这不是 0.4 删改了本插件的业务接口，因此额度计算与界面逻辑无需迁移，也不需要为两条版本线各发一个包。新声明继续接受 DSH 0.3.x 与 0.4.x，同时不会再因未来 DSH 发布新次版本而被过期的上限挡住。
- **实测范围**：在 npm 安装的 DSH `0.3.0-rc.5` 隔离 Web 运行时、DSH Desktop `0.4.0-rc.1` 与同一安装包启动的隔离 Web 运行时中，分别验证插件激活、Host 路由与鉴权、偏好读写、额度页渲染，以及配置 `opencode-go` 测试模型后的输入框额度徽章。测试时 DSH `0.4.0` 正式版尚未发布；正式版发布后仍需补一轮冒烟检查。
- 包清单补充 `./package.json` 导出，符合 DSH 包带 `exports` 时的清单读取规则；运行时逻辑没有改动。

### 新增

- [COMPATIBILITY.md](COMPATIBILITY.md)：记录已核对接口、不兼容根因、升级与发布前检查、长期维护与发布标签建议。
- `tests/manifest.test.mjs`：守护 DSH 版本门禁、运行时导出与 npm 白名单，防止再次把版本声明或发布内容改回错误状态。
- README 预览换成当前插件在 DSH `0.4.0-rc.1` 中的实际浅色界面截图（演示数据）；移除未引用的旧设计板图片。

### 发布提示

- 已发布的 `1.1.0` 不能被覆盖。1.1.1 同时支持 DSH 0.3.x 与 0.4.x，可正常发布到 npm `latest`，不会让仍在使用 DSH 0.3 的默认用户因版本门禁被拒；DSH 0.4 正式版发布后补测即可。

## [1.1.0] - 2026-12-24

### 新增

- **月额度利用提醒**：Host 在 `/opencode-quota/v2/usage` 响应里附带 `advice`。按 OpenCode Go 官方的「周额度 = 月额度的 50%」口径，本周还能争取用满本月时给出本周最低用量目标（`target`），已经来不及用满时给出本月理想上限（`unreachable`）。额度页在条件成立时多一行文字，徽章在「月」读数后带一个小圆点；到重置时刻或刷新失败就不再显示。周额度占比可用 `weeklyShareOfMonthly` 覆盖。规则在 `advisor.js`，纯函数、无 IO。
- 单元测试：`npm test` 覆盖 `advisor.js` 的各分支，以及 Host 成功响应携带 `advice` 且不含凭证。
- `advisor.js` 加入 npm 包。

### 变更

- **需要 DSH 0.3.0-rc.1 或更高**（`engines.dsh` 改为 `^0.3.0-rc.1`）。徽章改为与输入框模型选择器及 `/model` 共用每会话的 `ctx.modelDirectories` 状态（`current` 与 `routable`），只在当前选择为可路由的 `opencode-go` 时出现；切到其他服务商或本地模型立即隐藏，草稿状态、历史中的 `lastUsed` 和 Host 默认模型都不会让旧徽章残留。
- 预测的显示方向统一为「剩余」：环下由「预计用到 X%」改为「预计剩余 X%」，预计超过 100% 时显示「预计超出 X%」。
- 表盘颜色阈值改为剩余 <30% 黄、<10% 红，按未取整的原始比例判断。
- 明细表的速率口径与估算假设说明从表下两行收进「平均速率」旁的信息图标（悬停或键盘聚焦查看）。
- 「输入框徽章」开关移到额度页页脚。
- 徽章悬停卡改为三枚迷你环，portal 到页面 body；按 `Esc`、移出或滚动关闭。
- 手动刷新绕过 Host 缓存；预测不再依赖短期样本，始终是整周期均值外推。

## [1.0.0] - 2026-11-10

首个发布版本：侧边栏「OpenCode 额度」页（三个环形表盘、明细表、徽章开关）、模型选择框左侧的额度徽章、Host 只读路由 `/opencode-quota/v2/usage` 与 `/opencode-quota/v2/prefs`、5 分钟自动刷新与 Host 侧 60 秒缓存。

[1.1.1]: https://github.com/Flem83/dsh-opencode-quota-panel/compare/v1.1.0...v1.1.1
[1.1.0]: https://github.com/Flem83/dsh-opencode-quota-panel/compare/v1.0.0...v1.1.0
[1.0.0]: https://github.com/Flem83/dsh-opencode-quota-panel/releases/tag/v1.0.0
