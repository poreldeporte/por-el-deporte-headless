import {useState} from 'react';
import {Link} from 'react-router';
import {Breadcrumbs} from '~/components/Breadcrumbs';
import {
  JERSEY_CLOSED_MESSAGE,
  JERSEY_STYLES,
  JERSEY_STORY,
  JERSEY_TITLE,
} from '~/lib/jersey';
import {JerseyPhotos, type JerseyPhotoView} from './JerseyPhotos';

const VIEWS = [
  {label: 'Front', view: 'front', long: false},
  {label: 'Back', view: 'back', long: false},
  {label: 'Long sleeve', view: 'front', long: true},
  {label: 'Shorts', view: 'shorts', long: false},
  {label: 'In action', view: 'action', long: false},
] satisfies {label: string; view: JerseyPhotoView; long: boolean}[];

export function JerseyPage() {
  const [selectedView, setSelectedView] = useState(0);
  const selected = VIEWS[selectedView];
  const styles = selected.long
    ? [JERSEY_STYLES[1], JERSEY_STYLES[3]]
    : [JERSEY_STYLES[0], JERSEY_STYLES[2]];

  return (
    <div className="pel-pdp jersey-page jersey-page--coming-soon">
      <Breadcrumbs
        items={[
          {name: 'Home', href: '/'},
          {name: 'Shop', href: '/collections/all-products'},
          {name: JERSEY_TITLE},
        ]}
      />
      <section className="pel-pdp__main" aria-label={JERSEY_TITLE}>
        <div className="jersey-intro">
          <p className="jersey-eyebrow">
            <span className="jersey-dot" /> THE OFFICIAL CLUB JERSEY
          </p>
          <h1 className="pel-pdp__title">{JERSEY_TITLE}</h1>
          <p className="jersey-coming-soon">Coming soon.</p>
          <p className="pel-pdp__lead">
            This one’s for everyone who plays with us, cheers us on, or supports
            the club in their own way. We put a lot of love into this jersey.
          </p>
          <p className="jersey-release-note">
            Preorders are closed. The new kits are in production.
          </p>
          <p className="jersey-designer">
            Jersey design by <strong>Sergio Gomez</strong>
          </p>
        </div>

        <div className="jersey-visual">
          <div className="pel-pdp__gallery jersey-gallery">
            <div className="pel-pdp__stage jersey-stage">
              <div className="jersey-stage-label">
                <span>HOME + AWAY · {selected.label.toUpperCase()}</span>
                <span>POR EL DEPORTE</span>
              </div>
              <JerseyPhotos styles={styles} view={selected.view} priority />
            </div>
            <div
              className="pel-pdp__thumbs jersey-thumbs"
              aria-label="Jersey views"
            >
              {VIEWS.map((option, index) => (
                <button
                  key={option.label}
                  type="button"
                  className={`pel-pdp__thumb${selectedView === index ? ' is-active' : ''}`}
                  aria-label={option.label}
                  aria-pressed={selectedView === index}
                  onClick={() => setSelectedView(index)}
                >
                  <span className="jersey-thumb-image" aria-hidden="true">
                    <JerseyPhotos
                      styles={
                        option.long
                          ? [JERSEY_STYLES[1], JERSEY_STYLES[3]]
                          : [JERSEY_STYLES[0], JERSEY_STYLES[2]]
                      }
                      view={option.view}
                      sizes="(min-width: 60.01em) 60px, calc((100vw - 72px) / 10)"
                      decorative
                    />
                  </span>
                  <span className="jersey-thumb-label">{option.label}</span>
                </button>
              ))}
            </div>
            <p className="jersey-gallery-caption">
              Home in orange. Away in black. Names and numbers shown are
              examples.
            </p>
          </div>
          <div className="pel-pdp__stats" aria-label="Release details">
            {[
              {value: 'Official', label: 'Club jersey'},
              {value: '2014', label: 'Est. Key Biscayne'},
              {value: 'Home + Away', label: 'Orange + black'},
              {value: 'Community', label: 'On and off the field'},
            ].map(({value, label}) => (
              <div key={label} className="pel-pdp__stat">
                <div
                  className="pel-pdp__stat-value"
                  data-len={value.length > 4 ? 'long' : undefined}
                >
                  {value}
                </div>
                <div className="pel-pdp__stat-rule" />
                <div className="pel-pdp__stat-label">{label}</div>
              </div>
            ))}
          </div>
        </div>

        <div className="pel-pdp__buy">
          <section
            className="jersey-production"
            aria-labelledby="jersey-production-title"
          >
            <p className="jersey-production__eyebrow">In production</p>
            <h2 id="jersey-production-title">Preorders are closed.</h2>
            <p>{JERSEY_CLOSED_MESSAGE}</p>
            <p>
              Already ordered? We’re aiming to receive the kits at the end of
              December. We’ll keep you posted by email and send yours out once
              they arrive.
            </p>
            <Link to="/collections/all-products" className="pel-pdp__cta">
              Explore the shop <span aria-hidden="true">↗</span>
            </Link>
          </section>
        </div>
      </section>

      <section className="pel-pdp__info" aria-label="About the jersey">
        <div className="pel-pdp__card">
          <h2 className="pel-pdp__card-title">The Story</h2>
          <div className="pel-pdp__card-body">
            {JERSEY_STORY.map((paragraph) => (
              <p key={paragraph}>{paragraph}</p>
            ))}
          </div>
          <div className="pel-pdp__card-foot">Est. 2014 · Key Biscayne</div>
        </div>
        <div className="pel-pdp__card">
          <h2 className="pel-pdp__card-title">The Details</h2>
          <div className="pel-pdp__specs">
            {[
              ['Colors', 'Home (Orange) / Away (Black)'],
              ['Sizes', 'M / L / XL / XXL'],
              ['Sleeves', 'Short / Long'],
              ['Shorts', 'Matching shorts with pockets'],
              ['Design', 'Sergio Gomez'],
              ['Status', 'In production · Preorders closed'],
            ].map(([label, value]) => (
              <div key={label} className="pel-pdp__spec">
                <span className="pel-pdp__spec-k">{label}</span>
                <span className="pel-pdp__spec-v">{value}</span>
              </div>
            ))}
          </div>
        </div>
      </section>
    </div>
  );
}
