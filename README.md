# Podar Jalna Resource Hub

A static GitHub Pages resource library with a separate GitHub-only resource preparation page.

## Included content
- Class 7 resources from the supplied `7D.zip` archive: English, Hindi, Science, SST, Art & Craft, plus the General category containing the Class 7 syllabus.
- 85 resource files are indexed in `resources.json`.
- Classes 6 and 8 folders are ready for future materials.
- Mathematics, Computer, and Marathi sections are not included.
- Both supplied logo assets are included.

## Publish on GitHub Pages
1. Create or open the public repository `podar-jalna-resource-hub`.
2. Upload the contents of this project to the repository root.
3. Commit to the `main` branch.
4. Open **Settings → Pages**.
5. Select **Deploy from a branch**, branch `main`, folder `/ (root)`, then Save.
6. Open the Pages URL. The separate resource details page is `admin.html`.

## Add a resource later
1. Open `admin.html` from the published website.
2. Fill in the resource details and choose a file (up to 25 MB).
3. Download and extract the generated ZIP.
4. Upload the included resource file to the same path in the repository and replace `resources.json`.
5. Commit the changes to `main`. GitHub Pages will publish the update.

The admin page does not directly write to GitHub. GitHub Pages is static hosting and cannot securely accept repository writes from browser JavaScript. This workflow avoids exposing a GitHub token.

## Notes
- Only publish content you have permission to share.
- Do not publish student personal information or private school records.
- This is an independently managed resource-sharing website and is not an official Podar Education Network website or endorsed by the school.
