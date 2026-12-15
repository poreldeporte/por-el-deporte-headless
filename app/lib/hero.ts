/** Responsive photo for the homepage fallback when All Tees is empty. */
export const HERO_SRC =
  'https://cdn.shopify.com/s/files/1/0548/8492/5487/files/20240609_PorElDeporteFinal_ACajiga-1294.jpg?v=1755704396';

/** Widths offered to the CDN. Shopify resizes on the fly from `&width=`. */
export const HERO_WIDTHS = [640, 960, 1280, 1600, 2000, 2400] as const;

export const HERO_SRCSET = HERO_WIDTHS.map(
  (w) => `${HERO_SRC}&width=${w} ${w}w`,
).join(', ');
