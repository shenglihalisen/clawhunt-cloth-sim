# 验收 rubric（可判定 是 / 否）

## 一、视觉（Visual）
| 编号 | 达标条件（是/否） | 复核方法 |
|---|---|---|
| V1 | 布料网格与约束线清晰，未断裂为青色、断裂为半透明红色、钉住点为黄色 | 打开 `/` 截图对照 |
| V2 | 参数面板不遮挡画布；HUD 显示场景/步数/质点数/断裂数/平均约束误差 | 1440px 截图 |
| V3 | 风力 > 0 时显示风向箭头；1440 / 768 / 390 三档宽度无横向溢出 | 三档响应式截图 |

## 二、功能（Functional）
| 编号 | 达标条件（是/否） | 复核方法 |
|---|---|---|
| F1 | 鼠标按住任意非钉住质点拖动，网格随之变形；松开后继续运动 | 手动拖拽 |
| F2 | 拖动重力/阻尼/刚度迭代/风力/撕裂系数滑块，数值标签更新且下一帧起生效 | 拖动各滑块观察 HUD 与形态 |
| F3 | 暂停/继续、单步、重置按钮生效；切换 5 个场景按钮后场景重置 | 逐按钮点击 |
| F4 | 撕裂场景（wind=1.0, tearFactor=1.35）约束断裂数 > 0，HUD 同步显示 | 选择「撕裂」运行 |
| F5 | 拖拽拉伸场景网格明显拉长且不断裂（broken=0） | 选择「拖拽拉伸」运行 |

## 三、定量（Quantitative）
| 编号 | 达标条件（是/否） | 复核方法 |
|---|---|---|
| Q1 | `flag_static`：`energy_drift_pct < 1`（实测 0.0001） | `?verify=1` 输出 JSON |
| Q2 | 5 个场景 `constraint_error_px < 0.5`（实测 0.0076–0.2668） | 同上 |
| Q3 | 5 个场景 `nan_count = 0` 且 `steps = 600` | 同上 |
| Q4 | 5 个场景 `deterministic = true`（同种子两次运行 `trajectory_hash` 相同） | 同上 |
| Q5 | `scenario_count = 5`，`all_passed = true`，`dt_ms = 16.6667`，`external_requests = 0`，`console_errors = 0` | 同上 |

## 四、反向检查（空提交 / 不完整实现不通过）
- 删除 `cloth.js`：`?verify=1` 无输出 → 不通过。
- 把 `iterations` 设为 0：约束不投影，`constraint_error_px` 远超 0.5 → 不通过。
- 去掉 `mulberry32` 固定种子改用 `Math.random()`：两次运行 `trajectory_hash` 不同，`deterministic=false` → 不通过。
- 把 `tearFactor` 设为 999：撕裂场景 `broken_constraints=0`，F4 不通过。
