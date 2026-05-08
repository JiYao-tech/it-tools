# build stage
FROM crpi-zjdcvd13vq3w70qs.cn-hangzhou.personal.cr.aliyuncs.com/zhang_feng/node:lts-alpine AS build-stage
# Set environment variables for non-interactive npm installs
ENV NPM_CONFIG_LOGLEVEL warn
ENV CI true

# 高德地图 API 密钥（请替换为您的实际密钥）
ENV VITE_AMAP_API_KEY=3aec83bd2088ca3e8d8d4d6cd4a7f54f
WORKDIR /app
COPY package.json pnpm-lock.yaml ./
RUN npm install -g pnpm && pnpm i --frozen-lockfile
COPY . .
RUN pnpm build

# production stage
FROM crpi-zjdcvd13vq3w70qs.cn-hangzhou.personal.cr.aliyuncs.com/zhang_feng/nginx:stable-alpine AS production-stage
COPY --from=build-stage /app/dist /usr/share/nginx/html
COPY nginx.conf /etc/nginx/conf.d/default.conf
EXPOSE 80
CMD ["nginx", "-g", "daemon off;"]
