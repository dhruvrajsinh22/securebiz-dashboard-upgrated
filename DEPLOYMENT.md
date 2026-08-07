# 🚀 SecureBiz Deployment Guide (Vercel + Neon Postgres)

This guide walks you through deploying **SecureBiz Dashboard** to Vercel with a free serverless PostgreSQL database from Neon.tech.

---

## 🗄️ Step 1: Create a Free Database on Neon.tech

1. Go to [Neon.tech](https://neon.tech) and sign up for a free account.
2. Click **Create Project** and name your project `securebiz-db`.
3. In the project dashboard, copy your **PostgreSQL Connection String**. It will look like:
   ```text
   postgresql://username:password@ep-cool-name-123456.us-east-2.aws.neon.tech/neondb?sslmode=require
   ```

---

## ⚙️ Step 2: Configure Prisma for PostgreSQL

To switch from SQLite to PostgreSQL for production:

1. Open `prisma/schema.prisma` and update line 2:
   ```prisma
   datasource db {
     provider = "postgresql"
     url      = env("DATABASE_URL")
   }
   ```
2. Set `DATABASE_URL` in your `.env` file to your Neon connection string.
3. Run migrations and seed the remote database:
   ```bash
   npx prisma migrate dev --name init_postgres
   npx prisma db seed
   ```

---

## 🌐 Step 3: Deploy to Vercel

1. Push your repository to GitHub:
   ```bash
   git add .
   git commit -m "Prepare for Vercel deployment with passive scanner & subdomain enumeration"
   git push origin main
   ```

2. Go to [Vercel.com](https://vercel.com) and click **Add New Project**.
3. Import your `securebiz-dashboard` GitHub repository.
4. Under **Environment Variables**, add:
   - `DATABASE_URL` = `your-neon-postgres-connection-string`
   - `NODE_ENV` = `production`
5. Click **Deploy**!

Vercel will build the Next.js app and assign a live URL like `https://securebiz-dashboard.vercel.app`.

---

## 📌 Post-Deployment Verification
- Open your Vercel URL.
- Test passive scanning against domains like `github.com` or `google.com`.
- Verify real TLS certificate grades, HTTP security header matrices, DMARC/SPF checks, and subdomain enumeration.
