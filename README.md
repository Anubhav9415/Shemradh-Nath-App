# SHEMRADH NATH – The Digital Temple Ecosystem (Phase 1 & Phase 2)

> **Har Har Mahadev** | *Your Temple. Your Faith. Your Connection.*

This folder contains the complete, VS Code-ready **Phase 1 & Phase 2** codebase for the **SHEMRADH NATH** digital temple application, built with **React + Vite + Tailwind CSS + Firebase (Auth & Firestore)**.

## Quick Start in VS Code

1. **Unzip** this folder and open `shemradh-nath-app` in **VS Code**.
2. Open the integrated terminal (`Ctrl + ~` or `Cmd + ~`).
3. Install dependencies:
   ```bash
   npm install
   ```
4. Run the development server:
   ```bash
   npm run dev
   ```
5. Open the local URL shown in the terminal (default: `http://localhost:5173`).

> **Note:** The app works immediately in **Local / Demo Mode** even before you add Firebase credentials, so you can test the Splash Screen, Onboarding, Auth, Home Screen, Live Status, Timings, Rituals, Offline Cache, and Admin Live Control right away.

## Connecting Your Real Firebase Project

1. Create a Firebase project at [console.firebase.google.com](https://console.firebase.google.com).
2. Enable **Firebase Authentication** (Email/Password and Google Sign-In) and **Cloud Firestore**.
3. Copy `.env.example` to `.env` and paste your Firebase Web App credentials.
4. Deploy the security rules and indexes from the `firebase/` folder:
   ```bash
   firebase deploy --only firestore:rules,firestore:indexes,storage
   ```

## Folder Structure

- `src/config/firebase.js` — Single-instance Firebase initialization with safe fallback.
- `src/services/authService.js` — Authentication & `users/{uid}` Firestore profile management.
- `src/services/templeService.js` — Real-time `onSnapshot` listeners for `temple_status`, `temple_timings`, `rituals`, `temple_info`, and `admin_activity_logs` with offline caching.
- `src/i18n/translations.js` — English, Hindi (हिंदी), and Gujarati (ગુજરાતી) translations.
- `src/components/` — Modular screens for Phase 1 & Phase 2.
- `firebase/` — Production Firestore Security Rules, Storage Rules, and Composite Indexes.
