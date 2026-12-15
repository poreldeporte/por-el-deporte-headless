import type {RackProductFragment} from 'storefrontapi.generated';
import type {HydrogenRouterContextProvider} from '@shopify/hydrogen';
import type {RackPiece, RackColor} from '~/components/home/RackHero';

// Match the actual print and its reverse by Shopify image ID. Several galleries
// also contain detail crops or a different color in the next position.
type RackView = {
  color: string;
  front?: string;
  back?: string;
};

const views: Record<string, RackView[]> = {
  'ocean-sunset-tee': [
    {color: 'Bay', back: '35308011978799'},
    {color: 'Ivory', back: '35308011946031'},
  ],
  'the-golf-club-pocket-tee': [
    {color: 'White', back: '37318124175407', front: '37318124208175'},
  ],
  'futbol-mate-asado-tee': [
    {color: 'Black', back: '37569055948847', front: '37569055981615'},
  ],
  'key-biscayne-shield-tee': [
    {color: 'Ivory', back: '37630430576687', front: '37630430543919'},
  ],
  'island-sketch-tee': [
    {color: 'Ivory', back: '37672668561455', front: '37672668626991'},
  ],
  'marado-tee': [
    {color: 'Black', back: '39825209163823', front: '39825209196591'},
    {color: 'Bay', back: '39825209262127', front: '39825209229359'},
    {color: 'Ivory', back: '39825209327663', front: '39825209294895'},
  ],
  'athletic-club-shield-tee': [
    {color: 'Ivory', back: '37598997577775', front: '37630368383023'},
  ],
  'ball-blueprint-tee': [
    {color: 'Bay', back: '37630534254639', front: '37630534156335'},
    {color: 'Ivory', back: '37630534320175', front: '37630534287407'},
  ],
  'la-isla-tee': [{color: 'Ivory', back: '33756800712751'}],
  'members-tee': [
    {color: 'Black', front: '39827647758383'},
    {color: 'Bay', front: '39827647823919'},
    {color: 'Ivory', front: '39827647889455'},
  ],
  'drv-pnk-tee': [{color: 'Ivory', front: '33756800811055'}],
  'el-clasico-tee': [
    {color: 'Bay', back: '33756801105967', front: '33756801073199'},
    {color: 'Ivory', back: '33756801007663', front: '33756801040431'},
  ],
};

const sizes = ['XXS', 'XS', 'S', 'M', 'L', 'XL', '2XL', '3XL', '4XL', '5XL'];

// The Shopify cutouts have three different amounts of transparent padding.
// The front and back share a hem line, measured from the top of the photo.
const hemByHandle: Record<string, number> = {
  'ocean-sunset-tee': 0.925,
  'marado-tee': 0.925,
  'la-isla-tee': 0.925,
  'drv-pnk-tee': 0.925,
  'el-clasico-tee': 0.925,
  'the-golf-club-pocket-tee': 0.946,
  'futbol-mate-asado-tee': 0.946,
};

function rackPiece(product: RackProductFragment): RackPiece | null {
  const {handle, title, images, variants, descriptionHtml} = product;
  const photos = views[handle] ?? [];
  const groups = new Map<string, RackColor>();
  const image = (id?: string) =>
    id
      ? images.nodes.find(
          (item) => item.id === `gid://shopify/ProductImage/${id}`,
        )?.url
      : undefined;

  // A single-color tee may have only a Size option in Shopify. Never send a
  // display color to the cart as an option that doesn't exist on the variant.
  for (const {image: variantImage, ...variant} of variants.nodes) {
    const option = (name: string) =>
      variant.selectedOptions.find((o) => o.name === name)?.value;
    const color = option('Color') ?? photos[0]?.color ?? '';
    let group = groups.get(color);
    if (!group) {
      const shot = photos.find((p) => p.color === color);
      const front = image(shot?.front);
      const back = image(shot?.back);
      const photo = back ?? front ?? variantImage?.url ?? images.nodes[0]?.url;
      if (!photo) continue;
      group = {
        color,
        photo,
        reverse: back ? front : undefined,
        backFirst: Boolean(back),
        variants: [],
      };
      groups.set(color, group);
    }
    group.variants.push({...variant, size: option('Size') ?? 'One size'});
  }

  const colors = [...groups.values()];
  if (!colors.length) return null;
  for (const group of colors) {
    if (group.variants.every((v) => sizes.includes(v.size))) {
      group.variants.sort(
        (a, b) => sizes.indexOf(a.size) - sizes.indexOf(b.size),
      );
    }
  }
  // Keep the same opening palette while letting buyers see every color.
  const first = photos[0]?.color;
  colors.sort((a, b) => Number(b.color === first) - Number(a.color === first));

  // These tees end their Shopify descriptions with a short fit/fabric note.
  const note = descriptionHtml.match(/<p>([^<]+)<\/p>\s*$/i)?.[1]?.trim();
  // Keep material and cut together on the tag. Extra product copy remains
  // available on the full details page.
  const fit =
    note?.match(/^([^,.]+, relaxed (?:fit|cut))\b/i)?.[1] ??
    (note && note.length < 120 ? note.split('. ')[0].replace(/\.$/, '') : '');
  return {
    handle,
    name: title,
    colors,
    hem: hemByHandle[handle] ?? 0.941,
    fit: fit ? `${fit}.` : '',
  };
}

export async function loadRack(
  storefront: HydrogenRouterContextProvider['storefront'],
) {
  const {collection} = await storefront.query(RACK_QUERY, {
    cache: storefront.CacheShort(),
  });
  if (!collection) return [];

  // Only All Tees determines membership. The photo choices set the display
  // order, with any newly added tees following in Shopify order.
  const order = new Map(Object.keys(views).map((handle, i) => [handle, i]));
  const rank = (product: RackProductFragment) =>
    order.get(product.handle) ?? order.size;
  return [...collection.products.nodes]
    .sort((a, b) => rank(a) - rank(b))
    .map(rackPiece)
    .filter((piece) => piece !== null);
}

const RACK_QUERY = `#graphql
  fragment RackProduct on Product {
    handle
    title
    descriptionHtml
    images(first: 10) {
      nodes {
        id
        url(transform: {maxWidth: 960})
      }
    }
    variants(first: 50) {
      nodes {
        id
        title
        availableForSale
        selectedOptions { name value }
        price { amount currencyCode }
        image { url(transform: {maxWidth: 960}) }
      }
    }
  }
  query HomeRack($country: CountryCode, $language: LanguageCode)
    @inContext(country: $country, language: $language) {
    collection(handle: "all-tees") {
      products(first: 250) {
        nodes { ...RackProduct }
      }
    }
  }
` as const;
