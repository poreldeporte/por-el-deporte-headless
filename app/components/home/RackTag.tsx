import {useRef, useState} from 'react';
import {Link} from 'react-router';
import {AddToCartButton} from '~/components/AddToCartButton';
import {useAside} from '~/components/Aside';
import {swatchColor} from '~/lib/swatches';
import type {RackPiece, RackColor, RackVariant} from './RackHero';

export function rackPrice(current: RackColor, selected?: RackVariant) {
  const amounts = current.variants.map(({price}) => Number(price.amount));
  const min = Math.min(...amounts);
  const price = new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: current.variants[0].price.currencyCode,
    minimumFractionDigits: 0,
  }).format(selected ? Number(selected.price.amount) : min);
  return !selected && min < Math.max(...amounts) ? `From ${price}` : price;
}

export function RackTag({
  product,
  current,
  position,
  count,
  size,
  onChoose,
}: {
  product: RackPiece;
  current: RackColor;
  position: number;
  count: number;
  size: string;
  onChoose: (style: RackColor, size: string) => void;
}) {
  const {open} = useAside();
  const [prompt, setPrompt] = useState(false);
  const sizeGroup = useRef<HTMLDivElement>(null);
  const selected = current.variants.find(
    (v) => v.size === size && v.availableForSale,
  );
  const first = current.variants.find((v) => v.availableForSale);
  const details = selected ?? first ?? current.variants[0];
  const params = new URLSearchParams();
  for (const {name, value} of details.selectedOptions) params.set(name, value);
  const href = `/products/${product.handle}?${params}`;

  const label = (
    <>
      <svg viewBox="0 0 24 24" aria-hidden="true">
        <path d="M5 8h14l1 13H4L5 8zm4 2V6a3 3 0 0 1 6 0v4" />
      </svg>
      {first ? 'Add to cart' : 'Sold out'}
    </>
  );

  return (
    <div className="pel-rack__paper">
      <div className="pel-rack__tag-head">
        <span className="pel-rack__series">
          <svg viewBox="0 0 100 100" aria-hidden="true">
            <path d="M50 0C54 30 70 46 100 50C70 54 54 70 50 100C46 70 30 54 0 50C30 46 46 30 50 0Z" />
          </svg>
          All tees{' '}
          <span>
            {String(position).padStart(2, '0')} / {count}
          </span>
        </span>
        <span className="pel-rack__price" aria-live="polite">
          {rackPrice(current, selected)}
        </span>
      </div>
      <div className="pel-rack__copy">
        <h2 aria-live="polite">{product.name}</h2>
        {product.fit && <p className="pel-rack__fit">{product.fit}</p>}
      </div>
      {current.color && (
        <div className="pel-rack__colors">
          <div className="pel-rack__label">
            Color <span>{current.color}</span>
          </div>
          {product.colors.length > 1 ? (
            <div role="group" aria-label="Color" className="pel-rack__swatches">
              {product.colors.map((style) => {
                const dot = swatchColor(style.color);
                return (
                  <button
                    type="button"
                    className="pel-rack__swatch"
                    key={style.color}
                    title={style.color}
                    aria-label={style.color}
                    aria-pressed={current === style}
                    onClick={() => {
                      const available = style.variants.some(
                        (v) => v.size === size && v.availableForSale,
                      );
                      setPrompt(false);
                      onChoose(style, available ? size : '');
                    }}
                  >
                    {dot ? (
                      <span style={{backgroundColor: dot}} />
                    ) : (
                      style.color
                    )}
                  </button>
                );
              })}
            </div>
          ) : (
            <span
              className="pel-rack__sample"
              style={{
                backgroundColor: swatchColor(current.color) ?? undefined,
              }}
            />
          )}
        </div>
      )}
      <div className="pel-rack__label">
        Size
        {prompt && <span role="alert">Choose a size first</span>}
      </div>
      <div
        ref={sizeGroup}
        className="pel-rack__sizes"
        role="group"
        aria-label="Size"
      >
        {current.variants.map((variant) => (
          <button
            type="button"
            key={variant.id}
            aria-pressed={selected === variant}
            disabled={!variant.availableForSale}
            title={variant.availableForSale ? undefined : 'Sold out'}
            onClick={() => {
              onChoose(current, variant.size);
              setPrompt(false);
            }}
          >
            {variant.size}
          </button>
        ))}
      </div>
      {selected ? (
        <AddToCartButton
          className="pel-rack__add"
          onClick={() => open('cart')}
          lines={[
            {
              merchandiseId: selected.id,
              quantity: 1,
              selectedVariant: {
                ...selected,
                product: {handle: product.handle, title: product.name},
                image: {url: current.photo, altText: product.name},
              },
            },
          ]}
        >
          {label}
        </AddToCartButton>
      ) : (
        <button
          type="button"
          className="pel-rack__add"
          disabled={!first}
          onClick={() => {
            setPrompt(true);
            sizeGroup.current
              ?.querySelector<HTMLButtonElement>('button:enabled')
              ?.focus({preventScroll: true});
          }}
        >
          {label}
        </button>
      )}
      <Link className="pel-rack__more" to={href}>
        View full details
        <svg viewBox="0 0 24 24" aria-hidden="true">
          <path d="M5 19 19 5M6 5h13v13" />
        </svg>
      </Link>
    </div>
  );
}
