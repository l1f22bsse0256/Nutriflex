# Google Sign-In — NutriFlex

## Fix Error 400: redirect_uri_mismatch

The Sign In screen shows the **exact** redirect URI your app uses (copy it).

### Google Cloud Console

[Credentials](https://console.cloud.google.com/apis/credentials) → Web client `579307348678-...` → Edit.

**Authorized JavaScript origins** — add:

```
http://localhost:8081
http://localhost:8082
http://localhost:8083
```

**Authorized redirect URIs** — add **exactly** (no `/oauthredirect` path on web):

```
http://localhost:8081
http://localhost:8082
http://localhost:8083
https://auth.expo.io/@talha02576/nutriflex
```

Save → wait 1–2 minutes → reload app → try Google again.

### Web vs phone

| Where you test | Redirect URI |
|----------------|--------------|
| Browser (`w` in Expo) | `http://localhost:8082` (your current port) |
| Expo Go on phone | `https://auth.expo.io/@talha02576/nutriflex` |

## App config

`app.json` → `extra.googleWebClientId` is already set.

## Test

1. `cd backend && npm run restart`
2. `npx expo start -c` → press `w` for web OR scan QR for phone
3. Sign In → read **Google redirect URI** on screen → ensure it is in Google Console
4. Tap Google button
