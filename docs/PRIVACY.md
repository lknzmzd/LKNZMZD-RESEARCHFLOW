# ResearchFlow 1.1.0 privacy and permissions

ResearchFlow keeps sources, projects, tags, favorites, quotations, notes, optional article text and manually added PDFs in IndexedDB within the browser profile. These records and exported files are unencrypted. Anyone who can access that profile or backup may be able to read them.

The extension reads page metadata and selections after you invoke the toolbar or context menu. It can extract an article text preview for the optional snapshot. The popup holds the draft in memory. The context menu passes its draft through Chrome session storage using a random identifier. The review tab removes the draft on receipt. Unclaimed drafts expire after ten minutes and are removed by a later capture or session cleanup.

| Permission | Use |
| --- | --- |
| `activeTab` | Obtain temporary access to the page you invoked the extension on. |
| `scripting` | Run the bundled metadata and selection reader on that tab. |
| `contextMenus` | Offer page and quotation capture. |
| `storage` | Hand a temporary capture draft to the review tab. |
| Website navigation script | Runs only on the exact build-time HTTPS origin. A deliberate click on an approved launch button opens its extension screen. The script identifies that the extension is installed. It never sends library records or tokens to the site. |
| Optional `http://127.0.0.1/*` | Request loopback access when you choose to connect to Second Brain. The connector and network content security policy restrict API calls to port 8081. |

No analytics, advertising, external font requests, remote scripts or AI services are included. Following a saved link or DOI opens its website in a new tab. If you connect to Second Brain, the extension authenticates to the local summary endpoint. Sending and updating notes require additional actions. See [the transfer details](SECOND-BRAIN.md).

Use **Delete source** for individual records. To remove the extension's local database, export any needed information first and remove the extension. Dashboard records, downloaded PDFs and previously exported backups must be managed separately. The offline demo stores its own local example library and cannot authenticate with Second Brain.

The website serves static assets. It has no research upload endpoint or telemetry. The hosting provider receives ordinary requests for pages and downloads. The web library, demo and installed extension have separate storage. Change origins only after exporting data you wish to keep.
