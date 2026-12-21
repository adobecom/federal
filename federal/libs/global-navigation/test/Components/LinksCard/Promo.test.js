import { expect } from '@esm-bundle/chai';
import { parseLinksCard } from '../../../src/Components/LinksCard/Parse';
import { linkscard } from '../../../src/Components/LinksCard/Render';
import { initMerchLinks } from '../../../src/PostRendering/MerchLinks';
import { initBadgeWrapping } from '../../../src/PostRendering/Badges';
import {
  setLocalizeLink,
  setMerchDecorators,
  setSanitizedHTML,
} from '../../../src/Utils/Utils';

const MAS = (field) =>
  `https://mas.adobe.com/studio.html#content-type=merch-card&path=acom-cc&field=${field}`;
const OST = 'https://www.adobe.com/tools/ost?osi=abc&type=discount';

const build = (badge = 'Save 50%', description = 'Individual plan. Terms apply.') => {
  const source = document.createElement('div');
  source.innerHTML = `<div class="links-card promo">
    <div><div><h2>Featured Products</h2></div><div></div></div>
    <div><div>
      <p><a href="/photoshop#details#_blank" daa-ll="Photoshop offer">Photoshop</a></p>
      <p>${description}</p>
    </div><div>${badge}</div></div>
    <div><div>
      <p><a href="/premiere">Premiere</a></p>
      <p>Video editing and production.</p>
    </div><div></div></div>
    <div><div><p><em><a href="/plans">View plans</a></em></p></div><div></div></div>
  </div>`;
  return source.firstElementChild;
};

const render = (source) => {
  const [parsed, errors] = parseLinksCard(source);
  expect(errors).to.have.lengthOf(0);
  const container = document.createElement('div');
  setSanitizedHTML(container, linkscard(parsed));
  return { parsed, container };
};

describe('LinksCard promo badge', () => {
  afterEach(() => {
    setLocalizeLink(href => href);
    setMerchDecorators({});
  });

  it('associates a bare-text badge with its product row without changing other links or the footer', () => {
    setLocalizeLink(href => href.replace('/photoshop', '/fr/photoshop'));
    const { parsed, container } = render(build());
    expect(parsed.card.links).to.have.lengthOf(2);
    expect(parsed.card.links[0].badge.text).to.equal('Save 50%');
    expect(parsed.card.links[1].badge).to.equal(undefined);
    expect(parsed.card.footerCTA.text).to.equal('View plans');
    const [offer, regular] = container.querySelectorAll('.links-card-links > li > a');
    expect(offer.href).to.equal(`${location.origin}/fr/photoshop#details`);
    expect(offer.target).to.equal('_blank');
    expect(offer.getAttribute('daa-ll')).to.equal('Photoshop offer');
    expect(offer.querySelector('.links-card-links__item-description').textContent)
      .to.equal('Individual plan. Terms apply.');
    expect(offer.querySelector('.feds-promo-badge').textContent).to.equal('Save 50%');
    expect(offer.querySelector('a')).to.equal(null);
    expect(regular.querySelector('.feds-promo-badge')).to.equal(null);
    expect(regular.classList.contains('links-card-links__item-link--promo')).to.equal(false);
    expect(container.querySelectorAll('a')).to.have.lengthOf(3);
  });

  it('uses only the first non-empty badge paragraph', () => {
    const { parsed, container } = render(build('<p> </p><p>Save 50%</p><p>Save 60%</p>'));
    expect(parsed.card.links[0].badge.text).to.equal('Save 50%');
    expect(container.querySelectorAll('.feds-promo-badge')).to.have.lengthOf(1);
  });

  it('does not change the layout when badge cells are empty', () => {
    const { parsed, container } = render(build(''));
    expect(parsed.card.links[0].badge).to.equal(undefined);
    expect(container.querySelector('.feds-promo-badge')).to.equal(null);
    expect(container.querySelector('.links-card-links__item-link--promo')).to.equal(null);
  });

  for (const variant of ['new-features', 'new-features-dark']) {
    it(`uses the ${variant} block variant without requiring a third column`, () => {
      const source = build('Neue Funktionen');
      source.classList.replace('promo', variant);
      const { parsed, container } = render(source);
      expect(parsed.card.links[0].badge.variant).to.equal(variant);
      expect(container.querySelector(`.feds-${variant}-badge`).textContent)
        .to.equal('Neue Funktionen');
      expect(container.querySelector('.feds-promo-badge')).to.equal(null);
    });

    it(`supports yellow and ${variant} badges using the per-row variant cell`, () => {
      const source = build();
      const secondRow = source.children[2];
      secondRow.children[1].textContent = 'New features';
      const variantCell = document.createElement('div');
      variantCell.textContent = variant;
      secondRow.append(variantCell);
      const { parsed, container } = render(source);
      expect(parsed.card.links.map(link => link.badge.variant))
        .to.deep.equal(['promo', variant]);
      expect(container.querySelectorAll('.feds-badge')).to.have.lengthOf(2);
      expect(container.querySelector('.feds-promo-badge').textContent).to.equal('Save 50%');
      expect(container.querySelector(`.feds-${variant}-badge`).textContent).to.equal('New features');
      expect(container.querySelectorAll('.links-card-links__item-link--badged')).to.have.lengthOf(2);
      expect(parsed.card.footerCTA.text).to.equal('View plans');
    });
  }

  it('reports an unknown row variant instead of silently choosing a badge style', () => {
    const source = build();
    const variantCell = document.createElement('div');
    variantCell.textContent = 'unknown';
    source.children[1].append(variantCell);
    const [parsed, errors] = parseLinksCard(source);
    expect(errors.map(error => error.message))
      .to.include('Unsupported Links Card badge variant: unknown');
    expect(parsed.card.links[0].badge).to.equal(undefined);
  });

  it('preserves mobile and accessible labels when the promo link has no description', () => {
    const source = build();
    const content = source.children[1].children[0];
    content.querySelector('a').textContent = 'Photoshop::Ps | Photoshop individual offer';
    content.querySelector('p + p').remove();
    const { container } = render(source);
    const offer = container.querySelector('.links-card-links__item-link--promo');
    expect(offer.getAttribute('aria-label')).to.equal('Photoshop individual offer');
    expect(offer.querySelector('.feds-link__desktop-text').textContent).to.equal('Photoshop');
    expect(offer.querySelector('.feds-link__mobile-text').textContent).to.equal('Ps');
    expect(offer.querySelector('.links-card-links__item-description')).to.equal(null);
    expect(offer.querySelector('.feds-promo-badge').textContent).to.equal('Save 50%');
  });

  for (const badgeHref of [MAS('badge'), OST]) {
    it(`resolves an inline ${badgeHref === OST ? 'OST' : 'M@S'} badge without treating it as a product or footer CTA`, async () => {
      const source = build(
        `<strong><a href="${badgeHref}">Offer badge</a></strong>`,
        `Individuals. <a href="${MAS('shortDescription')}">Offer copy</a> Terms apply.`,
      );
      const badgeCell = source.children[1].children[1];
      const originalBadge = badgeCell.innerHTML;
      const { parsed, container } = render(source);
      expect(badgeCell.innerHTML).to.equal(originalBadge);
      expect(parsed.card.links).to.have.lengthOf(2);
      expect(parsed.card.footerCTA.text).to.equal('View plans');
      expect(container.querySelectorAll('a')).to.have.lengthOf(3);
      setMerchDecorators({
        merch: (link) => {
          const value = document.createElement('span');
          value.textContent = link.closest('.feds-promo-badge')
            ? 'Save up to 60%'
            : 'Select plans only.';
          link.replaceWith(value);
          return value;
        },
      });
      document.body.append(container);
      try {
        expect([...(await initMerchLinks(container))]).to.have.lengthOf(0);
        expect(container.querySelector('.feds-promo-badge').textContent)
          .to.equal('Save up to 60%');
        expect(container.querySelector('.links-card-links__item-description').textContent)
          .to.equal('Individuals. Select plans only. Terms apply.');
        expect(container.querySelectorAll('a')).to.have.lengthOf(3);
      } finally {
        container.remove();
      }
    });
  }

  for (const href of [MAS('badge'), OST]) {
    for (const hasDescription of [false, true]) {
      it(`resolves a standalone ${href === OST ? 'OST' : 'M@S'} badge marker ${hasDescription ? 'with' : 'without'} a commerce description`, async () => {
        const source = document.createElement('div');
        source.className = 'links-card promo';
        source.innerHTML = `<div><div>
          <h2>Products</h2>
          <p><a href="/photoshop">Photoshop</a></p>
          ${hasDescription ? `<p>Individuals. <a href="${MAS('shortDescription')}">Offer copy</a> Terms apply.</p>` : ''}
          <p><strong>Badge:</strong> Save <strong><a href="${href}"> Offer value </a></strong> now</p>
          <p><a href="/premiere">Premiere</a></p>
          <p>Video editing</p>
          <p><em><a href="/plans">View plans</a></em> <a href="/terms">Terms</a></p>
        </div></div>`;
        const marker = [...source.querySelectorAll('p')]
          .find(paragraph => paragraph.textContent.startsWith('Badge:'));
        const original = marker.innerHTML;
        const { parsed, container } = render(source);
        expect(marker.innerHTML).to.equal(original);
        expect(parsed.card.links).to.have.lengthOf(2);
        expect(parsed.card.links[0].badge.variant).to.equal('promo');
        expect(parsed.card.links[1].description).to.equal('Video editing');
        expect(parsed.card.links[1].badge).to.equal(undefined);
        expect(parsed.card.footerCTA.text).to.equal('View plans');
        expect(parsed.card.footerLink.text).to.equal('Terms');
        expect(container.querySelectorAll('a')).to.have.lengthOf(4);
        if (!hasDescription)
          expect(parsed.card.links[0].description).to.equal(undefined);
        setMerchDecorators({
          merch: (link) => {
            const value = document.createElement('span');
            value.textContent = link.closest('.feds-badge') ? '50%' : 'Select plans only.';
            link.replaceWith(value);
            return value;
          },
        });
        document.body.append(container);
        try {
          expect([...(await initMerchLinks(container))]).to.have.lengthOf(0);
          expect(container.querySelector('.feds-promo-badge').textContent)
            .to.equal('Save 50% now');
          if (hasDescription) {
            expect(container.querySelector('.links-card-links__item-description').textContent)
              .to.equal('Individuals. Select plans only. Terms apply.');
          }
          expect(container.querySelector('.links-card-links a a')).to.equal(null);
          expect(container.querySelectorAll('.feds-commerce-placeholder')).to.have.lengthOf(0);
        } finally {
          container.remove();
        }
      });
    }
  }

  it('supports an explicit dark commerce marker in an unchanged block', () => {
    const source = document.createElement('div');
    source.className = 'links-card';
    source.innerHTML = `<div><div>
      <p><a href="/acrobat">Acrobat</a></p>
      <p>  <strong>Badge (new-features-dark):</strong> <em><a href="${MAS('badge')}"> New features </a></em></p>
      <p><em><a href="/plans">View plans</a></em></p>
    </div></div>`;
    const { parsed, container } = render(source);
    expect(parsed.card.links).to.have.lengthOf(1);
    expect(parsed.card.links[0].badge.variant).to.equal('new-features-dark');
    expect(parsed.card.links[0].description).to.equal(undefined);
    expect(parsed.card.footerCTA.text).to.equal('View plans');
    expect(container.querySelector('.feds-new-features-dark-badge .feds-commerce-placeholder'))
      .not.to.equal(null);
  });

  for (const firstMarker of [
    'Badge: Save 50%',
    `Badge: <a href="${MAS('badge')}">Offer badge</a>`,
  ]) {
    it(`rejects a commerce marker alongside another badge (${firstMarker.includes('<a') ? 'commerce' : 'text'})`, () => {
      const source = document.createElement('div');
      source.className = 'links-card promo';
      source.innerHTML = `<div><div>
        <p><a href="/photoshop">Photoshop</a></p>
        <p>Image editing</p>
        <p>${firstMarker}</p>
        <p>Badge: <a href="${OST}">Other badge</a></p>
        <p><a href="/premiere">Premiere</a></p>
        <p>Video editing</p>
      </div></div>`;
      const [parsed, errors] = parseLinksCard(source);
      expect(errors.map(error => error.message))
        .to.deep.equal(['Expected only one badge per Links Card product']);
      expect(parsed.card.links).to.have.lengthOf(2);
      expect(parsed.card.links[0].description).to.equal('Image editing');
      expect(parsed.card.links[1].description).to.equal('Video editing');
      expect(parsed.card.links.every(link => link.badge === undefined)).to.equal(true);
    });
  }

  it('reports a misplaced commerce marker instead of associating it across unrelated text', () => {
    const source = document.createElement('div');
    source.className = 'links-card promo';
    source.innerHTML = `<div><div>
      <p><a href="/photoshop">Photoshop</a></p>
      <p>Image editing</p>
      <p>Unrelated text</p>
      <p>Badge: <a href="${MAS('badge')}">Offer badge</a></p>
      <p><a href="/premiere">Premiere</a></p>
    </div></div>`;
    const [parsed, errors] = parseLinksCard(source);
    expect(errors.map(error => error.message))
      .to.deep.equal(['Expected commerce badge immediately after its product or description']);
    expect(parsed.card.links.map(link => link.text)).to.deep.equal(['Photoshop', 'Premiere']);
    expect(parsed.card.links.every(link => link.badge === undefined)).to.equal(true);
  });

  for (const [variant, paragraph] of [
    ['', `<p>Badge: <a href="${MAS('badge')}">Offer badge</a></p>`],
    ['promo', '<p>Badge: <a href="https://mas.adobe.com/studio.html#path=acom-cc">Full card</a></p>'],
    ['promo', `<p><a href="${MAS('badge')}">Badge: Offer badge</a></p>`],
  ]) {
    it(`leaves unsupported or unmarked commerce paragraphs on the legacy path (${paragraph})`, () => {
      const source = document.createElement('div');
      source.className = `links-card ${variant}`;
      source.innerHTML = `<div><div>
        <p><a href="/photoshop">Photoshop</a></p>
        <p>Image editing</p>
        ${paragraph}
      </div></div>`;
      const { parsed, container } = render(source);
      expect(parsed.card.links).to.have.lengthOf(2);
      expect(parsed.card.links.every(link => link.badge === undefined)).to.equal(true);
      expect(container.querySelector('.feds-badge')).to.equal(null);
    });
  }

  it('reports an ambiguous badge row instead of applying the same offer to multiple products', () => {
    const source = build();
    source.children[1].children[0].insertAdjacentHTML(
      'beforeend', '<p><a href="/illustrator">Illustrator</a></p>',
    );
    const [parsed, errors] = parseLinksCard(source);
    expect(errors.map(error => error.message))
      .to.include('Expected one product link per badged Links Card row');
    expect(parsed.card.links.every(link => link.badge === undefined)).to.equal(true);
  });

  for (const [format, description] of [
    ['paragraph', '<p>Individual plan. Terms apply.</p><p>Badge: Save 50%</p>'],
    ['line break', '<p>Individual plan. Terms apply.<br>Badge: Save 50%</p>'],
    ['trailing line breaks', '<p>Individual plan. Terms apply.<br><strong>Badge:</strong> Save 50%<br><br></p>'],
  ]) {
    it(`extracts a plain-text badge from a ${format} without changing neighboring products`, () => {
      const source = document.createElement('div');
      source.className = 'links-card promo';
      source.innerHTML = `<div><div>
        <h2>Products</h2>
        <p><a href="/photoshop">Photoshop</a></p>
        ${description}
        <p><a href="/premiere">Premiere</a></p>
        <p>Video editing</p>
        <p>Random text</p>
      </div></div>`;
      const original = source.innerHTML;
      const { parsed, container } = render(source);
      expect(source.innerHTML).to.equal(original);
      expect(parsed.card.links).to.have.lengthOf(2);
      expect(parsed.card.links[0].description).to.equal('Individual plan. Terms apply.');
      expect(parsed.card.links[0].badge.variant).to.equal('promo');
      expect(parsed.card.links[1].description).to.equal('Video editing');
      expect(parsed.card.links[1].badge).to.equal(undefined);
      expect(container.querySelector('.feds-promo-badge').textContent).to.equal('Save 50%');
      expect(container.querySelector('.links-card-links__item-description').textContent)
        .to.equal('Individual plan. Terms apply.');
      expect(container.textContent).not.to.contain('Badge:');
      expect(container.textContent).not.to.contain('Random text');
    });
  }

  it('supports explicit mixed-variant markers in an unchanged single-cell Links-card', () => {
    const source = document.createElement('div');
    source.className = 'links-card';
    source.innerHTML = `<div><div>
      <h2>Products</h2>
      <p><a href="/photoshop">Photoshop</a></p>
      <p>Individual plan</p>
      <p>Badge (promo): Save 50%</p>
      <p><a href="/illustrator">Illustrator</a></p>
      <p>Vector graphics<br>Badge (new-features): New features</p>
      <p><a href="/acrobat">Acrobat</a></p>
      <p>PDF workflows<br>Badge (new-features-dark): New features</p>
      <p><a href="/premiere">Premiere</a></p>
      <p>Video editing</p>
      <p><em><a href="/plans">View plans</a></em></p>
    </div></div>`;
    const { parsed, container } = render(source);
    expect(parsed.card.links.map(link => link.badge?.variant))
      .to.deep.equal(['promo', 'new-features', 'new-features-dark', undefined]);
    expect(parsed.card.links[1].description).to.equal('Vector graphics');
    expect(container.querySelector('.feds-new-features-badge').textContent).to.equal('New features');
    expect(container.querySelector('.feds-new-features-dark-badge').textContent).to.equal('New features');
    expect(parsed.card.footerCTA.text).to.equal('View plans');
    expect(container.querySelectorAll('a')).to.have.lengthOf(5);
  });

  it('keeps commerce descriptions intact when a separate plain-text badge follows them', async () => {
    const source = document.createElement('div');
    source.className = 'links-card promo';
    source.innerHTML = `<div><div>
      <h2>Products</h2>
      <p><a href="/photoshop">Photoshop</a></p>
      <p>Individuals. <a href="${MAS('shortDescription')}">Offer copy</a> Terms apply.</p>
      <p>Badge: Save 50%</p>
    </div></div>`;
    const { parsed, container } = render(source);
    expect(parsed.card.links).to.have.lengthOf(1);
    setMerchDecorators({
      merch: (link) => {
        const value = document.createElement('span');
        value.textContent = 'Select plans only.';
        link.replaceWith(value);
        return value;
      },
    });
    document.body.append(container);
    try {
      expect([...(await initMerchLinks(container))]).to.have.lengthOf(0);
      expect(container.querySelector('.links-card-links__item-description').textContent)
        .to.equal('Individuals. Select plans only. Terms apply.');
      expect(container.querySelector('.feds-promo-badge').textContent).to.equal('Save 50%');
      expect(container.querySelectorAll('a')).to.have.lengthOf(1);
    } finally {
      container.remove();
    }
  });

  it('never consumes a badge-looking paragraph containing links or steals a badge across a product boundary', () => {
    const source = document.createElement('div');
    source.className = 'links-card promo';
    source.innerHTML = `<div><div>
      <h2>Products</h2>
      <p><a href="/photoshop">Photoshop</a></p>
      <p>Image editing</p>
      <p>Badge: <a href="/offer">Offer details</a></p>
      <p><a href="/premiere">Premiere</a></p>
      <p>Badge: Save 50%</p>
    </div></div>`;
    const { parsed, container } = render(source);
    expect(parsed.card.links.map(link => link.text))
      .to.deep.equal(['Photoshop', 'Offer details', 'Premiere']);
    expect(parsed.card.links[0].badge).to.equal(undefined);
    expect(parsed.card.links[1].badge).to.equal(undefined);
    expect(parsed.card.links[2].description).to.equal(undefined);
    expect(parsed.card.links[2].badge.text).to.equal('Save 50%');
    expect(container.querySelectorAll('.feds-badge')).to.have.lengthOf(1);
  });

  for (const [description, expectedDescription] of [
    ['<p>Badge: Save 50%</p><p>Badge: Save 60%</p>', undefined],
    ['<p>Image editing</p><p>Badge: Save 50%</p><p>Badge: Save 60%</p>', 'Image editing'],
    ['<p>Image editing<br>Badge: Save 50%</p><p>Badge: Save 60%</p><p>Badge (new-features): New features</p>', 'Image editing'],
  ]) {
    it(`rejects all consecutive badge markers with description ${expectedDescription ?? '(none)'}`, () => {
      const source = document.createElement('div');
      source.className = 'links-card promo';
      source.innerHTML = `<div><div>
        <h2>Products</h2>
        <p><a href="/photoshop">Photoshop</a></p>
        ${description}
        <p><a href="/premiere">Premiere</a></p>
        <p>Video editing</p>
      </div></div>`;
      const [parsed, errors] = parseLinksCard(source);
      expect(errors.map(error => error.message))
        .to.deep.equal(['Expected only one badge per Links Card product']);
      expect(parsed.card.links[0].badge).to.equal(undefined);
      expect(parsed.card.links[0].description).to.equal(expectedDescription);
      expect(parsed.card.links[1].description).to.equal('Video editing');
      const container = document.createElement('div');
      setSanitizedHTML(container, linkscard(parsed));
      expect(container.querySelector('.feds-badge')).to.equal(null);
      expect(container.textContent).not.to.contain('Badge');
    });
  }

  it('rejects duplicate and empty badge metadata rather than guessing', () => {
    const source = document.createElement('div');
    source.className = 'links-card promo';
    source.innerHTML = `<div><div>
      <h2>Products</h2>
      <p><a href="/photoshop">Photoshop</a></p>
      <p>Image editing<br>Badge: Save 50%</p>
      <p>Badge: Save 60%</p>
      <p><a href="/premiere">Premiere</a></p>
      <p>Video editing</p>
      <p>Badge:</p>
    </div></div>`;
    const [parsed, errors] = parseLinksCard(source);
    expect(errors.map(error => error.message)).to.include.members([
      'Expected only one badge per Links Card product',
      'Links Card badge label must not be empty',
    ]);
    expect(parsed.card.links.every(link => link.badge === undefined)).to.equal(true);
  });
});

describe('LinksCard promo badge layout', () => {
  const stylesheet = new URL('../../../src/styles/styles.css', import.meta.url).href;
  let frame;
  let disconnect;
  afterEach(() => {
    disconnect?.();
    frame?.remove();
  });

  for (const variant of ['promo', 'new-features', 'new-features-dark']) {
    for (const hasDescription of [false, true]) {
      it(`gives ${variant} rows a subtle background without bolding a description-free link (${hasDescription ? 'with' : 'without'} description)`, async () => {
        const source = build(
          variant === 'promo' ? 'Save 50%' : 'New features',
          hasDescription ? 'Individual plan. Terms apply.' : '',
        );
        source.classList.replace('promo', variant);
        source.children[2].querySelector('p + p').remove();
        const { container } = render(source);
        frame = document.createElement('iframe');
        const loaded = new Promise(resolve => frame.addEventListener('load', resolve, { once: true }));
        frame.srcdoc = `<!doctype html><link rel="stylesheet" href="${stylesheet}">
          <nav class="localnav"><div class="feds-popup is-open">${container.innerHTML}</div></nav>`;
        document.body.append(frame);
        await loaded;
        const doc = frame.contentDocument;
        const [badgedRow, plainRow] = doc.querySelectorAll('.links-card-links > li');
        const title = badgedRow.querySelector('.links-card-links__item-content').firstElementChild;
        const style = element => frame.contentWindow.getComputedStyle(element);
        expect(style(badgedRow).backgroundColor).to.equal('rgb(248, 248, 248)');
        if (variant === 'new-features-dark') {
          const badgeStyle = style(badgedRow.querySelector('.feds-badge'));
          expect(badgeStyle.backgroundColor).to.equal('rgb(0, 0, 0)');
          expect(badgeStyle.color).to.equal('rgb(255, 255, 255)');
          expect(badgeStyle.borderTopColor).to.equal('rgb(0, 0, 0)');
          expect(badgeStyle.borderTopWidth).to.equal('1px');
        }
        expect(style(plainRow).backgroundColor).to.equal('rgba(0, 0, 0, 0)');
        const rowRect = badgedRow.getBoundingClientRect();
        const linkRect = badgedRow.querySelector('a').getBoundingClientRect();
        expect(linkRect.left - rowRect.left).to.equal(12);
        expect(rowRect.right - linkRect.right).to.equal(12);
        expect(style(badgedRow).paddingTop).to.equal('8px');
        expect(style(badgedRow).paddingBottom).to.equal('8px');
        expect(style(badgedRow).borderRadius).to.equal('8px');
        expect(style(badgedRow).display).to.equal('flex');
        expect(style(badgedRow).alignItems).to.equal('center');
        expect(style(badgedRow).gap).to.equal('8px');
        expect(style(badgedRow).alignSelf).to.equal('stretch');
        expect(style(plainRow).paddingInlineStart).to.equal('12px');
        expect(style(plainRow).paddingInlineEnd).to.equal('12px');
        expect(plainRow.querySelector('a').getBoundingClientRect().left)
          .to.equal(title.getBoundingClientRect().left);
        expect(style(title).fontWeight).to.equal(
          hasDescription ? '700' : style(plainRow.querySelector('a')).fontWeight,
        );
        if (!hasDescription) expect(style(title).fontWeight).not.to.equal('700');
      });
    }
  }

  for (const text of ['Save 50%', 'Saveuptosixtypercentonselectedindividualplans', 'New features', 'Newfeaturesavailableonselectedindividualplans']) {
    it(`positions "${text}" beside the product copy across viewports and text directions`, async () => {
      const source = build(text);
      const isWhite = text.startsWith('New');
      if (isWhite) source.classList.replace('promo', 'new-features');
      const { container } = render(source);
      for (const width of [375, 768, 1440]) {
        for (const rtl of [false, true]) {
          frame = document.createElement('iframe');
          frame.style.cssText = `width: ${width}px; height: 800px`;
          const loaded = new Promise(resolve => frame.addEventListener('load', resolve, { once: true }));
          frame.srcdoc = `<!doctype html><link rel="stylesheet" href="${stylesheet}">
            <nav class="localnav"><div class="feds-popup is-open" dir="${rtl ? 'rtl' : 'ltr'}" style="width: 280px">
              ${container.innerHTML}
            </div></nav>`;
          document.body.append(frame);
          await loaded;
          const doc = frame.contentDocument;
          disconnect = initBadgeWrapping(doc.body);
          const badge = doc.querySelector('.feds-badge');
          const anchor = badge.closest('a');
          const content = anchor.querySelector('.links-card-links__item-content');
          const badgeRect = badge.getBoundingClientRect();
          const contentRect = content.getBoundingClientRect();
          const regularLink = doc.querySelector('.links-card-links > li:nth-child(2) > a');
          const regularRect = regularLink.getBoundingClientRect();
          const style = frame.contentWindow.getComputedStyle(badge);
          const text = badge.querySelector('.feds-badge__text');
          const isWrapped = text.getBoundingClientRect().height
            > parseFloat(style.lineHeight) + 1;
          expect(style.paddingTop).to.equal(isWrapped ? '8px' : '0px');
          expect(style.paddingBottom).to.equal(isWrapped ? '8px' : '0px');
          expect(badgeRect.width).to.be.greaterThan(0);
          expect(badgeRect.height).to.be.at.least(24);
          if (text === 'Save 50%') expect(badgeRect.height).to.equal(24);
          expect(badge.scrollWidth).to.be.at.most(badge.clientWidth);
          expect(badge.scrollHeight).to.be.at.most(badge.clientHeight);
          expect(anchor.scrollWidth).to.be.at.most(anchor.clientWidth);
          if (rtl) {
            expect(badgeRect.right).to.be.at.most(contentRect.left);
            expect(regularRect.right).to.equal(contentRect.right);
          } else {
            expect(badgeRect.left).to.be.at.least(contentRect.right);
            expect(regularRect.left).to.equal(contentRect.left);
          }
          expect(style.borderRadius).to.equal('4.5px');
          expect(style.backgroundColor).to.equal(isWhite ? 'rgb(255, 255, 255)' : 'rgb(245, 199, 0)');
          expect(style.color).to.equal(isWhite ? 'rgba(0, 0, 0, 0.64)' : 'rgb(0, 0, 0)');
          expect(style.borderTopWidth).to.equal(isWhite ? '1px' : '0px');
          if (isWhite) expect(style.borderTopColor).to.equal('rgba(0, 0, 0, 0.08)');
          anchor.focus();
          expect(frame.contentWindow.getComputedStyle(badge).backgroundColor)
            .to.equal(isWhite ? 'rgb(255, 255, 255)' : 'rgb(245, 199, 0)');
          disconnect();
          frame.remove();
        }
      }
    });
  }
});
