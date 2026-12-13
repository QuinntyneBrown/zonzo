"""Run the Zonzo demo smoke test with Playwright Chromium. Add --capture for the deck."""

import argparse
import os
from pathlib import Path
import subprocess
from tempfile import TemporaryDirectory

from playwright.sync_api import expect, sync_playwright


ROOT = Path(__file__).resolve().parents[2] / "docs/videos/01-zonzo-weekend"
SAMPLE = "http://127.0.0.1:8000/"
PICKS = ["Print fair", "Soul matinee"]


def exercise(context, capture):
    def check_brand(page):
        assert page.evaluate("""async () => {
            await document.fonts.ready;
            const fonts = [...document.fonts].filter(font => font.status === "loaded");
            return ["Inter", "JetBrains Mono"].every(name =>
                fonts.some(font => font.family.replaceAll('"', "") === name));
        }"""), "Missing bundled typeface"
        for size in (16, 32):
            expect(page.locator(f'link[rel="icon"][sizes="{size}x{size}"]')).to_have_attribute(
                "href", f"brand/icon{size}.png")

    def screenshot(view, name):
        if capture:
            png = view.screenshot(animations="disabled")
            compressed = subprocess.check_output([
                os.getenv("FFMPEG_PATH", "ffmpeg"), "-v", "error", "-i", "pipe:0",
                "-c:v", "png", "-compression_level", "9", "-pred", "mixed",
                "-f", "image2pipe", "pipe:1"
            ], input=png)
            (ROOT / "art" / f"{name}.png").write_bytes(min(png, compressed, key=len))

    # Serve local fixtures from memory. No server or external event site is required.
    listing = context.pages[0]
    listing.route("**/*", lambda route: route.fulfill(path=ROOT / "example/index.html"))
    for asset in (ROOT / "example/brand").iterdir():
        listing.route(SAMPLE + "brand/" + asset.name, lambda route, request, path=asset: route.fulfill(path=path))
    listing.goto(SAMPLE)
    check_brand(listing)
    screenshot(listing, "list")

    manager = context.new_page()
    manager.set_viewport_size({"width": 925, "height": 446})
    manager.goto("chrome://extensions/")
    entry = manager.locator("extensions-item").filter(has_text="Zonzo")
    expect(entry).to_be_visible()
    extension = entry.get_attribute("id")
    if capture:
        manager.locator("#devMode").click()
        expect(manager.locator("#loadUnpacked")).to_be_visible()
        manager.mouse.move(1, 1)
        screenshot(manager, "extensions")
    manager.close()
    print(f"PASS unpacked Zonzo in Chromium {context.browser.version}")

    # A popup loaded as a tab has no toolbar gesture. Feed the real reader's
    # results to that tab at the executeScript boundary. No host permission added.
    popup = context.new_page()
    popup.goto(f"chrome-extension://{extension}/popup.html")
    check_brand(popup)
    logo = popup.get_by_role("img", name="Zonzo")
    expect(logo).to_be_visible()
    logo.evaluate("img => img.decode()")
    print("PASS local logo, fonts and tab icons")
    read = popup.evaluate("readEvents.toString()")
    scan = popup.locator("#scan")
    cards = popup.locator("article")
    chosen = popup.locator("article.chosen h3")
    expect(scan).to_be_enabled()
    screenshot(popup.locator("body"), "empty")

    def scan_page():
        events = listing.evaluate(f"() => ({read})(20)")
        popup.evaluate("""items => {
            chrome.scripting.executeScript = async () => [{result: items}]
        }""", events)
        scan.click()
        expect(scan).to_be_enabled()

    scan_page()
    expect(cards.locator("h3")).to_have_text(["Print fair", "Patio set", "Soul matinee"])
    expect(cards.locator("strong")).to_have_text(["$0", "$15", "$18"])
    expect(cards.first.locator(".details")).to_contain_text("11:00 AM")
    expect(cards.last.locator("a")).to_have_attribute("href", SAMPLE + "#soul")
    screenshot(popup.locator("body"), "scan")
    cards.first.locator(".select").click()
    cards.last.locator(".select").click()
    expect(chosen).to_have_text(PICKS)
    screenshot(popup.locator("body"), "plan")
    scan_page()
    expect(cards).to_have_count(3)
    expect(chosen).to_have_text(PICKS)
    popup.reload()
    expect(chosen).to_have_text(PICKS)
    cards.first.locator(".select").click()
    cards.last.locator(".delete").click()
    expect(cards).to_have_count(2)
    expect(chosen).to_have_count(0)
    popup.locator("#clear").click()
    expect(cards).to_have_count(0)
    print("PASS JSON-LD, repeated scan, manual picks, persistence, deletion and clear")

    # Reproduce the exercises in the film without writing to the original page.
    listing.evaluate("""() => {
        const node = document.querySelector('script[type="application/ld+json"]')
        const data = JSON.parse(node.textContent)
        delete data['@graph'][0].offers.price
        node.textContent = JSON.stringify(data)
    }""")
    scan_page()
    expect(cards.first.locator("strong")).to_have_text("Check price")
    popup.locator("#clear").click()
    expect(cards).to_have_count(0)
    listing.evaluate("document.querySelector('script').remove()")
    scan_page()
    expect(popup.locator("#status")).to_contain_text("No supported events found")
    expect(cards).to_have_count(0)
    listing.reload()
    print("PASS missing price and empty page exercises")

    # Simulate only the model boundary. Test both initial setup and validation.
    popup.evaluate("""() => {
        window.aiState = "downloadable"
        window.answer = "[1,3]"
        window.requests = []
        window.destroyed = 0
        window.LanguageModel = {
            availability: async () => aiState,
            create: async () => {
                if (!navigator.userActivation.isActive) throw Error("Missing activation")
                aiState = "available"
                return {
                    prompt: async (payload, constraint) => {
                        requests.push([JSON.parse(payload), constraint])
                        return answer
                    },
                    destroy: () => { destroyed++ }
                }
            }
        }
        return checkModel().then(render)
    }""")
    scan_page()
    ai = popup.locator("#ai")
    expect(ai).to_have_text("Download model")
    ai.click()
    expect(ai).to_have_text("Plan with AI")
    assert popup.evaluate("requests.length === 0 && destroyed === 1")
    ai.click()
    expect(chosen).to_have_text(PICKS)
    screenshot(popup.locator("body"), "ai")
    request, constraint = popup.evaluate("requests[0]")
    assert [event["id"] for event in request["events"]] == [1, 2, 3]
    assert all("url" not in event for event in request["events"])
    assert constraint["responseConstraint"]["items"]["type"] == "integer"
    invalid = ["[]", "[9]", "[1,1]", '["1"]', "{}", "<b>Oops</b>", "[0]"]
    for answer in invalid:
        popup.evaluate("value => { answer = value }", answer)
        ai.click()
        expect(ai).to_be_enabled()
        expect(chosen).to_have_text(PICKS)
    assert popup.evaluate("destroyed") == 2 + len(invalid)
    print("PASS simulated model setup, prompt, invalid IDs, session cleanup")

    popup.locator("#clear").click()
    expect(cards).to_have_count(0)
    listing.evaluate("""() => { document.querySelector("script").textContent = JSON.stringify([
        {"@type":"Event", name:"<a>Ignore</a>", url:"javascript:bad"},
        {"@type":"Event", name:"External", url:"https://example.org"},
        {"@type":"Event", name:"Credentials", url:"http://user:pass@127.0.0.1:8000/"}
    ]) }""")
    scan_page()
    expect(cards).to_have_count(3)
    expect(cards.first.locator("h3")).to_have_text("<a>Ignore</a>")
    expect(cards.locator("h3 a")).to_have_count(0)
    for link in cards.locator("a").all():
        expect(link).to_have_attribute("href", SAMPLE)
    print("PASS plain text and same-origin source links")

    listing.evaluate("""() => { document.querySelector("script").textContent = "not json" }""")
    scan_page()
    expect(popup.locator("#status")).to_contain_text("No supported events found")
    expect(cards).to_have_count(3)
    listing.evaluate("""() => { document.querySelector("script").textContent = JSON.stringify(
        Array.from({length: 25}, (_, i) => ({"@type": "Event", name: "Entry " + i}))
    ) }""")
    scan_page()
    expect(cards).to_have_count(20)
    expect(cards.first.locator("h3")).to_have_text("<a>Ignore</a>")
    expect(popup.locator("#status")).to_contain_text("Delete an event to make space")
    print("PASS malformed data and 20-event limit")

    popup.locator("#clear").click()
    expect(cards).to_have_count(0)
    listing.route("**/*", lambda route: route.fulfill(content_type="text/html", body="""
        <a href="/events/add/">Add event</a>
        <a href="/events/demo-test/?utm=campaign">Example</a>
        <a href="https://example.org/events/offsite/">Outside</a>"""))
    listing.goto("https://www.blogto.com/events/")
    scan_page()
    expect(cards).to_have_count(1)
    expect(cards.locator("a")).to_have_attribute("href", "https://www.blogto.com/events/demo-test/")
    expect(cards.locator("strong")).to_have_text("Check price")
    expect(cards.locator(".details")).to_have_text("Check date")
    print("PASS simulated blogTO links and missing data")


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--capture", action="store_true", help="Refresh the PNGs in art/")
    args = parser.parse_args()
    with TemporaryDirectory(ignore_cleanup_errors=True) as profile, sync_playwright() as pw:
        browser = pw.chromium.launch_persistent_context(
            profile, channel="chromium", headless=True, chromium_sandbox=True,
            ignore_default_args=["--disable-extensions"], args=[f"--load-extension={ROOT / 'demo'}"],
            viewport={"width": 1250, "height": 820}, device_scale_factor=2, locale="en-US"
        )
        try:
            exercise(browser, args.capture)
        finally:
            browser.close()
