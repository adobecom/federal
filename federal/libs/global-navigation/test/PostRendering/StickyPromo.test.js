import { expect } from '@esm-bundle/chai';
import { setViewport } from '@web/test-runner-commands';
import { getStickyPromoHeight, hasStickyPromo } from '../../src/PostRendering/StickyPromo';

describe('StickyPromo', () => {
  let wrapper;

  const addPromo = (variant, wrapperStyle = 'height: 72px') => {
    wrapper = document.createElement('div');
    wrapper.className = 'feds-promo-aside-wrapper';
    wrapper.setAttribute('style', wrapperStyle);
    wrapper.innerHTML = `<div class="feds-promo-bar feds-promo-bar--${variant}"></div>`;
    document.body.append(wrapper);
  };

  beforeEach(() => setViewport({ width: 1280, height: 800 }));
  afterEach(() => wrapper?.remove());

  it('reports no sticky promo when no promo is authored', () => {
    expect(hasStickyPromo()).to.be.false;
    expect(getStickyPromoHeight()).to.equal(0);
  });

  it('does not treat maximized promos as sticky', () => {
    addPromo('maximized');
    expect(hasStickyPromo()).to.be.false;
    expect(getStickyPromoHeight()).to.equal(0);
  });

  it('reports the live height of a revealed minimized promo on desktop', () => {
    addPromo('minimized');
    expect(hasStickyPromo()).to.be.true;
    expect(getStickyPromoHeight()).to.equal(72);
  });

  it('reports 0 height before the minimized promo is revealed', () => {
    addPromo('minimized', 'display: none');
    expect(hasStickyPromo()).to.be.true;
    expect(getStickyPromoHeight()).to.equal(0);
  });

  it('does not pin the minimized promo below the desktop breakpoint', async () => {
    await setViewport({ width: 390, height: 800 });
    addPromo('minimized', 'height: 196px');
    expect(hasStickyPromo()).to.be.false;
    expect(getStickyPromoHeight()).to.equal(0);
  });
});
