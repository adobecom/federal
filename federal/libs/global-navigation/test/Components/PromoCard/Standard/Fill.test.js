import { expect } from '@esm-bundle/chai';
import { parsePromoCard } from '../../../../src/Components/PromoCard/Standard/Parse';
import { promoCard } from '../../../../src/Components/PromoCard/Standard/Render';

const build = (contentHtml) => {
  const container = document.createElement('div');
  container.innerHTML = `
    <div class="promo-card">
      <div><picture><img src="/bg.png" alt="decorative"></picture></div>
      <div>
        <p><picture><img src="/icon.svg" alt="icon"></picture></p>
        <p><strong>Creative Cloud</strong></p>
        ${contentHtml}
      </div>
    </div>
  `;
  return container.querySelector('.promo-card');
};

const path = (anchor) => new URL(anchor.href).pathname + new URL(anchor.href).hash;

const render = (el) => {
  const [{ card }] = parsePromoCard(el);
  const mountpoint = document.createElement('div');
  mountpoint.innerHTML = promoCard({ type: 'PromoCard', card });
  return { card, mountpoint };
};

describe('PromoCard (Standard) — CTA fill', () => {
  it('renders the white (default) fill without the transparent modifier', () => {
    const { card, mountpoint } = render(build(
      '<p><em><a href="/buy">Buy now</a></em></p>',
    ));
    expect(card.ctaTransparent).to.be.false;
    const wrapper = mountpoint.querySelector('.promo-card__cta');
    expect(wrapper.classList.contains('promo-card__cta--transparent')).to.be.false;
    expect(path(wrapper.querySelector('a.feds-secondary-cta'))).to.equal('/buy');
  });

  it('strips #_button-transparent from the href and adds the transparent modifier', () => {
    const { card, mountpoint } = render(build(
      '<p><em><a href="/buy#_button-transparent">Buy now</a></em></p>',
    ));
    expect(card.ctaTransparent).to.be.true;
    expect(card.cta.href).to.equal('/buy');
    const wrapper = mountpoint.querySelector('.promo-card__cta');
    expect(wrapper.classList.contains('promo-card__cta--transparent')).to.be.true;
    expect(path(wrapper.querySelector('a'))).to.equal('/buy');
  });

  it('composes #_button-transparent with #_blank and #_hide-when-registered', () => {
    const { mountpoint } = render(build(
      '<p><em><a href="/register#_button-transparent#_hide-when-registered#_blank">Register</a></em></p>',
    ));
    const wrapper = mountpoint.querySelector('.promo-card__cta');
    const anchor = wrapper.querySelector('a');
    expect(wrapper.classList.contains('promo-card__cta--transparent')).to.be.true;
    expect(path(anchor)).to.equal('/register');
    expect(anchor.getAttribute('target')).to.equal('_blank');
    expect(anchor.hasAttribute('data-feds-hide-when-registered')).to.be.true;
  });
});
