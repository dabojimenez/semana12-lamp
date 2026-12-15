FROM node:20-alpine

WORKDIR /app

# Dependencias primero para aprovechar cache (se instalan también al iniciar por volumen)
COPY package*.json ./

EXPOSE 5173

CMD ["sh", "-c", "npm install && npm run dev -- --host 0.0.0.0 --port 5173"]
