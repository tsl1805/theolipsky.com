# Stats practice page (private)

Source for the password-protected page at `/stats-practice/`. It is not linked from the site.

- `course.html` is the course itself (lessons, randomized problems, progress tracking). Edit this.
- `gate.html` is the password screen that wraps the encrypted course.
- `build.mjs` encrypts `course.html` with a password and writes `stats-practice/index.html`.

Jekyll (GitHub Pages) skips folders starting with `_`, so nothing here is served on the website.
Because the repository is public, this source is readable on GitHub. The password protects the live page, not this folder.

## How the protection works

GitHub Pages only serves static files, so there is no server that can check a password.
Instead, the published page contains only ciphertext (AES-256-GCM, key derived from the password with PBKDF2-SHA256 at 600,000 iterations).
The browser decrypts it after you type the password. Without the password, the page shows nothing useful.

The limit: anyone can download the encrypted page and try guessing passwords offline, so use a long passphrase (four or more random words).

## Setting or changing the password

Either:

1. **GitHub secret:** add a repository secret named `STATS_PASSWORD` (Settings → Secrets and variables → Actions), then run the "Build stats practice page" workflow from the Actions tab. It also rebuilds automatically whenever files in this folder change.
2. **Locally:** run `node _stats-src/build.mjs`, type the password at the prompt, and commit `stats-practice/index.html`.

Changing the password makes "Remember on this device" ask again once. Practice progress is stored separately in the browser and is kept.
