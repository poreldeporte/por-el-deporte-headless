import type {CSSProperties} from 'react';
import {Link} from 'react-router';

/** Community photos from the club's Shopify library. */
const COLLAGE: {
  pos: CSSProperties;
  dx: number;
  dy: number;
  img: string;
  alt: string;
  backer: string;
  /** Orange backer offset. The design gives the big bottom frame a deeper one. */
  shadow: string;
}[] = [
  {
    pos: {left: '0', top: '0', width: '48.5%', aspectRatio: '1.5'},
    dx: -70,
    dy: 0,
    img: 'https://cdn.shopify.com/s/files/1/0548/8492/5487/files/20240609_PorElDeporteFinal_ACajiga-196.jpg?v=1755719337&width=900',
    alt: 'Match day at the cage in Brickell',
    backer: '#d8cdbb',
    shadow: 'translate(10px, 12px)',
  },
  {
    pos: {left: '51.5%', top: '0', width: '48.5%', aspectRatio: '1.5'},
    dx: 70,
    dy: -34,
    img: 'https://cdn.shopify.com/s/files/1/0548/8492/5487/files/ped-2025-family-matchday.jpg?v=1785797955&width=900',
    alt: 'A Por El Deporte family on match day',
    backer: '#cfe3f2',
    shadow: 'translate(10px, 12px)',
  },
  {
    pos: {left: '0', bottom: '0', width: '100%', aspectRatio: '1.55'},
    dx: 0,
    dy: 80,
    img: 'https://cdn.shopify.com/s/files/1/0548/8492/5487/files/ped-2025-squad-goal-kids.jpg?v=1785797955&width=1400',
    alt: 'The Por El Deporte squad in the goal with the youngest supporters',
    backer: '#e7ded0',
    shadow: 'translate(12px, 14px)',
  },
];

export function About() {
  return (
    <section
      id="community"
      className="pel-about"
      aria-labelledby="community-title"
    >
      <h2 id="community-title" className="pel-about__title" data-reveal>
        Football with friends
      </h2>

      <div className="pel-about__grid">
        <div className="pel-collage" data-reveal-stagger>
          {COLLAGE.map((c) => (
            <div
              key={c.alt}
              className="pel-collage__item"
              style={c.pos}
              data-reveal-item
              data-dx={c.dx}
              data-dy={c.dy}
              data-scale="0.9"
            >
              <div
                className="pel-collage__shadow"
                style={{transform: c.shadow}}
              />
              <div
                className="pel-collage__frame"
                style={{background: c.backer}}
              >
                <img src={c.img} alt={c.alt} loading="lazy" />
              </div>
            </div>
          ))}
        </div>

        <div className="pel-about__body" data-reveal>
          <p className="pel-about__lead">
            A lot of us met playing soccer in Key Biscayne. Now we hang out even
            when nobody brings a ball.
          </p>
          <p className="pel-about__copy">
            We started Por El Deporte in 2014. We host pickup games, watch
            parties and community events. We design our own clothes, too.
          </p>
          <Link to="/about" className="pel-btn-outline" prefetch="intent">
            Our story <span aria-hidden="true">↗</span>
          </Link>
          <Link to="/app" className="pel-about__app">
            <img
              src="/icon-96.png"
              width={48}
              height={48}
              loading="lazy"
              alt=""
            />
            <span>
              <strong>Por El Deporte App</strong>
              Organize a game, pick teams and keep score.
            </span>
            <svg
              width="22"
              height="22"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              aria-hidden="true"
            >
              <path d="M5 19 19 5M6 5h13v13" />
            </svg>
          </Link>
        </div>
      </div>
    </section>
  );
}
