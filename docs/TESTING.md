# Testing ResearchFlow 1.1.0

## Verification performed

- Thirteen Node tests passed for citations, BibTeX key collisions, author handling, URL and DOI duplicate detection, validation, Unicode search, Second Brain data boundaries, conflict protection, permissions, RIS import and context menu draft handling, approved website actions and rejection of other origins.
- The website suite checks internal links, fragments, installer integrity, production domain selection, and ZIP contents.
- The 1.0.0 baseline browser suite ran the app and offline demo in Chromium Headless Shell with a disposable profile. The suite exercised a publisher HTML fixture with a real selection, desktop and mobile layouts, saved entries, editing, search, filters, favorites, all five export formats, a downloaded BibTeX file, attachment storage, backup and restore, and bulk RIS deduplication. The PDF test uses a header fixture to verify storage and retrieval.
- The API suite sent browser requests through a Playwright route to the actual Second Brain v0.3.0 FastAPI application with a temporary SQLite database and a generated test token. It checked invalid credentials, creation, updates to the same ID, preservation of a concurrent dashboard edit, payload exclusions and disconnection.
- Native Chrome startup was blocked in the build environment. The headless tests provided stand-ins for extension-only APIs and the permission prompt. They do not verify Chrome's native toolbar, permission dialog, context menu or direct loopback networking. The optional unpacked-extension script and checklist below cover the remaining checks.

## Reproduce the tests

Run `python tools/build.py` first. Install Playwright into a dedicated test environment.

```sh
python -m pip install playwright
python -m playwright install chromium
node --test tests/test.js
python tests/site.py
python tests/browser.py
python tests/native.py
```

Set `CHROME_BIN` to select a browser executable instead of Playwright's default. The native test needs full Chromium or Chrome for Testing with unpacked-extension support. The optional API test requires a checkout of Second Brain v0.3.0, its development dependencies and the `SECOND_BRAIN_SRC` environment variable pointing to the repository root. Without that variable the API test is skipped.

## Desktop smoke checklist

1. Load a fresh unpacked copy. Check that the library starts empty and that no API permission is requested on install.
2. On a journal article, select a paragraph. Open the toolbar popup and check the title, selection and URL. Save it with a new project and a page number.
3. Select another sentence on that page. Choose **Save quotation to ResearchFlow** from the context menu. Save and reopen the card. Verify that one reference holds both quotations.
4. Open a restricted browser page. Confirm that the library remains accessible and manual entry is available.
5. Connect to a disposable local Second Brain instance. First decline the optional host request and check local editing. Then grant access, send a source, edit it and send it again. Verify one updated note. Edit that note in the dashboard and verify that another send stops on conflict.
6. Export a backup and test restoration in another clean browser profile. Confirm the PDF, project, notes and quotations survived. Verify that the backup contains no server token.
