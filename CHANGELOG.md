# Changelog

All notable changes to this project will be documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.0.0/),
and this project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [Unreleased]

### Added

- PostHog product analytics, sent to the same PostHog Cloud US project as the owner's other sites with `site: "personal"` on every event. Off until `NEXT_PUBLIC_POSTHOG_KEY` is set at build time; `posthog-js` loads when the browser is idle, through the same-origin `/ingest` proxy. No session replay, no heatmaps.
- Named events: outbound link clicks (GitHub, LinkedIn, project code, live and demo links), resume clicks, email clicks, contact form submissions and detail page views.
- "Analytics settings" in the footer and a `/privacy` page. Analytics is on by default and off with Global Privacy Control; the choice is stored in the `ghb_analytics_consent` cookie on `mishrashardendu22.is-a.dev`, shared with the owner's other sites.

### Changed

- Ahrefs Web Analytics loads only while analytics is on, after the page is idle, instead of from the document head on every visit.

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
