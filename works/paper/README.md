# 纸上世界 · 微缩工具房

[直接试玩](https://230107202001.github.io/portfolio/works/paper/) · [创作手记](https://230107202001.github.io/portfolio/#paper/process)

在纸上画一条轨道，调出坡度，再坐到前排。可以从左侧「结构手册」接入回环、螺旋和桶滚，或打开「事故实验」试着修复一条会失速的线路。

## 操作

- 拖动轨道改变走向，按住 Shift 上下拖动调高度。右键旋转，滚轮缩放。选择「另画一条」可替换示例，松手后可从两端续画。
- 点「上车试跑」出发。C 切换跟车，V 切换全景，L 切换光线，M 查看受力。空格制动，P 暂停，R 重新发车，Esc 回到画板。
- 三节车厢共用一条空间曲线。试车模型以每秒 120 步计算沿轨运动，根据车厢的位置和朝向估算载荷。结果仅用于游戏，不能用作工程安全依据。刷新页面将恢复默认线路。

## 运行与修改

请使用支持 WebGL 2 的桌面浏览器。GitHub Pages 直接提供本目录中的静态文件。要在本地预览，请在此目录执行 `python3 -m http.server 8000 --bind 127.0.0.1` 后打开 [本地页面](http://127.0.0.1:8000/)。

入口是 `index.html`。逻辑入口为 `atelier/atelier.js`，通用轨道及纸船场景位于 `src/`。修改 JavaScript 后，在本目录执行以下命令并同步提交更新后的 `game.js`。

```sh
npm exec --package=esbuild@0.28.2 -- node build.mjs
```

Three.js r187 随站点提供，保留 [MIT 许可](vendor/THREE-LICENSE.txt)。Long Cang 与 Zhi Mang Xing 字体使用 SIL OFL 1.1，许可见 [Long Cang](assets/longcang-OFL.txt) 和 [Zhi Mang Xing](assets/zhimangxing-OFL.txt)。工作台与画本的两张背景由图像生成工具制作，按需加载。过山车、轨道、工具房及灯光通过 Three.js 实时绘制。
