"""Optional unpacked extension check with full desktop Chromium or Chrome for Testing."""
from pathlib import Path
from playwright.sync_api import sync_playwright, expect
import tempfile, os

extension = (Path(__file__).resolve().parents[1] / "extension").resolve()
with sync_playwright() as pw, tempfile.TemporaryDirectory() as profile:
    exe = os.environ.get("CHROME_BIN")
    browser = pw.chromium.launch_persistent_context(
        profile,
        **({"executable_path": exe} if exe else {"channel": "chromium"}),
        headless=True,
        ignore_default_args=["--disable-extensions"],
        args=[f"--disable-extensions-except={extension}", f"--load-extension={extension}"],
    )
    try:
        worker = next(iter(browser.service_workers), None) or browser.wait_for_event("serviceworker")
        assert worker.evaluate("chrome.runtime.getManifest().name") == "LKNZMZD ResearchFlow"
        page = browser.new_page()
        page.goto(worker.url.replace("worker.js", "index.html"))
        expect(page.locator("h1")).to_have_text("All sources")
        assert not page.evaluate("chrome.permissions.contains({origins:['http://127.0.0.1/*']})")
        page.locator(".top [data-a=add]").click()
        page.locator("[name=title]").fill("Desktop sample")
        page.locator("[name=quote]").fill("A selected passage")
        page.locator("button[type=submit]").click()
        expect(page.locator(".cardtitle")).to_have_text("Desktop sample")
        page.reload()
        expect(page.locator(".cardtitle")).to_have_text("Desktop sample")
        page.locator(".nav[data-key=quote]").click()
        expect(page.locator("blockquote")).to_contain_text("A selected passage")
        print("Unpacked extension UI and service worker passed")
    finally:
        browser.close()
