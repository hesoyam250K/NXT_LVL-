# NXT LVL — Life RPG ⚔️

> **"Your life is your greatest game."**  
> An offline-first, mobile-optimised productivity and personal development Progressive Web App (PWA) disguised as an authentic retro 16/32-bit RPG notebook.

[![React](https://img.shields.io/badge/React-19.0-61dafb.svg?style=flat-square&logo=react)](https://react.dev/)
[![TypeScript](https://img.shields.io/badge/TypeScript-5.x-3178c6.svg?style=flat-square&logo=typescript)](https://www.typescriptlang.org/)
[![Vite](https://img.shields.io/badge/Vite-8.x-646cff.svg?style=flat-square&logo=vite)](https://vitejs.dev/)
[![Tailwind CSS](https://img.shields.io/badge/Tailwind_CSS-v4.0-38bdf8.svg?style=flat-square&logo=tailwindcss)](https://tailwindcss.com/)
[![PWA](https://img.shields.io/badge/PWA-Offline--First-5A0FC8.svg?style=flat-square)](https://web.dev/progressive-web-apps/)
[![Storage](https://img.shields.io/badge/Storage-IndexedDB-orange.svg?style=flat-square)](https://developer.mozilla.org/en-US/docs/Web/API/IndexedDB_API)
[![License](https://img.shields.io/badge/License-MIT-green.svg?style=flat-square)](LICENSE)

---

## 📖 Table of Contents

- [Vision & Core Philosophy](#-vision--core-philosophy)
- [Visual Identity & Design System](#-visual-identity--design-system)
- [Core Features & Architecture](#-core-features--architecture)
- [RPG Progression & Game Mechanics](#-rpg-progression--game-mechanics)
- [Mobile Navigation & Gesture Engine](#-mobile-navigation--gesture-engine)
- [Audio Synthesizer Engine](#-audio-synthesizer-engine)
- [Offline-First Architecture & Storage](#-offline-first-architecture--storage)
- [Tech Stack](#-tech-stack)
- [Project Directory Structure](#-project-directory-structure)
- [Local Development Setup](#-local-development-setup)
- [Production Build & Deployment](#-production-build--deployment)
- [Mobile Installation Guide (Android & iOS)](#-mobile-installation-guide-android--ios)
- [Data Backup, Restore & Privacy](#-data-backup-restore--privacy)
- [Known Non-Blocking Items & Roadmap](#-known-non-blocking-items--roadmap)
- [License](#-license)

---

## 🎯 Vision & Core Philosophy

**NXT LVL** rejects the sterile, corporate aesthetic of conventional SaaS task managers. Instead, it turns everyday discipline, fitness, learning, and ambition into a character progression system inspired by classic adventure games.

- **Zero Cloud Dependence:** All personal data resides exclusively inside your browser's client-side IndexedDB. No external servers, no tracking, no account registration, and zero data selling.
- **True Offline Capability:** Complete service worker asset caching enables full functionality on flights, subways, and off-grid environments.
- **Positive Reinforcement:** Real-world efforts grant Experience Points (XP), increase character level, develop 6 life attributes, advance rank tiers, and unlock achievements.
- **Fair Game Balancing:** Missed daily quests expire cleanly without punishing streaks or penalising earned attributes.

---

## 🎨 Visual Identity & Design System

NXT LVL combines **Neo-Brutalist utility**, **hand-drawn comic book journals**, and **32-bit arcade RPGs**:

- **Color Palettes (4 Switchable Themes):**
  - `Default (Emerald & Violet)`: Rich charcoal backgrounds (`#0e0f14`), emerald green primary actions (`#10b981`), muted violet borders (`#8b5cf6`), antique gold highlight accents (`#f59e0b`).
  - `Arcade (Amber & Rose)`: Warm arcade cabinet amber with neon rose highlights.
  - `Cyberpunk (Cyan & Magenta)`: High-contrast midnight blue with neon cyan and hot magenta.
  - `Monochrome (Slate & Silver)`: Minimalist e-ink / graphite notebook aesthetic.
- **Neo-Brutalist Layouts:** Sharp 2px and 3px solid borders, offset drop shadows (`shadow-[2px_2px_0px_#000]`), tactile button states (`active:translate-x-0.5 active:translate-y-0.5`), and illustrated panels.
- **Hand-Drawn Accents:** Custom SVG comic star bursts, speech pointers, notebook dividers, and scribbled banners.
- **Pixel Art Engine:** Custom procedural SVG pixel avatar renderer with 12 distinct identity combinations (6 archetypes × 2 gender expressions) rendered without external image files.
- **Typography:**
  - `Silkscreen`: 8-bit retro arcade headers, levels, and rank badges.
  - `Bricolage Grotesque`: Expressive, bold comic-book section headings.
  - `Plus Jakarta Sans`: Clean, ergonomic reading typography for quest descriptions and notes.

---

## ⚡ Core Features & Architecture

### 1. Home Dashboard (`HomeView.tsx`)
- **HUD (Heads-Up Display):** Character portrait, active level, rank badge, title, and animated XP progression bar.
- **Daily Focus Strip:** Today's date, current streak counter, daily quest completion ratio, and XP earned today.
- **Active Quests Quick-List:** Instant-access card deck for today's daily missions and pending main quests.
- **Daily Habits Quick-Toggle:** One-tap habit check-off with immediate retro sound feedback and XP award animations.
- **Quick Action Bar:** Fast-create buttons to deploy new missions, habits, or goals without leaving the dashboard.

### 2. Quests Engine (`MissionsView.tsx`)
- **Three-Tier Quest Architecture:**
  - **Main Quests:** Multi-step strategic objectives with breakdown sub-missions, target deadlines, custom attributes, and a completion bonus (`+25 XP` and `+2 Attribute Points`).
  - **Side Quests:** Standalone tasks, errands, and flexible real-life objectives with customizable difficulties.
  - **Daily Quests:** Daily recurring responsibilities automatically refreshed and reset at midnight.
- **Filters & Sorting:** Filter by status (`Active`, `Completed`, `Expired`, `Missed`), category, difficulty, or attribute.
- **Sub-Mission Progress Bar:** Visual progress tracking for complex main quests.

### 3. Habits & Discipline (`HabitsView.tsx`)
- **Flexible Scheduling:**
  - Daily habits.
  - Specific days of the week (e.g., Mon/Wed/Fri workouts).
  - Interval-based habits (e.g., every 2 or 3 days).
- **Interactive Habit Grid:** 7-day trailing completion strip per habit for visual accountability.
- **Streak Tracker:** Individual consecutive day streaks per habit.
- **Custom XP & Attributes:** Configurable XP values (5 to 200 XP) and designated life attributes.

### 4. Goals & Long-Term Milestones (`GoalsView.tsx`)
- **Time Horizons:** Short-Term (< 3 months), Medium-Term (3–12 months), and Long-Term (> 1 year).
- **Granular Progress Sliders:** 0% to 100% progress tracking with milestone notes.
- **Milestone Rewards:** Completion awards 0 to 1,000 XP and attribute points upon reaching 100%.

### 5. Stats & Life Analytics (`StatsView.tsx`)
- **Attributes Radar Chart:** Visual Recharts polar spider-chart illustrating balance across Mind, Body, Soul, Heart, Character, and Social.
- **14-Day XP Velocity:** Bar chart tracking daily XP acquisition over the past two weeks.
- **Activity Log Feed:** Immutable audit log of all completed quests, logged habits, level-ups, and unlocked achievements.
- **Completion Metrics:** All-time task completion counts, active streak, and historical success rates.

### 6. You / Character Sheet (`CharacterView.tsx`)
- **Identity Customization:** Rename character, select Archetype (`Sage`, `Vanguard`, `Seeker`, `Warden`, `Sentinel`, `Envoy`), choose gender expression, and select active unlocked title.
- **6 Core Attribute Breakdowns:** Detailed progress bars showing points accumulated towards next attribute tier.
- **Hall of Achievements:** 10 tiered achievements with criteria validation and unlock status.

### 7. Settings & Data Safeguards (`SettingsView.tsx`)
- **Appearance & Sound:** Switch theme palette, toggle 8-bit sound effects, adjust master volume slider.
- **Offline PWA Status:** Live online/offline network indicator and PWA install prompt button.
- **JSON Data Backup & Restore:** Complete one-click JSON export and schema-validated JSON import.
- **Granular Data Reset:** Clear individual data stores (Missions, Habits, Goals, Logs) or perform a factory wipe.

---

## 🎮 RPG Progression & Game Mechanics

### 1. Leveling Formula
The experience points required to advance from level $L$ to $L+1$ scales linearly:
$$\text{XP}_{\text{required}}(L) = 100 + (L \times 25)$$
- **Level 1 → 2:** 125 XP
- **Level 2 → 3:** 150 XP
- **Level 10 → 11:** 350 XP
- **Level Cap:** Level 100

### 2. Quest Difficulty Rewards
| Difficulty | XP Awarded | Attribute Points Awarded |
| :--- | :--- | :--- |
| **Easy** | 10 XP | +1 Attribute Point |
| **Normal** | 25 XP | +2 Attribute Points |
| **Hard** | 50 XP | +4 Attribute Points |
| **Epic** | 100 XP | +8 Attribute Points |
| **Custom** | 5 – 500 XP | Scaled accordingly |

*Main Quest Bonus:* Completing 100% of sub-missions on a Main Quest grants an additional **+25 XP** and **+2 Attribute Points**.

### 3. Attribute Mechanics
Six core human development attributes:
- 🧠 **Mind:** Intellect, study, coding, reading, strategy.
- ⚡ **Body:** Fitness, athletics, nutrition, sleep, endurance.
- 🔮 **Soul:** Meditation, mindfulness, mental health, reflection.
- ❤️ **Heart:** Relationships, family, empathy, kindness.
- 🛡️ **Character:** Discipline, grit, integrity, punctuality.
- 🤝 **Social:** Networking, collaboration, public speaking, leadership.

*Attribute Leveling:* Every **10 attribute points** increases that attribute by 1 level:
$$\text{Attribute Level} = \lfloor \frac{\text{Points}}{10} \rfloor + 1$$

*Habit Attribute Bonus:* Completing any habit awards **+1 point** to its primary attribute plus **+1 point to Character** (the attribute of discipline).

### 4. Ranks & Milestones
- **Novice:** Levels 1 – 5
- **Apprentice:** Levels 6 – 10
- **Adept:** Levels 11 – 20
- **Veteran:** Levels 21 – 35
- **Elite:** Levels 36 – 50
- **Master:** Levels 51 – 75
- **Legendary:** Levels 76 – 100

### 5. Midnight Transition Rules
At midnight local time (`YYYY-MM-DD` rollover):
- Uncompleted **Daily Quests** from earlier dates are marked as `missed`.
- Active missions with deadlines prior to today are marked as `expired`.
- **Zero Penalty:** No XP or attribute point deduction occurs. Daily quest cards refresh for the new day.

---

## 📱 Mobile Navigation & Gesture Engine

NXT LVL features a fluid mobile navigation structure matching native platforms:

### 1. Fixed Bottom Navigation Bar
Five primary tabs arranged with thumb-friendly ergonomics:
```
[ 1. Home ] ➔ [ 2. Quests ] ➔ [ 3. Habits ] ➔ [ 4. Stats ] ➔ [ 5. You ]
```

### 2. Touch-Optimized Swipe Navigation
- **Natural Swipe Gestures:** Swipe left to navigate forward (`Home → Quests → Habits → Stats → You`); swipe right to navigate backward.
- **Directional Angle Lock:** Evaluates gesture slope. Vertical scrolling is preserved without triggering accidental horizontal tab transitions.
- **Edge Resistance & Rubber Banding:** Elastic rubber-band resistance when swiping at the edges (Home left or You right).
- **Scroll Conflict Protection:** Touch events originating on horizontal scroll containers, inputs, modal dialogs, or chart wrappers are automatically exempted.
- **Click Suppression:** Swiping gestures cancel pending click events to prevent unintended button or quest activations.

---

## 🔊 Audio Synthesizer Engine

NXT LVL includes a built-in **Web Audio API 8-bit sound synthesizer** (`src/utils/sound.ts`) requiring zero external `.mp3` or `.wav` files:
- `click`: Crisp high-frequency blip (800Hz → 400Hz).
- `complete`: Upward arpeggio chime (523Hz → 659Hz → 784Hz).
- `questComplete`: Multi-stage fanfare celebrating major mission resolution.
- `habitCheck`: Punchy harmonic retro pop.
- `levelUp`: Dramatic 4-note ascending triumph fanfare with square wave harmonics.
- `achievement`: Resonant melodic sequence for milestone unlocks.
- `fail`: Low downward frequency slide for cancellations.

*Sound can be toggled on/off and volume-adjusted (0% to 100%) in Settings.*

---

## 💾 Offline-First Architecture & Storage

### 1. IndexedDB Schema (`nxtlvl_rpg_db` - v1)
The application utilizes browser-native IndexedDB via six object stores:
1. `profile`: Singleton character sheet, attributes, settings, and streak data.
2. `missions`: Quests with category, difficulty, deadlines, sub-missions, and status.
3. `habits`: Habit definitions, schedules, and streak counters.
4. `habitLogs`: Daily completion records keyed by date.
5. `goals`: Short, medium, and long-term milestones.
6. `activityLogs`: Timestamped event history for the stats feed.

### 2. Service Worker & Asset Caching
Configured via `vite-plugin-pwa` with Workbox:
- Pre-caches all HTML, JS bundles, CSS, SVG icons, and manifests.
- Runtime caches Google Fonts (`Bricolage Grotesque`, `Silkscreen`, `Plus Jakarta Sans`) using `CacheFirst` strategy (365-day expiry).
- Works completely offline after initial load.

---

## 🛠️ Tech Stack

| Layer | Technology | Purpose |
| :--- | :--- | :--- |
| **Framework** | React 19 (`react`, `react-dom`) | Declarative component UI |
| **Language** | TypeScript 5.x | End-to-end type safety |
| **Build Tool** | Vite 8.x | Near-instant HMR and optimized production bundles |
| **Styling** | Tailwind CSS v4.0 (`@tailwindcss/vite`) | Utility-first neo-brutalist styling |
| **Icons** | Lucide React (`lucide-react`) | Crisp, accessible interface iconography |
| **Charts** | Recharts 3.x | Radar attributes and XP velocity charts |
| **PWA** | `vite-plugin-pwa` (Workbox) | Offline caching and web app manifest |
| **Storage** | Native IndexedDB API | High-capacity, asynchronous client-side storage |
| **Audio** | Native Web Audio API | Zero-dependency 8-bit sound synthesis |

---

## 📂 Project Directory Structure

```
├── .env.example              # Environment variables template
├── .gitignore                # Git ignore rules
├── index.html                # HTML5 entrypoint, font preconnects, PWA meta tags
├── metadata.json             # AI Studio app metadata
├── package.json              # Project dependencies and build scripts
├── public/                   # Static PWA assets
│   ├── apple-touch-icon.png  # iOS home screen icon (180x180)
│   ├── icon.svg              # Scalable vector app icon
│   ├── pwa-192x192.png       # Android standard PWA icon
│   ├── pwa-512x512.png       # Android splash/high-res PWA icon
│   └── pwa-maskable-512x512.png # Android adaptive maskable icon
├── src/
│   ├── App.tsx               # Root controller, tab router, swipe engine, modals
│   ├── index.css             # Tailwind CSS imports and theme variables
│   ├── main.tsx              # Application entrypoint & Service Worker registration
│   ├── components/           # Reusable UI components
│   │   ├── ComicAccents.tsx  # Hand-drawn stars, arrows, and speech bubbles
│   │   ├── GoalModal.tsx     # Goal creation and editing modal
│   │   ├── HabitModal.tsx    # Habit setup and scheduling modal
│   │   ├── LevelUpModal.tsx  # RPG celebration modal for level advances
│   │   ├── MissionModal.tsx  # Mission builder with sub-mission checklist
│   │   ├── OfflineBanner.tsx # Non-intrusive offline status banner
│   │   ├── PixelSprites.tsx  # Procedural 32-bit pixel avatar renderer
│   │   └── PWAInstallButton.tsx # Native install trigger component
│   ├── db/
│   │   └── indexedDb.ts      # IndexedDB repository layer & backup export/import
│   ├── hooks/
│   │   ├── useOnlineStatus.ts# Window online/offline connectivity listener
│   │   └── usePWAInstall.ts  # beforeinstallprompt event lifecycle hook
│   ├── types/
│   │   └── rpg.ts            # Domain TypeScript models, enums, and interfaces
│   ├── utils/
│   │   ├── date.ts           # Date formatting, habit scheduling, streak checks
│   │   ├── progression.ts    # Level math, rank tables, achievements, midnight rules
│   │   └── sound.ts          # Web Audio API 8-bit sound synthesizers
│   └── views/                # Screen-level view modules
│       ├── CalendarView.tsx  # Monthly quest & habit calendar view
│       ├── CharacterView.tsx # You / Character sheet, archetypes, and titles
│       ├── GoalsView.tsx     # Long-term milestones and progress sliders
│       ├── HabitsView.tsx    # Habit streak grid and check-offs
│       ├── HomeView.tsx      # Main dashboard, HUD, daily focus, and quick actions
│       ├── MissionsView.tsx  # Quests view (Main, Side, Daily sub-tabs)
│       ├── OnboardingView.tsx# New player character creation ceremony
│       ├── SettingsView.tsx  # Themes, audio, backups, and factory reset
│       └── StatsView.tsx     # Life analytics, radar chart, and activity log
├── tsconfig.json             # TypeScript compiler configuration
└── vite.config.ts            # Vite configuration, PWA manifest, and font caching
```

---

## 🚀 Local Development Setup

### Prerequisites
- [Node.js](https://nodejs.org/) (version 18.0.0 or higher recommended)
- `npm` (or `pnpm` / `yarn` / `bun`)

### Quick Start
1. **Clone the repository:**
   ```bash
   git clone https://github.com/your-username/nxt-lvl.git
   cd nxt-lvl
   ```

2. **Install dependencies:**
   ```bash
   npm install
   ```

3. **Start the local development server:**
   ```bash
   npm run dev
   ```
   Open [http://localhost:3000](http://localhost:3000) in your browser.

4. **Verify TypeScript compliance:**
   ```bash
   npm run lint
   ```

5. **Test production build locally:**
   ```bash
   npm run build
   npm run preview
   ```

---

## 🌐 Production Build & Deployment

NXT LVL compiles to a purely static Single-Page Application (SPA) requiring **zero server runtime**. The build output in `/dist` can be hosted on any static web host or CDN.

### Build Command
```bash
npm run build
```
This generates optimized HTML, JavaScript bundles, CSS, and pre-cached PWA service workers inside the `dist/` directory.

---

### Hosting Options

#### 1. Vercel
1. Import your GitHub repository into [Vercel](https://vercel.com).
2. Framework Preset: **Vite**.
3. Build Command: `npm run build`
4. Output Directory: `dist`
5. Click **Deploy**.

#### 2. Netlify
1. Connect repository in [Netlify](https://netlify.com).
2. Build command: `npm run build`
3. Publish directory: `dist`
4. Add a `_redirects` file or routing rule: `/* /index.html 200` to support SPA routing.

#### 3. Cloudflare Pages
1. Create a project in [Cloudflare Pages](https://pages.cloudflare.com).
2. Build command: `npm run build`
3. Build output directory: `dist`
4. Deploy.

#### 4. GitHub Pages
If deploying to GitHub Pages under a user or organization subpath (e.g. `https://<user>.github.io/nxt-lvl/`):
1. In `vite.config.ts`, set the base path:
   ```ts
   export default defineConfig({
     base: '/nxt-lvl/', // or './' for relative paths
     // ...
   });
   ```
2. Enable GitHub Pages in your repository settings using **GitHub Actions** with the standard Vite deployment workflow.

---

## 📲 Mobile Installation Guide (Android & iOS)

NXT LVL is engineered as a mobile-first Progressive Web App. Installing it delivers a fullscreen, standalone native app experience with its own home screen icon.

### Android Installation (Chrome, Brave, Edge, Samsung Internet)
1. Navigate to the hosted app URL in your mobile browser.
2. Tap the in-app **"Install App"** button in Settings or top banner (if visible), OR:
3. Tap the browser menu (**⋮** three dots in top-right or bottom-right).
4. Select **"Install app"** or **"Add to Home screen"**.
5. Confirm the installation prompt.
6. NXT LVL will now appear in your app drawer and home screen. Launching it runs fullscreen without browser address bars.

### iOS Installation (iPhone & iPad Safari)
*Note: Apple requires using the Safari browser for PWA home screen installation.*
1. Open the hosted app URL in **Safari**.
2. Tap the **Share** button (the square icon with an upward-pointing arrow at the bottom of the screen).
3. Scroll down the share sheet and tap **"Add to Home Screen"**.
4. (Optional) Customize the display name to "NXT LVL".
5. Tap **Add** in the top-right corner.
6. Tap the new **NXT LVL** icon on your iOS home screen to launch in standalone fullscreen mode with iOS status bar adaptation.

---

## 🔒 Data Backup, Restore & Privacy

NXT LVL treats privacy as a fundamental right:
- **No Analytics / Telemetry:** No Google Analytics, Mixpanel, or third-party trackers are integrated.
- **Client-Side Storage:** All profiles, missions, habits, and logs live inside your device's browser IndexedDB (`nxtlvl_rpg_db`).

### Exporting Your Data
1. Navigate to the **You** tab (or tap the gear icon for **Settings**).
2. Open the **Data Management** panel.
3. Tap **"Export JSON Backup"**.
4. A validated `.json` file (`nxtlvl-backup-YYYY-MM-DD.json`) will be downloaded to your device containing your entire game state.

### Restoring Your Data
1. In **Settings → Data Management**, tap **"Import Backup"**.
2. Select your previously exported `.json` file.
3. The app validates schema version integrity and restores all object stores.

---

## 📋 Known Non-Blocking Items & Roadmap

During technical audit, the following optional optimizations were identified:
- **Lockfile Consistency:** The repository includes a `bun.lock` alongside standard `package.json`. While harmless, teams standardizing on `npm` can run `npm install` and maintain `package-lock.json`.
- **Git Hygiene:** Add `dev-dist/` to `.gitignore` to prevent Vite PWA temporary development bundles from being tracked.
- **Package Metadata:** Update the placeholder `"name": "react-example"` in `package.json` to `"name": "nxt-lvl"`.

---

## 📄 License

This project is open-source and available under the [MIT License](LICENSE).
