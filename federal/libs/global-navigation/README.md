Make sure to run `npm i` in the root of the project to get the pre-commit hook installed.

Component click handlers live in `src/PostRendering/ClickListeners/`, split into
skip-link, tabs, popup animations, and links-card modules.
`src/PostRendering/ClickListeners.ts` remains the initialization entry point and
combines the skip-link and tab cleanup callbacks.

`npm run build` and `npm run dev` stop with an error if dependencies are
missing or out of date. Use Node 22 and run `npm ci` to update them.

After navigation initialization, `window.feds.nav.getGnavHeight()` returns the
current navigation height, including visible breadcrumbs or the compact local
navigation row. Call it when measuring rather than caching the result.
Federal temporarily exposes this method directly; the host can own the
assignment later.

To disable automatic active-link highlighting in C2 navigation, append
`#_noActiveItem` to the `gnav-source` URL, matching legacy Milo:

```text
/federal/site-redesign/gnav#_noActiveItem
```

This applies to both global navigation and localnav. Without the marker,
URL-based active-link detection is unchanged. The marker does not change
link destinations or localnav click behavior.

Like C1 navigation, top-level primary and secondary CTAs are excluded from
active-link detection, as are pinned and product-entry CTAs in the toolbar.
Inside dropdowns and mega-menus, matching links (including CTAs, promo-card
CTAs, and image-panel buttons) can mark their containing menu active.
Ordinary navigation links remain eligible.

At compact and mobile widths, all top-level primary and secondary CTAs stay
in the toolbar alongside the pinned telephone while space permits. CTA order
matches the authored navigation. The CTA group (including its internal gaps)
is measured as a whole; when the toolbar no longer fits, the pinned controls
are hidden and their original menu entries remain available.

Top-level primary CTAs (bold links) use a theme-dependent white or black fill
by default. Append `#_button-blue` to the CTA's URL in the gnav document to
use the standard Adobe blue fill instead, for example
`https://www.adobe.com/buy#_button-blue`. The blue fill stays the same in
every theme and state, including dark and light fonts, scrolled, compact,
open menus, the mobile drawer and localnav, and it applies to the pinned
toolbar copy. The suffix is set per navigation source; there is no page-level
metadata override.

Small promo card CTAs (including M@S/OST CTAs) use a solid white fill by
default. Append `#_button-transparent` to the CTA's URL to use the
transparent, outlined fill instead, for example
`https://www.adobe.com/products#_button-transparent`. Use it when the white
button doesn't stand out against a light background image. The suffix
composes with `#_blank` and `#_hide-when-registered`.
White CTAs follow the knockout button colors: near-white on hover, light gray
when pressed, and white on keyboard focus with a blue focus ring. The border
stays white and the text stays black. Disabled white CTAs use 48% opacity.

Open C2 navigation menus close when the page scrolls, including when already
past the header's scroll threshold. Scrolling inside a dropdown or compact
navigation drawer does not dismiss it.
Opening a menu cancels any existing Lenis smooth-scroll momentum at the current
page position, so the first click stays open. A queued scroll event at that same
position is ignored; subsequent page movement still dismisses the menu.
The expanded localnav bar also closes on page scroll. It does not lock page
scrolling unless a submenu is open; full navigation drawers and submenus
retain their scroll lock.

For a yellow promotional badge, author a `Product Card (promo)` block. Use
the existing badge cell (first cell of the second row) for localized text such
as `Save 55%` or `Save up to 60%`. Only its first non-empty paragraph is used,
so each promo tile has one badge. The cell also accepts inline M@S field or OST
links, using the same commerce resolution as the tile description; discounts
are not calculated or hardcoded by navigation. Unmarked product cards retain
their existing outlined and bold/filled badge styles.
The badge cell can contain bare text or paragraph-wrapped content; a single
authored paragraph does not need an explicit `<p>` wrapper in the source HTML.
The generated block must have `class="product-card promo"` for the yellow
variant; `class="product-card"` alone keeps the existing badge style.

Author the applicable plan, offer duration and approved legal copy in the
tile description, and show the offer on its destination page. The promo
variant does not select eligible products, markets or audiences or enable a
rollout; those remain content and campaign decisions.

For the same Save badge in a localnav product column, use a two-column
`Links Card (promo)` table. Keep the existing heading row, then author one
product per row: its product link and description in separate paragraphs in
the left cell, and its badge text in the right cell. Leave the right cell
empty for products without a badge. Both bare text and paragraphs work;
only the first non-empty badge paragraph is used. M@S/OST field links are
also supported in the badge cell. Unmarked `Links Card` blocks are unchanged.

| Links Card (promo) | |
| --- | --- |
| **Featured Products** (Heading 2) | |
| [Photoshop](https://www.adobe.com/products/photoshop.html)<br><br>Individual plan. Save 50% for the first 12 months. Terms apply. | Save 50% |
| [Premiere](https://www.adobe.com/products/premiere.html)<br><br>Video editing and production. | |

Use actual separate paragraphs, not soft line breaks, between each product
link and description. Keep footer CTAs in their existing row with the badge
cell empty. No changes to the parent localnav block or link URLs are needed.

Existing single-cell Links Cards do not need to be split into product rows.
In a `Links Card (promo)` or `Links Card (new-features)` block, put a
`Badge: Save 50%` or `Badge: New features` paragraph immediately
after a product's description. Alternatively, end the description paragraph
with a line break followed by a plain-text marker. Only the marked badge is
extracted; other text paragraphs and unmarked line breaks keep their existing
behavior.

To select the variant per entry without changing the block name, use
`Badge (promo): Save 50%` or `Badge (new-features): New features`.
Plain `Badge:` text in an unmarked Links Card is not treated as metadata.
A standalone badge paragraph can include M@S inline field or OST links,
with optional plain text around them. Every link in that paragraph must be
a supported commerce field; the `Badge:` marker itself must stay outside
the link. This also works immediately after a product with no description.
Commerce markers embedded after `<br>` inside a description are not
supported; use a separate paragraph or the badge-column format instead.
A product can have only one badge.
Multiple consecutive badge markers for the same product report an authoring
error and render no badge; the product description is retained without the
badge metadata.

```html
<h2>Products</h2>
<p><a href="/products/photoshop.html">Photoshop</a></p>
<p>Individual offer. Terms apply.</p>
<p>Badge (promo): Save 50%</p>
<p><a href="/products/illustrator.html">Illustrator</a></p>
<p>Vector graphics and illustration.<br>Badge (new-features): New features</p>
```

For a commerce-driven badge, replace `COMMERCE_FIELD_URL` below with the
actual inline M@S field or OST URL:

```html
<p><a href="/products/photoshop.html">Photoshop</a></p>
<p>Individual offer. Terms apply.</p>
<p>Badge (promo): <a href="COMMERCE_FIELD_URL">Offer badge</a></p>
```

For the white "New features" badge, use `Product Card (new-features)` or
`Links Card (new-features)` with the same badge cells as above. These emit
`feds-new-features-badge`; yellow Save badges emit `feds-promo-badge`.
The white variant has a 24px single-line height, 8px horizontal padding,
a 4.5px radius, a 1px black/8% border, and the subtle-content text token.
Long localized labels can wrap without clipping. Wrapped labels receive
8px top/bottom padding; single-line badges keep their 24px height.
Wrapping is detected automatically when menus become visible, resize, or
commerce content changes. Badge style is explicit and never inferred from
the localized text.
Badges containing only commerce fields stay invisible, with layout space
reserved, until non-empty content resolves. Empty or failed fields leave the
badge hidden. Static labels and labels mixing static text with fields keep
their existing display behavior.

For the black background and white text treatment, use
`Product Card (new-features-dark)` or `Links Card (new-features-dark)`.
This emits `feds-new-features-dark-badge` and keeps the white variant's
typography, sizing and wrapping, including a 1px border colored black.
In a single-cell Links Card, use
`Badge (new-features-dark): New features`; in an opted-in table, use
`new-features-dark` in the optional per-row variant column. This treatment
is explicitly authored, not automatically selected based on other badges.

To mix yellow and white badges in one Links Card, add an optional third
column containing `promo` or `new-features` for each product row. A blank
third cell uses the block's variant. Keep heading and footer variant cells
empty. Existing two-column promo authoring is unchanged.

| Links Card (promo) | | |
| --- | --- | --- |
| **Featured Products** (Heading 2) | | |
| [Photoshop](https://www.adobe.com/products/photoshop.html)<br><br>Individual offer. Terms apply. | Save 50% | promo |
| [Illustrator](https://www.adobe.com/products/illustrator.html)<br><br>Vector graphics and illustration. | New features | new-features |

Like C1, the minimized promo bar is shown only once its commerce (M@S/OST)
content has resolved, with no other delay. It appears complete at its final
height, so raw authored links never flash and the page shifts only once. After
5 seconds it is shown anyway, and any commerce links still unresolved are
removed. Maximized variants keep their 1-second delayed reveal.

Hosts can pass `shouldBlockLink(element)` to `main` to omit navigation links,
such as Milo's KR free-trial restriction. Matching C1, top-level dropdowns
(checked by title), links, CTAs and the product entry CTA are omitted before
rendering, so menus, the pinned CTA and localnav only see allowed items. Links
inside menus and promo CTAs are checked when rendered, before modal and
commerce decoration; wrappers left empty are removed up to their list item.
Brand, breadcrumb and promo copy links are not checked. If the policy throws,
the element is kept.
