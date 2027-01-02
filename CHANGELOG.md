# Changelog

All notable changes to this project will be documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.0.0/),
and this project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [Unreleased]

### Added

- A `/lab` page: what I work on, the public projects, how measurements will be published, and
  how to work together. It is in the sidebar, the mobile menu and the sitemap.
- PostHog product analytics, sent to the same PostHog Cloud US project as the owner's other
  sites with `site: "personal"` on every event. Off until `NEXT_PUBLIC_POSTHOG_KEY` is set at
  build time. `posthog-js` loads when the browser is idle and talks only to `/ingest` on this
  site, which passes its requests on without cookies. No session replay, no heatmaps, no
  feature flags, and nothing that the owner's `/review` page shows.
- Named events: outbound link clicks (GitHub, LinkedIn, project code, live and demo links),
  resume clicks, email clicks, contact form submissions and detail page views.
- A `/privacy` page, linked from the sidebar, the mobile menu and the footer, and "Analytics
  settings" in the footer. Analytics is on by default and off with Global Privacy Control. The
  choice is stored in the `holdfast_analytics_consent` cookie on `mishrashardendu22.dev`, which
  the Holdfast sites read too.
- `/gym` shows calories and protein per day as a percentage of their targets, on one
  chart with a dotted target line. Source: `site.nutrition_source` in `program.json`.
- `/review`, a private page where the owner sees every planned post as it will look
  and approves, refuses or asks for changes. It replaces the redirect to the admin
  site and has its own item in the sidebar and the mobile menu. The login is the
  admin login; the token lives in a cookie that scripts cannot read, the page and
  its API routes are never cached, and draft pictures need a signed address. It has
  the same particle background, headings, cards and form fields as the other pages. Closing
  the one-by-one view gives the keyboard focus back to the button that opened it.

### Removed

- The "Frozen UI" link in the footer, on `/links` and in the JSON-LD, with
  `NEXT_PUBLIC_FROZEN_UI_URL`: it opened the same page as "GitHub Backup v1".
- The "Source data" link on `/claude`. Its repository is private, so visitors got a 404.
- The GitHub and "Raw" links and the `skills-sync` commands on `/skills` and the skill
  pages, and the `/skills/cli` guide, which now redirects to `/skills`. They need the
  private skills repository. Links between runbook files are now plain text.
- The private repository's latest commit (message, author, link) from the data that
  `/skills` sent to every visitor's browser.

### Changed

- The mobile menu scrolls when it is taller than the screen.
- Ahrefs Web Analytics loads only while analytics is on, after the page is idle, instead of from
  the document head on every visit, and never on a visit that starts on `/review`.
- The filter buttons on `/skills` keep their full width on phones instead of being cut off.
- Skill pages with a wide table no longer show blank areas on phones.
- Backend data is now fetched once per 5 minutes and shared by every visitor. The
  homepage and the `/projects`, `/experiences`, `/certificates` and `/volunteer`
  lists asked the backend on every visit. `/skills` no longer calls the GitHub API
  from each visitor's browser and refreshes every 5 minutes instead of every hour.
  When GitHub refuses a request, `/gym` and `/claude` keep their last good page.
- The contact card at the bottom of `/links` is now a LinkedIn card instead of the
  Gravatar "Digital Passport": it links to the LinkedIn profile, copies its URL
  and shows a QR code for it. The QR image is generated from `PROFILES.linkedin`
  by `scripts/linkedin-qr.mjs`, and a test fails when the two drift apart.
- The site background is now a scroll-driven particle canvas instead of the grid
  and glow: particles gather into a Hindu swastik, burst apart and gather again
  as an Om. Pages that barely scroll rest on the swastik. With reduced motion
  turned on, it moves only when the page scrolls. The particles are drawn with
  WebGL, and the surfaces that always sit over them no longer blur what is behind.
- The blog and admin panel defaults moved to `blog.mishrashardendu22.dev` and
  `admin.mishrashardendu22.dev` (both served with TLS now).
- The portfolio moved to `mishrashardendu22.dev`.
  `PRIMARY_DOMAIN`, the Docker and Compose `NEXT_PUBLIC_BASE_URL` defaults,
  `llms.txt`, `humans.txt`, `package.json` and the docs now name the new
  address, so the generated canonical tags, `sitemap.xml` and `robots.txt`
  point search engines at it. On Vercel, `NEXT_PUBLIC_BASE_URL` overrides
  `PRIMARY_DOMAIN`: it must be `https://mishrashardendu22.dev` (or unset) for
  the live output to change.
- Every sibling site, the GitHub Backup showcase included, is linked on
  `*.mishrashardendu22.dev`; docs and the design system link to
  `holdfast-docs.mishrashardendu22.dev` and `holdfast-design.mishrashardendu22.dev`.
  Each still follows its `NEXT_PUBLIC_*_URL` override.
- The navigation's Blog link is built from `SUBDOMAINS.blogs`, so it follows
  `NEXT_PUBLIC_BLOGS_URL`.
- The links page card for the docs site is now "Holdfast Docs", matching what
  `holdfast-docs.mishrashardendu22.dev` serves.

### Removed

- The "Frozen UI" link in the footer, on `/links` and in the JSON-LD, with
  `NEXT_PUBLIC_FROZEN_UI_URL`: it opened the same page as "GitHub Backup v1".
- `public/sitemap.xml` and `public/robots.txt`. They were never served: the
  `src/app/sitemap.ts` and `src/app/robots.ts` routes take precedence, and the
  static copies had drifted (10 URLs instead of every detail page, no
  `Disallow: /api/`). The docs now describe the Search Console steps for the
  move.

## [4.0.0] - 2025-12-10

### Added

#### Features

- Dynamic project showcase with filtering and search
- Professional experience timeline with company logos
- Comprehensive skills matrix organized by categories
- Certifications display with verification links
- Volunteer work showcase
- Contact form with EmailJS integration
- Real-time GitHub statistics integration
- Real-time LeetCode statistics integration
- View All buttons in pagination sections
- PWA support with manifest and service worker
- Dark mode theme with smooth transitions
- Animated hero section with Anime.js
- Custom error pages (404, 500)
- Loading states for all dynamic content
- SEO-optimized pages with meta tags
- Open Graph and Twitter Card support
- Structured data (JSON-LD) implementation
- Sitemap generation
- Robots.txt configuration
- Security.txt implementation
- Custom 404 and error pages
- Responsive sidebar navigation
- Mobile-first responsive design
- Accessibility features (WCAG 2.1 AA)

#### Technical

- Next.js 16.0.7 with App Router
- React 19.2.0 with concurrent features
- TypeScript 5.0+ with strict mode
- Tailwind CSS 4.0+ utility-first styling
- Biome 2.2.0 for linting and formatting
- Vercel Analytics integration
- Vercel Speed Insights integration
- Anime.js 4.2.2 for animations
- Lucide React 0.556.0 for icons
- Recharts 3.5.1 for data visualization
- Axios 1.13.2 with timeout handling
- Go/Fiber backend API integration
- MongoDB database integration
- EmailJS email service integration

#### Documentation

- Comprehensive README.md with badges and examples
- CONTRIBUTING.md with development guidelines
- DEPLOYMENT.md with multi-platform guides
- CHANGELOG.md (this file)
- LICENSE file (MIT)
- .env.example template
- Inline code documentation
- TypeScript type definitions
- API documentation references

### Changed

- Updated to Next.js 16 from Next.js 15
- Migrated to React 19 from React 18
- Updated to Tailwind CSS 4 from Tailwind CSS 3
- Improved package.json with comprehensive metadata
- Enhanced SEO keywords (50+ keywords)
- Optimized images with AVIF format
- Improved error handling across components
- Enhanced loading states with custom animations
- Better mobile responsiveness
- Improved accessibility features
- Optimized bundle size
- Enhanced performance metrics
- Better code organization

### Fixed

- Stats card crashes when data is undefined
- Image loading optimization issues
- Mobile menu navigation bugs
- Form validation edge cases
- TypeScript type errors
- Linting warnings
- Build errors
- API timeout handling
- Error boundary improvements

### Performance

- Lighthouse Performance: 95+
- Lighthouse Accessibility: 100
- Lighthouse Best Practices: 100
- Lighthouse SEO: 100
- LCP < 1.5s
- FID < 50ms
- CLS < 0.1
- Bundle size optimized
- Image loading optimized
- Code splitting implemented
- Lazy loading for non-critical components

### Security

- HTTPS enforced
- Content Security Policy headers
- CORS properly configured
- Environment variables secured
- XSS protection implemented
- CSRF protection for forms
- Rate limiting on backend
- Input validation
- Secure headers configured

### Accessibility

- WCAG 2.1 AA compliance
- Keyboard navigation support
- Screen reader compatibility
- Focus indicators
- Semantic HTML structure
- ARIA labels and roles
- Color contrast ratios met
- Alt text for all images
- Responsive font sizes
- Skip to content links

## [3.0.0] - Previous Version

Previous version details...

---

## Version Numbering

- **Major version (X.0.0)**: Breaking changes or major feature additions
- **Minor version (0.X.0)**: New features without breaking changes
- **Patch version (0.0.X)**: Bug fixes and minor improvements

## Links

- [Repository](https://github.com/MishraShardendu22/MS22)
- [Issues](https://github.com/MishraShardendu22/MS22/issues)
- [Pull Requests](https://github.com/MishraShardendu22/MS22/pulls)
