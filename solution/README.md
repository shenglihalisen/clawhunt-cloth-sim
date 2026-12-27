# 风旗 · 参考成品构建与启动说明

纯原生 HTML5 + Canvas 2D + Vanilla JS，零 npm、零构建、零物理引擎依赖。

## 启动
```sh
cd solution
python -m http.server 8080
# 交互实验台： http://127.0.0.1:8080/
# 自动验收：   http://127.0.0.1:8080/?verify=1   → 右侧 #verify-result 输出 JSON
```

## 文件
| 文件 | 作用 |
|---|---|
| `index.html` | 画布、HUD、5 场景按钮、5 个参数滑块、暂停/单步/重置、验收输出 |
| `style.css` | 深色实验台样式，980px / 480px 响应式 |
| `cloth.js` | 物理引擎：`createCloth(cfg)`、`advance(cloth)`、`energy(cloth)`、`meanConstraintError(cloth)`、`hashCloth(cloth)`、`simulate(cfg, opts)`、`verify()`、`SCENARIOS`（5 个） |
| `app.js` | 渲染（约束线 + 质点 + 风向箭头）、交互（滑块、拖拽、按钮）、`?verify=1` 入口 |

## 需求对照（R1–R12）
| 需求 | 实现位置 |
|---|---|
| R1 Verlet + PBD 固定步长 | `cloth.js` `DT=1/60`；`advance()` 中速度阻尼、外力累加与 `iterations` 次约束投影 |
| R2 网格与钉住点 | `createCloth()`：`r===0` 的质点 `pinned=1` |
| R3 5 个场景 | `SCENARIOS` 数组（flag_static / flag_sidewind / curtain_drape / drag_stretch / tear_rip） |
| R4 参数面板 | `index.html` 5 个 range；`app.js` `applyOverrides()` |
| R5 拖拽 | `app.js` `pointerdown/pointermove/pointerup` + `nearest()` |
| R6 暂停/单步/重置 | `app.js` `#btn-pause`、`#btn-step`、`#btn-reset` |
| R7 撕裂 | `advance()` 中 `len > rest * tearFactor` → `con.broken = true` |
| R8 HUD | `app.js` `updateHud()` 写 `#hud-*` |
| R9 能量漂移 | `simulate()` 取第 240/300 步 `energy()` 计算 `energy_drift_pct` |
| R10 约束误差 / NaN | `meanConstraintError()`；`simulate()` 统计非有限坐标 |
| R11 确定性 | `mulberry32(seed=20261227)` + 固定步数；`verify()` 对每个场景跑两次比较 `trajectory_hash` |
| R12 响应式 | `style.css` `@media (max-width:980px)`、`@media (max-width:480px)` |

## 验收输出字段
`scenarios[]: {scenario, steps, particles, broken_constraints, energy_drift_pct, constraint_error_px, trajectory_hash, deterministic, nan_count, passed}`；顶层 `scenario_count=5, all_passed=true, external_requests=0, console_errors=0, dt_ms=16.6667, solver="verlet+pbd"`。
