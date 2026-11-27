# NutriTrack Pro — deploy checklist

Replace everything in your hosting folder with these files:
`index.html`, `manifest.webmanifest`, `sw.js`, `icon.svg`, `icon-192.png`, `icon-512.png`, `icon-maskable-512.png`, `apple-touch-icon.png`, `favicon-32.png`.

## 1. Lock down the AI proxy (do this first)
1. Cloudflare › Workers › `nutritrack-ai` › replace its code with `nutritrack-ai-proxy.js`.
2. Settings › Variables and Secrets:
   - `ANTHROPIC_API_KEY` (secret), your key
   - `FIREBASE_PROJECT_ID` = `nutritrack-2fdfb`
   - `ALLOWED_UIDS` = your Firebase user ID (Firebase console › Authentication › Users › copy the User UID), plus anyone else you allow, comma-separated
   - `ALLOWED_ORIGINS` = the exact address you host the app on, e.g. `https://yourname.github.io`
3. Deploy. AI search, photo AI, and the coach now work only when you're signed in to Cloud sync.

## 2. Firebase rules
Paste the rules from `firebase-rules.txt` into Firestore › Rules and Storage › Rules, then Publish.

## 3. On your phone
- Open the site once. The new service worker takes over on the next launch, so close and reopen it.
- To get the new icon on your home screen, delete the old one and choose **Share › Add to Home Screen** again (iOS caches icons).
- Sign in under **More › Cloud sync**. If this phone already has data and the cloud does too, you'll be asked which copy to keep. Choosing the cloud copy downloads this phone's data as a backup file first.
- **Peptides › Calendar** adds your schedule to your phone's calendar, so you get reminders even with the app closed. Re-export it after you change a schedule. (Delete the old calendar events first, or you'll get duplicates.)
