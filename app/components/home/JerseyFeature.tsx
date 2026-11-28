import {Link} from 'react-router';
import {JerseyPhotos} from '~/components/product/JerseyPhotos';
import {
  JERSEY_HANDLE, JERSEY_STYLES, JERSEY_TITLE, PED_SOCKS_HANDLE,
} from '~/lib/jersey';

export function JerseyFeature() {
  return (
    <section
      className="pel-jersey-feature"
      aria-labelledby="jersey-feature-title"
    >
      <div className="pel-jersey-feature__media">
        <JerseyPhotos
          styles={[JERSEY_STYLES[0], JERSEY_STYLES[3]]}
          view="front"
          sizes="(min-width: 60em) 22vw, 42vw"
        />
        <div className="pel-jersey-feature__colors" aria-hidden="true">
          <span>Home / Orange</span>
          <span>Away / Black</span>
        </div>
      </div>
      <div className="pel-jersey-feature__copy">
        <p className="pel-jersey-feature__eyebrow">
          Official release · Every two years
        </p>
        <h2 id="jersey-feature-title">{JERSEY_TITLE}</h2>
        <p className="pel-jersey-feature__body">
          For everyone who plays with us, cheers us on, or supports the club in
          their own way. We put a lot of love into this one.
        </p>
        <p className="pel-jersey-feature__styles">
          Home and Away. Short and long sleeve. Designed by Sergio Gomez.
        </p>
        <div className="pel-jersey-feature__details">
          <p className="pel-jersey-feature__offer">
            Coming soon · In production
          </p>
          <p className="pel-jersey-feature__shipping">
            Preorders are closed. Thank you to everyone who ordered.
          </p>
        </div>
        <Link className="pel-btn-outline" to={`/products/${JERSEY_HANDLE}`}>
          See the jerseys <span aria-hidden="true">↗</span>
        </Link>
        <p className="pel-jersey-feature__shipping">
          PED socks are still available.{' '}
          <Link to={`/products/${PED_SOCKS_HANDLE}`}>Shop socks ↗</Link>
        </p>
      </div>
    </section>
  );
}
