import {Await, useLocation} from 'react-router';
import {Suspense, useEffect, useState} from 'react';
import type {
  CartApiQueryFragment,
  FooterQuery,
  HeaderQuery,
} from 'storefrontapi.generated';
import {Aside} from '~/components/Aside';
import {PelHeader} from '~/components/PelHeader';
import {PelFooter} from '~/components/PelFooter';
import {CommunityPanel} from '~/components/home/CommunityPanel';
import {CartMain} from '~/components/CartMain';
import {useScrollMotion} from '~/components/motion/useScrollMotion';

interface PageLayoutProps {
  cart: Promise<CartApiQueryFragment | null>;
  footer: Promise<FooterQuery | null>;
  header: HeaderQuery;
  isLoggedIn: Promise<boolean>;
  publicStoreDomain: string;
  children?: React.ReactNode;
}

export function PageLayout({cart, children = null}: PageLayoutProps) {
  const {pathname} = useLocation();
  const [pastRack, setPastRack] = useState(false);

  // On small screens keep the community button out of the way of Quick Shop.
  // Bring it back once the visitor scrolls down to the club sections.
  useEffect(() => {
    if (pathname !== '/') return;
    const rack = document.querySelector('.pel-rack');
    if (!rack) return;
    const observer = new IntersectionObserver(([entry]) => {
      setPastRack(!entry.isIntersecting);
    });
    observer.observe(rack);
    return () => observer.disconnect();
  }, [pathname]);

  // Scroll motion for the whole site. It used to be called from _index and
  // ShopPage only, which is why everything else sat still.
  useScrollMotion();

  return (
    <Aside.Provider>
      {/* The cart drawer is the only aside the branded chrome can open. The
          skeleton's search and mobile-menu asides were never wired to a trigger
          — PelHeader shows all three nav links inline, even at 360px — so they
          only ever rendered off-screen. Dropping them also removes the stock
          menu's links from every page's HTML; they pointed at empty Shopify
          pages, which was the site's only crawl path to them. */}
      <CartAside cart={cart} />
      <PelHeader />
      <main>{children}</main>
      <PelFooter />
      <div
        className={
          pathname === '/' && pastRack
            ? 'pel-fabs'
            : 'pel-fabs pel-fabs--redundant'
        }
      >
        <CommunityPanel />
      </div>
    </Aside.Provider>
  );
}

function CartAside({cart}: {cart: PageLayoutProps['cart']}) {
  return (
    <Suspense
      fallback={
        <Aside type="cart" heading="YOUR BAG">
          <p>Loading cart ...</p>
        </Aside>
      }
    >
      <Await resolve={cart}>
        {(resolved) => {
          const count = resolved?.totalQuantity ?? 0;
          // The reference names the contents rather than the container: "3 items
          // in your bag" tells you something, "CART" repeats the icon you clicked.
          const heading =
            count > 0
              ? `${count} ITEM${count === 1 ? '' : 'S'} IN YOUR BAG`
              : 'YOUR BAG';
          return (
            <Aside type="cart" heading={heading}>
              <CartMain cart={resolved} layout="aside" />
            </Aside>
          );
        }}
      </Await>
    </Suspense>
  );
}
