# Podar Jalna Resource Hub

A static resource website plus a separate resource-publisher page. The project uses GitHub as its only file store and GitHub Pages as its hosting platform. It does not require Supabase, a database service, or a GitHub token in the browser.

> This is an independently managed resource project. It is not an official Podar website and is not endorsed by Podar. Use the supplied Podar logo only with permission.

## Project contents

- `index.html` — public resource library
- `admin.html` — separate Add Resource page
- `resources.json` — resource catalogue read by the public website
- `resources/` — class and subject folders where files are stored
- `assets/` — the PY project mark and the Podar logo image supplied for this project

## Publish the website with GitHub Pages

1. Create a **public** GitHub repository named `podar-jalna-resource-hub`.
2. Extract this ZIP file on your computer.
3. Upload the contents of the extracted project folder to the repository root. Keep the `resources/` and `assets/` folders.
4. Commit the files to the `main` branch.
5. In the repository, open **Settings → Pages**.
6. Under **Build and deployment**, choose **Deploy from a branch**, select `main` and `/(root)`, then save.
7. Open the published Pages URL. The public library is `index.html`; the separate publisher is `admin.html`.

## Add a resource

1. Open the published `admin.html` page.
2. Enter the title, class, subject, resource type and any optional details. Select the file.
3. Select **Prepare GitHub upload package** and download the ZIP.
4. Extract the ZIP. It contains:
   - the updated `resources.json`;
   - the selected file in the correct `resources/class-N/subject/` folder;
   - `UPLOAD-INSTRUCTIONS.txt`.
5. Open the GitHub repository, choose **Add file → Upload files**, and upload the extracted contents at the repository root. Replace the existing `resources.json` when prompted.
6. Commit to `main`. GitHub Pages will publish the new resource.

The publisher page reads the current `resources.json` from the live site before it builds a package. If the live list cannot be loaded, import the latest `resources.json` file in the publisher page before preparing the ZIP. This avoids accidentally replacing the catalogue with an incomplete list.

## Important GitHub-only limitation

GitHub Pages is static hosting. A page hosted on GitHub Pages cannot safely commit files into its own repository without an authenticated server-side integration. For that reason, this publisher prepares a ready-to-upload ZIP; the repository owner completes the commit in GitHub. No personal access token or service key is requested or stored by this site. Anyone can open the publisher page, but only people with GitHub write access can publish changes.

## Resource folders

The starter project includes folders for Classes 6, 7 and 8, each with Mathematics, Science, Hindi, SST, Computer and English. Empty folders are kept in Git by `.gitkeep` files.

## Logos and attribution

- `assets/podar-logo.webp` is the logo image supplied by the user.
- `assets/pylogo.png` is a simple PY project mark placeholder created for this starter. Replace it with your own approved PY logo if you have the original file.

## Sharing and privacy

Publish only material you have permission to share. Do not upload student personal information, private school records, account details, or copyrighted material without permission. Keep individual files small enough for GitHub's browser uploader; the publisher warns when a selected file is over 25 MB.
