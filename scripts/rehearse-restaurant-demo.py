"""Exercise the unpacked static artifact on an ephemeral loopback HTTP server."""

from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
import runpy
import sys
from threading import Thread

import gi

gi.require_version("Gtk", "3.0")
gi.require_version("WebKit2", "4.1")
from gi.repository import Gtk, WebKit2
from webkit_snapshot import SnapshotAPI

# Reuse the repository's WebKit/GTK wait, evaluation and navigation helpers.
helper = runpy.run_path(str(Path(__file__).with_name("content-admin-browser-rehearsal.py")))
evaluate, wait_for, navigate, pump = (helper[name] for name in ("evaluate", "wait_for", "navigate", "pump"))


class Handler(SimpleHTTPRequestHandler):
    failures = []

    def list_directory(self, path):
        self.send_error(404)
        return None

    def send_response(self, code, message=None):
        if code >= 400:
            self.failures.append((code, self.path))
        super().send_response(code, message)

    def log_message(self, *_):
        pass


def rehearse(origin, evidence, width, height):
    manager = WebKit2.UserContentManager()
    manager.add_script(WebKit2.UserScript.new("""
        window.demoErrors = [];
        for (const name of ['error', 'warn']) {
          const log = console[name].bind(console);
          console[name] = (...args) => { demoErrors.push(args.join(' ')); log(...args); };
        }
        addEventListener('error', e => demoErrors.push(e.message || e.target?.src || e.target?.href), true);
        addEventListener('unhandledrejection', e => demoErrors.push(String(e.reason)));
    """, WebKit2.UserContentInjectedFrames.TOP_FRAME, WebKit2.UserScriptInjectionTime.START, None, None))
    web = WebKit2.WebView(web_context=WebKit2.WebContext.new_ephemeral(), user_content_manager=manager)
    remote = []
    web.connect("resource-load-started", lambda view, resource, req: (
        remote.append(req.get_uri()) if not req.get_uri().startswith((origin + "/", "data:")) else None))
    window = Gtk.Window()
    window.set_default_size(width, height)
    window.add(web)
    window.show_all()
    snapshot = SnapshotAPI()

    def click(selector):
        evaluate(web, f"document.querySelector({selector!r}).click();")

    def capture(name, face="Vazir"):
        wait_for(web, "return [...document.images].every(i => i.complete && i.naturalWidth) && document.fonts.status === 'loaded';", label=name + " assets")
        state = evaluate(web, """
          return {lang: document.documentElement.lang, rtl: getComputedStyle(document.body).direction,
            overflow: document.documentElement.scrollWidth > innerWidth, errors: demoErrors,
            fonts: [...document.fonts].filter(f => f.status === 'loaded').map(f => f.family)};
        """)
        assert state['lang'] == 'fa' and state['rtl'] == 'rtl' and not state['errors'], state
        assert not state['overflow'] and any(face.lower() in f.lower() for f in state['fonts']), state
        result = snapshot.snapshot(web, evidence / f"{name}-{width}.png", pump)
        assert (result['width'], result['height']) == (width, height) and result['bodySampleColors'] > 4, result

    try:
        # Use a mount prefix to verify that relative URLs survive independent hosting.
        prefix = "/showcase/"
        navigate(web, origin, prefix, "return !!document.querySelector('h1');")
        assert evaluate(web, "return [...document.querySelectorAll('.card a')].map(a=>a.getAttribute('href'));") == ["./fa/counter/", "./fa/cookbook/"]
        capture("landing", "Showcase")
        click(".counter a")
        wait_for(web, "return location.pathname.endsWith('/fa/counter/') && !!document.querySelector('.food');", label="Narenj route")
        capture("counter")
        click(".food:has(.sizeBadge)")
        wait_for(web, "return !!document.querySelector('#modal[open] .sizePicker');", label="counter sizes")
        variant = evaluate(web, "return document.querySelector('#modal .sizePicker button[aria-pressed=false] b').textContent;")
        click("#modal .sizePicker button[aria-pressed=false]")
        assert evaluate(web, "return document.querySelector('#modal .sizePicker button[aria-pressed=true] b').textContent;") == variant
        click('#step button[title="افزایش تعداد"]')
        assert evaluate(web, "return document.querySelector('#step .step > b').textContent;") == "۲"
        click('#modal button[onclick="save(-1)"]')
        if width < 600:
            click("#basket")
        assert variant in evaluate(web, "return document.querySelector('aside .lines').innerText;")
        click('aside button[onclick="submitOrder()"]')
        assert "به صف آشپزخانه اضافه شد" in evaluate(web, "return document.querySelector('#modal[open]').innerText;")
        click('#modal button.outline')
        ticket = evaluate(web, "return document.querySelector('.board .ticket').innerText;")
        assert "۱۲۹" in ticket and f"۲ ×" in ticket and variant in ticket, ticket
        capture("kitchen")

        navigate(web, origin, prefix, "return !!document.querySelector('.cookbook a');")
        click(".cookbook a")
        wait_for(web, "return location.pathname.endsWith('/fa/cookbook/') && !!document.querySelector('.cards .card');", label="Daneh route")
        capture("cookbook")
        click(".cards .card:has(.sizeBadge)")
        cost = "return numberOf(document.querySelector('.calc .ring strong').textContent);"
        first_cost = evaluate(web, cost)
        click(".sizes .sizePicker button[aria-pressed=false]")
        second_cost = evaluate(web, cost)
        assert first_cost > 0 and second_cost > 0 and first_cost != second_cost
        subtotal = "return numberOf(document.querySelector('#ingredients > div:last-child > b:last-child').firstChild.textContent.trim());"
        assert evaluate(web, "return numberOf(document.querySelector('#servings').textContent);") == 1
        one = evaluate(web, subtotal)
        click('#app button[title="افزایش پرس"]')
        assert evaluate(web, "return numberOf(document.querySelector('#servings').textContent);") == 2
        two = evaluate(web, subtotal)
        assert one > 0 and abs(two - one * 2) <= 1 and evaluate(web, cost) == second_cost, (one, two)
        capture("recipe")
        assert not remote and not Handler.failures, (remote, Handler.failures)
        print(f"PASS {width}x{height}: RTL landing, local assets, kitchen ticket 129; recipe size {first_cost} -> {second_cost}, ingredients {one} -> {two} (toman)")
    finally:
        window.destroy()
        pump(.1)


if __name__ == "__main__":
    directory, output = (Path(arg).resolve(strict=True) for arg in sys.argv[1:])
    with ThreadingHTTPServer(("127.0.0.1", 0), partial(Handler, directory=directory)) as server:
        with_thread = Thread(target=server.serve_forever, daemon=True)
        with_thread.start()
        try:
            for viewport in ((1440, 900), (375, 812)):
                rehearse(f"http://127.0.0.1:{server.server_port}", output, *viewport)
        finally:
            server.shutdown()
            with_thread.join()
