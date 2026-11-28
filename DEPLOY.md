# NutriTrack + Mālohi update — do these in order

## 1. Firebase rules (first — sync needs them)
console.firebase.google.com › nutritrack-2fdfb › Firestore Database › Rules.
Replace everything with the Firestore rules in firebase-rules.txt › Publish.
(Storage › Rules: same file, if you haven't already.)

## 2. GitHub — NutriTrack (same repo/folder as now)
Add file › Upload files, drag in these, then Commit changes:
- NutriTrack-multiuser.html   (replaces your current one)
- sw.js                       (replaces)
- zxing.min.js                (new — the barcode scanner)
- manifest.webmanifest        (replaces)
- icon.svg, icon-192.png, icon-512.png, icon-maskable-512.png, apple-touch-icon.png, favicon-32.png
Do NOT upload anything named index.html into this folder.

## 3. GitHub — Mālohi
Replace your Mālohi HTML file with malohi.html — rename it to the SAME name your
current Mālohi file has (probably index.html) before uploading.

## 4. Your phone
- Open NutriTrack, close it fully, open it again (loads the new version).
- More › Cloud sync › Test AI. It tells you exactly what's wrong if AI isn't working.
- Mālohi › Settings › NutriTrack link › sign in with your NutriTrack email + password.
  Pick "Filipe". Workouts now show on NutriTrack Home as "Mālohi".

## 5. Your wife
- On YOUR phone: NutriTrack › More › People › Add person (her name, then her height/age).
- On HER phone: open the NutriTrack link in Safari › More › Cloud sync › sign in with
  YOUR email + password › tap her name on "Who's using this phone?".
- Share › Add to Home Screen.
