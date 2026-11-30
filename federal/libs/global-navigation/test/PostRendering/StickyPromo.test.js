import { expect } from '@esm-bundle/chai';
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

  it('reports the live height of a revealed minimized promo', () => {
    addPromo('minimized');
    expect(hasStickyPromo()).to.be.true;
    expect(getStickyPromoHeight()).to.equal(72);
  });

  it('reports 0 height before the minimized promo is revealed', () => {
    addPromo('minimized', 'display: none');
    expect(hasStickyPromo()).to.be.true;
    expect(getStickyPromoHeight()).to.equal(0);
  });
});
