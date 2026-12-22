# Image của agent. Nằm ở gốc repo vì LiveKit Cloud build từ đây: lk agent deploy
FROM node:22-slim
# rtc-node (Rust) đọc chứng chỉ của hệ điều hành để nối TLS.
RUN apt-get update && apt-get install -y --no-install-recommends ca-certificates && rm -rf /var/lib/apt/lists/*
RUN corepack enable
WORKDIR /app
COPY package.json pnpm-lock.yaml pnpm-workspace.yaml ./
COPY agent/package.json agent/
COPY protocol/package.json protocol/
# Bỏ mô hình phát hiện hết lượt nói: app không dùng, mà riêng nó đã chiếm gần 500 MB RAM.
RUN pnpm install --frozen-lockfile --prod --filter agent... \
  && rm -rf node_modules/.pnpm/@livekit+local-inference*
COPY agent agent
COPY protocol protocol
USER node
WORKDIR /app/agent
CMD ["node", "src/main.ts", "start"]
