import { expect } from '@esm-bundle/chai';
import sinon from 'sinon';
import { parseProductCard } from '../../../src/Components/ProductCard/Parse';
import { productCard } from '../../../src/Components/ProductCard/Render';
import { initMerchLinks } from '../../../src/PostRendering/MerchLinks';
import { initBadgeWrapping } from '../../../src/PostRendering/Badges';
import { setMerchDecorators, setSanitizedHTML } from '../../../src/Utils/Utils';

const MAS = 'https://mas.adobe.com/studio.html#content-type=merch-card&path=acom-cc&field=badge';
const OST = 'https://www.adobe.com/tools/ost?osi=abc&type=discount';

const build = (badge, variant = 'promo', description = 'Individual plan. Terms apply.') => {
  const source = document.createElement('div');
  source.innerHTML = `<div class="product-card ${variant}">
    <div><div></div><div>
      <p><a href="/creativecloud" daa-ll="CC promo">Creative Cloud</a></p>
      <p>${description}</p>
    </div></div>
    <div><div>${badge}</div><div></div></div>
  </div>`;
  return source.firstElementChild;
};

const render = (source) => {
  const [card, errors] = parseProductCard(source);
  expect(errors).to.have.lengthOf(0);
  const container = document.createElement('div');
  setSanitizedHTML(container, productCard(card));
  return container;
};

describe('ProductCard promo badge', () => {
  afterEach(() => setMerchDecorators({}));

  it('opts into one promo badge without changing the product destination, copy or analytics', () => {
    const container = render(build('<p> </p><p><strong>Save 55%</strong></p><p>Save 60%</p>'));
    const anchor = container.querySelector('a');
    const badges = anchor.querySelectorAll('.feds-product-card__badge');
    expect(anchor.classList.contains('feds-product-card--promo')).to.equal(true);
    expect(anchor.getAttribute('href')).to.equal(`${location.origin}/creativecloud`);
    expect(anchor.getAttribute('daa-ll')).to.equal('CC promo');
    expect(badges).to.have.lengthOf(1);
    expect(badges[0].textContent.trim()).to.equal('Save 55%');
    expect(badges[0].classList.contains('feds-product-card__badge--promo')).to.equal(true);
    expect(badges[0].classList.contains('feds-product-card__badge--filled')).to.equal(false);
    expect(anchor.querySelector('.feds-product-card__subtitle').textContent)
      .to.equal('Individual plan. Terms apply.');
    expect(anchor.querySelector('a')).to.equal(null);
  });

  it('preserves existing outlined and filled badges on unmarked cards', () => {
    const container = render(build('<p>New</p><p><strong>Popular</strong></p>', ''));
    const badges = container.querySelectorAll('.feds-product-card__badge');
    expect(badges).to.have.lengthOf(2);
    expect(badges[0].classList.contains('feds-product-card__badge--filled')).to.equal(false);
    expect(badges[1].classList.contains('feds-product-card__badge--filled')).to.equal(true);
    expect(container.querySelector('.feds-product-card--promo')).to.equal(null);
  });

  it('renders a promo badge from a bare-text authoring cell without a paragraph', () => {
    const container = render(build('Save 50%'));
    const badge = container.querySelector('.feds-product-card__badge--promo');
    expect(badge).to.not.equal(null);
    expect(badge.textContent.trim()).to.equal('Save 50%');
    expect(container.querySelector('.feds-product-card--promo')).to.not.equal(null);
  });

  for (const variant of ['new-features', 'new-features-dark']) {
    it(`selects ${variant} explicitly, regardless of label text or bold formatting`, () => {
      const container = render(build('<strong>Neue Funktionen</strong>', variant));
      const badge = container.querySelector(`.feds-${variant}-badge`);
      expect(badge).to.not.equal(null);
      expect(badge.textContent).to.equal('Neue Funktionen');
      expect(badge.classList.contains('feds-product-card__badge--filled')).to.equal(false);
      expect(container.querySelector('.feds-promo-badge')).to.equal(null);
      expect(container.querySelector(`.feds-product-card--${variant}`)).to.not.equal(null);
    });
  }

  for (const bold of [false, true]) {
    it(`renders an unwrapped ${bold ? 'filled' : 'outlined'} badge on an unmarked card`, () => {
      const container = render(build(bold ? '<strong>New features</strong>' : 'New features', ''));
      const badge = container.querySelector('.feds-product-card__badge');
      expect(badge).to.not.equal(null);
      expect(badge.textContent.trim()).to.equal('New features');
      expect(badge.classList.contains('feds-product-card__badge--filled')).to.equal(bold);
      expect(container.querySelector('.feds-product-card--promo')).to.equal(null);
    });
  }

  it('does not render a badge or change layout when the promo cell is empty', () => {
    const container = render(build('<p> </p>'));
    expect(container.querySelector('.feds-product-card__badges')).to.equal(null);
    expect(container.querySelector('.feds-product-card--promo')).to.equal(null);
  });

  for (const href of [MAS, OST]) {
    it(`resolves commerce badge text and description via ${href === MAS ? 'M@S' : 'OST'}`, async () => {
      const source = build(
        `<a href="${href}">Offer badge</a>`,
        'promo',
        `Individuals. <a href="${href}">Offer details</a> Terms apply.`,
      );
      const original = source.innerHTML;
      const container = render(source);
      expect(source.innerHTML).to.equal(original);
      expect(container.querySelectorAll('a')).to.have.lengthOf(1);
      expect(container.querySelectorAll('.feds-commerce-placeholder')).to.have.lengthOf(2);
      setMerchDecorators({
        merch: (link) => {
          const value = document.createElement('span');
          value.textContent = link.closest('.feds-product-card__badge') ? 'Save up to 60%' : 'Select plans only.';
          link.replaceWith(value);
          return value;
        },
      });
      document.body.append(container);
      try {
        expect([...(await initMerchLinks(container))]).to.have.lengthOf(0);
        await new Promise(resolve => setTimeout(resolve, 0));
        expect(container.querySelector('.feds-product-card__badge').textContent.trim())
          .to.equal('Save up to 60%');
        expect(container.querySelector('.feds-product-card__subtitle').textContent)
          .to.equal('Individuals. Select plans only. Terms apply.');
        expect(container.querySelectorAll('a')).to.have.lengthOf(1);
        expect(container.querySelector('.feds-commerce-placeholder')).to.equal(null);
      } finally {
        container.remove();
      }
    });
  }
});

describe('ProductCard promo badge layout', () => {
  const stylesheet = new URL('../../../src/styles/styles.css', import.meta.url).href;
  let frame;

  afterEach(() => frame?.remove());

  const renderAtWidth = async (content, width = 375, rtl = false) => {
    frame = document.createElement('iframe');
    frame.style.cssText = `position: fixed; top: 0; left: 0; border: 0; width: ${width}px; height: 800px`;
    const loaded = new Promise(resolve => frame.addEventListener('load', resolve, { once: true }));
    frame.srcdoc = `<!doctype html><link rel="stylesheet" href="${stylesheet}">
      <div class="feds-popup is-open" dir="${rtl ? 'rtl' : 'ltr'}" style="width: 280px">${content}</div>`;
    document.body.append(frame);
    await loaded;
    return frame.contentDocument;
  };

  for (const variant of ['promo', 'new-features']) {
    it(`matches the Figma dimensions and colors for a single-line ${variant} badge`, async () => {
      const label = variant === 'promo' ? 'Save 50%' : 'New features';
      const doc = await renderAtWidth(render(build(label, variant)).innerHTML);
      const badge = doc.querySelector('.feds-product-card__badge');
      const style = frame.contentWindow.getComputedStyle(badge);
      expect(badge.getBoundingClientRect().height).to.equal(24);
      expect(style.display).to.equal('flex');
      expect(style.paddingTop).to.equal('0px');
      expect(style.paddingBottom).to.equal('0px');
      expect(style.paddingLeft).to.equal('8px');
      expect(style.paddingRight).to.equal('8px');
      expect(style.justifyContent).to.equal('center');
      expect(style.alignItems).to.equal('center');
      expect(style.gap).to.equal('8px');
      expect(style.borderRadius).to.equal('4.5px');
      expect(style.borderTopWidth).to.equal(variant === 'promo' ? '0px' : '1px');
      expect(style.backgroundColor).to.equal(variant === 'promo' ? 'rgb(245, 199, 0)' : 'rgb(255, 255, 255)');
      expect(style.color).to.equal(variant === 'promo' ? 'rgb(0, 0, 0)' : 'rgba(0, 0, 0, 0.64)');
      if (variant === 'new-features') {
        expect(style.borderTopColor).to.equal('rgba(0, 0, 0, 0.08)');
      }
    });
  }

  it('changes only colors between white and dark New features badges', async () => {
    const content = ['new-features', 'new-features-dark']
      .map(variant => render(build('New features', variant)).innerHTML).join('');
    const doc = await renderAtWidth(content);
    const [white, dark] = doc.querySelectorAll('.feds-badge');
    const whiteStyle = frame.contentWindow.getComputedStyle(white);
    const darkStyle = frame.contentWindow.getComputedStyle(dark);
    for (const property of [
      'display', 'minHeight', 'padding', 'gap', 'borderRadius', 'borderWidth',
      'fontFamily', 'fontSize', 'fontWeight', 'lineHeight', 'letterSpacing',
      'overflowWrap', 'alignItems', 'justifyContent',
    ]) {
      expect(darkStyle[property], property).to.equal(whiteStyle[property]);
    }
    expect(dark.getBoundingClientRect().width).to.equal(white.getBoundingClientRect().width);
    expect(dark.getBoundingClientRect().height).to.equal(24);
    expect(darkStyle.backgroundColor).to.equal('rgb(0, 0, 0)');
    expect(darkStyle.borderTopColor).to.equal('rgb(0, 0, 0)');
    expect(darkStyle.color).to.equal('rgb(255, 255, 255)');
  });

  it('hides commerce-only badge chrome while reserving space, but leaves static labels visible', async () => {
    const commerce = `<a href="${MAS}">Offer badge</a>`;
    const content = [commerce, `Save ${commerce}`, 'Save 50%']
      .map(label => render(build(label)).innerHTML).join('');
    const doc = await renderAtWidth(content);
    const [pending, mixed, plain] = doc.querySelectorAll('.feds-badge');
    const style = element => frame.contentWindow.getComputedStyle(element);
    expect(style(pending).visibility).to.equal('hidden');
    expect(pending.getBoundingClientRect().width).to.be.greaterThan(0);
    expect(pending.getBoundingClientRect().height).to.be.at.least(24);
    expect(style(mixed).visibility).to.equal('visible');
    expect(style(plain).visibility).to.equal('visible');
  });

  for (const variant of ['promo', 'new-features', 'new-features-dark']) {
    for (const tiled of [false, true]) {
      it(`updates wrapped ${variant} padding after visibility, width and text changes (${tiled ? 'tile' : 'row'})`, async () => {
        const card = render(build(
          'Save up to 50% on selected individual annual plans', variant,
        )).innerHTML;
        const content = tiled
          ? `<div class="product-list"><div class="tab-content"><div role="tabpanel">${card}</div></div></div>`
          : card;
        const doc = await renderAtWidth(content, 1440);
        const popup = doc.querySelector('.feds-popup');
        const badge = doc.querySelector('.feds-badge');
        const text = badge.querySelector('.feds-badge__text');
        const style = () => frame.contentWindow.getComputedStyle(badge);
        popup.style.width = '200px';
        popup.style.display = 'none';
        let notifyResize;
        const observerStub = sinon.stub(window, 'ResizeObserver')
          .callsFake((callback) => {
            notifyResize = callback;
            return { observe() {}, disconnect() {} };
          });
        const disconnect = initBadgeWrapping(doc.body);
        const checkWrapping = (expected) => {
          notifyResize([{ target: text }]);
          expect(badge.classList.contains('feds-badge--wrapped')).to.equal(expected);
        };
        try {
          expect(badge.classList.contains('feds-badge--wrapped')).to.equal(false);
          popup.style.removeProperty('display');
          checkWrapping(true);
          expect(style().paddingTop).to.equal('8px');
          expect(style().paddingBottom).to.equal('8px');
          expect(style().paddingLeft).to.equal('8px');
          expect(style().paddingRight).to.equal('8px');
          const borders = parseFloat(style().borderTopWidth) * 2;
          expect(badge.getBoundingClientRect().height)
            .to.be.closeTo(text.getBoundingClientRect().height + 16 + borders, 0.1);

          popup.style.width = '1200px';
          checkWrapping(false);
          expect(style().paddingTop).to.equal('0px');
          expect(badge.getBoundingClientRect().height).to.equal(24);

          const resolved = doc.createElement('span');
          resolved.textContent = 'Localized savings offer '.repeat(80);
          text.replaceChildren(resolved);
          checkWrapping(true);
          expect(style().paddingTop).to.equal('8px');
          resolved.textContent = 'Save 50%';
          checkWrapping(false);
          expect(badge.getBoundingClientRect().height).to.equal(24);
        } finally {
          disconnect();
          observerStub.restore();
        }
      });
    }
  }

  for (const tiled of [false, true]) {
    for (const rtl of [false, true]) {
      it(`fits long localized text in a narrow ${tiled ? 'product tile' : 'product row'} (${rtl ? 'RTL' : 'LTR'})`, async () => {
        const card = render(build('<p>Saveuptosixtypercentonselectedindividualplans</p>')).innerHTML;
        const content = tiled
          ? `<div class="product-list"><div class="tab-content"><div role="tabpanel">${card}</div></div></div>`
          : card;
        for (const width of [375, 768, 1440]) {
          const doc = await renderAtWidth(content, width, rtl);
          const badge = doc.querySelector('.feds-product-card__badge');
          const anchor = doc.querySelector('a');
          const badgeRect = badge.getBoundingClientRect();
          const cardRect = anchor.getBoundingClientRect();
          expect(badgeRect.width).to.be.greaterThan(0);
          expect(badge.scrollWidth).to.be.at.most(badge.clientWidth);
          expect(badge.scrollHeight).to.be.at.most(badge.clientHeight);
          expect(anchor.scrollWidth).to.be.at.most(anchor.clientWidth);
          expect(badgeRect.left).to.be.at.least(cardRect.left);
          expect(badgeRect.right).to.be.at.most(cardRect.right);
          anchor.focus();
          const style = frame.contentWindow.getComputedStyle(badge);
          expect(style.backgroundColor).to.equal('rgb(245, 199, 0)');
          expect(style.borderTopWidth).to.equal('0px');
          expect(style.color).to.equal('rgb(0, 0, 0)');
          frame.remove();
        }
      });
    }
  }
});
