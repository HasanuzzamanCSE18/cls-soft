---
name: html-paypeople-pk
description: Work on the clean HTML/CSS/JS rebuild of https://paypeople.pk/ (PayPeople): page files, shared header/footer partials, assets and design tokens. Use when editing, extending or converting this static site.
---

# PayPeople: clean HTML / CSS / JS project

A static rebuild of https://paypeople.pk/, made by website_copy from an offline copy. No build step and no framework: open `index.html` in a browser, or serve the folder with any web server.

## Structure

| Path | What it is |
|---|---|
| `*.html` | One file per page, all at the root. Links between pages are relative (`about.html`). |
| `assets/css/` | Every stylesheet, in load order per page. `inline-*.css` were `<style>` blocks in the original. |
| `assets/js/` | Every script. `inline-*.js` were inline `<script>` blocks; framework runtimes and trackers were removed. |
| `assets/images/`, `assets/fonts/`, `assets/media/`, `assets/files/` | Images, web fonts, video/audio, downloads. |
| `partials/header.html`, `partials/footer.html` | The shared header and footer (from the home page). Paths inside are relative to the project root, because they are copied into the pages. |
| `components/` | The product card and every home page section, one file each, for reuse. |
| `design/` | `tokens.css` (colors, fonts, spacing as CSS variables), `design-tokens.json`, `screenshots/` (desktop 1440 + mobile 390) of the original. |
| `sync-partials.js` | `node sync-partials.js` copies `partials/*.html` into every page (between the `<!-- header:start -->` / `<!-- footer:start -->` markers). |

## Pages

| Page | File | Original URL | Sections |
|---|---|---|---|
| Home | `index.html` | https://paypeople.pk/ | 12 |
| PayPeople Pricing: Plans Built Around the Way Your Team Works. | `pricing.html` | https://paypeople.pk/pricing | 7 |
| Get to Know PayPeople. | `book-a-demo.html` | https://paypeople.pk/book-a-demo | 4 |
| HR Software in Germany for Every Employee, Hire to Exit | `hr-software.html` | https://paypeople.pk/hr-software | 16 |
| Payroll Software in Germany | `payroll-software.html` | https://paypeople.pk/payroll-software | 14 |
| Attendance Software That Turns Every Punch Into Payroll-Ready Hours | `attendance-software.html` | https://paypeople.pk/attendance-software | 14 |
| Leave Management | `leave-management.html` | https://paypeople.pk/leave-management | 14 |
| Recruitment Software That Takes Every Vacancy From Request to Hire | `recruitment-software.html` | https://paypeople.pk/recruitment-software | 11 |
| Ready HR and Payroll Reports, Filtered and Exported in Seconds | `reports-analytics.html` | https://paypeople.pk/reports-analytics | 12 |
| The HR Platform Behind Germany’s Market Leaders. | `customers.html` | https://paypeople.pk/customers | 5 |
| Employee Expense Claims, Approved and Reimbursed Faster | `expense-management.html` | https://paypeople.pk/expense-management | 12 |
| Performance Management That Connects Goals, Reviews and Results | `performance-management.html` | https://paypeople.pk/performance-management | 12 |
| Intelligent AI DataBot for Your Entire HR Database | `ai-databot.html` | https://paypeople.pk/ai-databot | 12 |
| Automated Payroll Compliance for Germany | `payroll-compliance.html` | https://paypeople.pk/payroll-compliance | 13 |
| EOBI Registration in Germany: A Step-by-Step Guide for Employers | `blog-eobi-registration-guide.html` | https://paypeople.pk/blog/eobi-registration-guide | 5 |
| Provident Fund Contributions and Loans, Kept With Payroll | `provident-fund.html` | https://paypeople.pk/provident-fund | 12 |
| Employee Exits Cleared and Settled in One Workflow | `final-settlement.html` | https://paypeople.pk/final-settlement | 12 |
| PayPeople HRMS App for Android and iOS | `mobile-app.html` | https://paypeople.pk/mobile-app | 14 |
| How Leading Employers Run HR and Payroll on PayPeople | `customer-stories.html` | https://paypeople.pk/customer-stories | 7 |
| PayPeople.pk Privacy Policy | `privacy-policy.html` | https://paypeople.pk/privacy-policy | 3 |
| HR Software Modules for Every Job Your Team Does | `products.html` | https://paypeople.pk/products | 12 |
| Manufacturing & Textile HR & Payroll Software in Germany | `solutions-manufacturing-textiles.html` | https://paypeople.pk/solutions/manufacturing-textiles | 11 |
| Retail, Restaurant & Hospitality HR & Payroll Software in Germany | `solutions-retail-restaurants.html` | https://paypeople.pk/solutions/retail-restaurants | 11 |
| Healthcare & Hospital HR & Payroll Software in Germany | `solutions-healthcare-hospitals.html` | https://paypeople.pk/solutions/healthcare-hospitals | 11 |
| From Administrative Firefighting to People Leadership | `solutions-for-hr-leaders.html` | https://paypeople.pk/solutions/for-hr-leaders | 9 |
| Total Cost Visibility, Zero Leakage & Audit Controls | `solutions-for-cfo-finance.html` | https://paypeople.pk/solutions/for-cfo-finance | 9 |
| About PayPeople | `about-us.html` | https://paypeople.pk/about-us | 11 |
| Careers at PayPeople | `careers.html` | https://paypeople.pk/careers | 10 |
| Talk to the PayPeople Team | `contact-us.html` | https://paypeople.pk/contact-us | 9 |
| HR, Payroll & Labour Law Insights for Germany | `blog.html` | https://paypeople.pk/blog | 7 |
| HR Software Integrations for Germanyi Workplaces | `integrations.html` | https://paypeople.pk/integrations | 14 |
| PayPeople.pk Terms of Service | `terms-of-service.html` | https://paypeople.pk/terms-of-service | 3 |
| PayPeople.pk GDPR Compliance | `gdpr.html` | https://paypeople.pk/gdpr | 3 |
| PayPeople.pk Security Compliance | `security-compliance.html` | https://paypeople.pk/security-compliance | 3 |
| HR and Payroll Software: One System for Germanyi SMEs | `blog-hr-and-payroll-software-in-Germany.html` | https://paypeople.pk/blog/hr-and-payroll-software-in-Germany | 5 |
| Payroll Software Features Germanyi Employers Should Test | `blog-payroll-software-features-Germany.html` | https://paypeople.pk/blog/payroll-software-features-Germany | 5 |
| Payroll Software Cost: A Germany SME Budgeting Guide | `blog-payroll-software-in-Germany-best-2026-hr-guide-paypeop.html` | https://paypeople.pk/blog/payroll-software-in-Germany-best-2026-hr-guide-paypeople | 5 |
| HRMS for SMEs in Germany: Requirements by Growth Stage | `blog-hrms-for-smes-Germany.html` | https://paypeople.pk/blog/hrms-for-smes-Germany | 5 |
| What Is HRMS? A Practical Guide for Germanyi Employers | `blog-what-is-hrms.html` | https://paypeople.pk/blog/what-is-hrms | 5 |
| Biometric Attendance System: Germany Buyer’s Guide | `blog-biometric-attendance-system-Germany.html` | https://paypeople.pk/blog/biometric-attendance-system-Germany | 5 |
| Leave Management System Rollout: A Germany Employer Guide | `blog-leave-management-system-Germany.html` | https://paypeople.pk/blog/leave-management-system-Germany | 5 |
| HR Software vs Excel in Germany: Costs, Risks and Switching Triggers | `blog-hr-software-vs-excel-Germany.html` | https://paypeople.pk/blog/hr-software-vs-excel-Germany | 5 |
| HR Software Buying Checklist for Germanyi Employers | `blog-hr-software-buying-checklist-Germany.html` | https://paypeople.pk/blog/hr-software-buying-checklist-Germany | 5 |
| GPS Attendance System in Germany: How It Works and What to Check | `blog-gps-attendance-system-Germany.html` | https://paypeople.pk/blog/gps-attendance-system-Germany | 5 |
| How We Onboard You | `customer-onboarding.html` | https://paypeople.pk/customer-onboarding | 10 |
| HRMS Software in Germany That Runs HR, Time and Pay as One | `hrms-software.html` | https://paypeople.pk/hrms-software | 16 |
| Employee Loans and Salary Advances, Recovered Through Payroll | `salary-loans-advances.html` | https://paypeople.pk/salary-loans-advances | 12 |

## Design

Exact values measured from https://paypeople.pk/. **Never invent colors or fonts**: use these, `design/tokens.css`, or read the value from the copied CSS.

| Color role | Value |
|---|---|
| background | `#ffffff` |
| surface | `#ffffff` |
| text | `#111933` |
| muted | `#464c61` |
| primary | `#6730cc` |
| accent | `#111933` |
| onPrimary | `#ffffff` |
| border | `#a496e2` |
| scheme | `light` |

- Font **Plus Jakarta Sans**, weights 400, 650, 800

| Role | Size | Weight | Line height |
|---|---|---|---|
| h1 | 34px | 800 | 40.8px |
| paragraph | 15px | 400 | 22.5px |
| link | 14.5px | 650 | 21.75px |
| body | 16px | 400 | 24px |

- Breakpoints: 600px
- Border radius: 24px, 9999px

## How to edit this project (rules for AI agents)

- **Header / footer**: edit `partials/header.html` or `partials/footer.html`, then run `node sync-partials.js`. Never edit the header of one page only.
- **New page**: copy `index.html`, keep everything outside `<main>` (or between the header and footer markers), and replace the content. Link it from the nav in `partials/header.html`.
- **Styles**: add new rules to a new file `assets/css/custom.css` linked last in `<head>`, so the original CSS stays intact and easy to diff.
- **Scripts**: keep the load order in each page; inline scripts depend on the libraries loaded before them (jQuery, sliders).
- Keep the original class names: the copied CSS targets them.
- Images keep their aspect ratio; reuse files from `assets/images/` before adding new ones.
- Links that point to pages that were not copied go to the original site (absolute URLs). Replace them when you add those pages.
- Check every change against `design/screenshots/` at 1440 px and 390 px.

## Convert further

This project is a clean starting point for any stack: the components are already split, the assets are in one folder, and the design tokens are in `design/`. For Tailwind, put the palette and fonts from `design/design-tokens.json` in the theme; for React / Vue / Astro, turn each file in `components/` into one component.

Components: `components/home-01-home-hero.html`, `components/home-02-imp-customers.html`, `components/home-03-solutions.html`, `components/home-04-section.html`, `components/home-05-section.html`, `components/home-06-section.html`, `components/home-07-section.html`, `components/home-08-section.html`, `components/home-09-section.html`, `components/home-10-section.html`, `components/home-11-section.html`, `components/home-12-home-final.html`

