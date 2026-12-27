# 风旗 · Visual Coding 物理与工程仿真题包（布料模拟 · 专家）

一道完整的 Visual Coding 创意编程评测题：给定物理规格与 5 个场景参数，用原生代码实现可运行、可交互、可渲染的 2D 布料仿真实验台。四部分齐全：原始需求、输入素材、参考成品、验收 rubric。

## 目录结构与格式
```
cloth-sim/                     题包根目录（一个仓库）
├── brief.md                   原始需求 R1–R12、三轮演进、合规边界
├── inputs/
│   ├── physics-spec.md        Verlet 积分、距离约束投影、能量/误差度量与参数范围
│   └── scenarios.json         5 个可复现场景参数（含种子 20261227）
├── solution/                  可运行参考成品
│   ├── index.html             画布、HUD、场景按钮、参数滑块、验收输出
│   ├── style.css              深色实验台样式与响应式断点
│   ├── cloth.js               物理引擎与 verify()
│   ├── app.js                 渲染、交互与 ?verify=1 入口
│   └── README.md              构建与启动说明、R1–R12 需求对照
├── rubric.md                  视觉 / 功能 / 定量 可判定（是/否）验收表 + 反向检查
├── CHECKLIST.md / MANIFEST.md / PROVENANCE.md / LICENSE / CHECKSUMS.sha256
├── verification-evidence.json 自动验收实测输出
└── .git/                      版本历史（tag v0.1 / v0.2 / v0.3）
```
全部文本文件 UTF-8、LF；无二进制依赖；无第三方物理引擎、CDN 或外链资源。

## 启动与验收
```sh
cd solution && python -m http.server 8080
# 交互实验台： http://127.0.0.1:8080/
# 自动验收：   http://127.0.0.1:8080/?verify=1
```
`?verify=1` 依次运行 5 个场景各两次，输出每个场景的 `energy_drift_pct`、`constraint_error_px`、`trajectory_hash`、`deterministic`、`nan_count`、`broken_constraints`、`passed`，以及顶层 `all_passed=true`。
