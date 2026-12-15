# DeepSeek Usage for DSH

非官方 DeepSeek API 余额插件。适用于 DeepSeek Harness 的 Web 界面和使用该界面的桌面端。已在 macOS 上验证 DSH 0.3.0-rc.2 的 Web 和桌面版。

![余额面板示例，金额为模拟数据](preview.png)

## 安装与使用

下载 [dsh-deepseek-usage-0.1.0.tgz](https://github.com/ange-zxa/deepseek-usage/releases/download/dsh-v0.1.0/dsh-deepseek-usage-0.1.0.tgz)，在 DSH 的插件管理中选择本地安装。使用命令行管理 Web 配置的用户也可以在安装包所在目录运行以下命令。

```sh
dsh plugin --profile web add ./dsh-deepseek-usage-0.1.0.tgz
```

重启对应的 DSH 实例，在「设置 → 模型」中配置 DeepSeek 官方 API Key。仅登录 DeepSeek 账号或使用其他服务商时，插件可能无法查询余额。

侧栏底部显示鲸鱼娘和余额。点击可查看充值余额、赠送余额及更新时间，也可手动刷新。收起侧栏后可点击头像。界面打开时每 5 分钟自动查询一次，窗口重新获得焦点且距上次查询超过 1 分钟时也会刷新。余额低于 10 时显示困倦表情，达到 50 时显示开心表情，阈值按账户币种计算。

## 隐私

插件通过 DSH 的 deepseekAuth 服务获取官方 API 授权，只向 https://api.deepseek.com/user/balance 发起查询，禁止重定向。插件不另存密钥，也不向浏览器返回密钥或上游错误原文。仅允许 DSH 的所有者连接查询。余额会显示在侧栏，共享屏幕时请注意。

## 从仓库构建

克隆完整仓库，保留根目录的 `media/`，在 `dsh/` 目录使用 Node.js 24 运行 `npm test` 和 `npm pack`。打包时复用 VS Code 版的图标和五张表情图片，安装包可独立使用。无需安装运行时依赖。
