# S6-Books — setup and account sync

This project has 3 notebooks: Yellow (5 stages, 102 numbered requirements), Green (6 ranks, original page references), and Red (238 written requirements). The homepage/login theme is grey and white; inside each notebook it turns yellow, green, or red. Dark mode is disabled.

## What works right away?

- Open `public/index.html` for a **preview**; the notebooks and **local profiles** work without any Firebase service.
- A local profile uses a name on one device **only**; it cannot automatically find progress on another device.
- Under **حسابي**, choose **نسخ رمز التقدم**. Copy the code to a second device and choose **استيراد الرمز** for manual transfer.
- Checkboxes are saved per device for visitors, and per username for a local profile.

## Enable automatic cross-device login (no Firebase)

The server-side component uses **Netlify Functions + Netlify Blobs**. To make real accounts active:

1. Unzip the entire project. Keep `public/`, `netlify/functions/`, `package.json`, and `netlify.toml` together. Uploading ONLY the HTML will not enable cloud accounts.
2. Recommended: create a Git repository containing these files and connect it under **Netlify → Add new project → Import existing project**. Netlify will run `npm run build`, publish `public`, and bundle `netlify/functions`.
   You may also try uploading the **whole project folder while logged into Netlify Drop**, which can build projects. If the function is not deployed, use the Git method instead.
3. In Netlify project configuration, add an **environment variable** (available to Functions):

   `S6_SESSION_SECRET` = a fresh randomly generated secret, at least 32 characters long.

   Example to generate one with a command-line tool: `openssl rand -hex 32`. Keep this secret private. Do not paste it into HTML.
4. Trigger a new deploy. Visit `https://YOUR-SITE.netlify.app/.netlify/functions/profile` and verify the response is `{"ok":true}`.
5. Scouts can now **Sign Up** with a *unique nickname* and private password (8+ characters), then sign in from other devices with the same credentials to retrieve their progress.

**Important limitations:** Accounts are not active before that Netlify setup. There is no email-based password reset in this prototype; remember your password. Only small, low-sensitivity scouting progress should be stored. Netlify Blobs is a key-value store, not a full authentication database. For long-term/high-volume use, use a dedicated account service. Cloud synchronization requires internet and two devices should not edit the same account simultaneously. Signing out deletes the browser's token, but an old token remains technically valid until its 7-day expiration.

## Existing progress

Previous visitor progress on the *same website origin* uses the original local storage keys and is preserved if the site is updated. If migrating to a different domain or different device, use the backup-code export/import tool before switching. For cloud accounts, use **نسخ تقدّم الزائر من هذا الجهاز إلى حسابي** to merge local progress.

## Content and fidelity notes

- Yellow stage names are taken from the uploaded 24-page PDF: **مرحلة المرشح**, **مرحلة القدم اللينة**, **مرحلة المبتدئ**, **مرحلة النجمة الأولى**, **مرحلة النجمة الثانية**.
- 102 numbered stage requirements from PDF pages 4–13 are provided as text and checkboxes. Two words/lines on PDF page 7 (numbers 11 and 13 of the القدم اللينة stage) were not sufficiently legible and are explicitly marked for verification, not guessed.
- The original Green Book has 6 ranks, but it still links to 17 scanned reference pages hosted by the earlier website and requires internet; that section is not fully transcribed.
- The Red Book retains 238 requirement rows transcribed from pages 8–29, including numbering, weighting and compulsory markings.
- The website is a reference/checklist, not instructions for carrying out adventurous scout activities. Follow the supervision and safety procedures of scout leaders.

## Troubleshooting

- **Signup button says cloud not available:** the HTML-only version is being opened, the function is missing, or the `S6_SESSION_SECRET` variable is absent. Visit `/.netlify/functions/profile` to check.
- **Login gives 'invalid':** use exactly the same nickname and password as at signup.
- **Your progress doesn't appear:** local profiles do not sync between devices; use a cloud account or backup code.
- **The website is blank:** ensure `index.html` is within the published `public/` folder as specified by `netlify.toml`.
