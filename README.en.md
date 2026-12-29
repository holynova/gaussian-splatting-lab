# Gaussian Splatting Lab

[中文](README.md) · [Launch lab](https://tools.xiaosang.cc/gaussian-splatting-lab/) · v1.0.1 · [GitHub](https://github.com/holynova/gaussian-splatting-lab)

How do thousands of points become a bird's feathers? Rotate three scenes and inspect how position, projected shape and opacity change the image. The interactive controls and guided lessons are in Chinese.

![Kingfisher rendered with Gaussian splats and live controls](assets/screenshot.png)

[![Scan to open the lab](assets/qr.png)](https://tools.xiaosang.cc/gaussian-splatting-lab/)

## Three-minute walkthrough

1. Set the kingfisher's sampling rate to 5%. Switch from centers to ellipses to splats. Restore 100% and play the size demonstration to close the gaps between feathers.
2. Open the lessons. Widen the kernel, then rotate the ellipsoid. Predict what happens when its longest axis points at the camera.
3. Swap the two layers. With cyan at 75% opacity in front, orange contributes only 25% × 80% = 20% at the center. Explore the same effect in the jellyfish.
4. Play the Saturn demonstration. Follow the rings as they cross the planet, then read how training from photographs produces Gaussians.

## Run locally

Use a WebGL 2 browser and pnpm. Install with `pnpm install`, start with `pnpm dev --host 127.0.0.1 --port 5187` and visit http://127.0.0.1:5187/ . With Chrome installed and the server running, run `pnpm test`. Rebuild dist with `pnpm run build`.

## Rendering model

Reproducible procedural samples store a center, three scaled axes, constant RGB and opacity. The CPU sorts centers back to front. WebGL 2 projects covariance using the local perspective Jacobian, adds a 0.24 px² low-pass term and composites alpha within three standard deviations. Outline mode traces 1.65σ. Center sorting can cause popping where splats intersect. The demo omits photo training, spherical harmonics and tiled rasterization.

Based on [Kerbl et al., SIGGRAPH 2023](https://repo-sam.inria.fr/fungraph/3d-gaussian-splatting/).
