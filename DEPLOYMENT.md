# Deployment Guide

This guide covers deploying the portfolio website to various platforms.

## Table of Contents

- [Vercel (Recommended)](#vercel-recommended)
- [Netlify](#netlify)
- [Self-Hosted](#self-hosted)
- [Docker](#docker)
- [Environment Variables](#environment-variables)
- [Post-Deployment Checklist](#post-deployment-checklist)
- [Troubleshooting](#troubleshooting)

---

## Vercel (Recommended)

Vercel is the recommended platform for deploying Next.js applications.

### Automatic Deployment

1. **Push to GitHub**

   ```bash
   git add .
   git commit -m "deploy: update portfolio"
   git push origin main
   ```

2. **Connect to Vercel**
   - Visit [vercel.com](https://vercel.com)
   - Import your GitHub repository
   - Vercel will automatically detect Next.js

3. **Configure Environment Variables**
   - Go to Project Settings → Environment Variables
   - Add all variables from `.env.example`
   - Click "Deploy"

### Manual Deployment

```bash
# Install Vercel CLI
pnpm add -g vercel

# Login to Vercel
vercel login

# Deploy
vercel

# Deploy to production
vercel --prod
```

### Custom Domain

1. Go to Project Settings → Domains
2. Add your domain (e.g., `mishrashardendu22.dev`)
3. Configure DNS records as shown
4. Wait for SSL certificate provisioning
5. Set `NEXT_PUBLIC_BASE_URL` to the same `https://` origin. Canonical tags,
   `sitemap.xml`, `robots.txt`, the RSS feed and JSON-LD are built from it.

### Moving to a new domain

The site moved from `mishrashardendu22.is-a.dev` to `mishrashardendu22.dev`.
For a move like this:

1. Update `PRIMARY_DOMAIN` in `src/static/domains.ts` and the static files in
   `public/` that name the site (`llms.txt`, `humans.txt`). `sitemap.xml` and
   `robots.txt` are not files: `src/app/sitemap.ts` and `src/app/robots.ts`
   build them from `NEXT_PUBLIC_BASE_URL` (or `PRIMARY_DOMAIN` when it is
   unset). Do not add copies to `public/`; a test fails if one appears.
2. Set `NEXT_PUBLIC_BASE_URL` on Vercel to the new origin, or unset it, and
   redeploy. While it still holds the old origin, canonical tags, the sitemap
   and robots.txt keep naming the old domain. Check with
   `curl -s https://<new-domain>/robots.txt | grep -E 'Host|Sitemap'`.
3. Redirect the old domain to the new one with a permanent (308) redirect that
   keeps the path, so `https://<old-domain>/projects` goes to
   `https://<new-domain>/projects`. Until then the old domain serves full
   pages whose canonical tag points at the new domain; Google treats that as a
   cross-domain canonical and usually consolidates on the new URLs, but more
   slowly.
4. Google Search Console:
   1. Add `https://<new-domain>/` as a **URL-prefix** property. The
      `verification.google` meta tag in `src/app/layout.tsx` and
      `public/google*.html` are served on every domain, so either verifies it.
      A **Domain** property (`<new-domain>`, covering `www` and every
      subdomain) can only be verified with a DNS TXT record at the registrar;
      the meta tag and HTML file do not work for it.
   2. In the new property, open Sitemaps and submit
      `https://<new-domain>/sitemap.xml`. Status should read "Success" with the
      same number of discovered URLs as `<loc>` entries in the live file.
   3. Only after step 3's redirect is live, open Settings → Change of address
      in the old `https://<old-domain>/` property and pick the new property.
      Both properties must be verified by the same Google account, and the
      tool checks that the old homepage and a sample of pages redirect
      permanently to the matching new URL; it fails validation otherwise.
   4. Use URL Inspection on the new homepage and a few detail pages (for
      example `/projects/<id>`). "Google-selected canonical" should be the new
      domain. Request indexing for the homepage.
   5. Over the following weeks, Pages → Indexed should grow on the new
      property and shrink on the old one.
5. Sibling sites in `SUBDOMAINS` keep their own defaults; move each one only
   when its new host serves with TLS.

---

## Netlify

### Using Netlify CLI

```bash
# Install Netlify CLI
pnpm add -g netlify-cli

# Login
netlify login

# Initialize site
netlify init

# Deploy
netlify deploy

# Deploy to production
netlify deploy --prod
```

### Using Git Integration

1. **Connect Repository**
   - Go to [netlify.com](https://netlify.com)
   - Click "New site from Git"
   - Connect your GitHub repository

2. **Build Settings**
   - Build command: `pnpm build`
   - Publish directory: `.next`
   - Node version: `22.22.2` (or newer, see `engines` in package.json)

3. **Environment Variables**
   - Go to Site Settings → Build & Deploy → Environment
   - Add all variables from `.env.example`

### Netlify Configuration

Create `netlify.toml`:

```toml
[build]
  command = "pnpm build"
  publish = ".next"

[[redirects]]
  from = "/*"
  to = "/index.html"
  status = 200

[build.environment]
  NODE_VERSION = "20.0.0"
  PNPM_VERSION = "10.0.0"
```

---

## Self-Hosted

### Using PM2

```bash
# Build the application
pnpm build

# Install PM2 globally
pnpm add -g pm2

# Start with PM2
pm2 start pnpm --name "portfolio" -- start

# Save PM2 configuration
pm2 save

# Setup auto-restart on reboot
pm2 startup
```

### Using Nginx

1. **Build the application**

   ```bash
   pnpm build
   ```

2. **Configure Nginx**

   ```nginx
   server {
       listen 80;
       server_name mishrashardendu22.dev;

       location / {
           proxy_pass http://localhost:3000;
           proxy_http_version 1.1;
           proxy_set_header Upgrade $http_upgrade;
           proxy_set_header Connection 'upgrade';
           proxy_set_header Host $host;
           proxy_cache_bypass $http_upgrade;
       }
   }
   ```

3. **Start the application**

   ```bash
   pnpm start
   ```

### Using systemd

Create `/etc/systemd/system/portfolio.service`:

```ini
[Unit]
Description=Portfolio Website
After=network.target

[Service]
Type=simple
User=www-data
WorkingDirectory=/var/www/portfolio
ExecStart=/usr/bin/pnpm start
Restart=on-failure

[Install]
WantedBy=multi-user.target
```

Enable and start:

```bash
sudo systemctl enable portfolio
sudo systemctl start portfolio
```

---

## Docker

### Docker Deployment

1. **Create Dockerfile**

```dockerfile
FROM node:22-alpine AS base

# Install pnpm
RUN npm install -g pnpm@12

# Dependencies stage
FROM base AS deps
WORKDIR /app
COPY package.json pnpm-lock.yaml ./
RUN pnpm install --frozen-lockfile

# Builder stage
FROM base AS builder
WORKDIR /app
COPY --from=deps /app/node_modules ./node_modules
COPY . .
RUN pnpm build

# Runner stage
FROM base AS runner
WORKDIR /app

ENV NODE_ENV production

RUN addgroup --system --gid 1001 nodejs
RUN adduser --system --uid 1001 nextjs

COPY --from=builder /app/public ./public
COPY --from=builder --chown=nextjs:nodejs /app/.next/standalone ./
COPY --from=builder --chown=nextjs:nodejs /app/.next/static ./.next/static

USER nextjs

EXPOSE 3000

ENV PORT 3000
ENV HOSTNAME "0.0.0.0"

CMD ["node", "server.js"]
```

2. **Build Docker Image**

   ```bash
   docker build -t portfolio:latest .
   ```

3. **Run Container**

   ```bash
   docker run -p 3000:3000 --env-file .env portfolio:latest
   ```

### Docker Compose

Create `docker-compose.yml`:

```yaml
version: "3.8"

services:
  portfolio:
    build: .
    ports:
      - "3000:3000"
    environment:
      - NODE_ENV=production
    env_file:
      - .env
    restart: unless-stopped
```

Run with:

```bash
docker-compose up -d
```

---

## Environment Variables

### Required Variables

```env
NEXT_PUBLIC_BASE_URL=https://your-domain.com
NEXT_PUBLIC_BACKEND_URL=https://your-backend-url.com
NEXT_PUBLIC_GITHUB_TOKEN=your_github_token
NEXT_PUBLIC_GITHUB_USERNAME=your_username
NEXT_PUBLIC_LEETCODE_USERNAME=your_username
NEXT_PUBLIC_EMAILJS_SERVICE_ID=your_service_id
NEXT_PUBLIC_EMAILJS_TEMPLATE_ID=your_template_id
NEXT_PUBLIC_EMAILJS_PUBLIC_KEY=your_public_key
```

### Optional Variables

```env
NEXT_PUBLIC_POSTHOG_KEY=phc_your_project_api_key
NEXT_PUBLIC_POSTHOG_HOST=
```

- `NEXT_PUBLIC_POSTHOG_KEY` turns on PostHog product analytics. It is read at build time, so redeploy after setting or changing it. Unset (the default): `posthog-js` is never loaded, the `/ingest` proxy answers 404 and no request goes to PostHog. Ahrefs and Vercel Web Analytics work either way.
- On Vercel the owner sets it for the **Production** environment only (project `ms22`), so preview and local builds stay out of the data.
- `NEXT_PUBLIC_POSTHOG_HOST` overrides the API host. Leave it unset: the default is the same-origin proxy `/ingest` (`src/app/ingest`), which passes requests on to PostHog Cloud US without cookies.

Details and the PostHog project settings: [docs/ANALYTICS.md](docs/ANALYTICS.md).

### Platform-Specific Setup

**Vercel**: Use the Environment Variables section in project settings

**Netlify**: Add in Site Settings → Build & Deploy → Environment

**Self-Hosted**: Create `.env` file in the project root

**Docker**: Use `--env-file` flag or environment section in docker-compose

---

## Post-Deployment Checklist

- [ ] Verify all pages load correctly
- [ ] Test API endpoints
- [ ] Check GitHub stats integration
- [ ] Test LeetCode stats integration
- [ ] Verify contact form functionality
- [ ] Test responsive design on mobile devices
- [ ] Check SSL certificate
- [ ] Verify custom domain configuration
- [ ] Test PWA installation
- [ ] Check analytics integration (with `NEXT_PUBLIC_POSTHOG_KEY` set: a request to `/ingest/` a few seconds after load, none with Global Privacy Control)
- [ ] Verify sitemap accessibility (`/sitemap.xml`)
- [ ] Test robots.txt (`/robots.txt`)
- [ ] Check Open Graph meta tags
- [ ] Test page speed with Lighthouse
- [ ] Verify error pages (404, 500)

---

## Troubleshooting

### Build Failures

**Issue**: Build fails with "Module not found"

```bash
# Clear cache and reinstall
rm -rf node_modules .next
pnpm install
pnpm build
```

**Issue**: TypeScript errors

```bash
# Run type check
pnpm type-check

# Fix auto-fixable issues
pnpm lint:fix
```

### Runtime Errors

**Issue**: API calls fail

- Check environment variables are set correctly
- Verify backend URL is accessible
- Check CORS configuration

**Issue**: Images not loading

- Verify image paths are correct
- Check Next.js image domains configuration in `next.config.ts`

### Performance Issues

**Issue**: Slow page loads

- Enable compression in your web server
- Verify CDN is configured correctly
- Check bundle size with `pnpm build`
- Enable caching headers

### SSL/HTTPS Issues

**Issue**: Mixed content warnings

- Ensure all external resources use HTTPS
- Check `NEXT_PUBLIC_BASE_URL` uses HTTPS

---

## CI/CD with GitHub Actions

Create `.github/workflows/deploy.yml`:

```yaml
name: Deploy

on:
  push:
    branches: [main]

jobs:
  deploy:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4

      # Reads the pnpm version from packageManager in package.json
      - uses: pnpm/action-setup@v2

      - uses: actions/setup-node@v4
        with:
          node-version: "22"
          cache: "pnpm"

      - run: pnpm install --frozen-lockfile

      - run: pnpm build
        env:
          NEXT_PUBLIC_BASE_URL: ${{ secrets.BASE_URL }}
          NEXT_PUBLIC_BACKEND_URL: ${{ secrets.BACKEND_URL }}

      - name: Deploy to Vercel
        uses: amondnet/vercel-action@v25
        with:
          vercel-token: ${{ secrets.VERCEL_TOKEN }}
          vercel-org-id: ${{ secrets.ORG_ID }}
          vercel-project-id: ${{ secrets.PROJECT_ID }}
          vercel-args: "--prod"
```

---

## Support

For deployment issues:

- Check the [Next.js deployment documentation](https://nextjs.org/docs/deployment)
- Visit [GitHub Issues](https://github.com/MishraShardendu22/MS22/issues)
- Email: mishrashardendu221@gmail.com
