import {useEffect, useState} from 'react';
import {Link, useNavigate} from 'react-router';
import {Image, Money, type MappedProductOptions} from '@shopify/hydrogen';
import type {ProductFragment} from 'storefrontapi.generated';
import {AddToCartButton} from '~/components/AddToCartButton';
import {useAside} from '~/components/Aside';
import {Breadcrumbs} from '~/components/Breadcrumbs';
import {swatchColor} from '~/lib/swatches';
import {PED_SOCKS_HANDLE, socksQuote} from '~/lib/jersey';

type Variant = ProductFragment['selectedOrFirstAvailableVariant'];

/**
 * The stat band, derived per garment rather than hardcoded.
 *
 * It used to read "100% Ring-Spun Cotton / 0 Plastic / 1 WK To Your Door /
 * 2014" on every product, contradicting the Specs card directly beneath it on
 * anything that isn't a cotton tee. "1 WK To Your Door" went too: a delivery
 * promise nobody had checked against real orders, replaced by free U.S.
 * shipping, which was verified against the store's delivery profiles (the
 * domestic zone's only rate is $0).
 *
 * Every card is a big value over a small label, so a card with no value renders
 * as a rule and a caption floating in a box 40px shorter than its neighbours —
 * which is exactly what "Heavyweight" did on every tee, and what the fabric line
 * did on the hoodie, jersey, shorts and long sleeves too. The old version built
 * the value by string surgery (`fabric.startsWith('100%') ? '100%' : ''`) and
 * handed the weight an empty value outright, so six of the eight garment kinds
 * shipped at least one broken card.
 *
 * A spec only earns a card here if it contains something genuinely short and
 * numeric — a percentage, an ounce weight, a size range. "Heavyweight" is a
 * word, not a figure, so it belongs in the spec table and the wear bullets
 * (where it already appears twice) rather than in a slot built for a number.
 * Nothing is invented to fill space: when a garment has fewer than two usable
 * figures the gap is taken by the 30-day return window, which is the store's
 * actual stated policy.
 */
function statsFor(kind: Kind): {value: string; label: string}[] {
  const specs = SPECS[kind];
  const spec = (key: string) => specs.find(([k]) => k === key)?.[1];
  const fromSpecs: {value: string; label: string}[] = [];

  // "100% ring-spun cotton" → 100% / RING-SPUN COTTON. A fabric without a stated
  // percentage ("Cotton-rich fleece") gets no card rather than a blank one.
  const pct = /^(\d+%)\s+(.+)$/.exec(specs[0][1]);
  if (pct) fromSpecs.push({value: pct[1], label: pct[2]});

  // "Lightweight, 3.8 oz" → 3.8 OZ / LIGHTWEIGHT. A bare "Heavyweight" has no
  // figure in it and is skipped.
  const weight = spec('Weight');
  const oz = weight ? /([\d.]+\s*oz)/i.exec(weight) : null;
  if (weight && oz) {
    const rest = weight.replace(oz[0], '').replace(/^[\s,]+|[\s,]+$/g, '');
    fromSpecs.push({
      value: oz[1].toUpperCase().replace(/\s+/g, ' '),
      label: rest || 'Fabric weight',
    });
  }

  // "S to 2XL" → S–2XL / SIZE RANGE, "One size" → ONE / SIZE.
  const sizes = spec('Sizes') ?? spec('Size') ?? spec('Fit');
  if (sizes && / to /i.test(sizes)) {
    fromSpecs.push({value: sizes.replace(/ to /i, '-'), label: 'Size range'});
  } else if (sizes && /^one size$/i.test(sizes)) {
    fromSpecs.push({value: 'One', label: 'Size'});
  }

  // Filler when a garment has fewer than two usable figures. It used to be
  // "30 Day / Returns", which advertised a return window on the product page of
  // gear that is printed and embroidered per order — inviting exactly the
  // outcome the store least wants. "Made to order" is true of every item here,
  // explains the production step, and reads as a reason to wait rather than a
  // reason to send it back.
  const head = fromSpecs.slice(0, 2);
  while (head.length < 2) head.push({value: 'Made', label: 'To order'});

  return [
    ...head,
    {value: 'Free', label: 'U.S. Shipping'},
    {value: '2014', label: 'Est. Key Biscayne'},
  ];
}

/**
 * The strip under the buy panel. It used to hard-code the same three claims on
 * every product — "Plastic-Free / 100% ring-spun cotton / Super-soft
 * heavyweight" — which was wrong on the bucket hat (organic cotton twill), the
 * shorts (lightweight woven) and, worst of all, the jersey: performance knit is
 * polyester, so the page claimed plastic-free directly above a synthetic
 * garment. Derived from SPECS now, the same source as the spec table.
 *
 * "Plastic-free" is only claimed where the fabric is stated as 100% natural.
 * Cotton-rich fleece is a blend and does not qualify.
 */
function trustBarFor(kind: Kind): string[] {
  const specs = SPECS[kind];
  const fabric = specs[0][1];
  const spec = (key: string) => specs.find(([k]) => k === key)?.[1];
  const second = spec('Weight');
  const out: string[] = [];
  if (/^100%/.test(fabric)) out.push('Plastic-free');
  out.push(fabric);
  if (second) out.push(second);
  else {
    const fit = spec('Fit');
    if (fit) out.push(`${fit} fit`);
  }
  return out;
}

/**
 * Sizes come back from the Storefront API in the order the values were created,
 * not the order anyone wears them. Printful added S to most of these products
 * after the others, so five of the six multi-size garments rendered
 * "M L XL 2XL S" — with the smallest size orphaned on a second row at the end.
 * (El Clásico Tee is the exception, and only because S happened to be created
 * first there, which is exactly why this cannot be left to the source order.)
 *
 * Shopify's admin shows them correctly, so there is nothing to fix there; the
 * ordering has to be imposed at render. Unknown values keep their original
 * relative position at the end rather than being dropped or guessed at.
 */
const SIZE_ORDER = [
  'xxxs', 'xxs', 'xs', 'extra small',
  's', 'small',
  'm', 'medium',
  'l', 'large',
  'xl', 'x-large', 'extra large',
  '2xl', 'xxl', '2x-large',
  '3xl', 'xxxl', '3x-large',
  '4xl', '5xl',
];
function sizeRank(name: string): number {
  const i = SIZE_ORDER.indexOf(name.trim().toLowerCase());
  return i === -1 ? Number.MAX_SAFE_INTEGER : i;
}
function sortedOptionValues<T extends {name: string}>(
  optionName: string,
  values: T[],
): T[] {
  if (!/size/i.test(optionName)) return values;
  // Every value has to be recognised before reordering — a partial match would
  // shuffle known sizes around unknown ones and make things worse.
  if (values.some((v) => sizeRank(v.name) === Number.MAX_SAFE_INTEGER)) {
    return values;
  }
  return [...values].sort((a, b) => sizeRank(a.name) - sizeRank(b.name));
}

const MOMENTS = [
  {id: 'm1', src: 'https://cdn.shopify.com/s/files/1/0548/8492/5487/files/20240609_PorElDeporteFinal_ACajiga-1207.jpg?v=1755704396&width=520', alt: 'Supporters together on match day'},
  {id: 'm2', src: 'https://cdn.shopify.com/s/files/1/0548/8492/5487/files/20240609_PorElDeporteFinal_ACajiga-856.jpg?v=1755701316&width=520', alt: 'Por El Deporte community'},
  {id: 'm3', src: 'https://cdn.shopify.com/s/files/1/0548/8492/5487/files/20241117_PorElDeporte_acajiga-693-2.jpg?v=1755707473&width=520', alt: 'Key Biscayne kickabout'},
  {id: 'm4', src: 'https://cdn.shopify.com/s/files/1/0548/8492/5487/files/20240609_PorElDeporteFinal_ACajiga-225.jpg?v=1755706151&width=520', alt: 'On the pitch in Miami'},
  {id: 'm5', src: 'https://cdn.shopify.com/s/files/1/0548/8492/5487/files/20240609_PorElDeporteFinal_ACajiga-687.jpg?v=1755706282&width=520', alt: 'Club supporters'},
  {id: 'm6', src: 'https://cdn.shopify.com/s/files/1/0548/8492/5487/files/20241117_PorElDeporte_acajiga-7.jpg?v=1755707182&width=520', alt: 'Weekend match'},
  {id: 'm7', src: 'https://cdn.shopify.com/s/files/1/0548/8492/5487/files/20241117_PorElDeporte_acajiga-483.jpg?v=1755707645&width=520', alt: 'Beyond the game'},
  {id: 'm8', src: 'https://cdn.shopify.com/s/files/1/0548/8492/5487/files/20241117_PorElDeporte_acajiga-808.jpg?v=1755707867&width=520', alt: 'Building community'},
];


/**
 * Shopify has no productType or tags set on any product, so the garment kind is
 * inferred from the title. Set real product types in admin and this can read
 * them instead (it would also fix the Shop page's title-derived category chips).
 */
type Kind =
  | 'hoodie'
  | 'tee'
  | 'longsleeve'
  | 'hoodedls'
  | 'hat'
  | 'tote'
  | 'jersey'
  | 'shorts'
  | 'socks';
function kindOf(title: string): Kind {
  const t = title.toLowerCase();
  // Order matters. A hooded long sleeve says both "hood" and "long sleeve", and
  // it is neither a hoodie (no fleece, no kangaroo pocket) nor a plain long
  // sleeve. Checking the compound cases before the single keywords keeps the
  // spec card honest — matched first, so "Artisan PED Hoodie" still lands on
  // 'hoodie' and a future plain long sleeve lands on 'longsleeve'.
  const longSleeve = /long[\s-]?sleeve/.test(t);
  const hooded = /hood/.test(t);
  if (longSleeve && hooded) return 'hoodedls';
  if (longSleeve) return 'longsleeve';
  if (hooded) return 'hoodie';
  if (t.includes('cap') || t.includes('bucket') || t.includes('hat')) return 'hat';
  if (t.includes('tote')) return 'tote';
  if (t.includes('jersey') || t.includes('kit')) return 'jersey';
  if (t.includes('short')) return 'shorts';
  if (t.includes('sock')) return 'socks';
  return 'tee';
}

/** Card 2: why you'll actually wear it. Short lines, not a wall of grey text. */
const WEAR: Record<Kind, string[]> = {
  socks: ['Orange island logo', 'Black or white', 'One size', 'Mix colors: any 3 pairs for $25'],
  tee: ['Heavyweight cotton that keeps its shape', 'Relaxed cut, true to size', 'Pre-shrunk, so it fits the same in a year', 'Soft enough for the flight home'],
  // Sun first, not cold. In Miami this is a sideline garment: the reason to
  // reach for long sleeves here is four hours under the sun, not the weather.
  hoodedls: ['Covers your arms when the sun is straight overhead', 'A hood without the weight of a hoodie', 'Light enough to keep on all afternoon', 'Goes straight over a tee at a night game'],
  longsleeve: ['Light enough to layer under anything', 'Long sleeves without the bulk', 'Side-seamed so it holds its shape', 'The one for a breezy night on the island'],
  hoodie: ['Brushed fleece inside, heavy outside', 'Roomy without swimming in it', 'Ribbed cuffs that stay put', 'The one you will reach for all winter'],
  hat: ['Organic cotton twill, no plastic', 'Broken in from the first wear', 'Holds its shape in the sun', 'Adjustable, fits most heads'],
  tote: ['Thick canvas with a flat bottom', 'Handles long enough for a shoulder', 'Takes a full shop or a full kit', 'Washes and keeps going'],
  jersey: ['Match-day fabric that breathes', 'Cut to move, not to cling', 'Colours that hold after the wash', 'The same one the team wears'],
  shorts: ['Light enough to forget you have them on', 'Deep pockets that hold a phone', 'Elastic waist, drawcord if you want it', 'Dries fast after a game'],
};

/** Card 3: the specs, tailored per garment. */
const SPECS: Record<Kind, [string, string][]> = {
  socks: [['Logo', 'Orange island logo'], ['Colors', 'Black / White'], ['Size', 'One size'], ['Price', '$10 per pair · Any 3 pairs for $25']],
  tee: [['Fabric', '100% ring-spun cotton'], ['Weight', 'Heavyweight'], ['Fit', 'Relaxed, pre-shrunk'], ['Collar', 'Double-needle'], ['Neck', 'Twill-taped'], ['Sizes', 'S to 2XL']],
  hoodedls: [['Fabric', '100% combed ring-spun cotton'], ['Weight', 'Lightweight, 3.8 oz'], ['Fit', 'Regular'], ['Hood', 'Unlined, no drawcord'], ['Construction', 'Side-seamed'], ['Sizes', 'S to 2XL']],
  longsleeve: [['Fabric', 'Combed ring-spun cotton'], ['Weight', 'Lightweight'], ['Fit', 'Regular'], ['Sleeves', 'Long, set-in'], ['Construction', 'Side-seamed'], ['Sizes', 'S to 2XL']],
  hoodie: [['Fabric', 'Cotton-rich fleece'], ['Weight', 'Heavyweight'], ['Fit', 'Relaxed'], ['Hood', 'Double-lined'], ['Pocket', 'Front kangaroo'], ['Sizes', 'S to 2XL']],
  hat: [['Fabric', '100% organic cotton twill'], ['Weight', '8 oz'], ['Panels', 'Six, unstructured'], ['Closure', 'Adjustable'], ['Certified', 'GOTS and OEKO-TEX'], ['Fit', 'One size']],
  tote: [['Fabric', '100% cotton canvas'], ['Weight', 'Heavyweight'], ['Base', 'Flat bottom'], ['Handles', 'Shoulder length'], ['Care', 'Machine wash cold'], ['Size', 'One size']],
  jersey: [['Fabric', 'Performance knit'], ['Fit', 'Athletic'], ['Crest', 'Embroidered'], ['Worn by', 'The club, every match day'], ['Care', 'Cold wash, hang dry'], ['Sizes', 'S to 2XL']],
  shorts: [['Fabric', 'Lightweight woven'], ['Fit', 'Athletic'], ['Waist', 'Elastic with drawcord'], ['Pockets', 'Side, deep'], ['Care', 'Machine wash cold'], ['Sizes', 'S to 2XL']],
};

/**
 * The description is authored as a punchy opening line followed by the story.
 * The opener becomes the subtitle under the product name; the rest fills the
 * first info card, which stops that column running twice as long as the others.
 */
function splitDescription(html: string): {lead: string; rest: string} {
  const strip = (x: string) =>
    x.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim();

  // Printful ships a whole description as ONE <p> (sometimes none at all) with
  // <br><br> between blocks and a run of "•" spec lines. The old parser only
  // understood <p> boundaries, so those products rendered two ways, both wrong:
  // a single <p> made the entire 300+ char spec dump the subtitle and left the
  // story card empty, and no <p> at all produced no subtitle whatsoever.
  // Normalising <br><br> to a block break and lifting the bullets into a real
  // list fixes both, and leaves hand-written multi-<p> descriptions untouched.
  const SEP = '\u0000';
  const blocks = (html || '')
    .replace(/<\/p\s*>/gi, SEP)
    .replace(/<p[^>]*>/gi, '')
    .replace(/(<br\s*\/?>\s*){2,}/gi, SEP)
    .split(SEP)
    .map((b) => b.trim())
    .filter(Boolean);
  if (!blocks.length) return {lead: '', rest: ''};

  const BULLET = /^\s*[•·\u25aa]/;
  let lead = '';
  const prose: string[] = [];
  const bullets: string[] = [];

  for (const block of blocks) {
    const lines = block
      .split(/<br\s*\/?>/i)
      .map((l) => l.trim())
      .filter(Boolean);
    for (const line of lines) {
      const plain = strip(line);
      if (!plain) continue;
      if (BULLET.test(plain)) {
        bullets.push(plain.replace(/^[•·\u25aa]\s*/, ''));
        continue;
      }
      if (!lead) lead = plain;
      else prose.push(line);
    }
  }

  const rest =
    prose.map((x) => `<p>${x}</p>`).join('') +
    (bullets.length
      ? `<ul class="pel-pdp__speclist">${bullets
          .map((b) => `<li>${b}</li>`)
          .join('')}</ul>`
      : '');
  return {lead, rest};
}

/**
 * Which colour, if any, a given product image belongs to.
 *
 * Shopify has no first-class link from a media item to an option value, so the
 * gallery showed every colour at once — pick Ivory on the Marado Tee and the
 * black and bay shots sat in the thumbnails beside it. Two signals, in order of
 * trust:
 *
 *  1. The image a colour's own variant points at. Authoritative, but Shopify
 *     only surfaces one variant image per colour, so it never covers a colour's
 *     second and third shots.
 *  2. The colour named in the image's alt text. That is exactly what alt text
 *     on a product mockup says ("Marado Tee in Bay, front"), and it picks up the
 *     rest of the set. Only counted when precisely one colour name matches, so
 *     an alt mentioning two colours attributes to neither.
 *
 * Anything left unattributed is treated as shared and always shown, which keeps
 * lifestyle shots and single-colour products working untouched.
 */
function imageColorMap(
  product: ProductFragment,
  colorNames: string[],
): Map<string, string> {
  const owner = new Map<string, string>();

  for (const option of product.options ?? []) {
    if (!/colou?r/i.test(option.name)) continue;
    for (const value of option.optionValues ?? []) {
      const id = value.firstSelectableVariant?.image?.id;
      if (id) owner.set(id, value.name);
    }
  }

  for (const image of product.images?.nodes ?? []) {
    if (!image.id || owner.has(image.id)) continue;
    const alt = (image.altText ?? '').toLowerCase();
    if (!alt) continue;
    const hits = colorNames.filter((name) =>
      new RegExp(`\\b${name.toLowerCase().replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}\\b`).test(alt),
    );
    if (hits.length === 1) owner.set(image.id, hits[0]);
  }

  return owner;
}

export function ProductPage({
  product,
  selectedVariant,
  productOptions,
}: {
  product: ProductFragment;
  selectedVariant: Variant;
  productOptions: MappedProductOptions[];
}) {
  const {open} = useAside();
  const navigate = useNavigate();
  const [qty, setQty] = useState(1);

  const variantImage = selectedVariant?.image;
  const baseImages = product.images?.nodes?.length ? product.images.nodes : [];
  // Always include the selected variant's image in the gallery — it can sit
  // beyond the fetched product media, in which case findIndex would miss it and
  // the stage would keep showing the wrong colour. Prepending guarantees the
  // gallery can follow the variant.
  const allImages =
    variantImage && !baseImages.some((im) => im.id === variantImage.id)
      ? [variantImage, ...baseImages]
      : baseImages.length
        ? baseImages
        : variantImage
          ? [variantImage]
          : [];

  // Show only the selected colour's photos. Falls back to the full set whenever
  // the filter would leave nothing, so a product whose media can't be attributed
  // behaves exactly as before.
  const colorNames = (product.options ?? [])
    .filter((o) => /colou?r/i.test(o.name))
    .flatMap((o) => (o.optionValues ?? []).map((v) => v.name));
  const selectedColor = selectedVariant?.selectedOptions?.find((o) =>
    /colou?r/i.test(o.name),
  )?.value;
  const images = (() => {
    if (!selectedColor || colorNames.length < 2) return allImages;
    const owner = imageColorMap(product, colorNames);
    const kept = allImages.filter((im) => {
      const c = im.id ? owner.get(im.id) : undefined;
      return !c || c === selectedColor;
    });
    return kept.length ? kept : allImages;
  })();
  const [activeImg, setActiveImg] = useState(0);

  // Keep the gallery in sync with the selected variant: when the shopper picks a
  // different color/variant, jump the stage to that variant's image.
  const variantImageId = variantImage?.id;
  const variantIndex = variantImageId
    ? images.findIndex((im) => im.id === variantImageId)
    : -1;
  useEffect(() => {
    if (variantIndex >= 0) setActiveImg(variantIndex);
  }, [variantImageId, variantIndex]);

  const main = images[activeImg] ?? variantImage ?? images[0];
  const kind = kindOf(product.title);
  const {lead, rest} = splitDescription(product.descriptionHtml ?? '');

  const isSocks = product.handle === PED_SOCKS_HANDLE;
  const sockQuote = isSocks && selectedVariant
    ? socksQuote([{color: selectedColor ?? '', quantity: qty}], [selectedVariant])
    : null;
  const available = Boolean(selectedVariant?.availableForSale);
  const unitAmount = Number(selectedVariant?.price?.amount ?? 0);
  const currencyCode = selectedVariant?.price?.currencyCode ?? 'USD';
  // Real total: keep cents and honor the variant's currency (was `$${…toFixed(0)}`
  // which rounded $29.99 → "$30" and hardcoded the dollar sign).
  const totalMoney = sockQuote?.total ?? {amount: (unitAmount * qty).toFixed(2), currencyCode};

  return (
    <div className="pel-pdp">
      <Breadcrumbs
        items={[
          {name: 'Home', href: '/'},
          {name: 'Shop', href: '/collections/all-products'},
          {name: product.title},
        ]}
      />
      <section className="pel-pdp__main">
        {/* Gallery */}
        <div className="pel-pdp__gallery">
          <div className="pel-pdp__stage">
            {/* The PDP's LCP element — must not be lazy. Hydrogen's <Image>
                defaults to loading="lazy", which delays the largest paint until
                after the browser has laid the page out. */}
            {main ? (
              <Image
                data={main}
                sizes="(min-width: 60em) 640px, 100vw"
                loading="eager"
              />
            ) : null}
          </div>
          {images.length > 1 ? (
            <div className="pel-pdp__thumbs">
              {images.slice(0, 4).map((img, i) => (
                <button
                  key={img.id ?? i}
                  type="button"
                  className={`pel-pdp__thumb${i === activeImg ? ' is-active' : ''}`}
                  aria-label={`View image ${i + 1}`}
                  onClick={() => setActiveImg(i)}
                >
                  <Image data={img} sizes="160px" />
                </button>
              ))}
            </div>
          ) : null}
        </div>

        {/* Stat cards */}
        <div className="pel-pdp__stats" data-reveal>
          {statsFor(kind).map((s) => (
            <div key={s.label} className="pel-pdp__stat">
              <div
                className="pel-pdp__stat-value"
                data-len={s.value.length > 4 ? 'long' : undefined}
              >
                {s.value}
              </div>
              <div className="pel-pdp__stat-rule" />
              <div className="pel-pdp__stat-label">{s.label}</div>
            </div>
          ))}
        </div>

        {/* Buy panel */}
        <div className="pel-pdp__buy">
          <h1 className="pel-pdp__title">{product.title}</h1>
          {lead ? <p className="pel-pdp__lead">{lead}</p> : null}
          <div className="pel-pdp__price">
            {selectedVariant?.price ? <Money data={selectedVariant.price} /> : null}
            {selectedVariant?.compareAtPrice ? (
              <s className="pel-pdp__compare">
                <Money data={selectedVariant.compareAtPrice} />
              </s>
            ) : null}
          </div>

          {productOptions.map((option) => {
            if (option.optionValues.length === 1 || (isSocks && option.name === 'Pack')) return null;
            const isColor = option.name.toLowerCase().includes('color');
            return (
              <div key={option.name} className="pel-pdp__opt">
                <div className="pel-pdp__opt-label">{option.name}</div>
                <div className={isColor ? 'pel-pdp__swatches' : 'pel-pdp__sizes'}>
                  {sortedOptionValues(option.name, option.optionValues).map((value) => {
                    const {name, handle, variantUriQuery, selected, available: avail, exists, isDifferentProduct, swatch} = value;
                    const cls = isColor
                      ? `pel-pdp__swatch${selected ? ' is-active' : ''}`
                      : `pel-pdp__size${selected ? ' is-active' : ''}`;
                    // Only draw a dot when we actually know the colour. Painting
                    // an unknown one with a neutral fallback is worse than no
                    // dot: it tells the customer the garment is that colour.
                    const dot = isColor ? swatchColor(name, swatch) : null;
                    const inner = isColor ? (
                      <>
                        {dot ? (
                          <span
                            className="pel-pdp__swatch-dot"
                            style={{background: dot}}
                          />
                        ) : null}
                        <span className="pel-pdp__swatch-name">{name}</span>
                      </>
                    ) : (
                      name
                    );
                    if (isDifferentProduct) {
                      return (
                        <Link
                          key={option.name + name}
                          className={cls}
                          prefetch="intent"
                          preventScrollReset
                          replace
                          to={`/products/${handle}?${variantUriQuery}`}
                          style={{opacity: avail ? 1 : 0.3}}
                          aria-disabled={!avail}
                          title={avail ? undefined : `${name} is sold out`}
                        >
                          {inner}
                        </Link>
                      );
                    }
                    return (
                      <button
                        key={option.name + name}
                        type="button"
                        className={cls}
                        disabled={!exists}
                        style={{opacity: avail ? 1 : 0.35}}
                        onClick={() => {
                          if (!selected) {
                            void navigate(`?${variantUriQuery}`, {
                              replace: true,
                              preventScrollReset: true,
                            });
                          }
                        }}
                      >
                        {inner}
                      </button>
                    );
                  })}
                </div>
              </div>
            );
          })}

          {/* Swapped with the fabric strip, which now sits below the button. The
              line about funding the club belongs next to the decision; the
              material claims read as a footnote, not a banner over the CTA. */}
          <p className="pel-pdp__note">
            {isSocks
              ? 'One size. $10 per pair, or any 3 pairs for $25. Mix black and white; savings apply automatically in your cart.'
              : 'Every order helps pay for the next match.'}
          </p>
          {sockQuote?.savings && (
            <p className="pel-pdp__note">You save <Money data={sockQuote.savings} as="span" /> on these pairs.</p>
          )}

          <div className="pel-pdp__cart">
            <div className="pel-pdp__qty">
              <button type="button" aria-label="Decrease quantity" onClick={() => setQty((q) => Math.max(1, q - 1))}>
                &minus;
              </button>
              <span>{qty}</span>
              <button type="button" aria-label="Increase quantity" onClick={() => setQty((q) => q + 1)}>
                +
              </button>
            </div>
            <AddToCartButton
              className="pel-pdp__cta"
              disabled={!available}
              onClick={() => open('cart')}
              lines={
                selectedVariant
                  ? [
                      {
                        merchandiseId: selectedVariant.id,
                        quantity: qty,
                        ...(isSocks ? {attributes: [{key: 'Order type', value: 'Preorder'}]} : {}),
                        // Without selectedVariant, useOptimisticCart has no product
                        // data to build a pending line from, so the drawer opened
                        // on "Your cart is empty" for ~900ms after every add.
                        selectedVariant,
                      },
                    ]
                  : []
              }
            >
              {available ? (
                <>
                  Add to Cart <Money data={totalMoney} as="span" />
                </>
              ) : (
                'Sold Out'
              )}
            </AddToCartButton>
          </div>

          <ul className="pel-pdp__fabric" data-reveal>
            {trustBarFor(kind).map((claim) => (
              <li key={claim}>{claim}</li>
            ))}
          </ul>
        </div>
      </section>

      {/* Info cards */}
      <section className="pel-pdp__info" id="pdp-details" data-reveal-stagger>
        <div className="pel-pdp__card" data-reveal-item data-dy="26">
          <h2 className="pel-pdp__card-title">The Story</h2>
          {rest ? (
            <div
              className="pel-pdp__card-body"
              dangerouslySetInnerHTML={{__html: rest}}
            />
          ) : (
            <p className="pel-pdp__card-body">
              Club gear made by people who actually play. Wear it to the game or
              anywhere else.
            </p>
          )}
          <div className="pel-pdp__card-foot">
            <div>Est. 2014 Key Biscayne</div>
            <div>Every order pays for the next match</div>
          </div>
        </div>

        <div className="pel-pdp__card" data-reveal-item data-dy="26">
          <h2 className="pel-pdp__card-title">Why You&rsquo;ll Live In It</h2>
          <ul className="pel-pdp__wear">
            {WEAR[kind].map((line) => (
              <li key={line}>
                <svg width="15" height="15" viewBox="0 0 100 100" aria-hidden="true">
                  <path d="M50 0C54 30 70 46 100 50C70 54 54 70 50 100C46 70 30 54 0 50C30 46 46 30 50 0Z" fill="currentColor" />
                </svg>
                <span>{line}</span>
              </li>
            ))}
          </ul>
        </div>

        <div className="pel-pdp__card" data-reveal-item data-dy="26">
          <h2 className="pel-pdp__card-title">The Specs</h2>
          <div className="pel-pdp__specs">
            {SPECS[kind].map(([k, v]) => (
              <div key={k} className="pel-pdp__spec">
                <span className="pel-pdp__spec-k">{k}</span>
                <span className="pel-pdp__spec-v">{v}</span>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Beyond the Game */}
      <section className="pel-pdp__beyond" aria-label="Community moments">
        <div className="pel-pdp__moments">
          <div className="pel-pdp__moments-track">
            {[
              ...MOMENTS.map((m) => ({...m, key: `a-${m.id}`, dup: false})),
              ...MOMENTS.map((m) => ({...m, key: `b-${m.id}`, dup: true})),
            ].map((m) => (
              <div key={m.key} className="pel-pdp__moment" data-scroll-parallax data-speed="18">
                {/* The strip renders these at roughly 352x440 on desktop and
                    240x300 on mobile; they were all fixed at width=800, which
                    made this one decorative band 707 KB. */}
                <img
                  src={m.src}
                  srcSet={`${m.src.replace('width=520', 'width=360')} 360w, ${m.src} 520w, ${m.src.replace('width=520', 'width=760')} 760w`}
                  sizes="(min-width: 60em) 360px, 45vw"
                  alt={m.dup ? '' : m.alt}
                  loading="lazy"
                  decoding="async"
                />
              </div>
            ))}
          </div>
        </div>
      </section>
    </div>
  );
}
