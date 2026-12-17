# Greasy Fork 上架清单

脚本文件：`PasteHub.user.js`（35,243 字节，12 种语言文案已内置）

## 一、上传步骤

1. 浏览器打开 https://greasyfork.org/zh-CN/users/sign_in ，用 GitHub 账号登录。
2. 登录后进入个人主页，点「发布您编写的脚本」。
3. 在代码框里粘贴脚本全文：
   - 打开 https://www.defu5.top/extension/pastehub.user.js
   - 全选复制（Ctrl+A → Ctrl+C）
   - 粘贴到 Greasy Fork 的代码框
4. 填写「功能介绍」：粘贴 `listing.zh-CN.txt` 的内容。
5. 勾选「设为库」不要勾；「代码库 / 库」不要勾；类别选「其他」。
6. 添加标签：`剪贴板`、`跨设备`、`传输`、`划词`、`二维码`、`clipboard`、`share`、`transfer`。
7. 点「发布脚本」。

## 二、字段速查

| Greasy Fork 字段 | 填什么 |
|---|---|
| 脚本名称 | PasteHub — Quick Share |
| 许可证 | MIT（写在脚本头部的 `// @license MIT`，不可省略） |
| 代码 | https://www.defu5.top/extension/pastehub.user.js 的全文 |
| 功能介绍 | listing.zh-CN.txt 全文 |
| 类别 | 其他 |
| 标签 | 剪贴板 / 跨设备 / 传输 / 划词 / 二维码 / clipboard / share / transfer |
| 是否设为库 | 否 |
| 同步自外部 URL | 否（发布后由 Greasy Fork 托管更新） |

## 三、合规自检（已逐条核对 Greasy Fork 规则）

| 规则 | 本脚本 |
|---|---|
| 代码不得混淆或压缩 | 源码可读，未压缩，未混淆 |
| 库应通过 @require 引入 | qrcode-generator 通过 @require + SRI 哈希引入 |
| SRI 哈希允许 | `@require ... #sha256=18ae399f...`，哈希已校验一致 |
| 允许使用 CDN | jsDelivr 属 Greasy Fork 认可 CDN |
| 脚本大小 ≤ 2 MB | 35 KB |
| 不得指向替代下载源 | 未声明 @updateURL / @downloadURL，更新由 Greasy Fork 托管 |
| 必须有实际功能 | 划词发送、图片/链接传输、二维码取件，非纯跳转 |
| 必须声明 @license | 已加 `// @license MIT`，仓库根目录附 MIT LICENSE |
| 不得含作者自利功能 | 无统计、无广告、无挖矿；不读取页面内容 |
| 不得高频检查更新 | 无自行更新逻辑 |
| 允许推广作者官网与仓库 | 已在功能介绍中列出官网与 GitHub 地址 |

## 四、发布后的动作

1. Greasy Fork 会给出脚本地址，形如
   `https://greasyfork.org/zh-CN/scripts/<id>-pastehub`
2. 把该地址补充到 `userscripts/PasteHub.user.js` 的元信息里作为 `@homepageURL` 不变，
   在功能介绍末尾追加「Greasy Fork 地址」，方便用户自行安装。
3. 需要在官网展示时，把 Greasy Fork 地址加入 `/extension/` 页面（12 语言）。

## 五、源码与分发渠道

| 用途 | 地址 |
|---|---|
| GitHub 源码 | https://github.com/Terrylol/pastehub/tree/master/userscripts |
| GitHub raw | https://raw.githubusercontent.com/Terrylol/pastehub/master/userscripts/PasteHub.user.js |
| 官网分发 | https://www.defu5.top/extension/pastehub.user.js |
