# Nissan Island Worker App v25

Worker-only Android app. It does not include CEO/Admin menus.

Demo logins:
- W001 / 1111 = Nissan Worker Demo
- W002 / 2222 = Island Worker Demo
- W003 / 3333 = Warehouse Worker Demo

Run backend:
```bash
npm install
npm run server
```

Build Android:
```bash
npm run build
npx cap add android
npx cap sync android
npx cap open android
```

In Android Studio: Build → Build Bundle(s) / APK(s) → Build APK(s)
