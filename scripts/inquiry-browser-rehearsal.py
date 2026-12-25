"""Loopback-only browser form rehearsal for scripts/rehearse-inquiry-browser.mjs.

Uses the installed GTK/WebKitGTK/XTest stack under Xvfb; no dependency download
and no non-loopback origin. The Node driver supplies clearly synthetic case
fields on stdin and owns the disposable PostgreSQL fixture. This exercises the
real hydrated React form and production HTTP route, not native keyboard,
screen-reader, mobile-device or visual acceptance.
"""
import json
import re
import sys
import time

import gi
gi.require_version('Gtk', '3.0')
gi.require_version('Gdk', '3.0')
gi.require_version('WebKit2', '4.1')
from gi.repository import Gdk, Gtk, WebKit2

ORIGIN = re.compile(r'^http://127\.0\.0\.1:(\d{1,5})$')
UUID = re.compile(r'^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$', re.I)
FIELDS = {'fullName', 'email', 'phone', 'service', 'timeline', 'description'}


def pump(seconds=.1):
    end = time.monotonic() + seconds
    while time.monotonic() < end:
        while Gtk.events_pending():
            Gtk.main_iteration_do(False)
        time.sleep(.01)


def evaluate(web, code, timeout=20):
    result = {}

    def finished(view, task, _):
        try:
            result['value'] = json.loads(view.evaluate_javascript_finish(task).to_string())
        except Exception as error:
            result['error'] = str(error)

    web.evaluate_javascript('JSON.stringify((()=>{' + code + '})() ?? null)',
                            -1, None, None, None, finished, None)
    deadline = time.monotonic() + timeout
    while not result and time.monotonic() < deadline:
        pump(.02)
    if 'value' not in result:
        raise RuntimeError(result.get('error', 'evaluate timeout'))
    return result['value']


def open_page(origin, locale):
    manager = WebKit2.UserContentManager()
    context = WebKit2.WebContext.new_ephemeral()
    web = WebKit2.WebView(web_context=context, user_content_manager=manager)
    window = Gtk.Window()
    window.set_default_size(1280, 1000)
    window.add(web)
    window.show_all()
    window.move(0, 0)
    pump(.1)
    window.get_window().focus(Gdk.CURRENT_TIME)
    web.grab_focus()
    web.load_uri(origin + '/' + locale)
    deadline = time.monotonic() + 20
    while time.monotonic() < deadline:
        state = evaluate(web, """
          const form = document.querySelector('.inquiry-form');
          return {
            ready: document.readyState === 'complete',
            lang: document.documentElement.lang,
            form: !!form,
            hydrated: !!form && !!form.querySelector('fieldset:not(:disabled)'),
            submit: !!form && !!form.querySelector('button[type="submit"]:not(:disabled)')
          };
        """)
        if state['ready'] and state['lang'] == locale and state['form'] and state['hydrated'] and state['submit']:
            return window, web
        pump(.05)
    window.destroy()
    raise RuntimeError('Form hydration timeout for locale ' + locale)


def submit_case(origin, case):
    locale = case['locale']
    fields = case['fields']
    if locale not in {'en', 'fa', 'ar'} or set(fields) != FIELDS:
        raise RuntimeError('Invalid rehearsal case shape')
    window, web = open_page(origin, locale)
    try:
        filled = evaluate(web, """
          const data = """ + json.dumps(fields, ensure_ascii=False) + """;
          const form = document.querySelector('.inquiry-form');
          if (!form) throw Error('missing form');
          for (const [name, value] of Object.entries(data)) {
            const el = form.elements.namedItem(name);
            if (!el) throw Error('missing field');
            el.focus();
            el.value = value;
            el.dispatchEvent(new Event('input', { bubbles: true }));
            el.dispatchEvent(new Event('change', { bubbles: true }));
          }
          const honeypot = form.querySelector('[name="website"]');
          if (!honeypot || honeypot.value !== '') throw Error('unexpected honeypot state');
          const button = form.querySelector('button[type="submit"]');
          if (!button || button.disabled) throw Error('submit unavailable');
          button.click();
          return { submitted: true };
        """)
        if not filled.get('submitted'):
            raise RuntimeError('Form did not submit for locale ' + locale)
        deadline = time.monotonic() + 20
        while time.monotonic() < deadline:
            state = evaluate(web, """
              const form = document.querySelector('.inquiry-form');
              const status = form && form.querySelector('[role="status"]');
              const alert = form && form.querySelector('[role="alert"]');
              return {
                uuid: (status && status.querySelector('bdi')?.textContent || '').trim(),
                alert: !!(alert && alert.textContent.trim()),
                busy: form ? form.getAttribute('aria-busy') : null,
                submitGone: !!form && !form.querySelector('button[type="submit"]')
              };
            """)
            if UUID.match(state['uuid'] or ''):
                if not state['submitGone'] or state['busy'] != 'false':
                    raise RuntimeError('Success state did not lock the form for locale ' + locale)
                return {'locale': locale, 'reference': state['uuid'].lower()}
            if state['alert']:
                raise RuntimeError('Form returned a failure for locale ' + locale)
            pump(.05)
        raise RuntimeError('Form submission timeout for locale ' + locale)
    finally:
        window.destroy()
        pump(.1)


def main():
    if len(sys.argv) != 2 or not ORIGIN.match(sys.argv[1]):
        raise RuntimeError('Loopback origin argument required')
    port = int(ORIGIN.match(sys.argv[1]).group(1))
    if not 1 <= port <= 65535:
        raise RuntimeError('Invalid loopback port')
    cases = json.loads(sys.stdin.read())
    if not isinstance(cases, list) or not cases:
        raise RuntimeError('Review cases required')
    results = [submit_case(sys.argv[1], case) for case in cases]
    references = [item['reference'] for item in results]
    if len(set(references)) != len(references):
        raise RuntimeError('Duplicate reference rendered')
    sys.stdout.write(json.dumps(results, separators=(',', ':')) + '\n')
    sys.stdout.flush()


if __name__ == '__main__':
    try:
        main()
    except Exception as error:
        sys.stderr.write('Browser rehearsal error: ' + str(error) + '\n')
        sys.exit(1)
