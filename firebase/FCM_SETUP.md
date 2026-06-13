# Firebase FCM — NutriFlex cloud push setup

Cloud push sends reminders from your **backend** to the phone (not only local schedules).

## 1. Create Firebase project

1. Open [Firebase Console](https://console.firebase.google.com/)
2. **Add project** → name e.g. `nutriflex-fyp`
3. Add an **Android app** with package name: `com.nutriflex.app` (or your EAS package)

## 2. Download config files

| File | Where to put it |
|------|-----------------|
| `google-services.json` | `E:\Nutriflex34\firebase\google-services.json` |
| Service account JSON (private key) | `E:\Nutriflex34\firebase\service-account.json` |

**Service account:** Firebase → Project settings → **Service accounts** → **Generate new private key**

## 3. Backend `.env`

Add to `backend/.env`:

```env
FIREBASE_SERVICE_ACCOUNT_PATH=../firebase/service-account.json
FCM_ENABLED=true
```

Restart backend: `npm run restart`

## 4. Validate

```bash
cd backend
node scripts/validate-fcm.js
```

## 5. Expo project ID (Expo Go / Expo push tokens)

`eas-cli` is already in `devDependencies`. Run:

```bash
cd E:\Nutriflex34
npx eas login
npx eas init
```

`eas init` writes `expo.extra.eas.projectId` into `app.json` automatically.

If you see `could not determine executable to run`, use `npx eas` (not bare `eas`) after `npm install`.

## 6. Run on device

- **Expo Go:** cloud push uses **Expo push token** (still delivered via FCM on Android).
- **APK / dev build:** with `google-services.json` in `app.json`, native **FCM token** is used.

## 7. Test in app

1. Sign in
2. Open **Notifications** → allow permission
3. Tap **Send test cloud push**
4. You should receive a notification from the server

## Security

- Never commit `service-account.json` (listed in `.gitignore`)
- `google-services.json` is safe to commit (public client config)
