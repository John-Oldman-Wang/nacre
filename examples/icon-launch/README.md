# App icon and launch screen

How custom app icons and launch screens are configured on each platform. The files sit in the
project root next to `nacre.config.json` with fixed names — not inside `assets/`.

## iOS (`ios/`)

| File / setting | Role |
| --- | --- |
| `icon.png` | 1024×1024 opaque PNG (no rounded corners; the system masks it) |
| `launch.png` | Transparent PNG centered on the launch screen (540×540 = 180×180 pt at 3×) |
| `nacre.config.json` → `launchScreen` | `{ "light": "#ffffff", "dark": "#101826" }` launch screen background |

For dark/tinted home screen icon variants on iOS, replace `icon.png` with an Icon Composer
`icon.icon/` directory.

## Android (`android/`)

| File / setting | Role |
| --- | --- |
| `icon-foreground.png` | 432×432 transparent PNG; artwork stays inside the center 264 px circle |
| `nacre.config.json` → `iconBackground` | `#1d4ed8` adaptive icon background color (or use `icon-background.png` instead) |
| `icon-monochrome.png` | 432×432 alpha-masked monochrome icon for Android 13+ themed icons |
| `launch.png` | 1152×1152 PNG; artwork stays inside the center 768 px circle |
| `nacre.config.json` → `launchScreen` | `{ "light": "#ffffff", "dark": "#101826" }` splash screen background |

## Run it

```bash
cd ios        # or: cd android
npm install
npm start
```

Return to the home screen to inspect the launcher icon, or switch the device/simulator between
light and dark appearance and relaunch the app to see both `launchScreen` backgrounds.
