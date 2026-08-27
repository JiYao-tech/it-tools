# build stage
FROM crpi-zjdcvd13vq3w70qs.cn-hangzhou.personal.cr.aliyuncs.com/zhang_feng/node:lts-alpine AS build-stage
# Set environment variables for non-interactive npm installs
ENV NPM_CONFIG_LOGLEVEL warn
ENV CI true

# ✅ 使用国内 npm 镜像（阿里云公共镜像，和你私有镜像同区域，速度最快）
ENV PNPM_REGISTRY=https://registry.npmmirror.com
ENV NPM_CONFIG_REGISTRY=https://registry.npmmirror.com

# 高德地图 API 密钥（请替换为您的实际密钥）
ENV VITE_AMAP_API_KEY=3aec83bd2088ca3e8d8d4d6cd4a7f54f
WORKDIR /app

COPY package.json pnpm-lock.yaml ./

# ✅ 安装与 lockfile 匹配的 pnpm 9.11.0（package.json: packageManager=pnpm@9.11.0）
# 使用 corepack 锁定版本，避免拉取最新 pnpm 10+ 导致 @pnpm/exe native binary 校验失败
RUN corepack enable \
    && corepack prepare pnpm@9.11.0 --activate \
    && pnpm config set registry https://registry.npmmirror.com \
    && pnpm config set network-concurrency 4 \
    && pnpm config set fetch-retries 5 \
    && pnpm config set fetch-retry-mintimeout 20000 \
    && pnpm config set fetch-retry-maxtimeout 120000 \
    && pnpm i --frozen-lockfile

COPY . .
RUN pnpm build

# production stage
FROM crpi-zjdcvd13vq3w70qs.cn-hangzhou.personal.cr.aliyuncs.com/zhang_feng/nginx:stable-alpine AS production-stage

COPY /root/mkcert-certs/cert.pem /etc/nginx/ssl/cert.pem
COPY /root/mkcert-certs/key.pem  /etc/nginx/ssl/key.pem

COPY --from=build-stage /app/dist /usr/share/nginx/html
COPY nginx.conf /etc/nginx/conf.d/default.conf
EXPOSE 80 443
CMD ["nginx", "-g", "daemon off;"]
