# OpenCode 额度（dsh-opencode-quota-panel）

[![npm version](https://img.shields.io/npm/v/dsh-opencode-quota-panel.svg)](https://www.npmjs.com/package/dsh-opencode-quota-panel)
[![license](https://img.shields.io/npm/l/dsh-opencode-quota-panel.svg)](LICENSE)
[![dsh](https://img.shields.io/badge/dsh-plugin-8A2BE2)](https://github.com/Flem83/dsh-opencode-quota-panel)

在 DSH 里显示你的 **OpenCode Go 订阅额度**：侧边栏「OpenCode 额度」页给出 5 小时滚动窗口、本周、本月三条用量，带重置倒计时、按整周期均值的剩余预测、明细表和月额度利用提醒；模型选择框左侧还有一枚额度徽章，只在当前模型属于 `opencode-go` 时出现。

![浅色主题下的额度页（演示数据）](https://raw.githubusercontent.com/Flem83/dsh-opencode-quota-panel/main/docs/preview-light.png)

## 安装

需要 **DSH `>=0.3.0-rc.1`**（只设下限，同时支持 `0.3.x` 与 `0.4.x`；已在 `0.3.0-rc.5` 和 `0.4.0-rc.1` 上实测），并且已经在「设置 → 模型」里配置 `OPENCODE_GO_API_KEY`（与 `opencode-go` provider 共用这份凭证）。没配凭证时页面会提示找不到凭证。

**从 npm 安装（推荐）**

在 DSH 界面打开「插件 → 添加插件」，输入包名 `dsh-opencode-quota-panel`；或者命令行指定版本安装（适用于 npm 的默认标签尚未指向 1.1.1 时）：

```powershell
dsh plugin --profile <profile> add dsh-opencode-quota-panel@1.1.1
```

**从 GitHub 安装（不经过 npm）**

```powershell
dsh plugin --profile <profile> add "github:Flem83/dsh-opencode-quota-panel#v1.1.1"
```

**开发时从本地目录安装**

```powershell
dsh plugin --profile desktop add "<本仓库的绝对路径>"
```

安装后刷新 DSH 界面（或重启桌面端）即可看到侧边栏条目与输入框上方的徽章。

## 更新

- **npm 安装**：插件页的插件详情里会列出比当前新的版本，点「更新到 x.y.z」按钮即可；命令行也可以 `dsh plugin --profile <profile> add dsh-opencode-quota-panel@<新版本>`。DSH 不会自动更新插件，需要手动点一下。
- **GitHub / 本地路径安装**：没有版本检查，卸载后按新 tag / 新路径重新安装。
- 用 `link:` 本地目录装着的副本在页面上点更新会被换成 npm 版本，不再指向本地目录。

各版本改了什么见 [CHANGELOG.md](CHANGELOG.md)。

> **兼容性提示**：插件 **1.1.1** 修复了 DSH 0.4 的加载兼容性，同时保留 DSH 0.3.x 支持；`engines.dsh` 只设下限 `>=0.3.0-rc.1`，不再被旧的次版本上限阻挡。如果 npm 的默认标签尚未指向 1.1.1，可在安装时显式指定 `dsh-opencode-quota-panel@1.1.1`（或 `@next`）。旧版不兼容的原因、实测过的接口及以后升级 DSH 时的检查清单见 [COMPATIBILITY.md](COMPATIBILITY.md)。

## 能力

- **侧边栏条目**「OpenCode 额度」→ 打开额度页（仪表在上、明细在下，内容紧凑）：
  - **三个环形表盘**：环长 = 剩余额度，环心是剩余百分比；颜色随剩余比例变化（<30% 黄、<10% 红，按未取整的原始比例判断，文案才取整）；
  - 每个环下两行：**重置倒计时** 和 **预计剩余 X%**（按整个周期已过时间的平均消耗外推，不做突发速率外推；预计超过 100% 时改为红色的「预计超出 X%」）；
  - **明细表**：等宽列左对齐，每窗口的 **已用 %**、**平均速率**、**精确重置时间**；速率口径与估算假设收进「平均速率」旁的信息图标，悬停或键盘聚焦可看；窗口刚开始、暂无可靠预测时速率显示 `—`；
  - **徽章开关**：页脚一行「输入框徽章」开关，持久保存，浅色/深色主题下都有可见的轨道与滑块；
  - **月额度利用提醒**：仅在仍能争取用满本月时，显示本周最低用量目标；如果已经来不及用满，改为一句中性的理想上限说明。只在条件成立时多出一行文字，常态不占空间；数据过期或刷新失败时不显示。
- **模型选择框左侧的额度徽章**（`conversation.input.right`）：三段读数 `● 5h 94% │ ● 周 93% │ ● 月 33%`，点一下直接跳到额度页；颜色随剩余比例变化。需要等本月目标时，「月」读数后带一个小圆点，悬停或键盘聚焦可见同一句结论。
  鼠标悬停或键盘聚焦时，弹出一张 portal 到页面 body 的小卡：三个窗口各一枚迷你环（环长 = 剩余额度）、重置倒计时与「预计剩余 X%」；按 `Esc`、移出或滚动即关闭。
  **严格跟随输入框模型选择器当前显示的模型**：与选择器及 `/model` 共用每会话的模型目录状态（`ctx.modelDirectories` 的 `current` 与 `routable`）。只有当前选择为可路由的 `opencode-go` 时才出现；切到其他服务商或本地模型立即隐藏，草稿状态、历史中的 `lastUsed` 和 Host 默认值都不会让旧徽章残留。无法确定当前选择时也隐藏。侧边栏入口和额度页是账号总览，始终可查看。
- **侧边栏图标带状态点**：取最紧张窗口的颜色，不打开页面也能看出紧不紧。
- 每 5 分钟自动刷新；标题行右侧的图标按钮点击立即取数（绕过 Host 缓存）。
- 失败时降级成一行错误条（具体原因 + 刷新按钮），不会白屏；加载中是虚线占位。

## 数据来源与凭证

- 接口：`GET https://opencode.ai/zen/go/v1/usage`（OpenCode Zen 的非公开接口，只读）。
- 凭证：Host 半通过 DSH 凭证服务解析 `OPENCODE_GO_API_KEY`（与 `opencode-go` 模型 provider 用的是同一个 ref），兜底读同名进程环境变量。
- **密钥只在 Host 进程内使用**，不写日志、不进响应体、不下发到浏览器；浏览器只从同源路由 `/opencode-quota/v2/usage` 取归一化后的百分比。
- 插件本身不含任何凭证或订阅数据：页面显示的是当前 Host 上 `OPENCODE_GO_API_KEY` 对应账号的额度。

## 可选配置（不配也能用）

不写任何配置插件也能正常工作。下面每个键都有默认值，只有在要换凭证 ref、改路由路径或调缓存时才需要在 profile 的 `cordis.patch.yml` 里覆盖这一行，没写的键用默认值。

| 键 | 默认值 | 什么时候要改 |
|---|---|---|
| `credentialRef` | `OPENCODE_GO_API_KEY` | 想读别的凭证 ref |
| `endpoint` | `/opencode-quota/v2/usage` | Host 只读路由与其他插件冲突 |
| `prefsEndpoint` | `/opencode-quota/v2/prefs` | 徽章开关路由冲突 |
| `cacheTtlMs` | `60000` | 想调整 Host 缓存时长（页面手动刷新会绕过缓存） |
| `weeklyShareOfMonthly` | `0.5` | OpenCode Go 调整周/月额度比例时 |

需要覆盖时在 profile 的 `cordis.patch.yml` 里写要改的那几个键，例如：

```yaml
- id: opencode-quota
  name: 'dsh-opencode-quota-panel'
  config:
    weeklyShareOfMonthly: 0.5
```

## 徽章开关与偏好文件

开关写在 Host 侧，跨浏览器一致、重启不丢：

```
$DSH_HOME/opencode-quota/settings.json
{ "badge": true }
```

读写走同源路由 `GET/POST /opencode-quota/v2/prefs`（POST body `{ "badge": false }`）。删掉这个文件即恢复默认值（开启）。

## Host 响应与计算口径

`/opencode-quota/v2/usage` 归一化后的响应：`percent` 是**已用百分比**（0–100），剩余 = 100 − percent，每个窗口附带 `forecast`；成功响应顶层另有 `advice`，为 `null` 或一句话提醒所需的结构化结论。

```json
{
  "ok": true,
  "fetchedAt": "2026-11-03T12:42:35.151Z",
  "source": "file",
  "windows": {
    "rolling": {
      "percent": 7,
      "resetsAt": "2026-11-03T14:43:01.000Z",
      "status": "ok",
      "forecast": {
        "ratePerHour": 3.6,
        "ratePerDay": 86.66,
        "projectedPercent": 18.1,
        "willExceed": false,
        "elapsedMs": 15840000,
        "remainingMs": 2030000,
        "assumedSpan": false,
        "reliable": true
      }
    },
    "weekly": {},
    "monthly": {}
  },
  "advice": {
    "state": "target",
    "targetPercent": 90,
    "maxPercent": null,
    "validUntil": "2026-11-24T00:00:00.000Z"
  }
}
```

**预测口径**：`rate = percent / 已过时间`（整周期均值），`projected = percent + rate × 剩余时间`。不使用近期样本速率——一次连续使用几小时会让短线速率虚高，外推到几天后得出「1 天后耗尽」这类不真实结论。接口的 `projectedPercent` 是预计已用；页面把它换算成同方向的「预计剩余 X%」，超过 100% 时显示「预计超出 X%」。`reliable` 为 false（窗口刚开始）时这一行不出现，详细原因在悬浮提示里；`assumedSpan: true` 表示窗口长度是假设值（本月按 30 天估算），同样只在提示里注明。

**月额度提醒**：`advice.state` 为 `target` 时，本周累计至少用到 `targetPercent`% 的周额度，本月才仍有机会用满；为 `unreachable` 时，即使之后每周用满也来不及了，`maxPercent` 是理想情况下本月最多能用到的百分比（向下取整）。`validUntil` 取周额度与月额度较早的重置时刻，客户端到点后立即不再显示，刷新失败时也不复用旧提醒；旧版 Host 响应不带 `advice` 时页面照常只隐藏这条可选提示。

### 月额度利用提醒的计算口径

[OpenCode Go 官方规则](https://opencode.ai/docs/console/go/#usage-limits)当前把周额度定为月额度的 50%，接口只给各项百分比而不返回金额。插件因此把一个月的额度视为 100 份、每周视为 50 份，不读取或推算账户余额。这是估算，不代表账户实际扣费明细。

设本月已用 `m%`、本周已用 `w%`，从下一次周重置到本月重置之前还会发生 `k` 次周重置：

- 本月还缺 `100 − m` 份；本周还剩 `(100 − w) / 2` 份；未来 `k` 个周额度最多再提供 `50k` 份。
- 理想情况下本月最多能用到 `m + (100 − w) / 2 + 50k`（封顶 100）。这仍不是承诺：实际还受 5 小时限额、剩余时间和可消耗的用量影响。
- 为保留“用满本月”的可能，本周累计至少要达到 `w + 2 × (100 − m − 50k)`。低于或等于本周已用时不提醒；高于 100% 时已经来不及；介于两者之间时，向上取整显示最低目标，目标达到 100% 用“需要全部用完”。
- `k` 只数严格早于月重置的周重置时刻；与月重置同一瞬间开始的下一周属于下个月。周期长度始终读取真实的 `resetsAt`，不用预测里的“本月按 30 天估算”。

规则是独立纯函数（[advisor.js](advisor.js)），由 Host 在成功取数时计算；页面和徽章只消费结果并检查 `validUntil`、刷新错误和当前时间。正文只显示结论，比例假设、取整与 5 小时限额的说明在悬停提示和本文件。

## 已知边界

- 只发只读 `GET`，不消耗额度、不改订阅状态。
- `/zen/go/v1/usage` 是 Zen 的内部接口，官方未承诺稳定性；接口变化时页面显示「接口返回了无法识别的数据」，不会崩溃。
- 预测是**整周期均值**的线性外推：它回答「照这个周期的平均消耗，期末会用到多少」，不预测你接下来几个小时会不会突然猛用；集中使用后的短线速率不参与计算，窗口刚开始（不足 1 分钟或不足周期 2%）时不给预测。
- 月额度利用提醒依赖官方周/月额度比例，接口只提供归一化百分比；若 OpenCode Go 调整额度结构，可用 `weeklyShareOfMonthly` 覆盖。它是理想容量估算，不含 5 小时限额、实际费率、临期可消耗时间或低于阈值的加购余额，也不应被理解为必须消费。
- 未覆盖 OpenCode Zen 预付费余额（需要 console cookie 鉴权，暂未支持）。
- 早期版本曾把路由注册在 `apply` 返回值之外，Loader 不会收集该返回值，导致旧路由 `/opencode-quota/usage` 无法在重载时卸载；现在改用 `ctx.effect()` 注册并升级到 `/opencode-quota/v2/*`，旧路由会在下一次 DSH 重启后自然消失。

## 开发与测试

```powershell
npm test
```

即 `node --test tests/*.test.mjs`，覆盖 `advisor.js` 的计算分支、Host 的路由行为，以及包清单与发布白名单。`docs/` 下是预览图，不随 npm 包发布；发布前的 DSH 兼容性核对步骤见 [COMPATIBILITY.md](COMPATIBILITY.md)。

## 目录

```
index.js            Host 半：取凭证 → 请求 → 缓存 → 预测 → 同源只读路由（用 ctx.effect 注册，可安全重载）
advisor.js          纯规则：按周/月重置时间和额度比例计算月额度利用结论（无 IO、无界面依赖）
client.js           Client 半：共享 store + 侧边栏条目（带状态点）+ 额度页（三环 + 预测行 + 开关）+ 徽章
tests/              规则单测与 Host 路由测试
cordis.patch.yml    bundle 入口行
locale/{en,zh}.json 插件管理器里显示的标题与描述
icon.svg            仪表盘图标
docs/               预览图
COMPATIBILITY.md    DSH 兼容基线、升级检查与长期维护建议
```
