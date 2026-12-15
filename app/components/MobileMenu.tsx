import {useEffect, useRef, useState} from 'react';
import {Form, Link, NavLink, useLocation} from 'react-router';
import {PelLogoMark} from '~/components/PelLogo';

const sections = [
  {
    title: 'Shop',
    links: [
      ['All products', '/collections/all-products'],
      ['All tees', '/collections/all-tees'],
      ['Club jersey', '/products/club-jersey'],
    ],
  },
  {
    title: 'Community',
    links: [
      ['About us', '/about'],
      ['The app', '/app'],
      ['Journal', '/blogs'],
    ],
  },
] as const;

export function MobileMenu() {
  const dialog = useRef<HTMLDialogElement>(null);
  const [open, setOpen] = useState(false);
  const location = useLocation();

  // A modal stays in the browser's top layer even if its trigger disappears.
  // Release it on rotation to desktop and on history navigation.
  useEffect(() => {
    const menu = dialog.current;
    if (!open || !menu) return;
    const mobile = window.matchMedia(
      '(max-width: 48em), (max-width: 64em) and (max-height: 33em)',
    );
    const onResize = () => {
      if (!mobile.matches) menu.close();
    };
    // The panel fills the dialog. Only taps on its native backdrop target
    // the dialog itself. Escape and the close button work independently.
    const onBackdrop = (event: MouseEvent) => {
      if (event.target === menu) menu.close();
    };
    menu.addEventListener('click', onBackdrop);
    mobile.addEventListener('change', onResize);
    return () => {
      menu.removeEventListener('click', onBackdrop);
      mobile.removeEventListener('change', onResize);
    };
  }, [open]);

  useEffect(() => {
    dialog.current?.close();
  }, [location.key]);

  function close() {
    dialog.current?.close();
  }

  return (
    <>
      <button
        type="button"
        className="pel-menu-trigger"
        aria-label="Open menu"
        aria-haspopup="dialog"
        aria-controls="mobile-menu"
        aria-expanded={open}
        onClick={(event) => {
          const menu = dialog.current;
          if (!menu) return;
          menu.showModal();
          menu.scrollTop = 0;
          // Touch opens the panel itself. Keyboard users start on Close.
          if (event.detail) menu.focus({preventScroll: true});
          setOpen(true);
        }}
      >
        <svg width="26" height="26" viewBox="0 0 26 26" aria-hidden="true">
          <path d="M2 6h22M2 13h22M2 20h22" />
        </svg>
      </button>
      <dialog
        id="mobile-menu"
        className="pel-menu"
        aria-label="Main menu"
        ref={dialog}
        onClose={() => setOpen(false)}
      >
        <div className="pel-menu__panel">
          <div className="pel-menu__top">
            <button type="button" aria-label="Close menu" onClick={close}>
              <svg
                width="24"
                height="24"
                viewBox="0 0 24 24"
                aria-hidden="true"
              >
                <path d="m5 5 14 14M19 5 5 19" />
              </svg>
            </button>
            <Link to="/" aria-label="Por El Deporte home" onClick={close}>
              <PelLogoMark height={42} />
              Por El Deporte
            </Link>
          </div>
          <Form
            key={location.key}
            className="pel-menu__search"
            action="/search"
            role="search"
            onSubmit={close}
          >
            <input
              type="search"
              name="q"
              aria-label="Search the shop"
              placeholder="Search the shop"
              enterKeyHint="search"
            />
            <button type="submit" aria-label="Search">
              <svg
                width="22"
                height="22"
                viewBox="0 0 24 24"
                aria-hidden="true"
              >
                <circle cx="10.5" cy="10.5" r="7" />
                <path d="m16 16 5 5" />
              </svg>
            </button>
          </Form>
          {sections.map(({title, links}) => (
            <nav key={title} className="pel-menu__group" aria-label={title}>
              <h2>
                <svg
                  width="15"
                  height="15"
                  viewBox="0 0 24 24"
                  aria-hidden="true"
                >
                  <path d="M12 0C13 7 17 11 24 12C17 13 13 17 12 24C11 17 7 13 0 12C7 11 11 7 12 0Z" />
                </svg>
                {title}
              </h2>
              {links.map(([label, to]) => (
                <NavLink key={to} to={to} onClick={close}>
                  {label}
                  <svg
                    width="22"
                    height="22"
                    viewBox="0 0 24 24"
                    aria-hidden="true"
                  >
                    <path d="M3 12h17m-7-7 7 7-7 7" />
                  </svg>
                </NavLink>
              ))}
            </nav>
          ))}
          <div className="pel-menu__foot">
            <Link to="/account" onClick={close}>
              <svg
                width="18"
                height="18"
                viewBox="0 0 24 24"
                aria-hidden="true"
              >
                <circle cx="12" cy="7" r="4" />
                <path d="M4 21c0-4 3-7 8-7s8 3 8 7" />
              </svg>
              Account
            </Link>
            <a
              href="https://www.instagram.com/poreldeporte/"
              target="_blank"
              rel="noreferrer"
            >
              Instagram
              <svg
                width="16"
                height="16"
                viewBox="0 0 24 24"
                aria-hidden="true"
              >
                <path d="M5 19 19 5M5 5h14v14" />
              </svg>
            </a>
          </div>
        </div>
      </dialog>
    </>
  );
}
