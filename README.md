# Strata Hop

**Strata Hop** is an original, browser-based 3D endless hopping arcade game built with TypeScript, Three.js, Vite, and Web Audio API. Hop across sunlit meadows, multi-lane roads, high-speed railway crossings with warning signals, and rushing rivers with drifting logs and lily pads.

## Features
- **100% Original IP & Procedural Assets**: Multi-part procedural 3D characters, vehicles, trains, terrain, textures, and Web Audio sound effects with zero external asset dependencies.
- **Four Dynamic Biomes**:
  - **Meadows**: Trees and moss-topped boulders as grid obstacles.
  - **Roads**: Cars, vans, and cargo trucks at varying speeds and directions.
  - **Railways**: Trackside warning beacons and high-speed 3-car express trains.
  - **Rivers**: Drifting timber logs (ride along with the current) and floating lily pads.
- **Progression & Skins**: Collect coins along the valley to unlock 5 distinct playable characters (`Pip-01`, `Kora`, `Bram`, `Vega`, `Soli`). High scores and unlocked skins persist in `localStorage`.
- **Pursuer Mechanic**: Hesitate too long and the Canyon Hawk swoops in.
- **Accessibility & Localization**: Automatic German / English language detection (with manual switcher), Reduced Motion mode, mute toggle, auto-pause on tab switch, and high-contrast UI.
- **PWA Support**: Installable web app with offline caching.

## Controls
- **Desktop**: `Arrow Keys` or `WASD` to hop · `P` / `Space` / `Esc` to pause · `R` to quick-restart after Game Over.
- **Mobile / Touch**: Tap anywhere to hop forward · Swipe left, right, up, or down to hop in that direction.

## Local Development

```bash
# Install dependencies
npm install

# Start development server (http://localhost:3000)
npm run dev

# Run unit tests
npm test

# Typecheck & formatting check
npm run lint
npm run format:check

# Build for production
npm run build

# Preview production build
npm run preview
```

## Deployment to GitHub Pages

This repository includes `.github/workflows/deploy.yml` configured for automated GitHub Pages deployment:

1. Push the project to a GitHub repository with a `main` branch.
2. In your GitHub repository settings, go to **Settings → Pages → Build and deployment** and set **Source** to **GitHub Actions**.
3. Every push to `main` automatically runs typecheck, ESLint, Vitest unit tests, builds with `VITE_BASE_PATH="/<repo-name>/"`, and deploys to `https://<username>.github.io/<repo-name>/`.
