# ResearchFlow 1.1.0 on Cloudflare Pages

ResearchFlow is a static website with a browser-local research library. The Chrome installer is generated during the site build. Keep the optional Second Brain API on the user's own computer.

## Set up the first Git deployment

1. Open [Cloudflare Workers & Pages](https://dash.cloudflare.com/?to=/:account/workers-and-pages). Under **Create application**, continue to **Pages** and select **Import an existing Git repository**.
2. Connect GitHub. Grant Cloudflare access to [lknzmzd/LKNZMZD-RESEARCHFLOW](https://github.com/lknzmzd/LKNZMZD-RESEARCHFLOW). Select the repository and begin setup.
3. Enter the following settings and select **Save and Deploy**.

| Setting | Value |
|---|---|
| Project name | `lknzmzd-researchflow` or an available name |
| Production branch | `main` |
| Framework preset | None |
| Root directory | Leave blank |
| Build command | `python3 tools/build.py` |
| Build output | `dist/site` |
| Secrets | None |

Use the production URL Cloudflare returns. Pushing a new commit to `main` triggers a new production deployment once the integration is enabled. Verify the commit and build logs in the Pages dashboard. The source repository contains the original artwork, scripts, fonts and licenses. No package installation is required.

## Keep the website and extension connected

The build writes the installer to `dist/site/downloads/ResearchFlow-Chrome.zip`. It binds `homepage_url` and the navigation content script to one HTTPS hostname at build time.

| Build input | Result |
|---|---|
| `RESEARCHFLOW_ORIGIN` | Exact production origin, for example `https://researchflow.lknzmzd.com`. Highest priority. |
| `CF_PAGES_URL` | Cloudflare project origin, removing a deployment hash or preview-branch prefix on `pages.dev`. |
| Neither | The original private preview address from the development manifest. |

The buttons open an existing extension screen on the configured production site when installed. Other origins and preview branches fall back to the web library or setup guide. The web library has separate per-origin storage. Move it with a private JSON backup before switching domains.

### Custom domain

Use **Pages → Your project → Custom domains → Set up a custom domain**. Register a hostname you control there first, follow the DNS and certificate instructions, and wait for activation. Avoid replacing a hostname used by another service. Configure the production environment variable `RESEARCHFLOW_ORIGIN` to the exact active address. Redeploy, download the new ZIP from the site and reload the unpacked extension. A new hostname requires a new installer so the launch script continues to work.

### Optional direct upload

A Direct Upload project is separate from the Git integration. For future GitHub deployments use the Git integration from the start. For a known deployment address and a manual build in PowerShell, replace the example hostname with the actual address.

```powershell
$env:RESEARCHFLOW_ORIGIN = "https://researchflow.example.com"
py -3 tools/build.py
py -3 tests/site.py
```

Upload the resulting `dist/LKNZMZD-ResearchFlow-1.1.0-Cloudflare.zip` in the Pages Direct Upload interface. Its root contains `index.html`. Do not upload the extension ZIP, source tree, personal library backup or Second Brain project.

## Deployment checks

- Confirm the homepage, `/library/`, `/demo/`, `/guide/` and `/downloads/ResearchFlow-Chrome.zip` load. The demo has fictional records. The web library starts empty on a new profile.
- Confirm the citation builder handles the example, copy and download. Choose a project and export its bibliography. Confirm that a saved record persists after reload.
- Confirm the downloaded ZIP's `manifest.json` names the live production origin. Install the extension, refresh the site and look for **Chrome extension** next to Quick actions. Check Open library, Add a source, New project, Bibliography, Import RIS and Second Brain.
- If buttons keep opening the web library, check the installed version, website access permission and exact hostname, including `www`. Rebuild after a domain change.
- A 404 usually means the root or output directory needs correction. Check the build logs and confirm `dist/site/index.html` exists. A broken deployment can be rolled back in Pages, followed by a revert on GitHub.
- The website must never request the Second Brain token. Connect inside the Chrome extension and test with a disposable note. Keep the API, owner token and SQLite database off Cloudflare.

## Official documentation

[Git integration](https://developers.cloudflare.com/pages/get-started/git-integration/) · [Build configuration](https://developers.cloudflare.com/pages/configuration/build-configuration/) · [Custom domains](https://developers.cloudflare.com/pages/configuration/custom-domains/) · [Direct Upload](https://developers.cloudflare.com/pages/get-started/direct-upload/) · [Headers](https://developers.cloudflare.com/pages/configuration/headers/)
