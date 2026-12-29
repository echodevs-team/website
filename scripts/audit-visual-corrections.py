"""Targeted visual-correction evidence harness (ECHO-VF01 / ECHO-VF01-R1).

Captures genuinely comparable before/after viewport PNGs for the owner-confirmed
findings (mobile header legibility, Work-page hierarchy, About copy) using the
already installed WebKitGTK/Xvfb stack. The header checks follow the current
B1-ISSUE-03-R1 contract: `position: fixed`, the complete header visible as a
boxless transparent overlay at the top of the page, and a smooth transition to
an 85-90% Liquid Glass surface after a 24 px scroll (16 px exit) with no
hide/reveal states. This is a WebKitGTK software-rendered check, not native
Firefox acceptance.

Each run writes test-results/<task>-<phase>-<timestamp>/ with screenshots/,
manifest.json, metrics.json and the private loopback server log. It never
downloads a browser, never enables intake and never touches another server.

Run:
  xvfb-run -a -s '-screen 0 1500x1100x24 -nolisten tcp' \
    /usr/bin/python3 scripts/audit-visual-corrections.py --phase before \
    --task ECHO-VF01 --only header,work,about
"""
import argparse
import json
import os
from pathlib import Path
import re
import signal
import socket
import subprocess
import tempfile
import time
import urllib.request

import gi
gi.require_version('Gtk', '3.0')
gi.require_version('Gdk', '3.0')
gi.require_version('GdkPixbuf', '2.0')
gi.require_version('WebKit2', '4.1')
from gi.repository import Gdk, GdkPixbuf, Gtk, WebKit2
from evidence_manifest import page_url, source_revision
from webkit_snapshot import SnapshotAPI

ROOT = Path(__file__).resolve().parents[1]
parser = argparse.ArgumentParser()
parser.add_argument('--phase', choices=['before', 'after'], required=True)
parser.add_argument('--task', default='ECHO-VF01', help='task id used in paths and manifests')
parser.add_argument('--only', default='header,work,about', help='comma-separated case groups: header,work,about')
args = parser.parse_args()
groups = [item.strip() for item in args.only.split(',') if item.strip()]
if not groups or set(groups) - {'header', 'work', 'about'}:
    parser.error('--only accepts header, work and about')

TASK = args.task.strip()
if not TASK:
    parser.error('--task must not be empty')
OUT = ROOT/'test-results'/f'{TASK.lower()}-{args.phase}-{time.strftime("%Y%m%d-%H%M%S")}'
SHOTS = OUT/'screenshots'
OUT.mkdir(parents=True, exist_ok=False)
SHOTS.mkdir()
revision = source_revision(ROOT)
tested_revision = revision['testedSourceRevision']
worktree_dirty = revision['worktreeDirty']
checks = []
captures = []
metric_rows = []

DESKTOP = (1440, 900)
MOBILE = (375, 812)

# Owner-confirmed defensive / verification phrasing that must no longer be the
# public About introduction. Used as a factual check, not a style opinion.
ABOUT_BANNED = [
    'unverified', 'not a list of', 'not published yet', 'not been verified',
    'تأییدنشده', 'تأیید نشده', 'منتشر نشده', 'تأییدنشده‌ای',
    'غير موثقة', 'لم تُنشر', 'لم تُتحقق',
]


def pump(seconds=.1):
    end = time.monotonic()+seconds
    while time.monotonic() < end:
        while Gtk.events_pending():
            Gtk.main_iteration_do(False)
        time.sleep(.01)


def evaluate(web, code):
    result = {}

    def finished(view, task, _):
        try:
            result['value'] = json.loads(view.evaluate_javascript_finish(task).to_string())
        except Exception as error:
            result['error'] = str(error)

    web.evaluate_javascript('JSON.stringify((()=>{'+code+'})() ?? null)', -1, None, None, None, finished, None)
    deadline = time.monotonic()+10
    while not result and time.monotonic() < deadline:
        pump(.02)
    if 'value' not in result:
        raise RuntimeError(result.get('error', 'JS timeout'))
    return result['value']


def check(value, label):
    if not value:
        raise AssertionError(label)
    checks.append(label)


def wait_ready(web):
    deadline = time.monotonic()+15
    while time.monotonic() < deadline:
        if evaluate(web, "return document.readyState==='complete'&&document.fonts.status==='loaded'&&!!document.querySelector('.mobile-navigation > button:not([disabled])');"):
            return
        pump(.05)
    raise RuntimeError('Ready-state timeout')


def settle(web):
    evaluate(web, """window.__echoVf={done:false};(async()=>{
      await document.fonts.ready;
      await Promise.all([...document.images].map(i=>i.decode()));
      let previous;
      for(let frame=0;frame<120;frame++){
        await new Promise(requestAnimationFrame);
        const geometry=JSON.stringify([innerWidth,innerHeight,scrollX,scrollY,document.documentElement.scrollWidth,document.documentElement.scrollHeight]);
        if(geometry===previous){window.__echoVf={done:true};return;}previous=geometry;
      }throw Error('Layout did not settle');
    })().catch(e=>window.__echoVf={done:true,error:String(e)});return true;""")
    deadline = time.monotonic()+10
    while time.monotonic() < deadline:
        state = evaluate(web, 'return window.__echoVf;')
        if state.get('done'):
            if state.get('error'):
                raise RuntimeError(state['error'])
            return
        pump(.02)
    raise RuntimeError('Settle timeout')


def wait_until(web, code, label, timeout=8.0):
    """Poll a real browser condition instead of sleeping for a fixed duration."""
    deadline = time.monotonic()+timeout
    while time.monotonic() < deadline:
        if evaluate(web, code):
            return
        pump(.03)
    raise RuntimeError(label+' timeout')


def finish_header_animations(web):
    """Finish the header CSS transitions so computed state is deterministic.

    WebKitGTK advances compositor transitions erratically in software mode, so
    the harness completes the running animations instead of sleeping. This
    changes no CSS and hides no missing transition: the transition duration and
    reduced-motion contracts are asserted separately.
    """
    return evaluate(web, """
      const header=document.querySelector('.site-header');
      if(!header)return 0;
      let finished=0;
      header.getAnimations({subtree:true}).forEach(animation=>{
        try{animation.finish();finished+=1;}catch(error){}
      });
      return finished;
    """)


def settle_header(web):
    finish_header_animations(web)
    pump(.02)
    finish_header_animations(web)
    settle(web)


def scroll_to(web, top):
    """Scroll to an absolute position and wait for the header controller state."""
    evaluate(web, f"window.scrollTo({{top:{top},behavior:'instant'}});return scrollY;")
    target = evaluate(web, f"return +Math.min({top},Math.max(0,document.documentElement.scrollHeight-innerHeight)).toFixed(1);")
    wait_until(web, f"return Math.abs(scrollY-{target})<=1;", f'scroll position {top}')
    # The controller mirrors the approved 24 px enter / 16 px exit hysteresis.
    wait_until(web, """
      const header=document.querySelector('.site-header');
      if(!header)return true;
      const expected=header.hasAttribute('data-scrolled')?scrollY>16:scrollY>=24;
      return header.hasAttribute('data-scrolled')===expected;
    """, f'header state at {top}')
    settle_header(web)
    return evaluate(web, 'return +scrollY.toFixed(1);')


def scroll_mode(web, mode):
    if mode == 'top':
        scroll_to(web, 0)
    elif mode.startswith('under:'):
        selector = mode.split(':', 1)[1]
        target = evaluate(web, f"const el=document.querySelector({json.dumps(selector)});if(!el)return null;"
                               "return +(el.getBoundingClientRect().top+scrollY-24).toFixed(1);")
        if target is None:
            raise RuntimeError('Scroll target not found: '+selector)
        scroll_to(web, target)
    elif mode == 'error':
        target = evaluate(web, "const el=document.querySelector('.inquiry-errors,[role=alert]');"
                               "if(!el)return null;return +(el.getBoundingClientRect().top+scrollY-24).toFixed(1);")
        if target is None:
            raise RuntimeError('Error surface not found')
        scroll_to(web, target)
    else:
        raise ValueError(mode)


def luma(data, stride, channels, x, y):
    offset = y*stride + x*channels
    r, g, b = data[offset], data[offset+1], data[offset+2]
    return (0.2126*r + 0.7152*g + 0.0722*b)/255


def alpha_of(value):
    if not value:
        return None
    match = re.search(r'rgba?\([^)]*,\s*([0-9.]+)\s*\)$', value)
    if match:
        return float(match.group(1))
    match = re.search(r'/\s*([0-9.]+)\s*\)$', value)
    if match:
        return float(match.group(1))
    if re.search(r'color\([^)]*\)$', value):
        return 1.0
    return None


def band_metrics(path, header_height, exclude=()):
    """Measure ghosting in the header band.

    UI boxes (brand, language switch, theme control, menu button) are excluded so
    the numbers describe the translucent surface only. `edgeRatio` is the share
    of adjacent pixel pairs crossing a visible edge; underlying text bleeding
    through glass raises it. `spread` is the p5-p95 luminance range.
    """
    pixbuf = GdkPixbuf.Pixbuf.new_from_file(str(path))
    width, height = pixbuf.get_width(), pixbuf.get_height()
    channels, stride = pixbuf.get_n_channels(), pixbuf.get_rowstride()
    data = pixbuf.get_pixels()
    top, bottom = 3, min(header_height-3, height-1)

    def excluded(x, y):
        for bx, by, bw, bh in exclude:
            if bx-3 <= x <= bx+bw+3 and by-3 <= y <= by+bh+3:
                return True
        return False

    values = []
    edges = pairs = 0
    for y in range(top, bottom):
        for x in range(1, width-1):
            if excluded(x, y):
                continue
            value = luma(data, stride, channels, x, y)
            values.append(value)
            if not excluded(x+1, y):
                pairs += 1
                if abs(luma(data, stride, channels, x+1, y)-value) > 0.08:
                    edges += 1
    if not values:
        raise RuntimeError('No measurable header background pixels')
    ordered = sorted(values)
    p5 = ordered[int(len(ordered)*0.05)]
    p95 = ordered[int(len(ordered)*0.95)-1]
    mean = sum(ordered)/len(ordered)
    variance = sum((v-mean)**2 for v in ordered)/len(ordered)
    median = ordered[len(ordered)//2]
    ink = sum(1 for v in ordered if abs(v-median) > 0.18)/len(ordered)
    return {
        'pixels': len(ordered), 'mean': round(mean, 4), 'stdev': round(variance**.5, 4),
        'p5': round(p5, 4), 'p95': round(p95, 4), 'spread': round(p95-p5, 4),
        'edgeRatio': round(edges/max(pairs, 1), 4), 'inkRatio': round(ink, 4),
    }


def header_state(web):
    return evaluate(web, """
      const header=document.querySelector('.site-header');
      const before=getComputedStyle(header,'::before');
      const row=header.querySelector('.header-row');
      const ui=[...header.querySelectorAll('.header-brand,.desktop-navigation,.header-settings,.mobile-navigation,.header-cta,.header-subtitle')]
        .filter(el=>{const s=getComputedStyle(el);return s.display!=='none'&&s.visibility!=='hidden'&&el.getClientRects().length>0});
      const visible=el=>{if(!el)return false;const s=getComputedStyle(el);return s.display!=='none'&&s.visibility!=='hidden'&&s.opacity!=='0'&&el.getClientRects().length>0};
      const controls={
        brand:visible(header.querySelector('.header-brand')),
        desktopNav:visible(header.querySelector('.desktop-navigation .primary-navigation')),
        mobileTrigger:visible(header.querySelector('.mobile-navigation > button')),
        language:visible(header.querySelector('.header-settings .language-switch')),
        theme:visible(header.querySelector('.header-settings .theme-control')),
        cta:visible(header.querySelector('.header-settings .header-cta')),
      };
      const rect=el=>{if(!el)return null;const r=el.getBoundingClientRect();return {x:+r.x.toFixed(1),y:+r.y.toFixed(1),w:+r.width.toFixed(1),h:+r.height.toFixed(1)}};
      const cs=getComputedStyle(header);
      const box=header.getBoundingClientRect();
      const main=document.querySelector('main');
      const hit=document.elementFromPoint(Math.min(8,innerWidth-1),8);
      return {position:cs.position,top:cs.top,insetBlockStart:cs.insetBlockStart,zIndex:cs.zIndex,
        background:cs.backgroundColor,borderColor:cs.borderBlockEndColor,boxShadow:cs.boxShadow,
        opacity:+cs.opacity,pointerEvents:cs.pointerEvents,
        height:+row.getBoundingClientRect().height.toFixed(1),
        beforeBackground:before.backgroundColor,beforeOpacity:+before.opacity,
        backdropFilter:before.backdropFilter||before.getPropertyValue('-webkit-backdrop-filter'),
        headerBackdrop:cs.backdropFilter,supportsBackdrop:CSS.supports('backdrop-filter','blur(1px)')||CSS.supports('-webkit-backdrop-filter','blur(1px)'),
        scrollY:+scrollY.toFixed(1),scrollHeight:document.documentElement.scrollHeight,
        maxScroll:+(document.documentElement.scrollHeight-innerHeight).toFixed(1),
        theme:document.documentElement.dataset.theme,dialogOpen:!!document.querySelector('.mobile-dialog[open]'),
        scrolled:header.hasAttribute('data-scrolled'),focusWithin:header.matches(':focus-within'),
        reducedMotion:matchMedia('(prefers-reduced-motion: reduce)').matches,
        rect:{top:+box.top.toFixed(1),bottom:+box.bottom.toFixed(1),height:+box.height.toFixed(1)},
        headerHit:!!(hit&&hit.closest('.site-header')),controls,
        contentTop:main?+(main.getBoundingClientRect().top+scrollY).toFixed(1):null,
        brand:rect(header.querySelector('.header-brand')),nav:rect(header.querySelector('.primary-navigation')),
        settings:rect(header.querySelector('.header-settings')),
        ui:ui.map(rect),width:innerWidth,docWidth:document.documentElement.scrollWidth};
    """)


def capture(web, name, route, locale, theme, viewport, mode, extra=None):
    settle_header(web)
    header = header_state(web)
    path = SHOTS/(name+'.png')
    snapshot = SnapshotAPI().snapshot(web, path, pump)
    check([snapshot['width'], snapshot['height']] == [header['width'], evaluate(web, 'return innerHeight;')], name+': complete viewport snapshot')
    check(path.read_bytes()[:8] == b'\x89PNG\r\n\x1a\n', name+': valid PNG header')
    check(header['docWidth'] <= header['width']+1, name+': no horizontal overflow '+json.dumps(header))
    check(header['position'] == 'fixed', name+': header uses the approved fixed positioning')
    check(header['opacity'] >= .99, name+': header is always visible')
    check(header['pointerEvents'] == 'auto', name+': header accepts pointer input')
    check(abs(header['rect']['top']) <= .5, name+': header sits at the viewport edge '+json.dumps(header['rect']))
    check(header['headerHit'], name+': header receives pointer hits at the viewport edge')
    check(header['controls']['brand'], name+': brand is visible')
    if header['width'] >= 1024:
        check(header['controls']['desktopNav'], name+': desktop navigation is visible')
        check(header['controls']['language'], name+': language switch is visible')
        check(header['controls']['theme'], name+': theme control is visible')
    else:
        check(header['controls']['mobileTrigger'], name+': mobile menu trigger is visible')
        check(not header['controls']['desktopNav'], name+': desktop navigation is hidden on mobile')
    if header['contentTop'] is not None:
        check(abs(header['contentTop']) <= 1, name+': fixed header reserves no document-flow space')
    if header['scrolled']:
        check(header['borderColor'] != 'rgba(0, 0, 0, 0)', name+': scrolled header paints its border')
        check(header['boxShadow'] != 'none', name+': scrolled header paints its shadow')
        if header['supportsBackdrop']:
            check(header['beforeOpacity'] >= .99, name+': scrolled glass layer is visible')
            check('blur(' in (header['backdropFilter'] or '') and 'saturate(' in (header['backdropFilter'] or ''),
                  name+': scrolled glass keeps blur and saturation')
            alpha = alpha_of(header['beforeBackground'])
            check(alpha is not None and .85 <= alpha <= .90,
                  name+': scrolled glass opacity is 85-90% ('+str(header['beforeBackground'])+')')
        else:
            check(header['background'] != 'rgba(0, 0, 0, 0)', name+': scrolled fallback panel is readable')
    else:
        check(header['background'] == 'rgba(0, 0, 0, 0)', name+': top header has no panel fill')
        check(header['borderColor'] == 'rgba(0, 0, 0, 0)', name+': top header has no border')
        check(header['boxShadow'] == 'none', name+': top header has no shadow')
        if header['supportsBackdrop']:
            check(header['beforeOpacity'] <= .01, name+': top glass layer is invisible')
    if header['width'] >= 1024 and header['brand'] and header['settings'] and header['nav']:
        follows_inline_axis = (header['brand']['x'] < header['settings']['x'] if locale == 'en'
                               else header['brand']['x'] > header['settings']['x'])
        check(follows_inline_axis, name+': navigation follows the document inline axis')
        nav_center = header['nav']['x'] + header['nav']['w']/2
        check(abs(nav_center-header['width']/2) <= 2, name+': desktop navigation stays centred '+str(nav_center))
    metrics = None
    if route != '/contact-drawer' and header['scrolled']:
        metrics = band_metrics(path, header['height'], [(b['x'], b['y'], b['w'], b['h']) for b in header['ui']])
    record = {
        'file': str(path.relative_to(OUT)), 'phase': args.phase, 'route': route, 'locale': locale,
        'theme': theme, 'viewport': list(viewport), 'scroll': mode, 'scrollY': header['scrollY'],
        'url': page_url(origin, locale, route),
        'engine': engine, 'testedSourceRevision': tested_revision, 'worktreeDirty': worktree_dirty,
        'deviceScaleFactor': 1,
        'header': {k: header[k] for k in ('position', 'top', 'zIndex', 'background', 'borderColor', 'boxShadow', 'opacity',
                                          'pointerEvents', 'height', 'beforeBackground', 'beforeOpacity', 'backdropFilter',
                                          'headerBackdrop', 'supportsBackdrop', 'scrolled', 'focusWithin', 'controls',
                                          'rect', 'headerHit', 'contentTop', 'reducedMotion')},
        'band': metrics, 'snapshot': snapshot,
    }
    if extra is not None:
        record['page'] = extra
    captures.append(record)
    if metrics:
        metric_rows.append({'file': record['file'], 'phase': args.phase, 'route': route, 'locale': locale,
                            'theme': theme, 'viewport': list(viewport), **metrics})
    print('CAPTURE', record['file'], {'viewport': list(viewport), 'scrollY': header['scrollY'],
          'header': {k: header[k] for k in ('scrolled', 'opacity', 'pointerEvents')},
          'band': metrics and {k: metrics[k] for k in ('spread', 'edgeRatio', 'inkRatio')}})
    return record


def page_metrics(web, kind):
    if kind == 'work':
        return evaluate(web, """
          const box=el=>{if(!el)return null;const r=el.getBoundingClientRect();return {top:+r.top.toFixed(1),bottom:+r.bottom.toFixed(1),docTop:+(r.top+scrollY).toFixed(1)}};
          const concept=document.querySelector('#concept');
          const cards=[...document.querySelectorAll('[data-work-kind]')];
          return {viewportH:innerHeight,
            sections:[...document.querySelectorAll('main > section[id]')].map(s=>({id:s.id,...box(s)})),
            concept:box(concept),
            groupHeadings:['internal-title','client-title'].map(id=>{const el=document.getElementById(id);return el?el.textContent.trim():null;}),
            cards:cards.map(box), cardsInFirstView:cards.filter(c=>c.getBoundingClientRect().top<innerHeight).length,
            jumpLinks:[...document.querySelectorAll('.work-jump-links a')].map(a=>a.textContent.trim())};
        """)
    if kind == 'about':
        return evaluate(web, """
          const rect=el=>{const r=el.getBoundingClientRect();return {top:+r.top.toFixed(1),h:+r.height.toFixed(1)}};
          const intro=document.querySelector('.about-intro');
          const team=document.querySelector('#about-team');
          return {viewportH:innerHeight, intro:rect(intro), team:rect(team),
            introText:intro.innerText.trim(),
            teamHeading:team.querySelector('.home-heading').innerText.trim(),
            notes:[...team.querySelectorAll('.about-note')].map(n=>n.innerText.trim())};
        """)
    return None


def open_page(locale, theme, width, height, route, focus=True):
    manager = WebKit2.UserContentManager()
    manager.add_script(WebKit2.UserScript.new(
        'localStorage.setItem("echo_theme",'+json.dumps(theme)+');',
        WebKit2.UserContentInjectedFrames.TOP_FRAME, WebKit2.UserScriptInjectionTime.START, None, None))
    context = WebKit2.WebContext.new_ephemeral()
    web = WebKit2.WebView(web_context=context, user_content_manager=manager)
    window = Gtk.Window()
    window.set_default_size(width, height)
    window.add(web)
    window.show_all()
    window.move(0, 0)
    if focus:
        window.get_window().focus(Gdk.CURRENT_TIME)
        web.grab_focus()
    web.load_uri(origin+'/'+locale+route)
    wait_ready(web)
    check(evaluate(web, 'return document.documentElement.dataset.theme === '+json.dumps(theme)+';'),
          f'/{locale}{route} {theme}: requested theme applied')
    check(evaluate(web, 'return document.documentElement.lang === '+json.dumps(locale)+';'),
          f'/{locale}{route}: requested locale applied')
    return window, web


HEADER_CASES = [
    ('fa', '/contact', (375, 812), 'light', 'under:#contact-inquiry', 'fa-contact-375-light'),
    ('en', '/contact', (375, 812), 'light', 'under:.inquiry-form', 'en-contact-375-light'),
    ('ar', '/contact', (375, 812), 'light', 'under:.contact-guidance', 'ar-contact-375-light'),
    ('fa', '/contact', (375, 812), 'dark', 'under:.contact-guidance', 'fa-contact-375-dark'),
    ('en', '/contact', (375, 812), 'dark', 'under:.inquiry-form', 'en-contact-375-dark'),
    ('fa', '/contact', (320, 720), 'light', 'under:.inquiry-form', 'fa-contact-320-light'),
    ('fa', '/contact', (768, 900), 'light', 'under:.inquiry-form', 'fa-contact-768-light'),
    ('fa', '/contact', (1024, 900), 'light', 'under:.inquiry-form', 'fa-contact-1024-light'),
    ('fa', '', (375, 812), 'light', 'under:#process', 'fa-home-375-light'),
    ('ar', '', (375, 812), 'dark', 'under:#why-us', 'ar-home-375-dark'),
    ('en', '/contact', (375, 812), 'dark', 'error', 'en-contact-375-dark-error'),
]

WORK_CASES = [
    ('fa', '/work', DESKTOP, 'light', 'fa-work-1440-light'),
    ('en', '/work', DESKTOP, 'light', 'en-work-1440-light'),
    ('ar', '/work', DESKTOP, 'light', 'ar-work-1440-light'),
    ('en', '/work', DESKTOP, 'dark', 'en-work-1440-dark'),
    ('fa', '/work', MOBILE, 'light', 'fa-work-375-light'),
    ('en', '/work', MOBILE, 'light', 'en-work-375-light'),
    ('ar', '/work', MOBILE, 'light', 'ar-work-375-light'),
]

ABOUT_CASES = [
    ('fa', '/about', DESKTOP, 'light', 'fa-about-1440-light'),
    ('en', '/about', DESKTOP, 'light', 'en-about-1440-light'),
    ('ar', '/about', DESKTOP, 'light', 'ar-about-1440-light'),
    ('fa', '/about', MOBILE, 'light', 'fa-about-375-light'),
    ('en', '/about', MOBILE, 'light', 'en-about-375-light'),
    ('ar', '/about', MOBILE, 'light', 'ar-about-375-light'),
]


def submit_and_wait_error(web):
    evaluate(web, "document.querySelector('.inquiry-form button[type=submit]').click();return true;")
    deadline = time.monotonic()+10
    while time.monotonic() < deadline:
        if evaluate(web, "return !!document.querySelector('.inquiry-errors,[role=alert]');"):
            return
        pump(.1)
    raise RuntimeError('No localized validation/failure surface appeared')


def set_viewport(window, web, width, height):
    window.resize(width, height)
    pump(.2)
    deadline = time.monotonic()+5
    while time.monotonic() < deadline:
        if abs(evaluate(web, 'return innerWidth;')-width) <= 1 and abs(evaluate(web, 'return innerHeight;')-height) <= 1:
            return
        pump(.05)
    raise RuntimeError('Viewport did not apply')


def reduced_motion_state(locale, route, theme, width, height):
    """Load the page with GTK animations disabled and read its motion state.

    WebKitGTK maps `gtk-enable-animations=false` to `prefers-reduced-motion:
    reduce` when the document loads, so a fresh view is used instead of toggling
    the already-loaded page. The previous GTK value is always restored.
    """
    settings = Gtk.Settings.get_default()
    previous = settings.get_property('gtk-enable-animations')
    window = web = None
    try:
        settings.set_property('gtk-enable-animations', False)
        # Never focus this throwaway window: the page under test must keep the
        # X keyboard focus for the later drawer and focus checks.
        window, web = open_page(locale, theme, width, height, route, focus=False)
        return evaluate(web, """
          const header=document.querySelector('.site-header');
          return {reduced:matchMedia('(prefers-reduced-motion: reduce)').matches,
            header:getComputedStyle(header).transitionDuration,
            before:getComputedStyle(header,'::before').transitionDuration};
        """)
    finally:
        if window is not None:
            window.destroy()
            pump()
        settings.set_property('gtk-enable-animations', previous)


def verify_header_contract(web, label, locale, route, theme, width, height):
    """Exercise the visible transparent-to-glass fixed header in a real browser.

    The header is always visible: boxless at the top and 85-90% Liquid Glass
    after the 24 px entry threshold (16 px exit). Every state is reached by
    scrolling and waiting for the controller's attribute, then the CSS
    transitions are finished programmatically so computed values are final.
    The reduced-motion contract is checked in a fresh view because WebKitGTK
    applies the media feature at load.
    """
    def boxless(state, suffix):
        check(state['opacity'] >= .99, label+': '+suffix+' header stays visible')
        check(state['pointerEvents'] == 'auto', label+': '+suffix+' header stays interactive')
        check(abs(state['rect']['top']) <= .5, label+': '+suffix+' header stays at the viewport edge '+json.dumps(state['rect']))
        check(state['background'] == 'rgba(0, 0, 0, 0)', label+': '+suffix+' header has no panel fill')
        check(state['borderColor'] == 'rgba(0, 0, 0, 0)', label+': '+suffix+' header has no border')
        check(state['boxShadow'] == 'none', label+': '+suffix+' header has no shadow')
        if state['supportsBackdrop']:
            check(state['beforeOpacity'] <= .01, label+': '+suffix+' glass layer is invisible')
        check(state['headerHit'], label+': '+suffix+' header receives pointer hits')

    def glass(state, suffix):
        check(state['opacity'] >= .99, label+': '+suffix+' header stays visible')
        check(state['pointerEvents'] == 'auto', label+': '+suffix+' header stays interactive')
        check(abs(state['rect']['top']) <= .5, label+': '+suffix+' header stays at the viewport edge '+json.dumps(state['rect']))
        check(state['borderColor'] != 'rgba(0, 0, 0, 0)', label+': '+suffix+' header paints its border')
        check(state['boxShadow'] != 'none', label+': '+suffix+' header paints its shadow')
        if state['supportsBackdrop']:
            check(state['beforeOpacity'] >= .99, label+': '+suffix+' glass layer is visible')
            check('blur(' in (state['backdropFilter'] or '') and 'saturate(' in (state['backdropFilter'] or ''),
                  label+': '+suffix+' glass has blur and saturation')
            alpha = alpha_of(state['beforeBackground'])
            check(alpha is not None and .85 <= alpha <= .90,
                  label+': '+suffix+' glass opacity is 85-90% ('+str(state['beforeBackground'])+')')
        else:
            check(state['background'] != 'rgba(0, 0, 0, 0)', label+': '+suffix+' fallback panel is readable')
        check(state['headerHit'], label+': '+suffix+' header receives pointer hits')

    scroll_to(web, 0)
    state = header_state(web)
    check(state['maxScroll'] >= 48, label+': page can scroll past both header thresholds')
    check(state['position'] == 'fixed', label+': header uses fixed positioning')
    check(state['contentTop'] is not None and abs(state['contentTop']) <= 1,
          label+': fixed header reserves no document-flow space '+json.dumps(state['rect']))
    check(not state['scrolled'], label+': header starts in the transparent top state')
    boxless(state, 'top')
    content_top = state['contentTop']
    document_height = state['scrollHeight']

    # Entry threshold: still boxless at 23 px, glass at 24 px.
    scroll_to(web, 23)
    state = header_state(web)
    check(not state['scrolled'], label+': header stays in the top state below 24px')
    boxless(state, 'below 24px')

    scroll_to(web, 24)
    state = header_state(web)
    check(state['scrolled'], label+': header enters the glass state at the 24px threshold')
    glass(state, 'at 24px')
    check(abs(state['contentTop']-content_top) <= 1, label+': entering glass does not shift content')
    check(abs(state['scrollHeight']-document_height) <= 1, label+': entering glass does not change document height')

    # Hysteresis: 20 px keeps the glass state, 16 px exits; from boxless a new
    # entry still needs 24 px.
    scroll_to(web, 20)
    state = header_state(web)
    check(state['scrolled'], label+': glass persists inside the 16-24px hysteresis band')
    glass(state, 'hysteresis 20px')

    scroll_to(web, 16)
    state = header_state(web)
    check(not state['scrolled'], label+': header returns to boxless at the 16px exit threshold')
    boxless(state, 'exit 16px')

    scroll_to(web, 20)
    state = header_state(web)
    check(not state['scrolled'], label+': boxless header stays boxless at 20px because entry needs 24px')
    boxless(state, 're-entry 20px')

    scroll_to(web, 0)
    state = header_state(web)
    check(not state['scrolled'], label+': returning to the top restores the boxless state')
    boxless(state, 'returned top')

    # Keyboard focus at the top keeps the always-visible header transparent and
    # interactive; no focus-reveal state is needed anymore.
    evaluate(web, "const brand=document.querySelector('.header-brand');if(!brand)return false;brand.focus();return document.activeElement===brand;")
    wait_until(web, "return document.querySelector('.site-header').matches(':focus-within');", label+': focus within header')
    settle_header(web)
    state = header_state(web)
    check(state['focusWithin'], label+': keyboard focus is inside the header')
    boxless(state, 'focused top')
    evaluate(web, "const brand=document.querySelector('.header-brand');if(brand)brand.blur();return true;")
    settle_header(web)

    # Reduced motion removes the transition animation.
    motion = reduced_motion_state(locale, route, theme, width, height)
    check(motion['reduced'], label+': reduced-motion media query is active')
    check(motion['header'] in ('0s', '0.0s') and motion['before'] in ('0s', '0.0s'),
          label+': reduced motion disables header transitions '+json.dumps(motion))


contract_verified = [False]


def ensure_header_contract(web, locale, route, theme, viewport):
    if contract_verified[0]:
        return
    verify_header_contract(web, f'/{locale}{route}', locale, route, theme, *viewport)
    contract_verified[0] = True
    scroll_mode(web, 'top')


with socket.socket() as reserved:
    reserved.bind(('127.0.0.1', 0))
    port = reserved.getsockname()[1]
origin = f'http://127.0.0.1:{port}'

with tempfile.TemporaryFile(mode='w+') as log:
    server = subprocess.Popen(
        ['node', 'node_modules/next/dist/bin/next', 'start', '--hostname', '127.0.0.1', '--port', str(port)],
        cwd=ROOT, env={**os.environ, 'NEXT_TELEMETRY_DISABLED': '1', 'INQUIRIES_ENABLED': 'false'},
        stdout=log, stderr=subprocess.STDOUT, start_new_session=True)
    try:
        for _ in range(120):
            if server.poll() is not None:
                raise RuntimeError('Next exited during startup')
            try:
                with urllib.request.urlopen(origin+'/en', timeout=1):
                    break
            except OSError:
                time.sleep(.1)
        else:
            raise RuntimeError('Next startup timeout')

        engine = 'WebKitGTK '+'.'.join(str(v) for v in (WebKit2.get_major_version(), WebKit2.get_minor_version(), WebKit2.get_micro_version()))+' / Cairo snapshot'

        # Fix A: mobile/tablet/desktop fixed glass-header legibility.
        for locale, route, viewport, theme, mode, name in (HEADER_CASES if 'header' in groups else []):
            window, web = open_page(locale, theme, *viewport, route)
            ensure_header_contract(web, locale, route, theme, viewport)
            if mode == 'error':
                submit_and_wait_error(web)
            elif mode == 'top':
                pass
            scroll_mode(web, mode)
            capture(web, name, route, locale, theme, viewport, mode)
            if name == 'fa-contact-375-light':
                # Mobile drawer must stay opaque and unmoved by the header fix.
                evaluate(web, "document.querySelector('.mobile-navigation > button').focus();return true;")
                subprocess.run(['xdotool', 'key', 'Return'], check=True, timeout=5)
                pump(.4)
                opened = evaluate(web, """const d=document.querySelector('.mobile-dialog');
                  return {open:d.open,background:getComputedStyle(d).backgroundColor,
                    focus:document.activeElement===d.querySelector('.mobile-dialog-heading button')};""")
                check(opened['open'] and opened['focus'], 'mobile drawer still opens and focuses Close')
                check('rgba(0, 0, 0, 0)' not in opened['background'], 'mobile drawer background stays opaque')
                dialog_capture = SHOTS/(name+'-drawer.png')
                SnapshotAPI().snapshot(web, dialog_capture, pump)
                captures.append({'file': str(dialog_capture.relative_to(OUT)), 'phase': args.phase,
                                 'route': '/contact-drawer', 'locale': locale, 'theme': theme,
                                 'viewport': list(viewport), 'scroll': 'drawer', 'scrollY': 0,
                                 'url': page_url(origin, locale, '/contact'), 'engine': engine,
                                 'testedSourceRevision': tested_revision, 'worktreeDirty': worktree_dirty,
                                 'deviceScaleFactor': 1, 'dialog': opened})
                print('CAPTURE', captures[-1]['file'])
                subprocess.run(['xdotool', 'key', 'Escape'], check=True, timeout=5)
                pump(.3)
            window.destroy()
            pump()

        # Fix B: Work hierarchy and discoverability of the available studies.
        work_metrics = {}
        for locale, route, viewport, theme, name in (WORK_CASES if 'work' in groups else []):
            window, web = open_page(locale, theme, *viewport, route)
            ensure_header_contract(web, locale, route, theme, viewport)
            scroll_mode(web, 'top')
            metrics = page_metrics(web, 'work')
            work_metrics[name] = metrics
            capture(web, name, route, locale, theme, viewport, 'top', extra=metrics)
            if viewport == DESKTOP and locale == 'en':
                # Same viewport/scroll comparison also for a dark theme.
                pass
            window.destroy()
            pump()

        # Fix C: About introduction copy and first-screen composition.
        about_text = {}
        for locale, route, viewport, theme, name in (ABOUT_CASES if 'about' in groups else []):
            window, web = open_page(locale, theme, *viewport, route)
            ensure_header_contract(web, locale, route, theme, viewport)
            scroll_mode(web, 'top')
            metrics = page_metrics(web, 'about')
            about_text[name] = metrics
            capture(web, name, route, locale, theme, viewport, 'top', extra=metrics)
            if viewport == DESKTOP:
                found = [phrase for phrase in ABOUT_BANNED if phrase.casefold() in (metrics['introText']+' '+metrics['teamHeading']+' '+' '.join(metrics['notes'])).casefold()]
                if args.phase == 'after':
                    check(not found, f'/{locale}/about no defensive verification phrasing in introduction: {found}')
                else:
                    metric_rows.append({'file': name, 'phase': args.phase, 'kind': 'about-banned', 'locale': locale, 'found': found})
            window.destroy()
            pump()

        # Phase-specific acceptance assertions (before records the defect).
        if args.phase == 'after':
            for name, metrics in work_metrics.items():
                check(metrics['concept'] is None, name+': removed concept section is absent')
                check([section['id'] for section in metrics['sections']] == ['internal', 'client'],
                      name+': approved internal/client work groups remain '+json.dumps(metrics))
                check(all(metrics['groupHeadings']), name+': both work group headings are present '+json.dumps(metrics))
                check(len(metrics['jumpLinks']) == 2, name+': both work jump links are present '+json.dumps(metrics))
                if name.endswith('1440-light') or name.endswith('1440-dark'):
                    check(metrics['sections'][0]['top'] < metrics['viewportH'],
                          name+': internal work group starts in the initial 1440x900 viewport '+json.dumps(metrics))
                    if metrics['cards']:
                        check(metrics['cardsInFirstView'] >= 1,
                              name+': published work card is visible in the initial 1440x900 viewport '+json.dumps(metrics))

        (OUT/'manifest.json').write_text(json.dumps({
            'task': TASK, 'phase': args.phase, 'engine': engine,
            'testedSourceRevision': tested_revision, 'worktreeDirty': worktree_dirty,
            'documentationRevision': None,
            'documentationRevisionNote': 'assigned when this evidence is committed; it is not the tested source revision',
            'origin': origin, 'capturedAt': time.strftime('%Y-%m-%dT%H:%M:%S%z'),
            'caseGroups': groups,
            'viewportPresets': {'desktop': DESKTOP, 'mobile': MOBILE},
            'screenshots': [c for c in captures],
        }, ensure_ascii=False, indent=2)+'\n')
        (OUT/'metrics.json').write_text(json.dumps({
            'task': TASK, 'phase': args.phase, 'engine': engine,
            'testedSourceRevision': tested_revision, 'worktreeDirty': worktree_dirty,
            'headerBands': metric_rows, 'work': work_metrics, 'about': about_text,
        }, ensure_ascii=False, indent=2)+'\n')
        (OUT/'audit.json').write_text(json.dumps({
            'phase': args.phase, 'engine': engine,
            'testedSourceRevision': tested_revision, 'worktreeDirty': worktree_dirty,
            'caseGroups': groups,
            'checks': len(checks), 'labels': checks,
        }, ensure_ascii=False, indent=2)+'\n')
        print(f'PASS {len(checks)} visual checks, {len(captures)} screenshots; {OUT}')
    finally:
        if server.poll() is None:
            os.killpg(server.pid, signal.SIGTERM)
            server.wait(timeout=10)
        log.seek(0)
        (OUT/'server.log').write_text(log.read())
