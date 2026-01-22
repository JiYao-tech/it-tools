# IT Tools 构建操作文档

## 项目概述

IT Tools 是一个为开发者提供实用在线工具的集合，采用现代化的前端技术栈构建。该项目基于 Vue 3、Vite、TypeScript 等技术开发，具有良好的用户体验和丰富的功能。

## 技术栈

- **框架**: Vue 3
- **构建工具**: Vite
- **语言**: TypeScript
- **样式**: UnoCSS, Less
- **包管理**: pnpm
- **UI 库**: Naive UI, Tabler Icons
- **国际化**: Vue I18n

## 开发环境准备

在开始构建项目前，请确保已安装以下软件：

- Node.js (版本 >= 18)
- pnpm (推荐使用最新版本)

### 安装依赖

```bash
pnpm install
```

## 构建脚本说明

项目提供了多个构建和开发相关的脚本，在 `package.json` 中定义：

### 主要脚本

- `dev` - 启动开发服务器
- `build` - 构建生产版本
- `preview` - 预览构建结果
- `build-and-deploy` - 构建并部署到 Spring Boot 项目

### 其他脚本

- `test` / `test:unit` - 运行单元测试
- `test:e2e` - 运行端到端测试
- `lint` - 检查代码风格
- `typecheck` - 类型检查
- `release` - 发布新版本
- `script:create:tool` - 创建新工具

## 构建过程详解

### 1. 基础构建 (`pnpm build`)

基础构建命令会执行以下步骤：

```bash
vue-tsc --noEmit && vite build
```

此命令会：
- 首先进行类型检查（无输出）
- 然后使用 Vite 构建生产版本

### 2. 自定义构建和部署 (`pnpm build-and-deploy`)

该脚本位于 `scripts/build-and-deploy.mjs`，包含以下步骤：

1. **内存优化设置**：为 Node.js 分配更多内存（`--max_old_space_size=4096`）
2. **平台兼容性**：针对 Windows 和非 Windows 系统分别设置环境变量
3. **执行构建**：运行 `pnpm build`
4. **验证构建产物**：检查 `dist` 目录是否存在
5. **清理旧文件**：删除目标目录中的旧静态资源
6. **复制文件**：将构建产物复制到 Spring Boot 项目的静态资源目录

默认的 Spring Boot 静态资源目录是：
```
E:/project/device/src/main/resources/static/it-tools
```

## Vite 配置详情

项目的 Vite 配置 (`vite.config.ts`) 包含以下关键设置：

### 基础路径配置

```typescript
const baseUrl = process.env.BASE_URL ?? '/device-api/it-tools/';
```

构建的基础路径，默认为 `/device-api/it-tools/`，可以通过环境变量 `BASE_URL` 覆盖。

### 代理配置

开发环境中支持 API 代理：

- 默认目标：`http://192.168.56.2:8080`
- 可通过 `VITE_API_TARGET` 环境变量自定义
- 可通过 `VITE_ENABLE_PROXY` 环境变量控制是否启用

### 构建输出配置

- 输出目录：`dist`
- 清空输出目录：`true`
- 资源文件分类存放：
  - CSS 文件：`css/[name]-[hash].[ext]`
  - JS 文件：`js/[name]-[hash].[ext]`
  - 图片文件：`images/[name]-[hash].[ext]`
  - 其他资源：`assets/[name]-[hash].[ext]`

### 插件列表

- Vue 3 支持
- Vue JSX 支持
- 国际化 (Vue I18n)
- 自动导入 (Auto Import)
- 图标支持 (Icons)
- 组件自动导入 (Components)
- UnoCSS
- PWA 支持
- Markdown 支持
- SVG 加载器

## 自定义构建脚本

### build-and-deploy.mjs

这是项目的主要部署脚本，主要功能包括：

- 内存优化：在构建时分配更多内存以避免内存不足错误
- 平台兼容：处理 Windows 和 Unix 系统的差异
- 部署集成：将构建产物复制到 Spring Boot 项目的指定位置
- 错误处理：提供清晰的错误信息

#### 使用方法

```bash
pnpm run build-and-deploy
```

#### 自定义部署路径

如需修改部署的目标路径，可以编辑 `scripts/build-and-deploy.mjs` 文件中的：

```javascript
const SPRING_BOOT_STATIC_PATH = 'E:/project/device/src/main/resources/static/it-tools';
```

### create-tool.mjs

用于快速创建新工具的脚手架脚本：

```bash
pnpm run script:create:tool <tool-name>
```

该脚本会自动生成：
- 工具组件文件
- 工具配置文件
- 测试文件
- E2E 测试文件
- 更新工具索引文件

## 环境变量

### 构建时环境变量

- `BASE_URL` - 设置应用的基础路径
- `VITE_API_TARGET` - 设置代理目标地址
- `VITE_ENABLE_PROXY` - 控制是否启用代理

### 构建后部署

构建后的文件位于 `dist` 目录，可以直接部署到任何静态文件服务器。

## 故障排除

### 构建内存不足

如果遇到内存不足错误，可以在运行构建命令前设置：

```bash
# Linux/macOS
NODE_OPTIONS="--max_old_space_size=4096" pnpm build

# Windows
$env:NODE_OPTIONS="--max_old_space_size=4096"; pnpm build
```

### 类型检查错误

如果类型检查失败，请检查 TypeScript 配置或修复类型错误。

### 代理配置问题

确保代理目标服务器正在运行且可访问。

## 部署说明

### 部署到 Spring Boot 项目

使用 `pnpm run build-and-deploy` 命令可直接将构建产物部署到预设的 Spring Boot 项目路径。

### 自定义部署

如果需要部署到其他位置，只需运行 `pnpm build`，然后将 `dist` 目录的内容复制到您的服务器即可。

## 版本发布

项目使用 `standard-version` 进行版本管理：

```bash
pnpm run release
```

此命令会自动生成版本号、更新 CHANGELOG 并提交更改。