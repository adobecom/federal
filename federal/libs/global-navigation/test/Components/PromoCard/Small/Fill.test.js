import { expect } from '@esm-bundle/chai';
import { parsePromoCardSmall } from '../../../../src/Components/PromoCard/Small/Parse';
import { promoCardSmall } from '../../../../src/Components/PromoCard/Small/Render';

const MAS = (field) =>
  `https://mas.adobe.com/studio.html#content-type=merch-card&path=acom-cc&field=${field}`;

const build = (contentHtml) => {
  const container = document.createElement('div');
  container.innerHTML = `
    <div class="promo-card-small">
      <div><picture><img src="/bg.png" alt="decorative"></picture></div>
      <div>${contentHtml}</div>
    </div>
  `;
  return container.querySelector('.promo-card-small');
};

const path = (anchor) => new URL(anchor.href).pathname + new URL(anchor.href).hash;

const render = (el) => {
  const [{ card }] = parsePromoCardSmall(el);
  const mountpoint = document.createElement('div');
  mountpoint.innerHTML = promoCardSmall({ type: 'PromoCardSmall', card });
  return { card, mountpoint };
};

describe('PromoCardSmall — CTA fill', () => {
  it('renders the white (default) fill without the transparent modifier', () => {
    const { card, mountpoint } = render(build(
      '<p>Creative Cloud</p><p>Get all apps</p><p><em><a href="/buy">Buy now</a></em></p>',
    ));
    expect(card.ctaTransparent).to.be.false;
    const wrapper = mountpoint.querySelector('.promo-card-small__cta');
    expect(wrapper.classList.contains('promo-card-small__cta--transparent')).to.be.false;
    expect(path(wrapper.querySelector('a.feds-secondary-cta'))).to.equal('/buy');
  });

  it('strips #_button-transparent from the href and adds the transparent modifier', () => {
    const { card, mountpoint } = render(build(
      '<p>Creative Cloud</p><p><em><a href="/buy#_button-transparent">Buy now</a></em></p>',
    ));
    expect(card.ctaTransparent).to.be.true;
    expect(card.cta.href).to.equal('/buy');
    const wrapper = mountpoint.querySelector('.promo-card-small__cta');
    expect(wrapper.classList.contains('promo-card-small__cta--transparent')).to.be.true;
    expect(path(wrapper.querySelector('a'))).to.equal('/buy');
  });

  it('composes #_button-transparent with #_blank and #_hide-when-registered', () => {
    const { mountpoint } = render(build(
      '<p>Creative Cloud</p><p><em><a href="/register#_button-transparent#_hide-when-registered#_blank">Register</a></em></p>',
    ));
    const wrapper = mountpoint.querySelector('.promo-card-small__cta');
    const anchor = wrapper.querySelector('a');
    expect(wrapper.classList.contains('promo-card-small__cta--transparent')).to.be.true;
    expect(path(anchor)).to.equal('/register');
    expect(anchor.getAttribute('target')).to.equal('_blank');
    expect(anchor.hasAttribute('data-feds-hide-when-registered')).to.be.true;
  });

  it('defaults a M@S CTA to white', () => {
    const { card, mountpoint } = render(build(
      `<p>Creative Cloud</p><p><strong><a href="${MAS('ctas')}">Buy now</a></strong></p>`,
    ));
    expect(card.ctaTransparent).to.be.false;
    const wrapper = mountpoint.querySelector('.promo-card-small__cta--merch');
    expect(wrapper.classList.contains('promo-card-small__cta--transparent')).to.be.false;
  });

  it('strips #_button-transparent from a M@S CTA before Milo resolves it', () => {
    const el = build(
      `<p>Creative Cloud</p><p><strong><a href="${MAS('ctas')}#_button-transparent">Buy now</a></strong></p>`,
    );
    const { card, mountpoint } = render(el);
    expect(card.ctaTransparent).to.be.true;
    expect(card.ctaHtml).to.not.contain('#_button-transparent');
    expect(card.ctaHtml).to.contain('field=ctas');
    expect(el.querySelector('strong > a').getAttribute('href')).to.contain('#_button-transparent');
    const wrapper = mountpoint.querySelector('.promo-card-small__cta--merch');
    expect(wrapper.classList.contains('promo-card-small__cta--transparent')).to.be.true;
    expect(wrapper.querySelector('a').getAttribute('href')).to.equal(MAS('ctas'));
  });
});
