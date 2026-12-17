# 鄱阳湖 · 春洲静水

江西湖洲湿地的交互式三维微景观。项目用 Three.js 程序化生成地形、水湾、植物与动物，所有材质、关节运动与镜头都在本地运行，没有外部贴图、地图服务或网页控件。

[在线体验](https://yuxing-zhan.github.io/po-yang-lake-sandbox/) · [下载离线单页](./春洲静水.html) · [观赏说明](./观赏说明.txt)

![春洲静水全景](./docs/preview.jpg)

## 立即体验

直接打开仓库中的 [春洲静水.html](./春洲静水.html) 即可离线运行，无需安装依赖。建议使用支持 WebGL 2 的 Chrome 或 Edge。进入时靠近白鹤浅湾，按 `F` 或双击画面查看全景；计算机与移动端的具体操作见 [观赏说明](./观赏说明.txt)。

## 展示设计

湖洲水平面是 20 × 20 个场景单位。下方只保留约 3.05 单位的浅切面，上方为植物、云光和飞鸟活动空间。前缘水下剖面贯通至右侧，并将右前象限约一半保留作连续观赏水域。全景由 `3` 键进入，`5` 键沿水线平视，`6` 键靠近江豚，`7` 键观察水湾。载入时默认从白鹤浅湾开始。

右前象限在世界坐标上为 x 从 0 到 10，z 从 −5 到 5。`tools/geometry.mjs` 将其分为 250 × 250 格，按格心判断 `bayMask` 大于 0.5 的区域，得到 31,538 格，即象限的 50.4608%。四邻域搜索验证这些格连通，且其地形高程都低于水面。比例按新增水湾范围计算，周围原有浅汊另计。

地形、季节、生物体型、景观位置和密度均为艺术设计。江豚使用圆额、平顺背线和水平尾鳍，参考[南昌市东湖区政府的江豚介绍](https://dhq.nc.gov.cn/dhqrmzf/hbzt/202205/ead9be5a22224497ad164e90caffa5fc.shtml)。浅底设置贝类，生态背景可参阅[《湖泊科学》关于江西浅水湖泊底栖动物的研究](https://jlakes.alljournals.cn/hpkx/article/html/20240318)。作品不用于推断野生动物分布、水位或种群数量。

## 工程结构

| 文件 | 对应内容 |
| --- | --- |
| `index.html`、`lake.js` | 交互、场景调度、取景与时间 |
| `land.js`、`banks.js`、`lights.js` | 湖床、右前水湾、浅岸、涟漪、倒影和光照 |
| `craft.js`、`flora.js`、`willow.js`、`shore.js` | 合批造型、草叶、柳树和芦苇 |
| `cranes.js`、`backwater.js`、`wildlife.js` | 白鹤、绿头鸭、野兔、水龟和翠鸟 |
| `basin.js`、`river.js` | 江豚、鱼群、虾蚌和沉水植物 |
| `sky.js`、`breeze.js` | 燕子、白鹭、蜻蜓、柳絮与云 |
| `rhythm.js` | 动物的移动、停顿和步态时钟 |
| `build.mjs` | 打包离线单页、浏览器渲染验证与发布 |
| `tools/` | 几何核验、兼容性验证、定镜影片导出与局域网预览 |
| `docs/preview.jpg` | README 使用的全景缩略图 |
| `.github/workflows/pages.yml` | 将离线单页发布到 GitHub Pages |

## 重新生成

本仓库自带 `package.json` 与 `package-lock.json`。安装 Node.js 24 后，在仓库根目录运行：

```powershell
npm ci
npm run build
npm run publish
npm run measure
npm run verify:desktop
npm run verify:phone
npm run verify:edge
```

- `npm run build` 在 `检查/` 内生成候选页和预览图。
- `npm run publish` 只有在 Chrome 通过加载与渲染检查后，才会替换根目录的离线入口 `春洲静水.html`。
- `npm run verify:desktop`、`npm run verify:phone` 和 `npm run verify:edge` 分别检查桌面交互、移动端触控与 Edge 兼容性；未安装 Edge 时可跳过最后一条。
- 构建和验证脚本默认调用本机已安装的 Chrome。`检查/`、`成片/`、`node_modules/` 等本地产物均已写入 `.gitignore`。

## 导出定镜影片

影片导出是可选流程。若本机没有 FFmpeg，可为项目单独准备编码工具；这个约 100 MB 的缓存不会上传到仓库：

```powershell
python -m pip install --no-deps --only-binary=:all: --target 临时工具 imageio-ffmpeg
npm run movie:lake
npm run movie:bay
```

`movie:lake` 导出 3840 × 2160 全景，`movie:bay` 导出 1920 × 1080 的右侧水湾。默认每秒 30 帧，10 秒固定镜头，无音轨。导出器把每帧和本次 HTML 的副本保存在 `检查/` 内的专用目录；相同源文件和机位下再次运行同一命令可续作。成片使用第 0 到 299 帧，另取 10 秒时刻与第 0 帧比较。编码后解码核对帧数、时长，再替换到 `成片/`。

## 展示与分发

- **在线演示**：推送到 `main` 分支后，GitHub Actions 会把 `春洲静水.html` 复制为 Pages 站点的 `index.html` 并部署，地址为 <https://yuxing-zhan.github.io/po-yang-lake-sandbox/>。
- **离线分享**：只发送 `春洲静水.html` 即可，页面已内嵌 Three.js 及对应许可。
- **手机预览**：运行 `手机预览.cmd`（或 `npm run phone`），手机和电脑连接同一局域网后，用手机扫码打开临时地址；按 `Ctrl+C` 停止。该预览只在运行期间通过随机路径提供离线页。实体手机的图形性能和实际网络环境仍需视设备而定。

## 说明

仓库只保留源码、离线展示页、说明文档、必要的构建/验证工具与一张压缩预览图。逐帧渲染、测试截图、编码工具缓存、本地恢复点和制作过程文件属于本地产物，不会进入版本库。
