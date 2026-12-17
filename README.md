# 小Git书 · 纸页版

一个无需登录就能翻阅公开 GitHub 项目的 Android 应用。发现页用真实项目截图和 README 配图做封面，可按分类浏览；点进卡片可读介绍、放大图片并回到原来的阅读位置。本机收藏和笔记不需要账号。

**[下载最新版 APK](https://github.com/WangShen007/xiaogitbook/releases/latest)** · Android 8.0+ · 包名 `studio.gitnote.paper` · 独立项目，非 GitHub 官方客户端

### 安装与更新

- 已装纸页版 1.3 或更早版本：先从 Releases 手动安装 1.4 或以上版本，覆盖原版，不要卸载。其他包名的变体不共用数据。自行签名的版本不能覆盖官方包。
- 从 1.4 起：打开 App 时会在前台检查新版，不需要登录或输入令牌。成功的自动检查间隔约 12 小时；失败至少间隔 30 分钟再自动重试。**菜单 → 版本更新** 可手动检查或关闭自动检查。只有发现新版本时才会弹出版本说明，不会默默下载安装。
- 点击下载后，正式 APK 必须通过来源、SHA-256、包名、版本号和签名核对，才会交给系统安装。首次可能需要允许「安装未知应用」。没有后台常驻、自执行代码更新或静默安装。
- 没有网络时不会阻塞浏览；已有项目及收藏仍可用。公开 GitHub 有速率和可用性限制。
- 安装版正式证书 SHA-256：`0544f0bf669ac4360a228f7172a59cb32d3064308fd0ac378af136688f7b5a7a`。

### 1.5 · 连续翻页

顶部关注／发现／最新、频道与底栏的标记可连续换向，不必等动画结束。发现列表可左右轻扫，也保留纵向滚动、下拉刷新和频道滚动；从详情返回会回到先前的阅读位置。菜单「轻动效」及系统减少动态优先。

### 其他功能

无需账号浏览发现页、搜索、收藏与笔记；本机发布卡和本机讨论保存在设备上。近 1/3/7 天活动榜是精选仓库的公开可见事件样本，不是 GitHub 全站净增长榜。点「联网搜」可搜索公开项目。可选的加星功能需自行连接 GitHub；应用更新始终不使用该令牌。

### 构建与验收

工程含原生 Android Java 外壳和随包 WebView 界面。使用 JDK 17+、Android SDK Platform 35、Build Tools 35 及 Gradle 8.9+，可从根目录用 Android Studio 导入。若使用命令行 SDK，可设置 `ANDROID_HOME` 后运行 `bash build-local.sh`；没有 javac 时支持通过 `ECJ_JAR` 指定本地 Eclipse 编译器。该脚本仅用于本地构建。上传前不应包含 build/ 或任何签名文件。

首次本地构建会在未跟踪的 build/ 生成开发证书；这个证书不是正式发布证书。正式发版需发布者本地持有原签名材料。见 [版本发布步骤](RELEASING.md)。更新规则可在安装 JDK 的机器用以下命令单独运行：

```sh
mkdir -p build/test
javac -encoding UTF-8 -d build/test src/studio/gitnote/paper/UpdateRules.java tests/UpdateRulesTest.java
java -cp build/test studio.gitnote.paper.UpdateRulesTest
```

项目图文归属说明见 [ASSETS.md](ASSETS.md)。公开存放此工程不代表统一授予任何第三方图像、商标或项目文字的再许可。
