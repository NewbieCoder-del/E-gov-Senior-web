<h1 align="center">🏛️ E-Gov Senior Web</h1>

<p align="center">
  A modern, accessible e-government web portal built for senior citizens — providing seamless access to public services.
</p>

<p align="center">
  <img src="https://img.shields.io/badge/React-18-61DAFB?style=for-the-badge&logo=react&logoColor=white" />
  <img src="https://img.shields.io/badge/TypeScript-5-3178C6?style=for-the-badge&logo=typescript&logoColor=white" />
  <img src="https://img.shields.io/badge/Vite-6-646CFF?style=for-the-badge&logo=vite&logoColor=white" />
  <img src="https://img.shields.io/badge/Supabase-Backend-3ECF8E?style=for-the-badge&logo=supabase&logoColor=white" />
  <img src="https://img.shields.io/badge/License-MIT-green?style=for-the-badge" />
</p>

<p align="center">
  <a href="https://github.com/NewbieCoder-del/E-gov-Senior-web/actions"><img src="https://github.com/NewbieCoder-del/E-gov-Senior-web/actions/workflows/publish.yml/badge.svg" alt="CI/CD Status" /></a>
  <img src="https://img.shields.io/github/contributors/NewbieCoder-del/E-gov-Senior-web?style=flat-square" />
  <img src="https://img.shields.io/github/last-commit/NewbieCoder-del/E-gov-Senior-web?style=flat-square" />
  <img src="https://img.shields.io/github/issues/NewbieCoder-del/E-gov-Senior-web?style=flat-square" />
</p>

---

## 📖 Overview

**E-Gov Senior Web** is a comprehensive e-government portal designed with senior citizens in mind. Built as an academic project for **AEC**, this platform bridges the gap between citizens and government services by providing an intuitive, accessible, and multilingual digital experience.

The portal empowers elderly users to:
- Access public services without physical visits
- Navigate a clean, large-text-friendly interface
- Interact with services in their preferred language
- Authenticate securely via government ID

---

## ✨ Features

| Feature | Description |
|---|---|
| 🌍 **Multilingual Support** | Internationalized UI with multiple language options via `/src/translations` |
| 🔐 **Secure Authentication** | Supabase-powered auth with role-based access control |
| ♿ **Accessibility First** | Designed for senior citizens with clear typography and large touch targets |
| 📱 **Responsive Design** | Fully responsive across desktop, tablet, and mobile |
| 📂 **Service Directory** | Organized categories for government services |
| 🗺️ **Multi-Page Navigation** | Clean routing across dedicated service pages |
| 🧩 **Radix UI Components** | Accessible, composable UI primitives (Dialog, Avatar, Dropdown, Tooltip) |
| ⚡ **Lightning Fast** | Vite-powered HMR for instant development feedback |

---

## 🛠️ Tech Stack

```
Frontend      →  React 18 + TypeScript 5
Bundler       →  Vite 6
UI Library    →  Radix UI (Accessible Primitives)
Styling       →  CSS Modules / App.css
Backend       →  Supabase (Auth + Database + Storage)
Linting       →  ESLint with TypeScript rules
Build Output  →  Static SPA (deployable anywhere)
```

---

## 📁 Project Structure

```
E-gov-Senior-web/
├── public/                 # Static assets
├── src/
│   ├── assets/             # Images, icons, fonts
│   ├── components/         # Reusable UI components
│   ├── config/             # App-level configuration (Supabase, env)
│   ├── contexts/           # React Context providers (auth, theme, lang)
│   ├── data/               # Static data / mock data
│   ├── lib/                # Utility functions and helpers
│   ├── pages/              # Route-level page components
│   ├── translations/       # i18n language files
│   ├── types/              # TypeScript type definitions
│   ├── App.tsx             # Root application component
│   ├── App.css             # Global styles
│   ├── main.tsx            # Application entry point
│   └── index.css           # Base CSS variables and resets
├── scripts/                # Build and utility scripts
├── .gitignore
├── eslint.config.js        # ESLint configuration
├── index.html              # HTML entry point
├── package.json            # Project dependencies and scripts
├── tsconfig.json           # TypeScript base config
├── tsconfig.app.json       # App-specific TypeScript config
├── tsconfig.node.json      # Node-specific TypeScript config
└── vite.config.ts          # Vite bundler configuration
```

---

## 🚀 Getting Started

### Prerequisites

- **Node.js** `>= 18.x`
- **npm** `>= 9.x`
- A **Supabase** project (free tier works fine)

### 1. Clone the Repository

```bash
git clone https://github.com/NewbieCoder-del/E-gov-Senior-web.git
cd E-gov-Senior-web
```

### 2. Install Dependencies

```bash
npm install
```

### 3. Configure Environment Variables

Create a `.env` file in the root directory:

```env
VITE_SUPABASE_URL=https://your-project-id.supabase.co
VITE_SUPABASE_ANON_KEY=your-supabase-anon-key
```

> 💡 You can find these values in your Supabase dashboard under **Project Settings → API**.

### 4. Start the Development Server

```bash
npm run dev
```

The app will be available at `http://localhost:5173` with Hot Module Replacement (HMR) enabled.

---

## 📜 Available Scripts

| Script | Command | Description |
|---|---|---|
| **Dev Server** | `npm run dev` | Start local development server with HMR |
| **Build** | `npm run build` | Compile TypeScript and build for production |
| **Preview** | `npm run preview` | Preview the production build locally |
| **Lint** | `npm run lint` | Run ESLint across all source files |

---

## 🔧 Environment Variables

| Variable | Required | Description |
|---|---|---|
| `VITE_SUPABASE_URL` | ✅ Yes | Your Supabase project URL |
| `VITE_SUPABASE_ANON_KEY` | ✅ Yes | Your Supabase anonymous public key |

> ⚠️ **Never commit your `.env` file** — it is included in `.gitignore` by default.

---

## 🤝 Contributing

Contributions are welcome! Here's how to get started:

1. **Fork** this repository
2. **Create** a feature branch: `git checkout -b feat/your-feature-name`
3. **Commit** your changes: `git commit -m "feat: add amazing feature"`
4. **Push** to your branch: `git push origin feat/your-feature-name`
5. Open a **Pull Request** targeting `main`

### Commit Convention

We follow [Conventional Commits](https://www.conventionalcommits.org/):

| Prefix | Use for |
|---|---|
| `feat:` | New features |
| `fix:` | Bug fixes |
| `docs:` | Documentation changes |
| `style:` | CSS / formatting (no logic change) |
| `refactor:` | Code restructuring |
| `chore:` | Dependency updates, config changes |

---

## 🐛 Reporting Issues

Found a bug? Please [open an issue](https://github.com/NewbieCoder-del/E-gov-Senior-web/issues) with:
- A clear description of the problem
- Steps to reproduce
- Expected vs actual behavior
- Screenshots (if applicable)

---

## 📄 License

This project is licensed under the **MIT License** — see the [LICENSE](./LICENSE) file for details.

---

## 👥 Contributors

<a href="https://github.com/NewbieCoder-del/E-gov-Senior-web/graphs/contributors">
  <img src="https://contrib.rocks/image?repo=NewbieCoder-del/E-gov-Senior-web" />
</a>

---

<p align="center">
  Made with ❤️ as part of the <strong>AEC</strong> academic project
</p>
