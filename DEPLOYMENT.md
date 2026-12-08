# APEX PWA v4.0.1 — Android deployment handoff

## Package contents

Extract the contents of `apex-pwa-final-v2.zip` to the HTTPS web root. Keep `index.html`, `sw.js`, `manifest.webmanifest`, `icon-192.png`, and `icon-512.png` at their existing relative paths. The archive also includes the test script, test report, and source diff.

## Before upgrading an existing installation

1. Open the existing APEX installation while online.
2. Export a JSON backup and store it somewhere outside the browser.
3. Do not clear Chrome site data or IndexedDB during the update.
4. Deploy the new files to the same HTTPS origin and path.
5. Open the app and allow the service-worker update to complete. The worker cache namespace is now `apex-shell-4.0.1`.

## Android / Chrome checklist

### Install and basic operation

- [ ] Open the HTTPS URL in Chrome on the Android device.
- [ ] Confirm the page loads without console errors (if remote debugging is available).
- [ ] Confirm `manifest.webmanifest` returns HTTP 200.
- [ ] Confirm service-worker registration succeeds.
- [ ] Add APEX to the home screen and launch the installed app.
- [ ] Check all six navigation tabs and representative existing workflows.

### Data persistence and backup

- [ ] Confirm existing data remains present after the update.
- [ ] Create a disposable task/topic/mark, reload, and confirm persistence.
- [ ] Export a backup and confirm a non-empty JSON file is downloaded.
- [ ] Import the backup into a separate test profile or disposable installation.
- [ ] In a disposable profile, create a safety copy, make a harmless change, restore, and verify the prior state.

### Service-worker update and offline

- [ ] While online, load the app and wait for the new worker to activate.
- [ ] In Chrome site settings / DevTools where available, verify the controlling worker is the newly deployed `sw.js`.
- [ ] Confirm offline navigation works after a successful online load.
- [ ] Confirm manifest and icons are available offline if they are part of the shell.
- [ ] Deploy a deliberately incomplete build only to a disposable test origin/profile; verify the old release remains usable after failed installation.
- [ ] Confirm successful activation removes obsolete `apex-shell-*` caches but preserves the current release cache.

### Multi-tab and read-only checks

- [ ] Open APEX in two tabs and edit different fields of the same record; confirm both changes survive.
- [ ] Edit the same field in both tabs; confirm the documented local-writer-wins behaviour.
- [ ] Delete a record in one tab while editing it in the other; confirm delete-wins behaviour.
- [ ] Enable read-only mode and verify data-changing controls are blocked while viewing/export remain available.

## Test script

On a computer with Node.js 18 or later, from the extracted `apex/` directory run:

```sh
node --test tests/audit-runtime.test.cjs
```

Expected result: **17 tests, 17 passed, 0 failed**. This script is not a substitute for Android browser testing.

## Rollback and data safety

Keep the exported JSON backup. If the new worker does not behave correctly, restore the previous static application files on the same origin and test in a controlled manner. Do not clear site storage as a first troubleshooting step; doing so can delete the user's IndexedDB data.

## Compatibility statement

This package has passed the included Node.js regression simulations. Actual Android Chrome and Samsung Internet compatibility must be recorded only after the checklist has been completed on those devices/browsers. v1.2 feature compatibility remains unverified until the original v1.2 backup is available.
