# 栖居 · 住宅三维看房

[打开三维看房](https://zfc-zfc.github.io/qiju-3d/)

使用 Three.js 展示从 Blender 导出的全高模型与 1.16 米剖面。空间比例依据视频估计，适合查看房间与家具关系。

手机端单指旋转、双指缩放和平移，双击聚焦。桌面端左键旋转、滚轮缩放、右键平移。俯视状态点房间标记或底部缩略图打开室内图集。

## 材质与光照

- 左下角可以在日光和暖灯之间切换。点入房间后，通过顶部按钮对比同一机位的两种光照。15 个机位共有 30 张 Blender 室内渲染图。
- 三维模型使用 11 组材质贴图。木板与石材逐件错开纹理，表面根据粗糙度和高度细节显示反光。接触阴影、日照与灯光预先计算，再由浏览器根据视角显示。
- 网页保留可交互的实时近似效果。灯光、饰面和布局均为视觉重建，不能用于照度评估或施工测量。

## 文件与运行

- `docs/` 是可直接部署的网站，可以通过 `python3 -m http.server 8000 --bind 127.0.0.1 --directory docs` 在本机预览。
- `docs/space.bin` 为转换好的几何、光影贴图与缩略图。材质在 `docs/surfaces.webp`，室内大图在 `docs/rooms/`，按需加载。未包含原始拍摄视频、地理标签或 Blender 工程。
- 界面代码在 `src/`。要更新页面，安装 Node.js，执行 `npm ci` 和 `npm run build`。生成的 `viewer-offline.html` 可独立打开，无需网络。

网页开放后任何拿到链接的人都可以查看并保存模型。此仓库仅包含网页展示所需内容。

## 贴图来源

[Poly Haven](https://polyhaven.com/license) 提供 [白橡木](https://polyhaven.com/a/white_oak_veneer)、[橡木](https://polyhaven.com/a/oak_veneer_02)、[白蜡木](https://polyhaven.com/a/ash_veneer)、[胡桃木](https://polyhaven.com/a/walnut_veneer)、[亚麻](https://polyhaven.com/a/rough_linen)、[针织棉](https://polyhaven.com/a/cotton_jersey)、[墙面](https://polyhaven.com/a/white_plaster_02)、[日间环境](https://polyhaven.com/a/hotel_rooftop_balcony)和[夜间环境](https://polyhaven.com/a/rooftop_night)。

[ambientCG](https://docs.ambientcg.com/license/) 提供 [Marble014](https://ambientcg.com/view?id=Marble014)、[Marble020](https://ambientcg.com/view?id=Marble020)、[Marble021](https://ambientcg.com/view?id=Marble021) 和 [Travertine009](https://ambientcg.com/view?id=Travertine009)。
