const curated=[
["schlagmichdoch/PairDrop","不装客户端，打开网页就能互传","效率","radar","JavaScript","附近设备互传文件、文本和链接。打开网页，选择同一网络下的设备即可开始配对。","局域网、文件、工具",12000,"GL","WebRTC"],
["magic-wormhole/magic-wormhole","念出一次性短码，把目录发给对方","效率","og","Python","Magic Wormhole 用短码建立连接，安全地把文件或目录送到另一台电脑。","命令行、传输、开源",23200,"MW","#496577"],
["astral-sh/ruff","在提交前检查并排版 Python 代码","效率","og","Rust","用 Rust 写的 Python 检查器与格式化工具。一个命令，把代码风格和常见问题一起整理好。","Python、开发、格式化",51900,"R","#cfbd6b"],
["ganeshrvel/openmtp","用数据线在安卓和苹果电脑间传照片","苹果","og","TypeScript","OpenMTP 是给 macOS 使用的 Android 文件传输工具，支持多设备与批量拷贝。","苹果、安卓、桌面",7900,"O","#dbb14b"],
["immich-app/immich","把手机相册搬回自己的服务器","影音","gallery","TypeScript","照片和视频可以自动备份到自己的服务器。时间线、地图与相册组成了一套私人影像档案。","相册、自托管、备份",121500,"I","#4589e0"],
["MochiDiffusion/MochiDiffusion","在 Mac 本地试画一组构图草案","AI","mochi","Swift","给同一个场景换几组提示词，再到图库里比较构图。Mochi Diffusion 可以在 Mac 本地运行适配的图像生成模型，需要另备模型文件。应用的开源许可不代表模型也采用同一许可。","AI、苹果、设计、本地生图、macOS、Core、ML、图像生成",8000,"MD","#bd7ea5"],
["sindresorhus/awesome","从一个主题跳到整套精选资源","效率","og","Markdown","这里整理了大量由社区维护的 Awesome 主题清单，适合从一个兴趣出发，找到更多工具与资料。","精选、学习、资源",552900,"A","#fbbed0"],
["public-apis/public-apis","做小应用前先找可用的数据接口","开发","og","Python","按领域分类的免费公开 API 清单，列出认证方式、HTTPS 与跨域支持。","开发、API、数据",504900,"API","#4288aa"],
["freeCodeCamp/freeCodeCamp","边做练习边学网页开发","开发","og","TypeScript","从可运行的小练习开始，逐步学习网页设计、JavaScript 与后端。","课程、开发、学习",460300,"f","#c9d25a"],
["EbookFoundation/free-programming-books","按语言找免费编程读物","开发","og","Markdown","社区整理的免费编程书、教程和课程索引，包含多种语言。","阅读、开发、教程",403800,"E","#618cad"],
["jwasham/coding-interview-university","把编程面试复习拆成每日清单","开发","og","Markdown","用结构化的学习清单复习算法、数据结构与系统知识。","面试、学习、算法",365800,"J","#92b2b3"],
["syncthing/syncthing","让文件在自己的设备之间自动同步","效率","wave","Go","无需中心服务器，在个人设备之间持续同步文件夹。","同步、隐私、自托管",91700,"S","#519aaa"],
["godotengine/godot","从空白场景开始做自己的小游戏","设计","scene","C++","2D 和 3D 游戏引擎，节点与场景让想法一点点长出来。","游戏、设计、引擎",108000,"G","#618bb0"],
["KiCad/kicad-source-mirror","画一块属于自己的电路板","硬件","grid","C++","从原理图绘制到 PCB 布线，一整套开源电子设计工具。","硬件、电路、设计",2100,"K","#4f9e67"],
["obsproject/obs-studio","把屏幕、摄像头与声音放进同一场景","影音","scene","C++","录制、直播和场景切换的桌面工具，可以搭建自己的内容工作台。","影音、录屏、直播",68000,"O","#763f61"]].map(v=>({full:v[0],title:v[1],cat:v[2],art:v[3],lang:v[4],desc:v[5],tags:v[6].split("、"),stars:v[7],initial:v[8],color:v[9],license:v[0].indexOf("Mochi")>=0?"GPL-3.0":"",source:"内置参考快照"}));
const seedOrder=[0,1,3,2,11,4,5,6,7,8,9,10,12,13,14].map(i=>curated[i].full);
const cats=["推荐","AI","效率","苹果","影音","设计","硬件","开发"];
const trendPool=['MochiDiffusion/MochiDiffusion','magic-wormhole/magic-wormhole','ganeshrvel/openmtp','schlagmichdoch/PairDrop','KiCad/kicad-source-mirror'];
