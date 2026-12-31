# 室内素材与重建

项目使用 Poly Haven 提供的 [CC0 素材](https://polyhaven.com/license)。

- 艺术家画室为 Oliksiy Yakovlyev 的 [Artist Workshop](https://polyhaven.com/a/artist_workshop)。
- 音乐厅为 Sergej Majboroda 的 [Music Hall 01](https://polyhaven.com/a/music_hall_01)。

预处理脚本将 8K EXR 全景转换为两档 JPEG，再向八个水平方向与天顶、地面投射宽视场图像。用 [Depth Anything V2 Small](https://huggingface.co/depth-anything/Depth-Anything-V2-Small-hf) 估计每张图的相对逆深度，在交叠区域对齐，合并到一张 2048 × 1024 的灰度图。全景深度没有米制标定。

浏览器通过 GPU 在经纬网格内生成样本，按纬度降低极区采样密度。依据深度把中心沿视线放到三维空间，再将切向与法向高斯轴通过透视投影的雅可比矩阵映射成椭圆。剖视时用深度梯度倾斜切平面，保留一个可旋转的非对称视锥切片。遮挡按小块的平均逆深度近似排序。静止时提高采样密度，计数为视野相交分块的预计采样数，包含边缘裁掉的点。点云与椭圆模式有意抽稀，便于观察。室内数据没有通过多视角照片训练，侧移幅度有限，遮挡后方无数据。

## 从原始素材重新生成

日常构建只用 pnpm。若要重新生成全景贴图与深度图，在空的临时目录中执行下列命令。把 LAB 设为项目绝对路径。首次下载需联网，权重和 EXR 不随网页发布。

```sh
uv venv --python 3.12
uv pip install pillow numpy scipy torch torchvision transformers==4.52.4 safetensors OpenEXR
mkdir -p model
for id in artist_workshop music_hall_01; do
  curl -fL "https://dl.polyhaven.org/file/ph-assets/HDRIs/exr/8k/${id}_8k.exr" -o "$id.exr"
done
for f in config.json preprocessor_config.json model.safetensors; do
  curl -fL "https://huggingface.co/depth-anything/Depth-Anything-V2-Small-hf/resolve/main/$f" -o "model/$f"
done
.venv/bin/python "$LAB/scripts/build_interiors.py"
```
