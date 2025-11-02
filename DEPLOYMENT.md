# Deployment Guide

This guide covers deploying Silent Partners to various hosting platforms.

## Build for Production

Before deploying, build the application:

```bash
npm run build
```

This creates an optimized production build in the `dist/` directory with:
- Minified JavaScript and CSS
- Optimized assets
- Source maps for debugging
- Console logs removed

## Deployment Options

### 1. Static Hosting (Recommended)

Since Silent Partners is a static web application, it can be deployed to any static hosting service.

#### Netlify

1. Install Netlify CLI:
```bash
npm install -g netlify-cli
```

2. Deploy:
```bash
netlify deploy --prod --dir=dist
```

Or connect your Git repository to Netlify for automatic deployments:
- Build command: `npm run build`
- Publish directory: `dist`

#### Vercel

1. Install Vercel CLI:
```bash
npm install -g vercel
```

2. Deploy:
```bash
vercel --prod
```

Or connect your Git repository to Vercel for automatic deployments.

#### GitHub Pages

1. Install gh-pages:
```bash
npm install -D gh-pages
```

2. Add to package.json scripts:
```json
{
  "scripts": {
    "deploy": "npm run build && gh-pages -d dist"
  }
}
```

3. Deploy:
```bash
npm run deploy
```

4. Configure GitHub Pages in repository settings to use the `gh-pages` branch.

#### AWS S3 + CloudFront

1. Build the application:
```bash
npm run build
```

2. Create an S3 bucket and enable static website hosting

3. Upload the `dist/` directory contents to the bucket:
```bash
aws s3 sync dist/ s3://your-bucket-name --delete
```

4. Create a CloudFront distribution pointing to your S3 bucket

5. Configure CloudFront for single-page application:
   - Error Pages: 404 → /index.html (200)

#### Cloudflare Pages

1. Connect your Git repository to Cloudflare Pages

2. Configure build settings:
   - Build command: `npm run build`
   - Build output directory: `dist`
   - Root directory: `/`

3. Deploy automatically on push

### 2. Traditional Web Server

#### Apache

1. Build the application:
```bash
npm run build
```

2. Copy `dist/` contents to your web server directory:
```bash
cp -r dist/* /var/www/html/silent-partners/
```

3. Configure Apache for single-page application (create `.htaccess` in the directory):
```apache
<IfModule mod_rewrite.c>
  RewriteEngine On
  RewriteBase /silent-partners/
  RewriteRule ^index\.html$ - [L]
  RewriteCond %{REQUEST_FILENAME} !-f
  RewriteCond %{REQUEST_FILENAME} !-d
  RewriteRule . /silent-partners/index.html [L]
</IfModule>
```

#### Nginx

1. Build the application:
```bash
npm run build
```

2. Copy `dist/` contents to your web server directory:
```bash
cp -r dist/* /usr/share/nginx/html/silent-partners/
```

3. Configure Nginx for single-page application:
```nginx
server {
    listen 80;
    server_name silentpartners.app;
    root /usr/share/nginx/html/silent-partners;
    index index.html;

    location / {
        try_files $uri $uri/ /index.html;
    }

    # Cache static assets
    location ~* \.(js|css|png|jpg|jpeg|gif|ico|svg)$ {
        expires 1y;
        add_header Cache-Control "public, immutable";
    }

    # Gzip compression
    gzip on;
    gzip_vary on;
    gzip_min_length 1024;
    gzip_types text/plain text/css text/xml text/javascript application/x-javascript application/xml+rss application/json;
}
```

4. Restart Nginx:
```bash
sudo systemctl restart nginx
```

### 3. Docker

Create a `Dockerfile`:

```dockerfile
# Build stage
FROM node:18-alpine AS build
WORKDIR /app
COPY package*.json ./
RUN npm ci
COPY . .
RUN npm run build

# Production stage
FROM nginx:alpine
COPY --from=build /app/dist /usr/share/nginx/html
COPY nginx.conf /etc/nginx/conf.d/default.conf
EXPOSE 80
CMD ["nginx", "-g", "daemon off;"]
```

Create `nginx.conf`:

```nginx
server {
    listen 80;
    server_name localhost;
    root /usr/share/nginx/html;
    index index.html;

    location / {
        try_files $uri $uri/ /index.html;
    }

    location ~* \.(js|css|png|jpg|jpeg|gif|ico|svg)$ {
        expires 1y;
        add_header Cache-Control "public, immutable";
    }

    gzip on;
    gzip_vary on;
    gzip_min_length 1024;
    gzip_types text/plain text/css text/xml text/javascript application/x-javascript application/xml+rss application/json;
}
```

Build and run:

```bash
docker build -t silent-partners .
docker run -p 8080:80 silent-partners
```

## Environment Configuration

### Custom Domain

Update the Open Graph and Twitter meta tags in `public/index.html`:

```html
<meta property="og:url" content="https://yourdomain.com/">
<meta property="og:image" content="https://yourdomain.com/assets/img/Silent Partners.png">
<meta property="twitter:url" content="https://yourdomain.com/">
<meta property="twitter:image" content="https://yourdomain.com/assets/img/Silent Partners.png">
```

### Analytics

Add analytics to `public/index.html` before the closing `</head>` tag:

```html
<!-- Google Analytics -->
<script async src="https://www.googletagmanager.com/gtag/js?id=GA_MEASUREMENT_ID"></script>
<script>
  window.dataLayer = window.dataLayer || [];
  function gtag(){dataLayer.push(arguments);}
  gtag('js', new Date());
  gtag('config', 'GA_MEASUREMENT_ID');
</script>
```

### Error Tracking

Add error tracking (e.g., Sentry) in `src/js/main.js`:

```javascript
import * as Sentry from "@sentry/browser";

if (import.meta.env.PROD) {
  Sentry.init({
    dsn: "YOUR_SENTRY_DSN",
    environment: "production",
  });
}
```

## Performance Optimization

### CDN Configuration

Configure your CDN to:

1. Cache static assets (JS, CSS, images) for 1 year
2. Cache HTML for a short time (5 minutes)
3. Enable gzip/brotli compression
4. Enable HTTP/2

### Caching Headers

Recommended cache headers:

```
# Static assets
Cache-Control: public, max-age=31536000, immutable

# HTML
Cache-Control: public, max-age=300, must-revalidate

# Data files
Cache-Control: public, max-age=3600
```

### Compression

Ensure gzip or brotli compression is enabled for:
- JavaScript (.js)
- CSS (.css)
- JSON (.json)
- HTML (.html)
- SVG (.svg)

## Security Headers

Add security headers to your web server configuration:

```
Content-Security-Policy: default-src 'self'; script-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data:; font-src 'self'; connect-src 'self'
X-Content-Type-Options: nosniff
X-Frame-Options: DENY
X-XSS-Protection: 1; mode=block
Referrer-Policy: strict-origin-when-cross-origin
Permissions-Policy: geolocation=(), microphone=(), camera=()
```

## SSL/TLS

Always use HTTPS in production. Options:

1. **Let's Encrypt** (free):
```bash
sudo certbot --nginx -d yourdomain.com
```

2. **Cloudflare** (free):
   - Add your domain to Cloudflare
   - Enable "Full (strict)" SSL mode

3. **AWS Certificate Manager** (free for AWS services)

## Monitoring

### Uptime Monitoring

Use services like:
- UptimeRobot
- Pingdom
- StatusCake

### Performance Monitoring

Use services like:
- Google PageSpeed Insights
- WebPageTest
- Lighthouse CI

### Error Monitoring

Use services like:
- Sentry
- Rollbar
- Bugsnag

## Backup

### Automated Backups

Set up automated backups of:
1. Source code (use Git)
2. User data (if storing server-side)
3. Configuration files

### Disaster Recovery

1. Document your deployment process
2. Keep deployment scripts in version control
3. Test recovery procedures regularly

## Troubleshooting

### Build Fails

```bash
# Clear node_modules and reinstall
rm -rf node_modules package-lock.json
npm install

# Clear Vite cache
rm -rf node_modules/.vite
```

### Assets Not Loading

Check:
1. Base URL in `vite.config.js`
2. Asset paths in HTML
3. CORS headers if using CDN

### 404 Errors on Refresh

Ensure your server is configured for single-page applications (see server configurations above).

## Rollback Procedure

If deployment fails:

1. **Netlify/Vercel**: Use the web interface to rollback to previous deployment

2. **Manual deployment**:
```bash
# Keep previous build
mv dist dist-backup
# If new deployment fails
mv dist-backup dist
```

3. **Docker**:
```bash
# Tag builds with version
docker tag silent-partners:latest silent-partners:v1.0.0
# Rollback
docker run -p 8080:80 silent-partners:v1.0.0
```

## Post-Deployment Checklist

- [ ] Test all features work correctly
- [ ] Verify analytics are tracking
- [ ] Check error monitoring is active
- [ ] Test on multiple browsers
- [ ] Test on mobile devices
- [ ] Verify SSL certificate is valid
- [ ] Check page load performance
- [ ] Test example network loading
- [ ] Verify export functionality works
- [ ] Check localStorage persistence
- [ ] Test file import/export
- [ ] Verify accessibility features

## Support

For deployment issues, contact:
- Email: silentpartners@projectbrazen.com
- GitHub Issues: https://github.com/your-org/silent-partners/issues
