FROM node:18-alpine
WORKDIR /app

# Copiar package.json y package-lock.json si existe para aprovechar caché
COPY package*.json ./

# Instalar dependencias de producción si es posible
RUN if [ -f package-lock.json ]; then npm ci --only=production; else npm install --only=production --no-audit --no-fund; fi

# Copiar el resto de archivos
COPY . .

ENV NODE_ENV=production
EXPOSE 3000
ENV PORT=3000

CMD ["node", "server.js"]
