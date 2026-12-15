import {Suspense} from 'react';
import {Await, Link, useLoaderData} from 'react-router';
import type {Route} from './+types/_index';
import {ProductRail, ProductRailSkeleton} from '~/components/home/ProductRail';
import {RackHero} from '~/components/home/RackHero';
import {loadRack} from '~/lib/rack.server';
import {JERSEY_HANDLE} from '~/lib/jersey';
import rackStyles from '~/styles/rack.css?url';
import {About} from '~/components/home/About';
import {InstagramFeed} from '~/components/home/InstagramFeed';
import {AsSeenOn} from '~/components/home/AsSeenOn';
import {PelMarquee} from '~/components/PelMarquee';
import {seoMeta, siteOrigin} from '~/lib/seo';
import {HERO_SRC, HERO_SRCSET} from '~/lib/hero';

export const links: Route.LinksFunction = () => [
  {rel: 'stylesheet', href: rackStyles},
];

export const meta: Route.MetaFunction = ({matches}) => {
  const origin = siteOrigin(matches);
  return [
    ...seoMeta({
      // The title is the club's own line rather than a category phrase. That
      // deliberately gives up the "miami soccer apparel" keyword — a term this
      // brand was never going to outrank the sportswear giants for, and one that
      // sounded like a supplier rather than a club. It does mean the title no
      // longer says we sell anything, so the description has to: it now carries
      // the products, the place and the year.
      title: 'Por El Deporte | Football, Friends, Key Biscayne',
      description:
        'Meet the Key Biscayne soccer community behind Por El Deporte. Shop our clothes, see photos from our games and events, and organize your next match with our app.',
      url: origin || undefined,
      image:
        'https://cdn.shopify.com/s/files/1/0548/8492/5487/files/20241117_PorElDeporte_acajiga-26.jpg?v=1755707174&width=1200',
    }),
    // Site-level structured data. The PDP already emits schema.org/Product; the
    // homepage is where Google looks for who the brand IS — Organization drives
    // the knowledge panel and the logo shown beside the site in results, and
    // WebSite + SearchAction is what makes a sitelinks search box possible.
    // The logo must be a square >=112px on a URL Google can crawl, which is why
    // it points at the icon we ship rather than the 100x122 shop logo.
    {
      'script:ld+json': {
        '@context': 'https://schema.org',
        '@type': 'Organization',
        name: 'Por El Deporte',
        alternateName: 'Por El Deporte FC',
        url: origin || undefined,
        logo: origin ? `${origin}/icon-512.png` : undefined,
        description:
          'A soccer community from Key Biscayne, Florida. We play together, host events, design clothes and make an app for organizing games.',
        foundingDate: '2014',
        address: {
          '@type': 'PostalAddress',
          addressLocality: 'Key Biscayne',
          addressRegion: 'FL',
          addressCountry: 'US',
        },
        // A reachable support address is a basic trust signal for a store, and
        // Google uses it for the knowledge panel. This is the shop's own
        // contactEmail from Shopify settings, not a personal one.
        email: 'contact@poreldeporte.com',
        contactPoint: {
          '@type': 'ContactPoint',
          contactType: 'customer support',
          email: 'contact@poreldeporte.com',
          availableLanguage: ['English', 'Spanish'],
        },
        sameAs: ['https://www.instagram.com/poreldeporte/'],
      },
    },
    {
      'script:ld+json': {
        '@context': 'https://schema.org',
        '@type': 'WebSite',
        name: 'Por El Deporte',
        url: origin || undefined,
        potentialAction: {
          '@type': 'SearchAction',
          target: {
            '@type': 'EntryPoint',
            urlTemplate: `${origin}/search?q={search_term_string}`,
          },
          'query-input': 'required name=search_term_string',
        },
      },
    },
  ];
};

const RAIL_COLLECTION_HANDLE = 'all-products';
const PALMAS_HANDLE = 'kit-launch';
const GEAR_ORDER = [
  'artisan-ped-hoodie',
  'por-el-deporte-cap',
  'cafe-tote',
  'ped-socks',
];

export async function loader({context}: Route.LoaderArgs) {
  // Start both requests together. Only the rack blocks the first paint.
  const rack = loadRack(context.storefront).catch((error: unknown) => {
    console.error('Unable to load the All Tees rack', error);
    return [];
  });
  const catalog = context.storefront
    .query(HOME_RAIL_QUERY, {
      variables: {
        handle: RAIL_COLLECTION_HANDLE,
        first: 50,
      },
      cache: context.storefront.CacheShort(),
    })
    .catch((error: Error) => {
      // Never throw from deferred data — the page should still render.
      console.error(error);
      return null;
    });

  const pieces = await rack;
  // The Palmas kit has its own link by the video. Leave the closed club
  // jersey on its product page. New gear follows the featured items in
  // collection order, without repeating anything already on the rack.
  const skip = new Set([
    JERSEY_HANDLE,
    PALMAS_HANDLE,
    ...pieces.map((p) => p.handle),
  ]);
  const rank = (handle: string) => {
    const index = GEAR_ORDER.indexOf(handle);
    return index < 0 ? GEAR_ORDER.length : index;
  };
  const railProducts = catalog.then((data) =>
    (data?.collection?.products.nodes ?? [])
      .filter(
        (item) =>
          !skip.has(item.handle) &&
          item.featuredImage &&
          item.selectedOrFirstAvailableVariant?.availableForSale,
      )
      .sort((a, b) => rank(a.handle) - rank(b.handle))
      .slice(0, 12),
  );
  return {pieces, railProducts};
}

export default function Homepage() {
  const {pieces, railProducts} = useLoaderData<typeof loader>();
  return (
    <>
      {pieces.length ? <RackHero pieces={pieces} /> : <ShopFallback />}
      <div className="pel-home">
        <PelMarquee variant="orange" items={CLUB_ITEMS} />
        <About />
        <Suspense
          fallback={<ProductRailSkeleton hasRack={pieces.length > 0} />}
        >
          <Await resolve={railProducts} errorElement={null}>
            {(products) => (
              <ProductRail products={products} hasRack={pieces.length > 0} />
            )}
          </Await>
        </Suspense>
        <AsSeenOn productHandle={PALMAS_HANDLE} />
        <InstagramFeed />
      </div>
    </>
  );
}

const CLUB_ITEMS = [
  {id: 'club', text: 'Por El Deporte'},
  {id: 'island', text: 'Key Biscayne, Florida'},
  {id: 'est', text: 'Est. 2014'},
  {id: 'motto', text: 'Beyond the Game'},
];

function ShopFallback() {
  return (
    <section className="pel-hero" aria-label="Club shop">
      <img
        className="pel-hero__img"
        src={HERO_SRC + '&width=1600'}
        srcSet={HERO_SRCSET}
        sizes="100vw"
        width={2400}
        height={1600}
        alt="Por El Deporte match day"
      />
      <div className="pel-hero__overlay" />
      <div className="pel-hero__content">
        <h1 className="pel-hero__title">
          Football, Friends,
          <br />
          Key Biscayne
        </h1>
        <Link to="/collections/all-products" className="pel-btn">
          Shop all merch
        </Link>
      </div>
    </section>
  );
}

/* ---------------------------------------------------------------- *
 * GraphQL — the products rail reads a curated collection.
 * The query name (HomeRailProducts) + fragment (HomeRailProduct)
 * drive the generated types in storefrontapi.generated.d.ts.
 * ---------------------------------------------------------------- */

const HOME_RAIL_QUERY = `#graphql
  fragment HomeRailProduct on Product {
    id
    title
    handle
    priceRange {
      minVariantPrice {
        amount
        currencyCode
      }
      maxVariantPrice {
        amount
      }
    }
    featuredImage {
      id
      url
      altText
      width
      height
    }
    selectedOrFirstAvailableVariant(selectedOptions: [], ignoreUnknownOptions: true) {
      id
      availableForSale
      price {
        amount
        currencyCode
      }
    }
    options {
      name
      optionValues {
        name
      }
    }
  }
  query HomeRailProducts(
    $handle: String!
    $first: Int!
    $country: CountryCode
    $language: LanguageCode
  ) @inContext(country: $country, language: $language) {
    collection(handle: $handle) {
      id
      title
      products(first: $first) {
        nodes {
          ...HomeRailProduct
        }
      }
    }
  }
` as const;
