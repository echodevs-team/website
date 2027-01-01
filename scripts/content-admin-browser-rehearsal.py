"""Loopback-only browser rehearsal for the content admin slice.

Uses the installed GTK/WebKitGTK/Xvfb stack; no dependency download and no
non-loopback origin. The Node driver supplies disposable synthetic credentials
and item fields on stdin and owns the disposable PostgreSQL fixture. This
exercises the real hydrated admin UI, session cookie, authenticated APIs and
public pages, not native keyboard, mobile-device or visual acceptance.
"""
import json
import re
import sys
import time
import urllib.error
import urllib.request

import gi
gi.require_version('Gtk', '3.0')
gi.require_version('Gdk', '3.0')
gi.require_version('WebKit2', '4.1')
from gi.repository import Gdk, Gtk, WebKit2

ORIGIN = re.compile(r'^http://127\.0\.0\.1:(\d{1,5})$')

HELPERS = r"""
const setValue = (el, value) => {
  if (!el) throw new Error('Missing form control');
  const proto = el instanceof HTMLTextAreaElement ? HTMLTextAreaElement.prototype
    : el instanceof HTMLSelectElement ? HTMLSelectElement.prototype : HTMLInputElement.prototype;
  const setter = Object.getOwnPropertyDescriptor(proto, 'value').set;
  setter.call(el, value);
  el.dispatchEvent(new Event('input', { bubbles: true }));
  el.dispatchEvent(new Event('change', { bubbles: true }));
};
const localized = (legend) => {
  const fieldset = [...document.querySelectorAll('fieldset.admin-fieldset')]
    .find((fs) => (fs.querySelector('legend')?.textContent || '').trim() === legend);
  if (!fieldset) throw new Error('Missing localized fieldset');
  const controls = [...fieldset.querySelectorAll('input, textarea')];
  if (controls.length !== 3) throw new Error('Unexpected localized control count');
  return controls;
};
const findButton = (root, label) => {
  if (!root) throw new Error('Missing button root');
  const button = [...root.querySelectorAll('button')].find((b) => b.textContent.trim() === label);
  if (!button || button.disabled) throw new Error('Button unavailable');
  return button;
};
const itemCard = (text) => {
  const card = [...document.querySelectorAll('li.admin-item')].find((li) => li.textContent.includes(text));
  if (!card) throw new Error('Item card unavailable');
  return card;
};
const noticeText = () => (document.querySelector('[role="status"], [role="alert"]')?.textContent || '').trim();
"""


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


def evaluate_helpers(web, code, timeout=20):
    return evaluate(web, HELPERS + '\n' + code, timeout)


def wait_for(web, code, timeout=20, label='condition'):
    deadline = time.monotonic() + timeout
    while time.monotonic() < deadline:
        pump(.03)
        try:
            if evaluate(web, code):
                return True
        except Exception:
            pass
    raise RuntimeError('Timed out waiting for ' + label)


def wait_for_helpers(web, code, timeout=20, label='condition'):
    deadline = time.monotonic() + timeout
    while time.monotonic() < deadline:
        pump(.03)
        try:
            if evaluate_helpers(web, code):
                return True
        except Exception:
            pass
    raise RuntimeError('Timed out waiting for ' + label)


def navigate(web, origin, path, ready_code, timeout=20, label='page', final_path=None):
    expected_path = final_path or path
    web.load_uri(origin + path)
    deadline = time.monotonic() + timeout
    while time.monotonic() < deadline:
        pump(.03)
        try:
            state = evaluate(web, """
              return { path: location.pathname, ready: document.readyState };
            """)
            if state.get('ready') == 'complete' and state.get('path') == expected_path and evaluate(web, ready_code):
                return
        except Exception:
            pass
    raise RuntimeError('Timed out navigating to ' + label)


def http_get(origin, path):
    try:
        with urllib.request.urlopen(origin + path, timeout=10) as response:
            return response.status, response.read().decode('utf-8', 'replace')
    except urllib.error.HTTPError as error:
        return error.code, error.read().decode('utf-8', 'replace')


def check(condition, label, checks):
    if not condition:
        raise RuntimeError('Check failed: ' + label)
    checks.append(label)


def main():
    if len(sys.argv) != 2 or not ORIGIN.match(sys.argv[1]):
        raise RuntimeError('Loopback origin argument required')
    origin = sys.argv[1]
    port = int(ORIGIN.match(origin).group(1))
    if not 1 <= port <= 65535:
        raise RuntimeError('Invalid loopback port')
    spec = json.loads(sys.stdin.read())
    email = spec['email']
    password = spec['password']
    item = spec['item']
    slug = item['slug']
    checks = []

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
    try:
        # Anonymous /admin redirects to the hydrated login form.
        navigate(web, origin, '/admin', "return !!document.querySelector('form.admin-form');",
                 label='anonymous admin redirect', final_path='/admin/login')
        path_and_heading = evaluate(web, """
          return {
            path: location.pathname,
            heading: document.querySelector('h1')?.textContent?.trim() || '',
            robots: document.querySelector('meta[name="robots"]')?.content || ''
          };
        """)
        check(path_and_heading.get('path') == '/admin/login', 'anonymous /admin redirected to /admin/login', checks)
        check(path_and_heading.get('heading') == 'Content admin', 'login page rendered', checks)
        check('noindex' in path_and_heading.get('robots', ''), 'login page is noindex', checks)
        pump(.4)

        evaluate_helpers(web, """
          setValue(document.querySelector('#admin-email'), """ + json.dumps(email) + """);
          setValue(document.querySelector('#admin-password'), """ + json.dumps(password) + """);
          findButton(document.querySelector('form.admin-form'), 'Sign in').click();
          return true;
        """)
        wait_for(web, """
          return location.pathname === '/admin'
            && (document.querySelector('h1')?.textContent || '').trim() === 'Content management'
            && !![...document.querySelectorAll('button')].find((b) => b.textContent.trim() === 'New portfolio item' && !b.disabled);
        """, timeout=20, label='signed-in admin page')
        check(True, 'real login form signed in and reached /admin', checks)

        # Create a draft through the real hydrated editor.
        evaluate_helpers(web, """
          findButton(document, 'New portfolio item').click();
          return true;
        """)
        wait_for_helpers(web, "return !!document.querySelector('#portfolio-slug') && !!document.querySelector('form.admin-editor');",
                         label='new portfolio editor')
        evaluate_helpers(web, """
          setValue(document.querySelector('#portfolio-slug'), """ + json.dumps(slug) + """);
          setValue(document.querySelector('#portfolio-kind'), """ + json.dumps(item['kind']) + """);
          setValue(document.querySelector('#portfolio-status'), 'draft');
          const title = localized('Title');
          setValue(title[0], """ + json.dumps(item['title']['fa'], ensure_ascii=False) + """);
          setValue(title[1], """ + json.dumps(item['initialTitle'], ensure_ascii=False) + """);
          setValue(title[2], """ + json.dumps(item['title']['ar'], ensure_ascii=False) + """);
          const summary = localized('Summary');
          setValue(summary[0], """ + json.dumps(item['summary']['fa'], ensure_ascii=False) + """);
          setValue(summary[1], """ + json.dumps(item['summary']['enDraft'], ensure_ascii=False) + """);
          setValue(summary[2], """ + json.dumps(item['summary']['ar'], ensure_ascii=False) + """);
          const description = localized('Description');
          setValue(description[0], """ + json.dumps(item['description']['fa'], ensure_ascii=False) + """);
          setValue(description[1], """ + json.dumps(item['description']['enDraft'], ensure_ascii=False) + """);
          setValue(description[2], """ + json.dumps(item['description']['ar'], ensure_ascii=False) + """);
          findButton(document.querySelector('form.admin-editor'), 'Add link').click();
          return true;
        """)
        wait_for_helpers(web, "return !!document.querySelector('#link-url-0');", label='new portfolio link fields')
        evaluate_helpers(web, """
          setValue(document.querySelector('#link-url-0'), """ + json.dumps(item['link']['url']) + """);
          const label = localized('Link 1 label');
          setValue(label[0], """ + json.dumps(item['link']['label']['fa'], ensure_ascii=False) + """);
          setValue(label[1], """ + json.dumps(item['link']['label']['en'], ensure_ascii=False) + """);
          setValue(label[2], """ + json.dumps(item['link']['label']['ar'], ensure_ascii=False) + """);
          findButton(document.querySelector('form.admin-editor'), 'Save item').click();
          return true;
        """)
        wait_for_helpers(web, """
          return noticeText() === 'Portfolio item saved.'
            && !document.querySelector('form.admin-editor')
            && [...document.querySelectorAll('li.admin-item')].some((li) =>
              li.textContent.includes(""" + json.dumps(item['initialTitle']) + """) && li.textContent.includes('draft'));
        """, timeout=20, label='saved draft item')
        check(True, 'created a draft portfolio item through the admin UI', checks)

        status, work_html = http_get(origin, '/en/work')
        check(status == 200, 'public work page is available', checks)
        check(item['initialTitle'] not in work_html and slug not in work_html, 'draft title and slug absent from public work HTML', checks)
        status, detail_html = http_get(origin, '/en/work/' + slug)
        check(status == 404, 'draft public detail route returns 404', checks)
        check(item['initialTitle'] not in detail_html and item['title']['en'] not in detail_html,
              'draft content absent from 404 response', checks)

        # Return to admin; session cookie must persist, then edit the draft in place.
        navigate(web, origin, '/admin', """
          return (document.querySelector('h1')?.textContent || '').trim() === 'Content management';
        """, label='reopened admin page')
        wait_for_helpers(web, """
          return [...document.querySelectorAll('li.admin-item')].some((li) => li.textContent.includes(""" + json.dumps(item['initialTitle']) + """));
        """, label='draft item card')
        evaluate_helpers(web, """
          findButton(itemCard(""" + json.dumps(item['initialTitle']) + """), 'Edit').click();
          return true;
        """)
        wait_for_helpers(web, """
          return (document.querySelector('form.admin-editor h2')?.textContent || '').trim() === 'Edit portfolio item'
            && document.querySelector('#portfolio-slug')?.value === """ + json.dumps(slug) + """;
        """, label='edit portfolio form prefilled')
        evaluate_helpers(web, """
          const title = localized('Title');
          setValue(title[1], """ + json.dumps(item['title']['en'], ensure_ascii=False) + """);
          const summary = localized('Summary');
          setValue(summary[1], """ + json.dumps(item['summary']['en'], ensure_ascii=False) + """);
          const description = localized('Description');
          setValue(description[1], """ + json.dumps(item['description']['en'], ensure_ascii=False) + """);
          findButton(document.querySelector('form.admin-editor'), 'Save item').click();
          return true;
        """)
        wait_for_helpers(web, """
          return noticeText() === 'Portfolio item saved.'
            && !document.querySelector('form.admin-editor')
            && [...document.querySelectorAll('li.admin-item')].some((li) =>
              li.textContent.includes(""" + json.dumps(item['title']['en']) + """) && li.textContent.includes('draft'));
        """, timeout=20, label='edited draft item')
        check(True, 'edited the draft title and copy through the admin UI', checks)

        # Publish from the card action, then verify the public detail surfaces.
        evaluate_helpers(web, """
          findButton(itemCard(""" + json.dumps(item['title']['en']) + """), 'Publish').click();
          return true;
        """)
        wait_for_helpers(web, """
          const card = [...document.querySelectorAll('li.admin-item')].find((li) => li.textContent.includes(""" + json.dumps(item['title']['en']) + """));
          return noticeText() === """ + json.dumps('Published: ' + item['title']['en']) + """
            && !!card && card.textContent.includes('published')
            && !![...card.querySelectorAll('button')].find((b) => b.textContent.trim() === 'Unpublish');
        """, timeout=20, label='published portfolio item')
        check(True, 'published the item through the admin card action', checks)

        navigate(web, origin, '/en/work/' + slug, """
          return (document.querySelector('#work-detail-title')?.textContent || '').trim() === """ + json.dumps(item['title']['en'], ensure_ascii=False) + """;
        """, label='published English detail')
        en_state = evaluate(web, """
          return {
            lang: document.documentElement.lang,
            dir: document.documentElement.dir,
            title: document.title,
            description: document.querySelector('meta[name="description"]')?.content || '',
            body: document.body.innerText,
            links: [...document.querySelectorAll('#work-detail-links a')].map((a) => ({
              href: a.getAttribute('href'), target: a.target,
              isolated: a.relList.contains('noopener') && a.relList.contains('noreferrer')
            })),
            robots: document.querySelector('meta[name="robots"]')?.content || ''
          };
        """)
        check(en_state.get('lang') == 'en' and en_state.get('dir') == 'ltr', 'English public detail language and direction', checks)
        check(item['title']['en'] in en_state.get('title', ''), 'published title appears in document metadata title', checks)
        check(item['summary']['en'] in en_state.get('description', ''), 'published summary appears in meta description', checks)
        check(item['summary']['en'] in en_state.get('body', ''), 'published summary appears on public page', checks)
        check(item['description']['en'] in en_state.get('body', ''), 'edited description appears on public page', checks)
        check({'href': item['link']['url'], 'target': '_blank', 'isolated': True} in en_state.get('links', []),
              'published link uses expected HTTPS URL, target and isolation', checks)
        check(item['link']['label']['en'] in en_state.get('body', ''), 'published English link label appears', checks)
        check('noindex' in en_state.get('robots', ''), 'preview public page remains noindex', checks)

        navigate(web, origin, '/fa/work/' + slug, """
          return (document.querySelector('#work-detail-title')?.textContent || '').trim() === """ + json.dumps(item['title']['fa'], ensure_ascii=False) + """;
        """, label='published Persian detail')
        fa_state = evaluate(web, """
          return {
            lang: document.documentElement.lang,
            dir: document.documentElement.dir,
            body: document.body.innerText
          };
        """)
        check(fa_state.get('lang') == 'fa' and fa_state.get('dir') == 'rtl', 'Persian public detail language and direction', checks)
        check(item['summary']['fa'] in fa_state.get('body', '') and item['description']['fa'] in fa_state.get('body', ''),
              'Persian localized fields render', checks)
        check(item['link']['label']['fa'] in fa_state.get('body', ''), 'Persian link label renders', checks)

        navigate(web, origin, '/ar/work/' + slug, """
          return (document.querySelector('#work-detail-title')?.textContent || '').trim() === """ + json.dumps(item['title']['ar'], ensure_ascii=False) + """;
        """, label='published Arabic detail')
        ar_state = evaluate(web, """
          return {
            lang: document.documentElement.lang,
            dir: document.documentElement.dir,
            body: document.body.innerText
          };
        """)
        check(ar_state.get('lang') == 'ar' and ar_state.get('dir') == 'rtl', 'Arabic public detail language and direction', checks)
        check(item['summary']['ar'] in ar_state.get('body', '') and item['description']['ar'] in ar_state.get('body', ''),
              'Arabic localized fields render', checks)
        check(item['link']['label']['ar'] in ar_state.get('body', ''), 'Arabic link label renders', checks)

        status, listing_html = http_get(origin, '/en/work')
        check(status == 200 and item['title']['en'] in listing_html, 'published item appears in public work listing', checks)

        # Sign out through the UI and confirm the old session cannot reopen admin.
        navigate(web, origin, '/admin', """
          return (document.querySelector('h1')?.textContent || '').trim() === 'Content management';
        """, label='admin before sign out')
        evaluate_helpers(web, """
          findButton(document, 'Sign out').click();
          return true;
        """)
        wait_for(web, """
          return location.pathname === '/admin/login'
            && (document.querySelector('h1')?.textContent || '').trim() === 'Content admin'
            && !!document.querySelector('form.admin-form');
        """, timeout=20, label='signed-out login page')
        check(True, 'signed out through the UI and returned to login', checks)
        navigate(web, origin, '/admin', "return !!document.querySelector('form.admin-form');",
                 label='post-logout admin redirect', final_path='/admin/login')
        check(evaluate(web, "return location.pathname === '/admin/login';"),
              'signed-out session redirects /admin to login', checks)

        sys.stdout.write(json.dumps({
            'ok': True,
            'slug': slug,
            'title': item['title']['en'],
            'checks': len(checks),
        }, ensure_ascii=True, separators=(',', ':')) + '\n')
        sys.stdout.flush()
    finally:
        window.destroy()
        pump(.1)


if __name__ == '__main__':
    try:
        main()
    except Exception as error:
        sys.stderr.write('Browser rehearsal error: ' + str(error) + '\n')
        sys.exit(1)
