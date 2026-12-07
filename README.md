# Suno Local 0.20.1

这是 [Suno Local](https://github.com/the13thhuhuzu/suno-local) 的 Windows 11 x64 安装版。安装向导可自选目录，工作台支持在 Microsoft Edge 或 Chrome 中打开 Suno 网页，并在本地转换 MP3 和 WAV。应用使用原项目的非商业学习用途许可。

安装及使用见 [Windows 说明](packaging/windows-release/README.zh-CN.md)。

## 从源码构建

在 Windows 上准备 Unicode 版 NSIS、7-Zip 命令行工具和 PowerShell。在源码目录执行 `./packaging/build-windows-release.ps1 -OutputDirectory ./dist`。编译脚本校验运行时来源并生成安装包、FFmpeg 和 LAME 源码包及 SHA-256 校验文件。FFmpeg 构建参考 [上游脚本](packaging/build-windows-ffmpeg.sh)。
