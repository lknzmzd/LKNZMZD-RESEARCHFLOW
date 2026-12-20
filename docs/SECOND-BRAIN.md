# Connect Second Brain

ResearchFlow targets the local owner-token API in [LKNZMZD Second Brain](https://github.com/lknzmzd/LKNZMZD-SECOND-BRAIN), version 0.3.0. Only the installed extension can connect. A local library works without a token.

## Set up the server

If Second Brain is already running on `http://127.0.0.1:8081`, continue with the connection steps. Otherwise, in a Windows PowerShell window use your own checkout of Second Brain. The example creates a fresh token for a new server session. If you already manage a token, use that existing configuration.

```powershell
git clone https://github.com/lknzmzd/LKNZMZD-SECOND-BRAIN.git
Set-Location LKNZMZD-SECOND-BRAIN
py -3.12 -m venv .venv
.\.venv\Scripts\python.exe -m pip install -e .
$env:SECOND_BRAIN_TOKEN = (.\.venv\Scripts\python.exe -c "import secrets; print(secrets.token_urlsafe(32))")
$env:SECOND_BRAIN_TOKEN
.\.venv\Scripts\python.exe -m uvicorn second_brain.api:create_app --factory --host 127.0.0.1 --port 8081 --no-access-log
```

Keep the printed token private. Do not send it in chat, add it to the extension source or include it in screenshots. Leave the local server running during the transfer. The service uses your Second Brain database, which defaults to `data/brain.sqlite3` relative to the server's working directory. Running a second checkout can open a different database. Use the original server directory when you want to connect to existing notes.

## Send a reference

1. In the installed extension, open **Library → Second Brain**.
2. Enter the local owner token and choose **Connect**. Chrome will ask for optional loopback access on the first connection. Only proceed on a machine where you control the local service.
3. Open a source and choose **Send to Second Brain**. Review the text and choose **Send note**.
4. Open the dashboard and check the new **research** record. Later, use **Update Second Brain** on the same source to replace the linked note with the revised research content.
5. Use **Disconnect** to clear this tab's token. Reloading or closing the tab also clears it. You can revoke the optional host permission from Chrome's extension settings.

The transfer is one-way and initiated per source. There is no automatic cloud sync, background upload, pull, remote deletion or cross-device synchronization.

## Transfer contract

| Request | Purpose |
| --- | --- |
| `GET /api/v1/summary` | Validate the bearer token and response shape. |
| `POST /api/v1/notes` | Create a record with `kind=research` and remember its assigned UUID and timestamp. |
| `GET /api/v1/notes/{id}` | Check the linked record, its source marker and its last known timestamp. |
| `PUT /api/v1/notes/{id}` | Send updates with the previous `updated_at` in `If-Match`. |

The extension sends the title, source link, project, tags, favorite flag, a plain-text citation, quotation text, locations, annotations, personal notes and a local identifier. It excludes PDF bytes, article snapshots and other library entries. Review any private query parameters in the source URL before sending. The Second Brain body limit is 100,000 characters.

A 401 response means the token needs attention. A missing note or a changed timestamp stops the update. Compare both copies before deciding which changes to retain. **Unlink** detaches the local source and keeps the existing remote note. A later send creates a new note. After a network interruption, check the dashboard before retrying to avoid duplicate notes.
