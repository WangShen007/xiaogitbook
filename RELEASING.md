# 发布新的 Android 版本

1. 同时提高 AndroidManifest.xml 和 build.gradle 的 versionCode，设置一致的数字版本名（例如 1.5）。保持包名不变。
2. 用原有正式证书签名。密钥、密码和 GitHub token 均不得提交。检查本地 apksigner verify --verbose --print-certs 和 aapt dump badging。
3. 用固定的版本名、versionCode 和说明执行以下命令（示例参数，不是实际发布命令）：
   `python3 tools/package_release.py path/to/signed.apk --name 1.5 --code 6 --notes "本次更新说明" --out dist/1.5`。
4. 先创建草稿 GitHub Release，tag 与版本严格一致（例如 v1.5），上传该目录中的 APK、update.json、SHA256SUMS.txt。确认钉住的证书指纹、包名、code 和 manifest 中的 SHA/大小都正确，再将草稿发布成最新正式版（不是预发布）。不要在同一版本号下替换已发布的 APK。
5. 把相同的 update.json 同步到主分支 updates/latest.json，作为 Release 清单的只读备用入口。没有新版本时，当前客户端应显示「已是最新正式版」。
6. 未登录访问仓库、Release 页面、update.json 和 APK 下载地址，重算 SHA-256，并确认相同版本、不同签名和损坏包均不会触发安装。Android 系统安装对话框仍需用户确认。

系统要求的最初一次手动安装和设备用户确认不能由 Releases 代办。发布此项目不包含原签名密钥。
