import {Link, NavLink, useLocation} from 'react-router';
import {CartButton} from '~/components/home/CartButton';
import {MobileMenu} from '~/components/MobileMenu';
import {PelPartnerLogo} from '~/components/PelPartnerLogo';
import {PelMarquee, MARQUEE_ITEMS} from '~/components/PelMarquee';

const navClass = ({isActive}: {isActive: boolean}) =>
  isActive ? 'is-active' : undefined;

const JERSEY_MARQUEE_ITEMS = [
  {id: 'kit', text: 'The New Club Jersey'},
  {id: 'btg', text: 'Beyond the Game'},
  {id: 'preorder', text: 'Jerseys in Production · Preorders Closed'},
];

const TEE_MARQUEE_ITEMS = MARQUEE_ITEMS.map((item) =>
  item.id.startsWith('jersey') ? {...item, text: 'All Tees'} : item,
);

export function PelHeader() {
  const path = useLocation().pathname.replace(/\/$/, '') || '/';
  const items =
    path === '/'
      ? TEE_MARQUEE_ITEMS
      : path === '/products/club-jersey'
        ? JERSEY_MARQUEE_ITEMS
        : MARQUEE_ITEMS;

  return (
    <header className="pel-siteheader">
      <PelMarquee items={items} />
      <div className="pel-siteheader__inner">
        <MobileMenu />
        <nav className="pel-siteheader__links" aria-label="Primary">
          <NavLink to="/" end className={navClass}>
            Home
          </NavLink>
          <NavLink to="/about" className={navClass}>
            About
          </NavLink>
          <NavLink to="/collections/all-products" className={navClass}>
            Shop
          </NavLink>
        </nav>
        <div className="pel-siteheader__logo">
          <PelPartnerLogo />
        </div>
        <div className="pel-siteheader__actions">
          <Link to="/account" className="pel-pill pel-hide-mobile">
            Account
            <svg
              width="17"
              height="17"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              aria-hidden="true"
            >
              <circle cx="12" cy="8" r="3.4" />
              <path d="M5.5 20c.5-3.5 3.5-5 6.5-5s6 1.5 6.5 5" />
            </svg>
          </Link>
          <CartButton variant="pill" />
        </div>
      </div>
    </header>
  );
}
