import {useMemo, useState} from 'react';
import {Link} from 'react-router';
import {Image, Money} from '@shopify/hydrogen';
import type {ShopProductFragment} from 'storefrontapi.generated';
import {AddToCartButton} from '~/components/AddToCartButton';
import {useAside} from '~/components/Aside';
import {Breadcrumbs} from '~/components/Breadcrumbs';
import {JerseyPhotos} from '~/components/product/JerseyPhotos';
import {JERSEY_HANDLE, JERSEY_STYLES} from '~/lib/jersey';

const BANNER_IMG =
  'https://cdn.shopify.com/s/files/1/0548/8492/5487/files/20240609_PorElDeporteFinal_ACajiga-1216.jpg?v=1755705211&width=2000';

// The store doesn't consistently set productType, so derive a category from the
// product title (matching how the design groups: Tees / Jerseys / Hoodies / etc.).
function categoryOf(p: ShopProductFragment): string {
  if (p.productType) return p.productType;
  const t = p.title.toLowerCase();
  if (t.includes('jersey') || t.includes('kit')) return 'Jerseys';
  if (t.includes('hoodie')) return 'Hoodies';
  if (t.includes('tote')) return 'Totes';
  if (t.includes('cap') || t.includes('bucket') || t.includes('hat')) return 'Hats';
  if (t.includes('short')) return 'Shorts';
  if (t.includes('sock')) return 'Socks';
  if (t.includes('tee') || t.includes('shirt')) return 'Tees';
  return 'Gear';
}

const VALUES = [
  {
    n: '01',
    t: 'Community',
    b: 'A place to play, watch, and hang out. We have been putting on games and events in Miami since 2014.',
  },
  {
    n: '02',
    t: 'Respect',
    b: 'Play hard, shake hands after. We look after our teammates and the people we play against.',
  },
  {
    n: '03',
    t: 'Lifestyle',
    b: 'Football, the beach, and gear you can wear all week. That is pretty much the whole idea.',
  },
];

export function ShopPage({
  title,
  image,
  products,
}: {
  title: string;
  image?: string | null;
  products: ShopProductFragment[];
}) {
  const [filter, setFilter] = useState('All');

  const categories = useMemo(() => {
    const types = new Set<string>();
    products.forEach((p) => types.add(categoryOf(p)));
    return ['All', ...Array.from(types).sort()];
  }, [products]);

  const visible =
    filter === 'All'
      ? products
      : products.filter((p) => categoryOf(p) === filter);

  return (
    <div className="pel-shop">
      <section
        className="pel-shop__banner"
        style={{backgroundImage: `url(${image || BANNER_IMG})`}}
        aria-label={title}
      >
        <div className="pel-shop__banner-overlay" />
        <div className="pel-shop__banner-inner">
          <div className="pel-shop__eyebrow">
            {products.length
              ? `Shop All • ${products.length} Styles`
              : 'Coming Soon'}
          </div>
          {/* The collection's own name, not "Gear Up." on all four — that left
              every collection page with an identical heading and no indication
              of which one you were looking at. */}
          <h1 className="pel-shop__title">{title}</h1>
          <p className="pel-shop__sub">
            {/* Two collections hold no products. Telling someone to "grab your
                favorites" above an empty shelf reads as a broken page rather
                than one that hasn't been filled yet. */}
            {products.length
              ? 'Official jerseys and everyday gear from our Key Biscayne community. Find something to make your own.'
              : "This one isn't stocked yet. Everything we do make is in the shop."}
          </p>
        </div>
      </section>

      {/* Under the banner, not above it. A trail stacked on top of a full-bleed
          hero reads as a stray line before the page has introduced itself. */}
      <Breadcrumbs items={[{name: 'Home', href: '/'}, {name: title}]} />

      <section className="pel-shop__filter">
        <div className="pel-shop__filter-inner">
          <div className="pel-shop__count">
            <span>{visible.length}</span> Products
          </div>
          {categories.length > 1 ? (
            <div className="pel-shop__chips">
              {categories.map((cat) => (
                <button
                  key={cat}
                  type="button"
                  className={`pel-chip${cat === filter ? ' is-active' : ''}`}
                  onClick={() => setFilter(cat)}
                >
                  {cat}
                </button>
              ))}
            </div>
          ) : null}
        </div>
      </section>

      <section className="pel-shop__grid-wrap" aria-label="Products">
        {visible.length ? (
          <div className="pel-shop__grid">
            {visible.map((product) => (
              <ShopCard key={product.id} product={product} />
            ))}
          </div>
        ) : (
          <div className="pel-shop__empty">
            <p className="pel-shop__empty-title">Nothing here yet.</p>
            <p className="pel-shop__empty-sub">
              {filter === 'All'
                ? 'Nothing here right now. Check back soon.'
                : `No ${filter.toLowerCase()} in this collection yet.`}
            </p>
            {filter === 'All' ? (
              <Link to="/collections/all-products" className="pel-btn-outline">
                Browse all gear
              </Link>
            ) : (
              <button
                type="button"
                className="pel-btn-outline"
                onClick={() => setFilter('All')}
              >
                Show all styles
              </button>
            )}
          </div>
        )}
      </section>

      <section className="pel-values" aria-label="Core values">
        <div className="pel-values__inner">
          <div className="pel-values__eyebrow" data-reveal>
            What Por El Deporte Is About
          </div>
          <div className="pel-values__grid">
            {VALUES.map((v) => (
              <div key={v.n} className="pel-value" data-reveal>
                <div className="pel-value__n">{v.n}</div>
                <h3 className="pel-value__t">{v.t}</h3>
                <p className="pel-value__b">{v.b}</p>
              </div>
            ))}
          </div>
        </div>
      </section>
    </div>
  );
}

function ShopCard({product}: {product: ShopProductFragment}) {
  const {open} = useAside();
  const isJersey = product.handle === JERSEY_HANDLE;
  const to = `/products/${product.handle}`;
  const variant = product.selectedOrFirstAvailableVariant;
  const min = product.priceRange.minVariantPrice;
  const max = product.priceRange.maxVariantPrice;
  const varies = min.amount !== max.amount;
  // Products with a real choice (size/color) can't be blind-added — the "+"
  // takes the shopper to the PDP to pick. Single-variant items quick-add.
  const needsChoice = product.options.some((o) => o.optionValues.length > 1);
  const plusIcon = (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" aria-hidden="true">
      <path d="M12 5v14M5 12h14" />
    </svg>
  );

  return (
    <div className="pel-shopcard">
      <Link className="pel-shopcard__link" to={to}>
        <div className="pel-shopcard__well">
          {isJersey ? (
            <>
              <span className="pel-shopcard__badge">Coming soon</span>
              <JerseyPhotos
                styles={[JERSEY_STYLES[0]]}
                view="front"
                sizes="(min-width: 48em) 258px, 45vw"
              />
            </>
          ) : product.featuredImage ? (
            <Image
              data={product.featuredImage}
              className="pel-shopcard__img"
              sizes="(min-width: 48em) 258px, 45vw"
              loading="lazy"
            />
          ) : null}
        </div>
        <div className="pel-shopcard__meta">
          <div className="pel-shopcard__cat">{categoryOf(product)}</div>
          <h3 className="pel-shopcard__name">{product.title}</h3>
          <div className="pel-shopcard__price">
            {isJersey ? (
              'Preorders closed'
            ) : (
              <>
                {varies ? <span>From&nbsp;</span> : null}
                <Money data={min} />
              </>
            )}
          </div>
        </div>
      </Link>
      {isJersey ? null : needsChoice ? (
        <Link
          className="pel-shopcard__add"
          to={to}
          aria-label={`Choose options for ${product.title}`}
        >
          {plusIcon}
        </Link>
      ) : variant?.availableForSale ? (
        <AddToCartButton
          className="pel-shopcard__add"
          ariaLabel={`Add ${product.title} to cart`}
          onClick={() => open('cart')}
          lines={[{merchandiseId: variant.id, quantity: 1, selectedVariant: variant}]}
        >
          {plusIcon}
        </AddToCartButton>
      ) : null}
    </div>
  );
}
