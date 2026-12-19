<div align="center">
  <img src="assets/icon.png" alt="AVA Cinema Logo" width="120" height="120" style="border-radius: 28px;" />
  <h1>AVA Cinema</h1>
  <p>
    <strong>A sleek, dark-mode mobile cinema & movie discovery app built with React Native, Expo SDK 58, and TypeScript.</strong>
  </p>

  <p>
    <a href="https://expo.dev/artifacts/eas/MpBOll2IdmKW0Zo0dpkSCXSegb5lk228Zv6PLL-0Pag.apk">
      <img src="https://img.shields.io/badge/Download-Android%20APK%20v1.0.0-007AFF?style=for-the-badge&logo=android&logoColor=white" alt="Download Android APK" />
    </a>
    <a href="https://github.com/Gaurav1000m/Ava-Cinema/releases">
      <img src="https://img.shields.io/badge/GitHub-Releases-181717?style=for-the-badge&logo=github&logoColor=white" alt="GitHub Releases" />
    </a>
    <img src="https://img.shields.io/badge/Expo-SDK%2058-000020?style=for-the-badge&logo=expo&logoColor=white" alt="Expo SDK 58" />
    <img src="https://img.shields.io/badge/TypeScript-6.0-3178C6?style=for-the-badge&logo=typescript&logoColor=white" alt="TypeScript" />
  </p>
</div>

---

## ✨ Features

- **🎬 Rich Movie Discovery** — Browse Trending, Top Rated, Upcoming, and Genre-based collections powered by **TMDB**, **IMDb**, and **OMDb** metadata APIs.
- **⚡ Multi-Server Streaming Player** — Fast WebView streaming player with 30+ verified mirror nodes, instant server switching, lightweight ad-blocking, and non-blocking progressive loading.
- **🏷️ Official Movie Logos & Trailers** — Displays centered TMDB movie title logos on both the Streaming and Trailer screens, plus full cast, synopsis, and media galleries.
- **📱 Spotlight Vertical Feed** — Full-screen vertical movie discovery feed with smooth paging, parallax backdrops, and quick watch/info actions.
- **💾 Local Watchlist & Watch History** — Real-time local persistence with `AsyncStorage` (no login or backend server required), plus real-time cache management in Profile Settings.
- **🔄 Version Control & In-App Updates** — Automatic startup & manual update checks via **Expo OTA Updates** (`expo-updates`) and **GitHub Releases** (`Gaurav1000m/Ava-Cinema/releases`) so every user stays on the latest version.
- **✨ Animated Splash & Liquid Glass UI** — Custom zoom-out app icon + word-time reveal & disassemble splash animation, paired with iOS-inspired dark blur sheets.

---

## 📸 Screenshots

<div align="center">
  <table>
    <tr>
      <td align="center"><strong>Category Explore</strong></td>
      <td align="center"><strong>Movie Details</strong></td>
      <td align="center"><strong>Profile Editor</strong></td>
      <td align="center"><strong>Profile Sheet</strong></td>
    </tr>
    <tr>
      <td><img src="screenshots/category-explore.jpg" alt="Category Explore" width="210" /></td>
      <td><img src="screenshots/movie-detail.jpg" alt="Movie Details" width="210" /></td>
      <td><img src="screenshots/edit-profile.jpg" alt="Edit Profile" width="210" /></td>
      <td><img src="screenshots/profile-sheet.jpg" alt="Profile Sheet" width="210" /></td>
    </tr>
  </table>
</div>

---

## 📥 Download & Releases

- **Latest Android APK (v1.0.0):** [Download APK](https://expo.dev/artifacts/eas/MpBOll2IdmKW0Zo0dpkSCXSegb5lk228Zv6PLL-0Pag.apk)
- **All Releases & Changelogs:** [github.com/Gaurav1000m/Ava-Cinema/releases](https://github.com/Gaurav1000m/Ava-Cinema/releases)

---

## 🛠️ Tech Stack

- **Framework:** React Native `0.88.2` + Expo SDK `58`
- **Navigation:** `@react-navigation/native`, `@react-navigation/native-stack`, `@react-navigation/bottom-tabs`
- **Animations & UI:** `react-native-reanimated`, `expo-blur`, `expo-linear-gradient`, `lucide-react-native`
- **Storage & Updates:** `@react-native-async-storage/async-storage`, `expo-updates`, `expo-constants`
- **Media & WebView:** `react-native-webview`, `react-native-youtube-iframe`

---

## 🚀 Getting Started

### 1. Clone & Install

```bash
git clone https://github.com/Gaurav1000m/Ava-Cinema.git
cd Ava-Cinema
npm install
```

### 2. Run Locally

```bash
# Start Metro bundler for Expo Go / Dev Client
npx expo start

# Run on Web
npx expo start --web
```

### 3. Build Android APK & Push OTA Updates (EAS)

```bash
# Build universal Android APK
eas build --platform android --profile preview

# Publish an OTA update to all installed preview APK users
eas update --branch preview --message "Latest servers & improvements"
```

---

## ⚠️ Educational Purpose Disclaimer

> This application is created strictly for **educational and demonstration purposes only**. It does not host, upload, or store any video or media files on its own servers. All metadata, artwork, and stream embeds are retrieved from public third-party APIs.

---

## 👨‍💻 Developer

- **Name:** Gaurav Tanwar (`@gaurav_tnwr00`)
- **Telegram:** [@gaurav_tnwr00](https://t.me/gaurav_tnwr00)
- **GitHub:** [@Gaurav1000m](https://github.com/Gaurav1000m)
