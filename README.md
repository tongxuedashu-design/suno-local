# Suno Local

Suno Local 是一个本地音频工作台。本仓库基于上游 Suno Local，增加了 Microsoft Edge 支持和可自选目录的 Windows 安装包。

[下载 Windows 安装包](https://github.com/tongxuedashu-design/suno-local/releases/download/0.20.1/Suno-Local-0.20.1-Windows11-x64-Setup.exe) · [发布记录](https://github.com/tongxuedashu-design/suno-local/releases)

## 主要改动

- 源码工作台新增 Microsoft Edge 连接入口，保留 Chrome 连接方式。Windows 用户也可以将当前工作台直接在 Edge 中打开。
- Windows 安装向导新增目录选择页，支持浏览文件夹和手动输入路径。

## 0.20.1

该版本提供 Windows 11 x64 安装程序，内置 Node.js、FFmpeg 和 ffprobe。运行 `Setup.exe`，选择安装目录，然后从开始菜单打开 **Suno Local**。

- 在工作台中选择 Edge 或 Chrome，打开 Suno 创建页和 Studio。音频上传、编辑和导出在 Suno 网页中完成。
- 选择本地音频文件，转换为 MP3 或 WAV。

安装包的 SHA-256 校验文件随版本发布。[查看 0.20.1 发布说明](https://github.com/tongxuedashu-design/suno-local/releases/tag/0.20.1)

## 源码与许可证

本仓库沿用上游的非商业学习用途许可。安装版的源码和构建说明见 `0.20.1` 标签。[安装版源码](https://github.com/tongxuedashu-design/suno-local/tree/0.20.1) · [上游项目](https://github.com/the13thhuhuzu/suno-local) · [LICENSE](LICENSE)
