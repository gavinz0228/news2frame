FROM node:22-bookworm-slim

ENV DEBIAN_FRONTEND=noninteractive \
    NODE_ENV=production \
    HOST=0.0.0.0 \
    PORT=8787 \
    HYPERFRAMES_BIN=hyperframes \
    FFMPEG_BIN=ffmpeg \
    FFPROBE_BIN=ffprobe \
    PUPPETEER_EXECUTABLE_PATH=/usr/bin/chromium \
    HYPERFRAMES_BROWSER_PATH=/usr/bin/chromium \
    HYPERFRAMES_CHROME_SANDBOX=0

RUN apt-get update \
    && apt-get install -y --no-install-recommends \
        ca-certificates \
        chromium \
        curl \
        ffmpeg \
        fontconfig \
        fonts-noto-cjk \
        python3 \
        python3-pip \
        tzdata \
        zip \
    && rm -rf /var/lib/apt/lists/* \
    && npm install -g hyperframes@0.9.86 bailian-cli@2.22.0 \
    && (pip3 install --no-cache-dir --break-system-packages edge-tts || pip3 install --no-cache-dir edge-tts)

WORKDIR /app

COPY package.json README.md LICENSE ./
COPY bin ./bin
COPY server ./server
COPY public ./public
COPY tests ./tests
COPY .env.example ./.env.example

RUN mkdir -p /app/data /app/output \
    && node --check server/index.js \
    && node --check server/render.js \
    && node --check server/hyperframes.js

EXPOSE 8787
VOLUME ["/app/data", "/app/output"]

HEALTHCHECK --interval=30s --timeout=5s --start-period=20s --retries=3 \
  CMD node -e "fetch('http://127.0.0.1:'+(process.env.PORT||8787)+'/api/health').then(r=>{if(!r.ok)process.exit(1)}).catch(()=>process.exit(1))"

CMD ["node", "--env-file-if-exists=.env", "server/index.js"]
