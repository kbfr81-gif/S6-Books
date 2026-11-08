# S6-Books — updated website and personal notebooks

This version adds written, numbered requirements to all three notebooks:

- **Green book:** 141 individually numbered/lettered entries across the six original ranks, using the original section and group numbering. Transcribed from `green notebook (kamal).pdf` (PDF pages 4–17). Some longer lines have been normalized for readability; compare them to the source PDF before treating every word as authoritative.
- **Yellow book:** 102 numbered entries across the five rank/stage names that appear in `yellow.pdf`: مرحلة المرشح، مرحلة القدم اللينة، مرحلة المبتدئ، مرحلة النجمة الأولى، مرحلة النجمة الثانية. Numbers restart in each stage. Two unclear lines on PDF page 7 (مرحلة القدم اللينة, 11 and 13) are flagged, not guessed.
- **Red book:** 238 numbered entries across 7 annexes, with their original number, weighting and compulsory-scout emblem markings, from `دفتر الأحمر (1).pdf` pages 8–29. Numbers restart in each annex and several specialist sections.

The homepage is grey and white; the book pages are green/white, yellow/white or red/white. The yellow book's previously shown badge list (الأوسمة المذكورة) stays removed.

## Using the new features

1. Open any notebook and choose a rank/stage if prompted.
2. Tick the checkbox beside a requirement to mark it done.
3. Click the requirement text or **حلك**. A separate page displays its PDF number, section, full text, a **حلك** writing box and a picture upload.
4. Write your answer, upload a picture (if you wish), and click **حفظ حلك**. Text is also autosaved after typing stops; photo uploads are resized.
5. Select **دفترك الشخصي** inside that book to see answered and completed requirements, with text and photos, in the same order as the original PDF.

## Export your personal notebook to PDF (one requirement per page)

1. Open the **red, green or yellow** book and select **دفترك الشخصي**.
2. Click **📄 تصدير PDF — كل مطلب في صفحة**.
3. When the browser printing window appears, choose **Save as PDF / حفظ بصيغة PDF**, select A4 paper if offered, and save the file.

The browser produces **one A4 page per requirement**, in original PDF order, preserving each number, section, requirement text, written **حلك**, completion state, weighting (red book) and available attached image. The PDF is generated locally using the browser's print-to-PDF capability (no server upload or library required). Very long answers are automatically scaled down to keep each requirement on one sheet. Pictures that have not synced to the current device cannot be included. An empty personal notebook has its export button disabled.

Each book has its own personal notebook. An answer alone is enough to show a task there; ticking the checkbox marks it complete. Files/images are private progress data: do not upload identifying photos or sensitive information.

## Deploy via GitHub → Netlify

**Use the entire project folder**, not just `public/index.html`. The GitHub repository root should contain:

```
public/index.html
netlify/functions/profile.mjs
package.json
netlify.toml
.nvmrc
README-SETUP.md
```

The root `public/` is the publish folder; Netlify uses the `npm run build` command, with Node 22 selected using `.nvmrc` and Functions bundled from `netlify/functions`.

Upload those files via GitHub and commit the changes. If the repo is already connected to Netlify, this triggers a new deploy. In Netlify project configuration, set the environment variable **S6_SESSION_SECRET** to a random private string at least 32 characters long, available to Functions. Trigger **Deploy without cache** if needed.

When deployment succeeds, visit `https://YOUR-SITE.netlify.app/.netlify/functions/profile`: you should see `{"ok":true}`. Then try creating a test account and signing in from a different browser/device to test real synchronization.

## Local versus cross-device behavior

- Browsing, checkboxes, answers and photos work without login. Progress is stored in the browser on the current site/device.
- **Local accounts** are a convenient name-based profile on one device only. Same name on a different device **does not** automatically synchronize.
- **Cloud accounts** use username + password and the deployed Netlify Function/Blobs to synchronize checkboxes, written answers and separately uploaded photos. This requires deploying the whole project and setting the secret. A standalone HTML download cannot provide cloud accounts.
- Go to **حسابي → تنزيل نسخة احتياطية** for a JSON backup with *answers and photos*, and use **استيراد نسخة احتياطية** on another device. Backups must be kept private; they contain personal work and any photos you attached.
- Existing red and yellow progress flags, and existing green *custom* data, are carried over through the old storage keys. The original green book requirements are now separately tracked with `greenDone`.

## Notes on scope and safety

This is a small scouting-progress prototype, not a full hardened identity provider or youth records system. Never use it to collect sensitive personal information, passwords beyond the login system, private contact information, or other children's photos. The local browser may delete data if site storage is cleared; export backups regularly. Each user should have a unique login. Concurrent editing of one cloud account on multiple devices may overwrite a more recent version.

Image uploads are resized in the browser to fit a per-image size limit before cloud upload; if a photo upload fails, it may still be stored locally and will not appear on another device. Check the status after uploading.

`@netlify/blobs` is pinned in `package.json`, with a `@netlify/otel` version override and Node 22 for the earlier Netlify dependency issue. Actual Netlify behavior depends on the live build environment; inspect deploy logs if a new deploy fails.


## PDF mobile export and return-to-requirement navigation

- From any of the three books, open `دفترك الشخصي` and select `تحميل PDF مباشرة`. This saves a real, single-file A4 PDF on phones or computers. Each solved requirement uses its own A4 page, keeping the original PDF number, solution, and available photo. The PDF uses the selected book's red, green, or yellow theme. It does **not** display the S6 watermark.
- `طباعة / حفظ PDF` remains available as a fallback if a browser blocks direct downloads. Choose Save as PDF in the print dialog and enable background graphics where available.
- The export runs on the scout's device: it does not upload their answers/photos to an external PDF service. Large personal notebooks may take more time or memory on older phones.
- On a requirement solution page, `العودة إلى المطلب في مكانه` returns to the list/filter and highlights the exact item opened.

### Publishing updates

Replace the existing GitHub project's files with the extracted folders/files from this ZIP and commit to main. Netlify normally deploys it without resetting the project.
