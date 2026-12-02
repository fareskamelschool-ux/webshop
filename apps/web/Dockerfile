FROM node:22-alpine AS builder
WORKDIR /app

COPY package*.json ./
COPY apps/web/package*.json apps/web/
COPY apps/shared/package*.json apps/shared/
RUN npm ci

COPY . .
RUN npm run --workspace @webshop/web build

FROM nginx:1.27-alpine AS runner
COPY --from=builder /app/dist/web /usr/share/nginx/html
RUN cat > /etc/nginx/conf.d/default.conf <<'NGINX'
server {
    listen 3000;
    server_name _;

    root /usr/share/nginx/html;
    index welcome.html index.html;

    location /api/ {
        proxy_pass http://api:3001/;
        proxy_http_version 1.1;
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;
    }

    location / {
        try_files $uri $uri/ =404;
    }
}
NGINX

EXPOSE 3000
CMD ["nginx", "-g", "daemon off;"]
