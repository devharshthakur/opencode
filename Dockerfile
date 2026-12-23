FROM node:26-alpine

WORKDIR /app

# .git worktree must be owned by the unprivileged user or git rejects it
RUN chown node:node /app

# vitepress lastUpdated runs `git log` per page
RUN apk add --no-cache git
COPY --chown=node:node .git ./.git

COPY package.json package-lock.json ./
RUN npm ci

# docs/project/changelog.md includes the root changelog
COPY --chown=node:node CHANGELOG.md ./

# preview rewrites the config as a temp file, so docs must be node-writable
COPY --chown=node:node docs ./docs

# build and serve as unprivileged user; also keeps git log happy about ownership
USER node
RUN npm run docs:build

EXPOSE 4173
CMD ["npm", "run", "docs:preview"]
