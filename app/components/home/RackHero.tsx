import {
  memo,
  useRef,
  useState,
  type CSSProperties,
  type PointerEvent,
} from 'react';
import type {RackProductFragment} from 'storefrontapi.generated';
import {RackTag, rackPrice} from './RackTag';
import hanger from '~/assets/boutique-hanger.svg';

export type RackPiece = {
  name: string;
  handle: string;
  fit: string;
  hem: number;
  colors: RackColor[];
};

export type RackVariant = Omit<
  RackProductFragment['variants']['nodes'][number],
  'image'
> & {size: string};
export type RackColor = {
  color: string;
  variants: RackVariant[];
  photo: string;
  reverse?: string;
  backFirst?: boolean;
};

type Gesture = {id: number; x: number; y: number};
type Choice = {color: string; size: string};

function slotPosition(index: number, selected: number, count: number) {
  const offset = index - selected;
  const side = Math.sign(offset);
  // With an even number of tees one half holds an extra hanger. Space the
  // two halves independently so the opening tee lines up with its caption.
  const middle = Math.floor(count / 2);
  const right = index > middle || (index === middle && offset > 0);
  const folded = Math.max(1, 2 * (right ? count - middle - 1 : middle));
  // On a narrow screen keep a neighbor on each side, even at the ends.
  const mobile = Math.abs(offset) > count / 2 ? offset - side * count : offset;
  const nearby = Math.abs(mobile) <= 3;

  return {
    '--folded': folded,
    '--index': right ? folded - (count - 1 - index) : index,
    '--desktop-side': side,
    // Stop fanning after three hangers. The rest stay still during a hover.
    '--distance': Math.min(Math.abs(offset), 3),
    '--layer': !offset ? count + 1 : offset < 0 ? index + 1 : count - index,
    // Hide offscreen pieces before they wrap to the other end of the rail.
    '--mobile-display': nearby ? 'block' : 'none',
    '--mobile-offset': nearby ? mobile : 0,
    '--mobile-side': nearby ? Math.sign(mobile) : 0,
    '--mobile-layer': nearby ? count - Math.abs(mobile) : 0,
  } as CSSProperties;
}

export function RackHero({pieces}: {pieces: RackPiece[]}) {
  const middle = Math.floor(pieces.length / 2);
  const [handle, setHandle] = useState(pieces[middle].handle);
  // A cart mutation can revalidate the collection while Quick Shop is open.
  const index = pieces.findIndex((item) => item.handle === handle);
  const selected = index === -1 ? middle : index;
  // Keep a shopper's choices while they compare tees. A different product
  // still needs its own explicit size selection.
  const [choices, setChoices] = useState<Record<string, Choice>>({});
  const [flipped, setFlipped] = useState(false);
  const [inspecting, setInspecting] = useState(false);
  const [swapped, setSwapped] = useState(false);
  const stage = useRef<HTMLDivElement>(null);
  const buttons = useRef<(HTMLButtonElement | null)[]>([]);
  const gesture = useRef<Gesture | null>(null);
  const dragged = useRef(false);
  const product = pieces[selected];
  function chosenColor(item: RackPiece) {
    const choice = choices[item.handle];
    return item.colors.find((c) => c.color === choice?.color) ?? item.colors[0];
  }
  const piece = chosenColor(product);
  const size = choices[product.handle]?.size ?? '';
  function choose(style: RackColor, value: string) {
    if (!style.reverse) setFlipped(false);
    setChoices((old) => ({
      ...old,
      [product.handle]: {color: style.color, size: value},
    }));
  }
  const showReverse = Boolean(piece.reverse && flipped);
  const back = Boolean(piece.backFirst) !== showReverse;
  const flipLabel = `Flip ${product.name} to the ${back ? 'front' : 'back'}`;

  function showShop(open: boolean) {
    // The shopper may have scrolled down to the Quick Shop button. Keep
    // the return control on the rail clear of the sticky mobile navigation.
    const rail = stage.current;
    const rack = rail?.parentElement;
    if (open && rack && window.matchMedia('(max-width: 60em)').matches) {
      const header = document
        .querySelector('.pel-siteheader')
        ?.getBoundingClientRect();
      if (header && rack.getBoundingClientRect().top < header.bottom) {
        rack.scrollIntoView({block: 'start', behavior: 'instant'});
      }
    }
    // Stacking the tag below the tee on phones shifts the rail vertically.
    // Ease from its old position without animating layout on every hover.
    const top = rail?.getBoundingClientRect().top;
    buttons.current[selected]?.focus({preventScroll: true});
    setSwapped(false);
    setInspecting(open);
    if (
      !rail ||
      top === undefined ||
      window.matchMedia('(prefers-reduced-motion: reduce)').matches
    )
      return;
    requestAnimationFrame(() => {
      const dy = top - rail.getBoundingClientRect().top;
      if (Math.abs(dy) < 1) return;
      rail.animate(
        [{transform: `translateY(${dy}px)`}, {transform: 'translateY(0)'}],
        {duration: 330, easing: 'cubic-bezier(.22,.7,.22,1)'},
      );
    });
  }

  function flipShirt() {
    if (piece.reverse) setFlipped((value) => !value);
  }

  function select(index: number) {
    if (selected === index) return;
    setFlipped(false);
    if (inspecting) setSwapped(true);
    setHandle(pieces[index].handle);
  }

  function step(direction: number, focus = false) {
    const next = (selected + direction + pieces.length) % pieces.length;
    select(next);
    if (focus)
      requestAnimationFrame(() =>
        buttons.current[next]?.focus({preventScroll: true}),
      );
  }

  function start(event: PointerEvent<HTMLButtonElement>) {
    if (!event.isPrimary || event.button !== 0) return;
    dragged.current = false;
    if (inspecting && !piece.reverse) return;
    event.currentTarget.setPointerCapture(event.pointerId);
    gesture.current = {id: event.pointerId, x: event.clientX, y: event.clientY};
  }

  function move(event: PointerEvent<HTMLButtonElement>, index: number) {
    const origin = gesture.current;
    if (!origin) {
      // Only a moving mouse should select. Sliding a hanger under a still
      // pointer mustn't start a second turn or undo a keyboard selection.
      if (
        event.pointerType !== 'mouse' ||
        event.buttons ||
        inspecting ||
        index === selected
      )
        return;
      // Leave a path down to the controls without picking up a neighbor.
      if (
        event.movementY > 0 &&
        event.movementY * 2 > Math.abs(event.movementX)
      ) {
        const box = event.currentTarget.getBoundingClientRect();
        if (event.clientY > box.top + box.height * 0.6) return;
      }
      select(index);
      return;
    }
    if (event.pointerId !== origin.id) return;
    const dx = event.clientX - origin.x;
    if (Math.abs(dx) < 8 || Math.abs(dx) < Math.abs(event.clientY - origin.y))
      return;
    dragged.current = true;
    event.currentTarget.style.setProperty(
      '--pull',
      `${Math.max(-55, Math.min(55, dx / 2))}px`,
    );
  }

  function release(event: PointerEvent<HTMLButtonElement>) {
    const origin = gesture.current;
    if (origin?.id !== event.pointerId) return;
    gesture.current = null;
    event.currentTarget.style.removeProperty('--pull');
    const dx = event.clientX - origin.x;
    if (event.type === 'pointercancel' || !dragged.current || Math.abs(dx) < 32)
      return;
    if (inspecting) flipShirt();
    else step(dx < 0 ? 1 : -1);
  }

  return (
    <section
      className="pel-rack"
      aria-label="Browse All Tees"
      data-inspect={inspecting}
      data-swapped={swapped}
      onKeyDownCapture={(event) => {
        if (event.altKey || event.ctrlKey || event.metaKey) return;
        if (event.key === 'Escape' && inspecting) showShop(false);
        if ((event.target as HTMLElement).closest('.pel-rack__tag')) return;
        if (event.key === 'ArrowLeft' || event.key === 'ArrowRight') {
          event.preventDefault();
          step(event.key === 'ArrowLeft' ? -1 : 1, true);
        }
      }}
    >
      <h1 className="sr-only">
        Por El Deporte · Football, Friends, Key Biscayne
      </h1>
      <div
        ref={stage}
        className="pel-rack__stage"
        style={{'--hem': product.hem} as CSSProperties}
      >
        <span className="pel-rack__rod" aria-hidden="true" />
        {inspecting && (
          <button
            className="pel-rack__backdrop"
            type="button"
            aria-label="Dismiss close-up"
            tabIndex={-1}
            onClick={() => showShop(false)}
          />
        )}
        {pieces.map((item, index) => {
          const active = index === selected;
          return (
            <button
              key={item.handle}
              type="button"
              ref={(node) => {
                buttons.current[index] = node;
              }}
              className="pel-rack__slot"
              style={slotPosition(index, selected, pieces.length)}
              data-active={active}
              data-flip={active && showReverse}
              data-single={active && !piece.reverse}
              aria-label={
                !active
                  ? `Show ${item.name}`
                  : !inspecting
                    ? `Open Quick Shop for ${item.name}`
                    : piece.reverse
                      ? flipLabel
                      : item.name
              }
              aria-disabled={active && inspecting && !piece.reverse}
              tabIndex={active ? 0 : -1}
              disabled={inspecting && !active}
              onPointerDown={start}
              onPointerMove={(event) => move(event, index)}
              onPointerUp={release}
              onPointerCancel={release}
              onClick={(event) => {
                if (event.detail && dragged.current) return;
                if (!active) select(index);
                else if (inspecting) flipShirt();
                else showShop(true);
              }}
            >
              <Garment item={chosenColor(item)} priority={index === middle} />
            </button>
          );
        })}
        {inspecting && (
          <>
            <button
              type="button"
              className="pel-rack__circle pel-rack__close"
              aria-label="Return to rack"
              onClick={() => showShop(false)}
            >
              <svg viewBox="0 0 24 24" aria-hidden="true">
                <path d="m6 6 12 12M18 6 6 18" />
              </svg>
            </button>
            {piece.reverse && (
              <button
                type="button"
                className="pel-rack__hint"
                aria-label={flipLabel}
                onClick={flipShirt}
              >
                <FlipIcon />
                <span>Click to flip</span>
                <span>Tap to flip</span>
              </button>
            )}
            <div className="pel-rack__tag">
              <span className="pel-rack__cord" aria-hidden="true" />
              <RackTag
                key={product.handle}
                product={product}
                current={piece}
                position={selected + 1}
                count={pieces.length}
                size={size}
                onChoose={choose}
              />
            </div>
          </>
        )}
      </div>

      <div className="pel-rack__caption">
        <div
          className="pel-rack__details"
          aria-live="polite"
          aria-atomic="true"
        >
          <h2>{product.name}</h2>
          <p>
            {piece.color && (
              <>
                {piece.color} <span aria-hidden="true">·</span>{' '}
              </>
            )}
            {rackPrice(piece)}
            {product.colors.length > 1 && (
              <>
                <span aria-hidden="true">·</span>
                {product.colors.length} colors
              </>
            )}
          </p>
          <span className="sr-only">
            {piece.reverse && (back ? 'Back view, ' : 'Front view, ')}
            {selected + 1} of {pieces.length}
          </span>
        </div>
        <div className="pel-rack__actions">
          {piece.reverse && (
            <button
              type="button"
              className="pel-rack__pill"
              onClick={flipShirt}
              aria-label={back ? 'Flip to front' : 'Flip to back'}
            >
              <FlipIcon />
              Flip
            </button>
          )}
          <button
            type="button"
            className="pel-rack__pill pel-rack__product"
            onClick={() => showShop(true)}
          >
            Quick shop
            <Arrow />
          </button>
        </div>
        <noscript>
          <a
            className="pel-rack__pill pel-rack__product"
            href="/collections/all-tees"
          >
            Shop All Tees
          </a>
        </noscript>
        {[-1, 1].map((direction) => (
          <button
            type="button"
            key={direction}
            className={`pel-rack__circle pel-rack__${direction < 0 ? 'prev' : 'next'}`}
            aria-label={direction < 0 ? 'Previous piece' : 'Next piece'}
            onClick={() => step(direction)}
          >
            <Arrow />
          </button>
        ))}
      </div>
    </section>
  );
}

// Hovering updates only the slot transforms and caption. Keep image and hanger
// subtrees mounted and unchanged, including when a turn is interrupted.
const Garment = memo(function Garment({
  item,
  priority,
}: {
  item: RackColor;
  priority: boolean;
}) {
  const edge = item.backFirst && item.reverse ? item.reverse : item.photo;
  return (
    <span className="pel-rack__hanger" aria-hidden="true">
      <img className="pel-rack__hook" src={hanger} alt="" draggable={false} />
      <span
        className="pel-rack__swing"
        style={{'--edge-photo': `url("${edge}")`} as CSSProperties}
      >
        <span className="pel-rack__turn">
          <Face src={item.photo} priority={priority} />
          {item.reverse && <Face src={item.reverse} reverse />}
        </span>
      </span>
    </span>
  );
});

function Face({
  src,
  reverse = false,
  priority = false,
}: {
  src: string;
  reverse?: boolean;
  priority?: boolean;
}) {
  return (
    <span className="pel-rack__face" data-reverse={reverse}>
      <span className="pel-rack__wood">
        <img src={hanger} alt="" draggable={false} />
      </span>
      <span
        className="pel-rack__shirt"
        style={{'--photo': `url("${src}")`} as CSSProperties}
      >
        <span className="pel-rack__fabric">
          <img
            src={src}
            alt=""
            width={960}
            height={960}
            draggable={false}
            decoding="async"
            loading={priority ? 'eager' : 'lazy'}
            {...(priority ? {fetchpriority: 'high'} : {})}
          />
        </span>
      </span>
    </span>
  );
}

function FlipIcon() {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true">
      <path d="M7 9H2V4m15 11h5v5M2.5 9a10 10 0 0 1 18.6-1M21.5 15a10 10 0 0 1-18.6 1" />
    </svg>
  );
}

function Arrow() {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true">
      <path d="M4 12h16m-7-7 7 7-7 7" />
    </svg>
  );
}
