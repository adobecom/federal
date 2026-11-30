import { expect } from '@esm-bundle/chai';
import { setViewport } from '@web/test-runner-commands';

describe('Promo bar sticky styles', () => {
  let stylesheet;
  let baseStyles;
  let wrapper;
  let header;

  before(async () => {
    // Mirrors the header shell from styles.css that the promo rules build on.
    baseStyles = document.createElement('style');
    baseStyles.textContent = 'header.global-navigation { position: sticky; top: 0; z-index: 10; }';
    document.head.append(baseStyles);
    stylesheet = document.createElement('link');
    stylesheet.rel = 'stylesheet';
    stylesheet.href = new URL('../../../src/Components/PromoBar/promo-bar.css', import.meta.url).href;
    await new Promise((resolve, reject) => {
      stylesheet.onload = resolve;
      stylesheet.onerror = reject;
      document.head.append(stylesheet);
    });
    document.documentElement.style.setProperty('--feds-promo-bar-height', '72px');
  });

  after(() => {
    stylesheet.remove();
    baseStyles.remove();
    document.documentElement.style.removeProperty('--feds-promo-bar-height');
  });

  beforeEach(() => setViewport({ width: 1280, height: 800 }));

  afterEach(() => {
    wrapper?.remove();
    header?.remove();
  });

  const render = (variant, { scrolled }) => {
    wrapper = document.createElement('div');
    wrapper.className = 'feds-promo-aside-wrapper feds-promo-bar--reveal';
    wrapper.innerHTML = `<div class="feds-promo-bar feds-promo-bar--${variant}"></div>`;
    header = document.createElement('header');
    header.className = `global-navigation${scrolled ? ' feds-header-scrolled' : ''}`;
    document.body.append(wrapper, header);
  };

  it('keeps a minimized promo visible above content after scrolling', () => {
    render('minimized', { scrolled: true });
    const styles = getComputedStyle(wrapper);
    expect(styles.visibility).to.equal('visible');
    expect(styles.zIndex).to.equal('10');
    expect(getComputedStyle(wrapper, '::after').display).to.equal('none');
  });

  it('sticks the header directly below a minimized promo', () => {
    render('minimized', { scrolled: false });
    expect(getComputedStyle(header).top).to.equal('72px');
    expect(getComputedStyle(wrapper, '::after').display).to.not.equal('none');
  });

  it('keeps the promo band behind page content at the top of the page', () => {
    render('minimized', { scrolled: false });
    expect(getComputedStyle(wrapper).zIndex).to.equal('auto');
  });

  it('still hides maximized promos after scrolling', () => {
    render('maximized', { scrolled: true });
    expect(getComputedStyle(wrapper).visibility).to.equal('hidden');
    expect(getComputedStyle(header).top).to.equal('0px');
  });

  it('lets a minimized promo scroll away below the desktop breakpoint', async () => {
    await setViewport({ width: 390, height: 800 });
    render('minimized', { scrolled: true });
    const styles = getComputedStyle(wrapper);
    expect(styles.visibility).to.equal('hidden');
    expect(styles.zIndex).to.equal('auto');
    expect(getComputedStyle(header).top).to.equal('0px');
  });
});
