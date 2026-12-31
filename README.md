# 高斯泼溅实验室

[English](README.en.md) · [打开实验室](https://tools.xiaosang.cc/gaussian-splatting-lab/) · v1.1.0 · [GitHub](https://github.com/holynova/gaussian-splatting-lab)

同一只翠鸟，为什么从几万个点变成了连贯的羽毛？走进画室与音乐厅，再对比翠鸟、水母和土星，观察同一种投影和叠加原理。

![古典音乐厅高斯泼溅分屏对比与实时渲染控制](assets/screenshot.png)

[![扫码体验](assets/qr.png)](https://tools.xiaosang.cc/gaussian-splatting-lab/)

使用支持 WebGL 2 的浏览器访问 http://127.0.0.1:5187/ 。首次安装运行 `pnpm install`，然后用 `pnpm dev --host 127.0.0.1 --port 5187` 启动。保持服务运行，在装有 Chrome 的机器上执行 `pnpm test`。用 `pnpm run build` 重建 dist。

## 室内导览

选择艺术家画室或古典音乐厅，按 1–4 切换细节，拖动环视，滚轮或双指缩放。按 A / D 小幅侧移。用分屏看离散样本怎样形成连贯图像，再点空间剖视，旋转观察当前视野里的前后关系。深度视图里金色近、蓝色远。

![艺术家画室](assets/studio.jpg)

![古典音乐厅](assets/hall.jpg)

两处室内采用实拍全景加估算深度，可查看[原始来源与处理方式](scripts/INTERIORS.md)。每处先加载 4K，全尺寸纹理可用时渐进切换到 8K。单幅全景无法提供遮挡后方的形状，侧移和剖视可能出现缝隙。

## 三分钟讲解顺序

1. 选翠鸟，将采样比例调到 5%，依次切换点云、椭圆、泼溅。每次都用相同的中心，分别观察位置、投影范围和连续的颜色。恢复 100%，播放演示，看羽毛的空隙如何消失。
2. 打开原理拆解，拉宽高斯核，再旋转椭球。让观众预测长轴朝向相机时，画面里的椭圆会怎样变。
3. 在叠加页交换图层。青色在前且中心不透明度为 75% 时，后层橙色只贡献 25% × 80% = 20%。切到水母，观察透过伞盖的触须。
4. 切到土星，播放演示，观察光环前后关系。最后讲解真实照片如何产生高斯。

## 实现边界

三个物体场景来自可复现的程序采样。每个高斯保存位置、三个带尺度的主轴、固定 RGB 和不透明度。渲染器在 CPU 上按中心深度从远到近排序，WebGL 2 用透视投影的局部雅可比矩阵映射协方差，加入 0.24 像素²的低通项，按三倍标准差截断，并以透明度合成。椭圆模式显示 1.65σ 等值线。排序是近似的，交叠处可能出现跳变。没有实现照片训练、球谐颜色和分块光栅化。

参考 [Kerbl 等，SIGGRAPH 2023，3D Gaussian Splatting for Real-Time Radiance Field Rendering](https://repo-sam.inria.fr/fungraph/3d-gaussian-splatting/)。
