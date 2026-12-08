# APEX PWA v4.0.1 — Targeted service-worker regression report

**Package:** `apex-pwa-final-v2.zip`  
**Baseline:** previously supplied `apex-pwa-final.zip` (preserved unchanged)  
**Audit date:** 2026-12-08  
**Scope:** `sw.js` and `tests/audit-runtime.test.cjs` only

## Result

**17 PASS, 0 FAIL, 0 SKIP.** The original ten tests were retained and rerun; seven targeted service-worker regression tests were added. The harness uses Node.js built-in `node:test`, `vm`, and a deterministic Cache API simulation. It is not a real browser service-worker test and does not establish Android, Chrome, Samsung Internet, or other browser compatibility.

## Defect and correction

The previous worker used global `caches.match()`, which searches every CacheStorage cache. An older worker can remain active after a new worker's installation fails, and its old fetch handler may still use that global lookup. Staging under ordinary application URLs therefore allowed the old worker to match staged responses. In addition, a partially populated new release cache could also be visible to an old worker's global lookup.

The corrected worker:

1. Bumps the release cache namespace from `apex-shell-4.0.0` to `apex-shell-4.0.1`.
2. Uses a unique staging cache name for each installation attempt.
3. Stores staging entries under synthetic `__apex_install_staging__/...` URLs.
4. Publishes entries under synthetic `__apex_release_cache__/...` URLs, so even a partially published release cache cannot match ordinary application URLs in an older worker's global `caches.match()` lookup.
5. Uses only `caches.open(CACHE).match(...)` for the current worker's offline reads and writes.
6. Deletes abandoned staging caches for this release before retrying; successful activation claims clients, then removes obsolete `apex-shell-*` caches while retaining the current release cache.
7. Deletes a partial target cache before retry publication. The release version must be incremented for each deployed worker/cache change so this target cache is not the previous active worker's cache.

## Test command

From the extracted `apex/` directory:

```sh
node --test tests/audit-runtime.test.cjs
```

No third-party packages are required. The script was run from a fresh extraction with Node.js 22.16.0. Node.js 18+ is the intended minimum based on use of built-in `node:test`; Node 18 was not separately exercised in this run.

## Complete test cases

| # | Test | Assertion / expected result | Result |
|---:|---|---|---|
| 1 | Application and service-worker scripts parse | Both scripts compile with `vm.Script` without syntax errors | PASS |
| 2 | Different fields on one record merge | Title edit from one tab and `done` edit from another both remain in merged record | PASS |
| 3 | Different records merge | Both new/changed records are present after merge | PASS |
| 4 | Same-field conflict | Local writer's value wins deterministically | PASS |
| 5 | Local deletion | Deleted record remains absent despite remote edit | PASS |
| 6 | Normal backup validation | Backup without epoch/revision is accepted with clean defaults (`ep: ''`, `rev: 0`) | PASS |
| 7 | Duplicate import IDs | Import validator throws for duplicate record identifiers | PASS |
| 8 | Successful service-worker installation | Complete v4.0.1 release cache is published; entries use synthetic release URLs; staging cache is removed | PASS |
| 9 | Interrupted installation during asset fetch | Installation rejects; old release cache remains unchanged; incomplete stage remains isolated; new worker does not skip waiting | PASS |
| 10 | Safety-copy key uniqueness | Source includes per-operation `uid()` in safety-copy key | PASS |
| 11 | Exact failed-publication contamination sequence | Old release active; new assets staged; publication fails after manifest is copied; old worker's global lookup cannot match staged/partial release manifest and still gets its own old index | PASS |
| 12 | Successful activation and cleanup | New worker claims clients; old release and abandoned staging caches are deleted; current release cache remains | PASS |
| 13 | Offline shell retrieval | After successful install, network is disabled; navigation returns cached current-release `index.html` | PASS |
| 14 | Offline miss isolation | A resource existing only in another/staging cache is not served; worker returns 504 | PASS |
| 15 | Successful stage cleanup | Successful install removes its unique staging cache | PASS |
| 16 | Retry cleanup | Next install removes abandoned same-release staging cache but preserves old active release until activation | PASS |
| 17 | No global lookup in new worker | Executable service-worker source contains no `caches.match()` call and uses release-cache `.match()` | PASS |

## Source changes

Only these source/test files differ from the previous candidate:

- `sw.js` — cache namespace, unique staging cache, synthetic staging and release keys, release-specific reads/writes, activation cleanup.
- `tests/audit-runtime.test.cjs` — retained original ten tests, expanded harness and added seven targeted tests.

`index.html`, manifest, icons and existing deployment/application data structures were not modified. `SOURCE-CHANGES.patch` contains the complete unified diff against the previous candidate.

## Limitations

- The tests are deterministic Node.js simulations, not browser-managed service-worker lifecycle tests.
- Browser-specific Cache API URL normalization and actual activation/update timing still require real HTTPS deployment testing.
- IndexedDB transaction/recovery and multi-tab runtime behaviour were not retested in this narrowly scoped correction.
- Android and Samsung Internet compatibility are not claimed; complete the included device checklist.
- v1.2 compatibility remains unverified because the v1.2 backup was not present in the supplied archive.

## Release recommendation

The targeted CacheStorage visibility defect is addressed in the deterministic harness and all 17 tests pass. The package is ready for controlled HTTPS staging and Android device verification. Do not describe it as device-certified until those checks are performed.
