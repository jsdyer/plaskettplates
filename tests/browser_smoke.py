"""Test the real built page at its public project subpath."""
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
import os
from pathlib import Path
import shutil
import tempfile
import threading
from playwright.sync_api import sync_playwright

ROOT = Path(__file__).resolve().parents[1]


class Handler(SimpleHTTPRequestHandler):
    def log_message(self, *args):
        pass


def exercise(browser, url, width, screenshots):
    page = browser.new_page(viewport={"width":width, "height":980})
    page.set_default_timeout(4500)
    errors = []
    page.on('pageerror', lambda e: errors.append(str(e)))
    page.goto(url)
    page.locator('#lab').wait_for(state='visible')

    def fit():
        assert page.evaluate("document.documentElement.scrollWidth<=innerWidth"), width

    fit()
    assert page.locator('#chart .dot').count() == 19
    assert page.locator('#rows tr').count() == 19
    assert page.inner_text('#velocity') == '+200.8'
    assert page.locator('#slider').bounding_box()['y'] < 760
    page.screenshot(path=screenshots/f'view-{width}.png')
    page.click('#next')
    assert page.input_value('#selected') == '7301'
    assert page.inner_text('#velocity') == '−182.6'
    page.click('[data-view=published]')
    assert page.inner_text('#paper') == '0.771'
    assert not page.is_visible('#slider')
    page.select_option('#line','h')
    assert page.inner_text('#velocity') == '−221.8'
    page.click('[data-view=time]')
    assert '18 Mar 1922' in page.inner_text('#result')
    fit()
    page.click('[data-demo=last]')
    assert page.inner_text('#trial') == '0.635'
    page.click('#hints button:last-child')
    assert page.inner_text('#trial') == '0.748'
    page.click('#more')
    assert page.input_value('#period') == '14.39725'
    page.fill('#period','0')
    assert page.is_visible('#period-error')
    page.fill('#period','14.4')
    assert page.inner_text('#trial') == '0.635'
    page.press('#slider','Home')
    assert page.input_value('#period') == '13.00000'
    page.press('#slider','End')
    assert page.input_value('#period') == '16.00000'
    page.click('[data-demo=gas]')
    assert page.inner_text('#velocity') == '+93.2'
    page.select_option('#line','he')
    assert page.inner_text('#velocity') == '+203.8'
    page.click('#row-link')
    assert page.locator('#plate-7213').is_visible()
    fit()
    page.click('#plate-7301 button')
    assert page.inner_text('#velocity') == '−182.6'
    page.click('[data-view=trial]')
    page.fill('#period','14.39625')
    page.click('#permalink')
    page.locator('#lab').wait_for(state='visible')
    assert page.input_value('#selected') == '7301'
    assert page.input_value('#period') == '14.39625'
    page.click('#reset')
    assert page.input_value('#selected') == '7282'
    page.click('#chart [data-id="7304"] .dot', force=True)
    assert page.input_value('#selected')=='7304'
    page.goto(url+'?view=published&plate=7301&line=he&period=14.40000')
    page.locator('#lab').wait_for(state='visible')
    assert page.inner_text('#velocity')=='−182.6'
    assert '0.771' in page.inner_text('#result')
    if width in (1280,390):
        page.screenshot(path=screenshots/f'published-{width}.png',full_page=True)
    fit()
    assert not errors, errors
    page.close()


def main():
    screenshots = ROOT / "browser-checks"
    screenshots.mkdir(exist_ok=True)
    with tempfile.TemporaryDirectory() as temporary:
        shutil.copytree(ROOT/'dist', Path(temporary)/'plaskettplates')
        server = ThreadingHTTPServer(('127.0.0.1',0), partial(Handler,directory=temporary))
        threading.Thread(target=server.serve_forever, daemon=True).start()
        try:
            with sync_playwright() as p:
                browser = p.chromium.launch(executable_path=os.getenv('CHROMIUM_PATH'))
                for w in [1280,390,320,768]:
                    exercise(browser, f'http://127.0.0.1:{server.server_port}/plaskettplates/', w, screenshots)
                    print('Passed browser checks at width',w,flush=True)
                browser.close()
        finally:
            server.shutdown()


if __name__ == '__main__':
    main()
