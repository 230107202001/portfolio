# Q. Portfolio · 钱世杰

[浏览作品集](https://230107202001.github.io/portfolio/)　[经历](https://230107202001.github.io/portfolio/#experience)　[关于](https://230107202001.github.io/portfolio/#about)　[联系](https://230107202001.github.io/portfolio/#contact)

桌面浏览器上的交互作品集，收录《拈花成画》《骨镜》《春庭之外》和制作手记。静态站点用相对路径加载资源，直接由 GitHub Pages 发布仓库根目录，无需构建。

## 本地运行

在仓库根目录运行 `python3 -m http.server 8000 --bind 127.0.0.1`，访问 [本地预览](http://127.0.0.1:8000/)。手势识别需要本地服务或 HTTPS，只有主动开启相机时才请求权限。

## 桌面操作

- 初始画布比例为 60%。拖动空白区域可平移画布，选中左侧的铅笔后才能画画。按 Esc 退出画笔，点击右下角的小地图可定位。
- 纸燕带你翻看山茶、手骨、头骨和春庭场景的观察手稿。用箭头翻页，点击插图标记查看局部。
- 作品详情可切换成品和创作过程，右侧的手记独立滚动。按左右方向键切换作品或翻图，按 Esc 返回。
- 经历页可点击左侧时间轴或用方向键切换档案。关于页提供素材署名，联系页可复制邮箱、访问 GitHub 和下载简历。

## 目录

- `projects.js` 存放项目、作品链接和创作手记，`site.js` 负责页面切换、画布和视频播放。
- `garden/` 包含花圃、涂鸦工具、纸燕和手稿翻页。
- `profile/` 包含经历、关于和联系页面的内容与公开素材。
- `assets/` 供画布、手记与成品视频使用。春庭之外根据播放情况在 4K 和 1080p 间切换。

## 素材说明

- [拈花成画](https://github.com/230107202001/nianhua-chenghua) 基于 d9116f5 制作独立体验副本。保留 Three.js、手势逻辑与随附许可，以 `works/camellia/veins.js` 生成花瓣纹理和微表面，`flower.js` 调整几何、颜色与光照响应。封面、视频和线稿由新模型另行渲染。手势模型和 Three.js 许可在 `works/camellia/vendor`。
- [骨镜](https://github.com/230107202001/skull-mirror) 的颅骨视频、静帧、网格图、组织层图及手骨图基于 [BodyParts3D © DBCLS](https://lifesciencedb.jp/bp3d/) 经 [DZLimited / X-Ray-Mirror](https://github.com/DZLimited/X-Ray-Mirror) 和 Skull Mirror 整理的模型。重新渲染了镜头、透视材质、图层，手部重新摆姿并描边排线。相关改编图片和视频采用 [CC BY-SA 2.1 JP](https://creativecommons.org/licenses/by-sa/2.1/jp/)。页面“关于”及骨镜详情可查阅署名。
- [春庭之外](https://github.com/230107202001/paper-swallows) 首页采用母版 4.00–11.75 秒的 1080p 原速选段。详情页静音循环播放 13.5 秒的完整短片。电脑浏览器默认使用 4K，省流量模式下使用 1080p。4K 视频持续掉帧时会自动切回 1080p。蓝色纹样纸燕、俯视图及原片分镜来自原项目，米白纸燕是单独制作的画布装饰。
