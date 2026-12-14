# Building the Play Store `.aab` via GitHub Actions

This project is preconfigured with **Capacitor Android** (`com.anubhav.Shemradhnathapp`), `android/app/google-services.json`, and a GitHub Actions cloud workflow ([build-aab.yml](.github/workflows/build-aab.yml)) so you can generate a Play Store `.aab` without installing Android Studio locally.

## 1. Push `shemradh-nath-app` to GitHub
Create a GitHub repository and push the `shemradh-nath-app` folder (the folder containing `package.json`, `android/`, and `.github/`):

```bash
cd shemradh-nath-app
git init
git add .
git commit -m "Initial Capacitor Android + Play Store AAB workflow"
git branch -M main
git remote add origin https://github.com/<your-username>/<your-repo>.git
git push -u origin main
```

## 2. Add GitHub Repository Secrets
In your GitHub repository, open **Settings → Secrets and variables → Actions → New repository secret** and add:

### Web / Firebase / ImageKit Secrets (from `.env`)
- `VITE_FIREBASE_API_KEY`
- `VITE_FIREBASE_AUTH_DOMAIN`
- `VITE_FIREBASE_PROJECT_ID`
- `VITE_FIREBASE_STORAGE_BUCKET`
- `VITE_FIREBASE_MESSAGING_SENDER_ID`
- `VITE_FIREBASE_APP_ID`
- `VITE_FIREBASE_MEASUREMENT_ID`
- `VITE_IMAGEKIT_URL_ENDPOINT`
- `VITE_ADMIN_PASSCODE` *(optional, defaults to `108108`)*

### Play Store Signing Secrets (required for Google Play Console upload)
To generate an upload keystore (on any machine with Java `keytool` or Git Bash / Cloud Shell):
```bash
keytool -genkey -v -keystore shemradh-release.jks -keyalg RSA -keysize 2048 -validity 10000 -alias shemradh
base64 -w 0 shemradh-release.jks > keystore.base64.txt
```
*(Keep `shemradh-release.jks` backed up safely — Google Play locks future updates to this upload key!)*

Add these 4 secrets to GitHub:
- `ANDROID_KEYSTORE_BASE64` *(contents of `keystore.base64.txt`)*
- `ANDROID_KEYSTORE_PASSWORD`
- `ANDROID_KEY_ALIAS` *(e.g. `shemradh`)*
- `ANDROID_KEY_PASSWORD`

> If you haven't added the 4 signing secrets yet, the workflow will still run and produce an **unsigned** `app-release.aab` for testing.

## 3. Download Your `.aab` File
1. Open the **Actions** tab in your GitHub repository.
2. Select the latest **Build Play Store Android App Bundle (.aab)** run (or click **Run workflow** manually).
3. Download **`shemradh-nath-playstore-aab`** from **Artifacts** and upload the `.aab` inside it to **Google Play Console**.
