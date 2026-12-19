import { entryKey, restoreScroll, scrollActionFor } from './scroll.js';

const at = (pathname, key = 'a', search = '') => ({ pathname, key, search });

describe('scrollActionFor', () => {
  it('opens a page at the top after a link or a redirect', () => {
    expect(scrollActionFor('PUSH', at('/'), at('/invoices'))).toBe('top');
    expect(scrollActionFor('REPLACE', at('/invoices/1/edit'), at('/invoices/1'))).toBe('top');
  });

  it('restores on back, forward, and a reload or back/forward page load', () => {
    expect(scrollActionFor('POP', at('/invoices'), at('/'))).toBe('restore');
    expect(scrollActionFor('POP', null, at('/'), 'reload')).toBe('restore');
    expect(scrollActionFor('POP', null, at('/'), 'back_forward')).toBe('restore');
  });

  it('opens a freshly loaded page (typed URL, bookmark) at the top', () => {
    expect(scrollActionFor('POP', null, at('/invoices', 'default'), 'navigate')).toBe('top');
    expect(scrollActionFor('POP', null, at('/invoices', 'default'))).toBe('top');
  });

  it('keeps the position when only the query string is replaced', () => {
    const to = at('/invoices', 'b', '?status=draft');
    expect(scrollActionFor('REPLACE', at('/invoices'), to)).toBe('keep');
  });

  it('opens at the top when a link drops the filters of the same page', () => {
    const from = at('/invoices', 'b', '?status=draft');
    expect(scrollActionFor('PUSH', from, at('/invoices', 'c'))).toBe('top');
  });
});

describe('entryKey', () => {
  it('separates two visits to one page, and two pages with the same key', () => {
    expect(entryKey(at('/', 'a'))).not.toBe(entryKey(at('/', 'b')));
    expect(entryKey(at('/', 'default'))).not.toBe(entryKey(at('/settings', 'default')));
  });
});

describe('restoreScroll', () => {
  let page;
  let grow;

  beforeEach(() => {
    page = Object.assign(new EventTarget(), {
      scrollY: 0,
      maxScroll: 0,
      scrollTo: ({ top }) => {
        page.scrollY = Math.min(top, page.maxScroll);
      },
    });
    let observers = [];
    grow = (maxScroll) => {
      page.maxScroll = maxScroll;
      observers.forEach((notify) => notify());
    };
    vi.stubGlobal('window', page);
    vi.stubGlobal('document', { body: {} });
    vi.stubGlobal(
      'ResizeObserver',
      class {
        constructor(notify) {
          this.notify = notify;
        }
        observe() {
          observers.push(this.notify);
        }
        disconnect() {
          observers = observers.filter((notify) => notify !== this.notify);
        }
      },
    );
  });

  afterEach(() => vi.unstubAllGlobals());

  it('scrolls at once when the page is tall enough', () => {
    page.maxScroll = 900;
    const onSettled = vi.fn();
    restoreScroll(500, onSettled);
    expect(page.scrollY).toBe(500);
    expect(onSettled).toHaveBeenCalledOnce();
  });

  it('waits for the page to grow, then stops', () => {
    const onSettled = vi.fn();
    restoreScroll(500, onSettled);
    grow(200);
    expect(onSettled).not.toHaveBeenCalled();
    grow(900);
    expect(page.scrollY).toBe(500);
    expect(onSettled).toHaveBeenCalledOnce();

    page.scrollY = 40;
    grow(1200);
    expect(page.scrollY).toBe(40);
  });

  it.each(['wheel', 'touchstart', 'keydown'])('gives up when the user acts (%s)', (type) => {
    const onSettled = vi.fn();
    restoreScroll(500, onSettled);
    page.dispatchEvent(new Event(type));
    grow(900);
    expect(page.scrollY).toBe(0);
    expect(onSettled).toHaveBeenCalledOnce();
  });

  it('stops when the next navigation cancels it', () => {
    const cancel = restoreScroll(500, vi.fn());
    cancel();
    grow(900);
    expect(page.scrollY).toBe(0);
  });
});
