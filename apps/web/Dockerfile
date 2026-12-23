FROM node:22-alpine
RUN corepack enable && corepack prepare pnpm@9.15.0 --activate
WORKDIR /app

COPY package.json pnpm-workspace.yaml pnpm-lock.yaml tsconfig.base.json turbo.json ./
COPY packages/shared packages/shared
COPY packages/db packages/db
COPY apps/api apps/api
COPY apps/web apps/web

ARG NEXT_PUBLIC_API_URL=http://localhost:4000
ENV NEXT_PUBLIC_API_URL=${NEXT_PUBLIC_API_URL}

RUN pnpm install --frozen-lockfile --filter @truthcall/web... && \
    pnpm --filter @truthcall/shared build && \
    pnpm --filter @truthcall/db build && \
    pnpm --filter @truthcall/api build && \
    pnpm --filter @truthcall/web build

ENV NODE_ENV=production
EXPOSE 3000
CMD ["pnpm", "--filter", "@truthcall/web", "start"]
