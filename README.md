# Suno Local

我们 Fork 这个项目，是因为平时用 Microsoft Edge 做音乐，想直接在 Edge 里用 Suno Local。后来又补了 Windows 安装目录选择，把这两项改动打进了自己的安装版。

**Windows 11 x64 · 0.20.1**　[下载 Setup.exe](https://github.com/tongxuedashu-design/suno-local/releases/download/0.20.1/Suno-Local-0.20.1-Windows11-x64-Setup.exe) · [发布说明和 SHA-256 校验](https://github.com/tongxuedashu-design/suno-local/releases/tag/0.20.1)

## Fork 后做了什么

- 给源码工作台加了 Microsoft Edge 的连接入口，保留原有的 Google Chrome 入口。在 Windows 上也可以把当前工作台打开到 Edge，继续使用同一个本机服务。
- 给 Windows 安装向导补上了安装目录页，可以选盘、浏览文件夹，或直接键入路径。

## 0.20.1 发布了什么

这是我们的第一个 Windows 安装版。安装包内置 Node.js、FFmpeg 和 ffprobe，从开始菜单打开 **Suno Local** 即可使用。

- 在工作台选择 Edge 或 Chrome，打开 Suno 的创建页和 Studio。上传、编辑和导出在 Suno 网页中完成。
- 选择本地音频文件，可转换为 MP3 或 WAV 并保存到本机。

### 安装和使用

1. 下载并双击 `Setup.exe`，在「选择安装位置」页选好目录。
2. 安装完成后，从开始菜单打开 **Suno Local**。
3. 在工作台选择浏览器打开 Suno，或选取本地音频进行转换。

## 源码与许可

我们保留了上游的非商业学习用途许可。若要查看或构建这个安装版，从 `0.20.1` 标签获取对应源码。 [安装版源码与构建说明](https://github.com/tongxuedashu-design/suno-local/tree/0.20.1) · [上游项目](https://github.com/the13thhuhuzu/suno-local) · [LICENSE](LICENSE)
