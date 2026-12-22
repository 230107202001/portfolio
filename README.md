# Q. Portfolio · 钱世杰

[浏览作品集](https://230107202001.github.io/portfolio/)　[经历](https://230107202001.github.io/portfolio/#experience)　[关于](https://230107202001.github.io/portfolio/#about)　[联系](https://230107202001.github.io/portfolio/#contact)

桌面浏览器上的交互作品集，收录《拈花成画》《骨镜》《春庭之外》《爱丽丝梦游仙境》《纸上世界》和创作手记。静态站点用相对路径加载资源，直接由 GitHub Pages 发布仓库根目录，仓库中已包含生成的首页。

## 本地运行

在仓库根目录运行 `python3 -m http.server 8000 --bind 127.0.0.1`，访问 [本地预览](http://127.0.0.1:8000/)。手势识别需要本地服务或 HTTPS，只有主动开启相机时才请求权限。

## 更新页面

修改源文件后，用 Node.js 执行 `npm exec --package=esbuild@0.28.2 -- node build.mjs` 并一起提交生成的 `index.html`。如已安装 esbuild，也可直接运行 `node build.mjs`。构建脚本将 `shell.html`、样式、应用代码、标题字体和小尺寸预览图合并到首页。图片和视频可独立加载，切换作品时会停止旧视频请求。交互版山茶花和三维颅骨有各自的按需入口。

## 桌面操作

- 初始画布比例为 60%。拖动空白区域可平移画布，选中左侧的铅笔后才能画画。按 Esc 退出画笔，点击右下角的小地图可定位。
- 画布中央的[《纸上世界》](https://230107202001.github.io/portfolio/works/paper/)（2027 年 1 月）直接进入三维画板。按住 Shift 上下拖动轨道调整高度，点击「上车试跑」。按 C 跟车、V 看全景、L 切换灯光、M 查看受力。也可以从[创作过程](https://230107202001.github.io/portfolio/#paper/process)查看五张实机手记。
- 左下角的《爱丽丝梦游仙境》在新标签页打开[三章游戏](https://230107202001.github.io/portfolio/works/alice/)。用 WASD 移动、空格跳跃、F 互动。可从右上角切换章节或进入关卡编辑器。
- 点击画布上方的纸页或纸燕，翻看山茶、手骨、头骨和春庭场景的观察手稿。用箭头翻页，点击插图标记查看局部。
- 作品详情可切换成品和创作过程，右侧的手记独立滚动。按左右方向键切换作品或翻图，按 Esc 返回。
- 骨镜默认展示颅骨与脑组织的局部透视。移动鼠标控制镜片，点标注放大局部。点击「旋转 3D 模型」后拖动旋转、用滚轮缩放或演示下颌开合。三维模式使用 WebGL 2 与 DecompressionStream，不支持时保留解剖图谱。
- 经历页可点击左侧时间轴或用方向键切换档案。关于页提供素材署名，联系页可复制邮箱、访问 GitHub 和下载简历。

## 目录

- `projects.js` 存放项目、作品链接和创作手记，`site.js` 负责页面切换和画布，`media.js` 负责视频播放和加载恢复。
- `garden/` 包含花圃、涂鸦工具、纸燕和手稿翻页。
- `profile/` 包含经历、关于和联系页面的内容与公开素材。
- `assets/` 供画布、手记与成品视频使用。`assets/stream/` 提供 60 fps 轻量版，`assets/light/` 存放轻量封面和透明图集。
- [`works/paper/`](works/paper/) 包含《纸上世界》的网页入口、游戏源码、构建说明和许可。游戏代码在打开试玩时才加载。
- `works/alice/` 包含网页版游戏和编辑器。第二章过场独立按需加载，首页只加载封面。
- `anatomy/` 包含解剖图谱、颅骨与下颌三维网格、渲染代码、模型导出脚本及署名。

## 素材说明

- [拈花成画](https://github.com/230107202001/nianhua-chenghua) 基于 d9116f5 制作独立体验副本。保留 Three.js、手势逻辑与随附许可，以 `works/camellia/veins.js` 生成花瓣纹理和微表面，`flower.js` 调整几何、颜色与光照响应。封面、视频和线稿由新模型另行渲染。手势模型和 Three.js 许可在 `works/camellia/vendor`。
- [骨镜](https://github.com/230107202001/skull-mirror) 的颅骨视频、静帧、网格图、组织层图及手骨图基于 [BodyParts3D © DBCLS](https://lifesciencedb.jp/bp3d/) 经 [DZLimited / X-Ray-Mirror](https://github.com/DZLimited/X-Ray-Mirror) 和 Skull Mirror 整理的模型。重新渲染了镜头、透视材质、图层，手部重新摆姿并描边排线。三维模式保留 86,438 个三角面。相关改编模型、图片和视频采用 [CC BY-SA 2.1 JP](https://creativecommons.org/licenses/by-sa/2.1/jp/)。页面“关于”及骨镜详情可查阅署名。
- [春庭之外](https://github.com/230107202001/paper-swallows) 首页采用母版 4.00–11.75 秒的 原速选段。详情页静音循环播放 13.5 秒的完整短片。详情默认使用 720p，可选 1080p 和 4K。高清源持续掉帧或超时会切回较低画质。蓝色纹样纸燕、俯视图及原片分镜来自原项目，米白纸燕是单独制作的画布装饰。

- [爱丽丝梦游仙境](https://230107202001.github.io/portfolio/#alice) 的动态封面为概念短片，使用 imagegen 与 Magnific 的 Grok Imagine 1.5 制作，经过循环衔接和插帧处理。创作手记采用游戏实机画面。游戏使用 Three.js，MIT 许可保留在游戏页面源代码中。
- [纸上世界](https://230107202001.github.io/portfolio/#paper) 的动态封面采用项目里的 Three.js 工坊与列车，沿专为循环拍摄的闭合线路渲染。首页和详情分别使用 832×468 与 1280×720 的 8 秒 60 fps 静音视频。试玩从可编辑、有起终点的示例轨道开始。
