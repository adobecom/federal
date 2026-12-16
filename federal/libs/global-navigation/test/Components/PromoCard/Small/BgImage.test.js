import { expect } from '@esm-bundle/chai';
import { parsePromoCardSmall } from '../../../../src/Components/PromoCard/Small/Parse';
import { promoCardSmall } from '../../../../src/Components/PromoCard/Small/Render';

const build = (contentHtml, backgroundHtml) => {
  const container = document.createElement('div');
  container.innerHTML = `
    <div class="promo-card-small">
      <div>${backgroundHtml}</div>
      <div>${contentHtml}</div>
    </div>
  `;
  return container.querySelector('.promo-card-small');
};

const CONTENT = '<p>Creative Cloud</p><p>Get all apps</p><p><em><a href="/buy">Buy now</a></em></p>';

const picture = (src, alt) => `<picture><img src="${src}" alt="${alt}"></picture>`;

describe('parsePromoCardSmall — breakpoint background images', () => {
  it('keeps today\'s single-image behavior when there is no nested cell', () => {
    const el = build(CONTENT, picture('/bg.png', 'decorative'));
    const [{ card }, errors] = parsePromoCardSmall(el);

    expect(errors).to.have.lengthOf(0);
    expect(card.bgImageSrc).to.equal('/bg.png');
    expect(card.bgImageAlt).to.equal('decorative');
    expect(card.bgImageTablet).to.equal(null);
    expect(card.bgImageDesktop).to.equal(null);
  });

  it('treats a single nested cell the same as no nested cell', () => {
    const el = build(CONTENT, `<div>${picture('/bg.png', 'decorative')}</div>`);
    const [{ card }, errors] = parsePromoCardSmall(el);

    expect(errors).to.have.lengthOf(0);
    expect(card.bgImageSrc).to.equal('/bg.png');
    expect(card.bgImageTablet).to.equal(null);
    expect(card.bgImageDesktop).to.equal(null);
  });

  it('maps 2 nested cells to mobile+tablet / desktop', () => {
    const el = build(CONTENT, `
      <div>${picture('/mobile-tablet.png', 'Mobile and tablet')}</div>
      <div>${picture('/desktop.png', 'Desktop')}</div>
    `);
    const [{ card }, errors] = parsePromoCardSmall(el);

    expect(errors).to.have.lengthOf(0);
    expect(card.bgImageSrc).to.equal('/mobile-tablet.png');
    expect(card.bgImageAlt).to.equal('Mobile and tablet');
    expect(card.bgImageTablet).to.equal(null);
    expect(card.bgImageDesktop).to.deep.equal({ src: '/desktop.png' });
  });

  it('maps 3 nested cells to mobile / tablet / desktop', () => {
    const el = build(CONTENT, `
      <div>${picture('/mobile.png', 'Mobile')}</div>
      <div>${picture('/tablet.png', 'Tablet')}</div>
      <div>${picture('/desktop.png', 'Desktop')}</div>
    `);
    const [{ card }, errors] = parsePromoCardSmall(el);

    expect(errors).to.have.lengthOf(0);
    expect(card.bgImageSrc).to.equal('/mobile.png');
    expect(card.bgImageTablet).to.deep.equal({ src: '/tablet.png' });
    expect(card.bgImageDesktop).to.deep.equal({ src: '/desktop.png' });
  });

  it('ignores a 4th nested cell beyond mobile/tablet/desktop', () => {
    const el = build(CONTENT, `
      <div>${picture('/mobile.png', 'Mobile')}</div>
      <div>${picture('/tablet.png', 'Tablet')}</div>
      <div>${picture('/desktop.png', 'Desktop')}</div>
      <div>${picture('/extra.png', 'Extra')}</div>
    `);
    const [{ card }] = parsePromoCardSmall(el);

    expect(card.bgImageDesktop).to.deep.equal({ src: '/desktop.png' });
  });

  it('keeps breakpoint images with empty alt text (DA default)', () => {
    const el = build(CONTENT, `
      <div>${picture('/mobile.png', '')}</div>
      <div>${picture('/tablet.png', '')}</div>
      <div>${picture('/desktop.png', '')}</div>
    `);
    const [{ card }] = parsePromoCardSmall(el);

    expect(card.bgImageTablet).to.deep.equal({ src: '/tablet.png' });
    expect(card.bgImageDesktop).to.deep.equal({ src: '/desktop.png' });
  });

  it('drops a breakpoint image missing src and reports an error', () => {
    const el = build(CONTENT, `
      <div>${picture('/mobile.png', 'Mobile')}</div>
      <div>${picture('/tablet.png', 'Tablet')}</div>
      <div><picture><img alt="Desktop"></picture></div>
    `);
    const [{ card }, errors] = parsePromoCardSmall(el);

    expect(card.bgImageDesktop).to.equal(null);
    expect(errors.some((e) => e.message.includes('desktop image is missing src'))).to.equal(true);
  });

  it('renders a <source> per authored breakpoint, largest min-width first', () => {
    const el = build(CONTENT, `
      <div>${picture('/mobile.png', 'Promo')}</div>
      <div>${picture('/tablet.png', 'Promo')}</div>
      <div>${picture('/desktop.png', 'Promo')}</div>
    `);
    const [{ card }] = parsePromoCardSmall(el);
    const html = promoCardSmall({ type: 'PromoCardSmall', card });

    const mountpoint = document.createElement('div');
    mountpoint.innerHTML = html;
    const sources = [...mountpoint.querySelectorAll('picture source')];

    expect(sources).to.have.lengthOf(2);
    expect(sources[0].getAttribute('media')).to.equal('(min-width: 1024px)');
    expect(sources[0].getAttribute('srcset')).to.equal('/desktop.png');
    expect(sources[1].getAttribute('media')).to.equal('(min-width: 768px)');
    expect(sources[1].getAttribute('srcset')).to.equal('/tablet.png');
    expect(mountpoint.querySelector('picture img').getAttribute('src')).to.equal('/mobile.png');
  });

  it('renders only a desktop <source> with 2 authored images (mobile+tablet share the fallback img)', () => {
    const el = build(CONTENT, `
      <div>${picture('/mobile-tablet.png', 'Promo')}</div>
      <div>${picture('/desktop.png', 'Promo')}</div>
    `);
    const [{ card }] = parsePromoCardSmall(el);
    const html = promoCardSmall({ type: 'PromoCardSmall', card });

    const mountpoint = document.createElement('div');
    mountpoint.innerHTML = html;
    const sources = [...mountpoint.querySelectorAll('picture source')];

    expect(sources).to.have.lengthOf(1);
    expect(sources[0].getAttribute('media')).to.equal('(min-width: 1024px)');
    expect(mountpoint.querySelector('picture img').getAttribute('src')).to.equal('/mobile-tablet.png');
  });

  it('renders no <source> with a single authored image (today\'s behavior)', () => {
    const el = build(CONTENT, picture('/bg.png', 'decorative'));
    const [{ card }] = parsePromoCardSmall(el);
    const html = promoCardSmall({ type: 'PromoCardSmall', card });

    const mountpoint = document.createElement('div');
    mountpoint.innerHTML = html;

    expect(mountpoint.querySelectorAll('picture source')).to.have.lengthOf(0);
    expect(mountpoint.querySelector('picture img').getAttribute('src')).to.equal('/bg.png');
  });
});

describe('PromoCardSmall — copy/CTA spacing', () => {
  let stylesheet;
  let container;

  before(async () => {
    stylesheet = document.createElement('link');
    stylesheet.rel = 'stylesheet';
    stylesheet.href = new URL('../../../../src/styles/styles.css', import.meta.url).href;
    await new Promise((resolve, reject) => {
      stylesheet.onload = resolve;
      stylesheet.onerror = reject;
      document.head.append(stylesheet);
    });
  });

  after(() => {
    stylesheet.remove();
    container?.remove();
  });

  it('keeps a gap between long copy and the CTA', () => {
    const longBody = 'Anil Chakravarthy, Adobe CEO, shares how the most successful brands '
      + 'are using AI to radically transform marketing. '.repeat(2);
    const el = build(
      `<p>AI is changing marketing.</p><p>${longBody}</p><p><em><a href="/watch">Watch video</a></em></p>`,
      picture('/bg.png', ''),
    );
    const [{ card }] = parsePromoCardSmall(el);
    container = document.createElement('div');
    container.className = 'global-navigation';
    container.innerHTML = `<div class="feds-gnav-cards" style="width: 700px">${promoCardSmall({ type: 'PromoCardSmall', card })}</div>`;
    document.body.append(container);

    const text = container.querySelector('.promo-card-small__text').getBoundingClientRect();
    const cta = container.querySelector('.promo-card-small__cta').getBoundingClientRect();
    const expectedGap = parseFloat(getComputedStyle(container.querySelector('.promo-card-small__content')).rowGap);

    expect(expectedGap).to.be.greaterThan(0);
    expect(cta.top - text.bottom).to.be.at.least(expectedGap - 0.5);
  });
});
