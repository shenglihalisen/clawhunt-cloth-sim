# 物理规格：2D 布料仿真（Verlet + 距离约束）

## 1. 状态与积分
每个质点保存当前位置 `(x, y)` 与上一步位置 `(px, py)`。固定步长 `dt = 1/60 s`。
```
vx = (x - px) * damping
vy = (y - py) * damping
nx = x + vx + wind(t)
ny = y + vy + gravity
px = x; py = y; x = nx; y = ny
```
- 风：`wind(t) = windBase * (0.6 + 0.4 * sin(2π * t / 1.7))`，`windBase = 0` 时无风。
- 钉住点（pinned）：首行质点固定不动，只参与约束投影的另一侧。

## 2. 距离约束（Gauss-Seidel 投影）
对每条约束 `(a, b, rest)`：
```
d = b.pos - a.pos ; len = |d| ; diff = (len - rest) / len
if len > rest * tearFactor: 标记为断裂并移除
a.pos += d * diff * 0.5 * wA ; b.pos -= d * diff * 0.5 * wB
```
其中 `w = 0`（pinned）或 `1`（自由）；每步迭代 `iterations` 次。结构约束连接上下左右相邻质点，`rest = spacing`。

## 3. 能量与误差度量
- 总能量 `E = 0.5 * Σ(vx² + vy²) - gravity * Σ y`（y 向下为正，势能为负）。
- 能量漂移：静止场景第 240 步与第 300 步的 `|ΔE| / max(|E240|, 1e-9) × 100%`，阈值 `< 1%`。
- 平均约束误差：最后一步所有未断裂约束 `mean(|len - rest|)`，阈值 `< 0.5 px`。
- 轨迹哈希：最后一步所有质点坐标四舍五入到 0.01 px 后做 FNV-1a 32 位哈希；同种子两次运行必须完全一致。
- NaN 计数：600 步内任何非有限坐标计 1 次，阈值 `0`。

## 4. 参数范围（UI 滑块）
重力 `0–1.0`，阻尼 `0.90–0.999`，刚度迭代 `1–12`，风 `0–0.3`，撕裂系数 `1.2–6.0`。

## 5. 确定性
初始抖动由 `mulberry32(seed=20261227)` 生成，步数与迭代次数固定，无时间相关随机源。
