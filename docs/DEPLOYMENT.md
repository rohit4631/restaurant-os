# RestaurantOS Production Deployment Guide

## 1. Prerequisites
- Docker Engine 24+ & Docker Compose v2
- Node.js 18+ (if running bare metal)
- PostgreSQL 15+ (with connection pooling)
- Wildcard DNS entry (`*.yourdomain.com -> Server IP`)

---

## 2. Docker Deployment (Recommended)

1. Clone the repository onto your server.
2. Configure `.env`:
   ```bash
   cp .env.example .env
   # Edit with production secrets
   ```
3. Run the containerized stack:
   ```bash
   cd infrastructure/docker
   docker compose up -d --build
   ```
4. Run migrations and database seeding inside the container:
   ```bash
   docker exec -it restaurantos-app npx prisma db push
   docker exec -it restaurantos-app npm run db:seed
   ```

---

## 3. Wildcard Subdomain & SSL Setup (Certbot)

To support dynamic subdomains (e.g. `bella-italia.restaurantos.com`, `royal-punjab.restaurantos.com`):

```bash
# Obtain Let's Encrypt Wildcard SSL certificate using DNS challenge
sudo certbot certonly --manual --preferred-challenges=dns -d "restaurantos.com" -d "*.restaurantos.com"
```

Update `nginx.conf` with the certificate paths:
```nginx
ssl_certificate /etc/letsencrypt/live/restaurantos.com/fullchain.pem;
ssl_certificate_key /etc/letsencrypt/live/restaurantos.com/privkey.pem;
```

---

## 4. Bare Metal Deployment (VPS with PM2 & Systemd)

```bash
# 1. Install dependencies
npm ci

# 2. Push database schema & seed
npm run db:push
npm run db:seed

# 3. Build Next.js optimized production bundle
npm run build

# 4. Start with PM2 process manager
pm2 start npm --name "restaurantos" -- start
pm2 save
pm2 startup
```

---

## 5. Automated Backup & Recovery
Set up a nightly cron job for PostgreSQL dumps:
```bash
0 2 * * * pg_dump -U restaurantos -d restaurant_os | gzip > /backups/db_$(date +\%Y\%m\%d).sql.gz
```
