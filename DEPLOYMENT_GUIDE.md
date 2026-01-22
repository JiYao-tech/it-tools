# 部署指南

本文档描述了如何为不同环境配置 IT Tools 项目。

## 开发环境配置

开发环境使用基础路径 `/` 以确保国际化功能正常工作。

启动开发服务器：
```bash
npm run dev
# 或
pnpm dev
```

访问地址：`http://localhost:5173/`

## 生产环境配置

生产环境需要将应用部署到 `/device-api/it-tools/` 路径下。

### 构建命令

使用以下命令构建适用于生产环境的版本：
```bash
# 使用构建部署脚本（推荐）
npm run build-and-deploy
# 或
node scripts/build-and-deploy.mjs
```

### 手动构建

如果需要手动构建，可以使用：
```bash
# 设置环境变量并构建
cross-env BASE_URL="/device-api/it-tools/" npm run build
```

## 配置说明

### Vite 配置

项目使用动态 Vite 配置，根据构建模式自动设置基础路径：

- 开发模式 (`npm run dev`)：基础路径为 `/`
- 生产模式 (`npm run build`)：基础路径为 `/device-api/it-tools/`

### 国际化配置

- JIT 编译已启用以支持动态语言切换
- 国际化文件位于 `locales/` 目录
- 所有国际化键值对都已正确配置

## 部署路径

构建后的文件将被复制到 Spring Boot 项目的静态资源目录：
`E:/project/device/src/main/resources/static/it-tools`

## 注意事项

1. **国际化路径问题**：在 `/device-api/it-tools/` 路径下访问时，确保所有国际化资源都能正确加载
2. **静态资源路径**：CSS、JS 和图片等资源路径应根据基础路径正确引用
3. **PWA 配置**：PWA 的 `start_url` 会根据基础路径自动调整