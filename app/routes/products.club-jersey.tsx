import {data, type HeadersFunction} from 'react-router';
import type {Route} from './+types/products.club-jersey';
import {JerseyPage} from '~/components/product/JerseyPage';
import {JERSEY_CLOSED_MESSAGE, JERSEY_TITLE} from '~/lib/jersey';
import {seoMeta, siteOrigin} from '~/lib/seo';
import jerseyImage from '~/assets/jersey/cutouts/home-short-front-1024.webp';
import jerseyStyles from '~/styles/jersey.css?url';
import productStyles from '~/styles/product.css?url';

export const links: Route.LinksFunction = () => [
  {rel: 'stylesheet', href: productStyles},
  {rel: 'stylesheet', href: jerseyStyles},
];

export const meta: Route.MetaFunction = ({location, matches}) =>
  seoMeta({
    title: `${JERSEY_TITLE} · Coming Soon | Por El Deporte`,
    description:
      'Our new Home and Away jerseys are in production. Preorders are closed. See the official Por El Deporte release, designed by Sergio Gomez.',
    url: `${siteOrigin(matches)}${location.pathname}`,
    image: new URL(
      jerseyImage,
      siteOrigin(matches) || 'https://poreldeporte.com',
    ).href,
    type: 'product',
  });

export const headers: HeadersFunction = () => ({'Cache-Control': 'no-store'});

// Reject submissions from builder tabs opened before preorders closed.
export function action() {
  return data(
    {error: JERSEY_CLOSED_MESSAGE, preview: null, added: false},
    {status: 409},
  );
}

export default function Jersey() {
  return <JerseyPage />;
}
