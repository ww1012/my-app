# Vue Tetris · 俄罗斯方块

基于 **Vite + Vue 3** 的纯前端俄罗斯方块小游戏，用来练习部署到 Vercel。

## 本地运行

```bash
npm install     # 安装依赖
npm run dev     # 启动开发服务器 (默认 http://localhost:5173)
npm run build   # 打包到 dist/
npm run preview # 本地预览打包结果
```

## 操作方式

| 按键 | 功能 |
|------|------|
| ← → | 左右移动 |
| ↑ | 旋转 |
| ↓ | 加速下落 |
| 空格 | 直接落到底 |
| P | 暂停 / 继续 |
| R | 重新开始 |

移动端会自动显示触控按钮。

## 部署到 Vercel

### 方式一：通过 Git（推荐）
1. 把项目推到 GitHub（新建一个仓库，`git init` → `git add .` → `git commit` → `git push`）。
2. 打开 [vercel.com](https://vercel.com)，`Add New → Project`，导入该仓库。
3. Vercel 会自动识别为 **Vite** 项目：
   - Build Command: `npm run build`
   - Output Directory: `dist`
4. 点击 **Deploy**，等待几十秒即可获得线上地址。

### 方式二：Vercel CLI
```bash
npm i -g vercel
vercel          # 首次会引导登录 & 配置
vercel --prod   # 部署到生产环境
```

## 技术栈
- Vite 5
- Vue 3 (`<script setup>` 组合式 API)
- 纯前端，无后端依赖
