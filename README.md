# 花间 · Codex 自然主题

一套为 macOS 桌面版设计的浅色主题。暖米色纸面上，只有一枝淡淡的手绘兰花从右下方伸到对话下，背景没有文字。正文用深茶色，回显的问题用深玫瑰色，当前会话和输入焦点用苔绿色。

![花间主题预览：暖米色纸面上有一枝淡粉兰花](docs/preview.png)

上图是用示例对话渲染的静态预览。下载仓库后，直接打开 [docs/preview.html](docs/preview.html) 即可查看。背景和图标均在本地加载。

## 本机安装

- macOS 上的 ChatGPT 桌面应用，标识为 `com.openai.codex`。已在 `26.1218.51550` 的浅色外观下验证。
- Node.js 22 或更高版本，启动器从 `/opt/homebrew/bin` 或 `/usr/local/bin` 查找 `node`。

在仓库根目录运行：

```sh
node macOS/build.mjs
open dist
```

1. 把 `ChatGPT 花间.app` 拖到桌面。升级时在访达中选择「替换」。
2. 保存工作，按 `⌘Q` 退出 ChatGPT，再双击「ChatGPT 花间」。启动器依次查找桌面和 `/Applications` 下的 `ChatGPT.app`。只保留一个主窗口。
3. 再次打开启动器，选择「关闭主题」即可恢复原样。主题只对当前窗口生效，重启后可用启动器再次启用。

如果已经用「ChatGPT 2077」启动了兼容的窗口，可以直接双击「ChatGPT 花间」切换。两个启动器共用一个样式位置，再打开原启动器可以切回余烬。

启动器采用本地签名，使用 `127.0.0.1:9341` 调试连接，并检查监听地址与进程。该接口可以控制页面，请勿将端口转发到外部。退出 ChatGPT 后从原应用图标启动即可关闭此连接。启动器不修改 ChatGPT 应用包。

## 修改与验证

主样式在 `nature.css`。`art/render.py` 将 `art/orchid.svg` 中的花瓣细节与 `art/branch.svg` 中的枝叶合成水彩底纹。构建使用已导出的 `assets/`。若要重新绘制纸纹和水彩效果，可在已安装 Pillow 和 NumPy 的 macOS 上运行 `python3 art/render.py`。

样式表与内嵌图片一起计算校验值。确认改动后，依次执行：

```sh
node --input-type=module -e "import {loadSheet} from './scripts/assets.mjs'; console.log((await loadSheet()).sha)" > nature.sha256
node scripts/theme.mjs check
node --test tests/*.test.mjs
node macOS/build.mjs
```

已有本机连接时，可运行 `node macOS/launch.mjs status` 查看状态，将 `status` 换成 `apply` 或 `remove` 可应用或关闭花间。

## 来源

非官方社区项目。启动器、渲染器、工具摘要、用量条和部分测试改编自 [Codex 2077 Theme 的 Afterglow 分支](https://github.com/Kkucer/codex-2077-theme/tree/ca1352777740518d5fab88715dce0bd390361374)，上游为 [beaver-fpv/codex-2077-theme](https://github.com/beaver-fpv/codex-2077-theme)。许可见 [LICENSE](LICENSE) 和 [Deep Dive 许可](docs/LICENSE-deep-dive)。
