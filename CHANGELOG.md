# Changelog

All notable changes to the Free For Charity Website Template will be documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.0.0/),
and this project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [Unreleased]

### Added

- Contact form on the home page that opens an email in the visitor's own email app, set up in `contactForm` in `src/lib/site.config.ts`
- Community health files for better GitHub integration
  - SUPPORT.md for support resources
  - .github/FUNDING.yml for sponsorship information
  - .github/CODEOWNERS for code ownership
  - .github/PULL_REQUEST_TEMPLATE.md for PR guidelines
  - .github/ISSUE_TEMPLATE/bug_report.md for bug reporting
  - .github/ISSUE_TEMPLATE/feature_request.md for feature suggestions
  - .github/ISSUE_TEMPLATE/documentation.md for documentation issues
  - .github/ISSUE_TEMPLATE/config.yml for issue template configuration
  - CITATION.cff for academic citation
  - CHANGELOG.md for release tracking
  - COMMUNITY_HEALTH_FILES.md for community health documentation

## [0.1.0] - 2025-12-11

### Added

- Initial release of Free For Charity Website Template
- Next.js 16.0.7 single-page application with App Router
- TypeScript implementation throughout
- Tailwind CSS for styling
- Global popup system for donations and volunteer applications
- Mobile-responsive navigation with hamburger menu
- Static export configuration for GitHub Pages deployment
- Comprehensive testing suite (Playwright E2E tests)
- Accessibility features and WCAG compliance
- SEO optimization with metadata, sitemap, and robots.txt
- Cookie consent banner with preferences
- Google Tag Manager integration for analytics
- Multiple policy pages (Privacy, Terms, Security, etc.)
- Team member showcase with modal details
- FAQ section with accordion UI
- Testimonials carousel
- Programs and impact sections
- CNCF-compliant project governance
- Security features:
  - Branch protection rules
  - Signed commits requirement
  - CodeQL security scanning
  - Dependabot for dependency updates
  - Vulnerability disclosure policy
- Professional documentation:
  - README.md with comprehensive project overview
  - CODE_OF_CONDUCT.md (Contributor Covenant 2.1)
  - CONTRIBUTING.md with detailed guidelines
  - SECURITY.md with security policies
  - GOVERNANCE.md for project leadership
  - MAINTAINERS.md listing project maintainers
  - THREAT-MODEL.md for security analysis
  - TESTING.md for test documentation
  - DEPLOYMENT.md for deployment instructions
  - QUICK_START.md for rapid onboarding
  - Multiple technical guides and documentation

### Technical Stack

- Next.js 16.0.7
- React 19
- TypeScript 5.7.2
- Tailwind CSS 3.4.17
- Playwright for E2E testing
- ESLint for code quality
- Prettier for code formatting
- Husky for git hooks
- Conventional commits enforcement

### Infrastructure

- GitHub Pages deployment
- GitHub Actions CI/CD
- Lighthouse performance monitoring
- Automated testing in CI
- Merge queue verification

[unreleased]: https://github.com/FreeForCharity/FFC-IN-FFC_Single_Page_Template/compare/v0.1.0...HEAD
[0.1.0]: https://github.com/FreeForCharity/FFC-IN-FFC_Single_Page_Template/releases/tag/v0.1.0
