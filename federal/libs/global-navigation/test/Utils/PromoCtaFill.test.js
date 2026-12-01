import { expect } from '@esm-bundle/chai';
import { TRANSPARENT_FILL_SUFFIX, getPromoCtaFillAttrs } from '../../src/Utils/Utils';

describe('getPromoCtaFillAttrs', () => {
  it('strips the #_button-transparent suffix and flags the link', () => {
    const { href, transparent } = getPromoCtaFillAttrs(`https://www.adobe.com/products${TRANSPARENT_FILL_SUFFIX}`);
    expect(href).to.equal('https://www.adobe.com/products');
    expect(transparent).to.be.true;
  });

  it('leaves ordinary hrefs untouched (white default)', () => {
    const { href, transparent } = getPromoCtaFillAttrs('https://www.adobe.com/products');
    expect(href).to.equal('https://www.adobe.com/products');
    expect(transparent).to.be.false;
  });

  it('composes with other authored suffixes regardless of order', () => {
    const { href, transparent } = getPromoCtaFillAttrs(`https://www.adobe.com/products#_blank${TRANSPARENT_FILL_SUFFIX}`);
    expect(href).to.equal('https://www.adobe.com/products#_blank');
    expect(transparent).to.be.true;
  });
});
