# 12. LKNZMZD ResearchFlow

**Version 1.1.0 · Chrome Manifest V3**

Collect articles, papers, books, web pages and other references while reading. Save exact passages with page numbers and separate annotations. Organize the library by project and generate a bibliography for the sources you choose.

## New in 1.1.0

- A website with the web library, a separate interactive demo, a citation builder, installation help and a deployment guide.
- Website buttons for opening the extension library, adding a source, creating a project, importing RIS references, generating a bibliography and opening Second Brain setup. Without a matching extension the buttons use the browser-local web library or show setup instructions.
- An extension sidebar link back to its configured website. The website cannot read the extension library or access the owner token.
- A Cloudflare Pages build that generates a Chrome installer matched to the production hostname.

[Cloudflare setup](docs/CLOUDFLARE.md) · [Second Brain setup](docs/SECOND-BRAIN.md) · [Privacy](docs/PRIVACY.md) · [Tests](docs/TESTING.md)

### Build the website

Run `python3 tools/build.py` from this repository. Publish only `dist/site`. Set `RESEARCHFLOW_ORIGIN` when using a custom domain. The default development manifest points to an owner-only hosted preview. Cloudflare Pages builds derive the stable Pages hostname from `CF_PAGES_URL` automatically. Use the installer from your live site for its navigation buttons.

The web library and extension use separate databases. Select **Settings → Export backup** in the old library and **Settings → Import backup** in the new one. Check duplicates and attachments after moving. No research is stored in this repository.

## Install on desktop Chrome

1. Extract the Chrome ZIP to a folder you can leave in place. If you have this source checkout, use the `extension` directory.
2. Open `chrome://extensions`, turn on **Developer mode**, choose **Load unpacked** and select the folder that directly contains `manifest.json`.
3. Pin **LKNZMZD ResearchFlow** in the extensions menu. Visit a normal article page and click its toolbar button.
4. Choose **Library** to open the full workspace. To keep your library during a manual update, export a backup first and reload from the same directory.

The separate demo HTML opens directly in a browser. It contains nine fictional sources, invented quotations and example annotations. It uses a separate database. Use **Settings → Reset demo library** to start over. The demo can preview the text of a Second Brain note. Page capture and authenticated transfer are extension features.

## From passage to bibliography

1. Highlight a passage and right-click **Save quotation to ResearchFlow**. Review the title, authors and URL. You can also use the toolbar or the page context menu.
2. Select a project or create one. Add a location such as `p. 18` and type a personal note. Check **Keep extracted article text** if you want to keep a local plain-text copy when available.
3. Click **Save source**. A matching DOI or normalized URL connects further quotations to the existing reference. Edit its details from the library to change its metadata.
4. Open a card and choose **Add entry** to add more passages and personal notes. You can edit entries individually. A star adds a favorite. The pencil opens the metadata editor, including local PDF attachment.
5. Press `/` to search by author, title, source type, publication, year, URL, DOI, project, tags, location or entry text. Switch between grid and list views. The Quotes and Notes sections also include entries that contain both.
6. Open **Bibliography**, choose a project and select the references. Choose APA, MLA or Chicago for a plain-text draft, BibTeX for a `.bib` file, or RIS for a `.ris` file. Use **Copy** or **Download**. **Cite** on a single source starts with that source selected.

The search box filters the chooser, while selected references stay selected across searches. **Clear** deselects every entry in the bibliography. **Select visible** adds the filtered results. Choosing a project selects that project's references.

### Add an existing collection

Choose **Add source → Import RIS** and select a UTF-8 RIS file up to 5 MB. Pick a project and review the counts before importing. Duplicate records are skipped. The parser reads common title, author, publication, page, date, URL, DOI and keyword fields. Unsupported fields, attachments and external notes are omitted. Each record must have a title and complete TY and ER markers. A validation error stops the batch before writing.

For manual entry, separate authors with semicolons. Use either `Ada Lovelace` or `Lovelace, Ada`. Enclose an institutional author in braces, for example `{Open Design Lab}`. Use the four-digit publication year. A DOI may be bare or prefixed with `https://doi.org/`.

### Limits and review

- Check names, exact quotations, page numbers, links and publication details against the original before submission. The citation templates are plain text. Review capitalization, italics, name particles, editors, access dates, unusual publication types and any institution-specific rules yourself.
- Capture uses available publisher metadata, structured data and the active page's text. Some PDF viewers, restricted tabs and embedded frames only expose basic details. Use manual entry when needed. There is no OCR or automatic PDF download.
- An optional article snapshot includes up to 150,000 characters extracted from visible article or main content. It can omit tables and figures. A quotation and its annotation each allow 20,000 characters. You can attach one PDF up to 15 MiB per source. Attachments are kept in the local database and can be downloaded from the source details.
- A source belongs to one project at a time. Removing a project leaves its sources unfiled. Deleting a source removes its local attachment and entries. It leaves any previously sent Second Brain note intact.
- Use **Settings → Export backup** regularly. The unencrypted JSON file contains your research, article snapshots and PDF attachments. Keep it private. Import merges new sources, skips duplicates and leaves existing local records intact. Restored records have no remote links. Check Second Brain for an earlier copy before sending.

## Second Brain

See [Connect Second Brain](docs/SECOND-BRAIN.md) for the local server, authorization, exact data transferred and conflict handling. The integration targets [LKNZMZD Second Brain v0.3.0](https://github.com/lknzmzd/LKNZMZD-SECOND-BRAIN). ResearchFlow works independently while the server is offline.

## Source and verification

The extension uses JavaScript, CSS, IndexedDB and local assets. There is no dependency installation or build step to load the extension.

- `extension/app.js` implements capture forms, views and actions.
- `extension/core.js` holds data normalization, citation formats, RIS import, duplicate detection and Second Brain mapping.
- `extension/capture.js` and `worker.js` implement user-triggered capture and context menus.
- `extension/db.js` handles atomic IndexedDB updates and attachment storage.
- `extension/visual.js` draws decorative illustrations and UI symbols locally. The Inter and Lora licenses are included in `extension/fonts/OFL.txt` and `web/assets/OFL.txt`.
- `tools/example.js` is included only in the demonstration views.

Run these commands from the source root with Python 3.11+ and Node.js 22+.

```sh
python tools/build.py
node --test tests/test.js
python tests/site.py
```

The build produces the Chrome ZIP, standalone demo, website directory, Cloudflare ZIP and source archive in `dist/`. Icons are included as PNG files with a corresponding SVG in `tools/icon.svg`. See [Test guide](docs/TESTING.md) and [Privacy and permissions](docs/PRIVACY.md).
