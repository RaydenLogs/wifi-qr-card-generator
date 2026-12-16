<div align="center">

# Wi-Fi QR Card Generator

**Instant, privacy-first, 3D interactive Wi-Fi QR card generator for print and digital sharing.**

[![License: MIT](https://img.shields.io/badge/License-MIT-ff5500.svg?style=flat-square)](licenses/)
[![Privacy: 100% Client-Side](https://img.shields.io/badge/Privacy-100%25%20Client--Side-18181d.svg?style=flat-square)](privacy/)
[![Build: Zero-Config](https://img.shields.io/badge/Build-Zero--Config%20Static-18181d.svg?style=flat-square)](#getting-started)
[![Developer](https://img.shields.io/badge/Developer-RaydenLogs-ff5500.svg?style=flat-square)](https://raydenviz.my.id)

</div>

---

## Overview

**Wi-Fi QR Card Generator** is a lightweight, zero-backend web application that turns Wi-Fi credentials into printable ISO A6 cards or shareable high-resolution images. Built with an architectural bento interface, real-time 3D card tilt, and strict client-side execution—network names and passwords never leave the user's browser.

![Preview](preview.png)

## Key Features

* **100% Client-Side Privacy:** All QR encoding and file rendering happen locally in browser memory with zero server uploads.
* **Interactive 3D Stage:** Real-time CSS 3D perspective tilt, dynamic specular sheen, spinning viewfinder cursor, and animated spiral wireframe background.
* **Deep Card Customization:**
  * 3 card themes (**Obsidian Bento**, **Accent Bento**, **Cyber Light**).
  * Custom accent color picker with live CSS variable propagation.
  * Adjustable card corner radius (`0px` – `36px`).
  * ISO A6 **Portrait** (`105 × 148 mm`) and **Landscape** (`148 × 105 mm`) layouts.
  * Optional password visibility toggle and hidden network (`H:true`) support.
* **Multi-Format Export & Print:** One-click export to **PNG**, **JPG**, or **A6 PDF** plus a clean `@media print` stylesheet.
* **Bilingual & Adaptive UI:** Instant **Indonesian (`ID`) / English (`EN`)** switcher and **Dark / Light** web theme persistence via `localStorage`.

## Tech Stack

| Layer | Technology | Purpose |
| :--- | :--- | :--- |
| **Markup & Styling** | HTML5, CSS3, Tailwind CSS (CDN) | Bento glassmorphism layout, 3D transforms & print rules |
| **Reactivity & i18n** | Alpine.js `3.14.3` | Lightweight state management & ID/EN localization |
| **QR Generation** | QRious `4.0.2` | Synchronous HTML5 Canvas QR code rendering |
| **Export Engine** | html2canvas `1.4.1`, jsPDF `2.5.1` | Lazy-loaded on demand for PNG, JPG, and A6 PDF exports |

## Project Structure

```text
wifi-qr-card-generator/
├── assets/
│   ├── css/
│   │   ├── variables.css      # Fonts and shared CSS variables
│   │   ├── base.css           # Shared layout, surfaces, and controls
│   │   ├── card.css           # Card themes, QR frame, and 3D presentation
│   │   └── print.css          # Print-only rules
│   └── js/
│       ├── config.js          # Defaults, localStorage keys, and export CDN URLs
│       ├── translations.js    # Indonesian and English interface strings
│       ├── storage.js         # Safe localStorage helper
│       └── canvas-effects.js  # Background spiral, pointer trail, and cursor
├── index.html                 # Main generator workspace and controls
├── privacy/
│   └── index.html              # Bilingual Privacy Policy page (ID / EN)
├── licenses/
│   └── index.html              # Bilingual MIT License page (ID / EN)
├── LICENSE                    # Standard license file recognized by GitHub
├── app.js                     # Alpine state, QR rendering, and card exports
└── README.md                  # Project documentation
```

### Configure the app

Edit `assets/js/config.js` to change the default card settings, saved preference keys, or CDN URLs used by the export feature. Edit `assets/js/translations.js` to update interface text, and edit the relevant file in `assets/css/` to customize styling. Script tags in each HTML page are ordered deliberately; keep configuration and helper scripts before `app.js`, and Alpine.js after it.

## Getting Started

No Node.js, bundler, or build step is required.

### Run Locally

1. Clone the repository:
   ```bash
   git clone https://github.com/RaydenLogs/wifi-qr-card-generator.git
   cd wifi-qr-card-generator
   ```
2. Open `index.html` directly in any modern browser, or serve it locally:
   ```bash
   python3 -m http.server 8080
   ```

### Deploy

Push the repository to GitHub, then enable **GitHub Pages** in `Settings → Pages` using **Deploy from a branch**, select `main` and the `/ (root)` folder, and save. GitHub will publish the site at `https://<username>.github.io/<repository>/`. No build command or output folder is needed. The same static files can be deployed directly to **Vercel** or **Netlify**.

## Wi-Fi QR URI Standard

Generated QR codes follow the standard Android and iOS camera URI schema with automatic special-character escaping (`\`, `;`, `,`, `:`, `"`):

```text
WIFI:T:<WPA|WEP|nopass>;S:<ESCAPED_SSID>;P:<ESCAPED_PASSWORD>;H:<true|false>;;
```

## Privacy & License

* **Privacy Policy:** Detailed in [`privacy/`](privacy/) — only non-sensitive UI preferences (`theme`, `language`, `accentColor`) are stored in `localStorage`.
* **License:** Distributed under the **MIT License**. See [`licenses/`](licenses/) for full terms.

---

Developed by **[RaydenLogs](https://raydenviz.my.id)** • [GitHub Repository](https://github.com/RaydenLogs/wifi-qr-card-generator)