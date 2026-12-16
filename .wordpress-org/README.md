# WordPress.org SVN Directory Assets (Not Shipped in Plugin ZIP)

Place your WordPress.org Plugin Directory artwork in this folder before tagging a release:

- `banner-772x250.png`
- `banner-1544x500.png`
- `icon-128x128.png`
- `icon-256x256.png`
- `screenshot-1.png` — Settings screen
- `screenshot-2.png` — Bulk Optimizer screen
- `screenshot-3.png` — Media Library optimization column

`.distignore` excludes `.wordpress-org/` from the plugin ZIP, while `10up/action-wordpress-plugin-deploy` copies these files to SVN `/assets/` on release.
