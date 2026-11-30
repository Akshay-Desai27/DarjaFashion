import { useLayoutEffect, useRef, useSyncExternalStore } from 'react';
import { Outlet, useLocation, useNavigationType } from 'react-router-dom';
import Header from '../components/Header';
import Footer from '../components/Footer';

function subscribeToConnection(update) {
  window.addEventListener('online', update);
  window.addEventListener('offline', update);
  return () => {
    window.removeEventListener('online', update);
    window.removeEventListener('offline', update);
  };
}

const isOnline = () => navigator.onLine;

const MainLayout = () => {
  const online = useSyncExternalStore(subscribeToConnection, isOnline);
  const { pathname, hash, search } = useLocation();
  const navigationType = useNavigationType();
  const page = pathname === '/search' ? pathname + (new URLSearchParams(search).get('q') ?? '') : pathname;
  const previousPage = useRef(page);
  const main = useRef(null);

  useLayoutEffect(() => {
    const changedPage = previousPage.current !== page;
    previousPage.current = page;
    if (!changedPage || navigationType === 'POP' || hash) return;
    window.scrollTo({ top: 0, behavior: 'instant' });
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

    const entrance = main.current.animate?.(
      [{ opacity: 0.55 }, { opacity: 1 }],
      { duration: 300, easing: 'ease-out' },
    );
    return () => entrance?.cancel();
  }, [page, hash, navigationType]);

  return (
    <div className="app-container">
      <Header />
      <main className="main-content" ref={main}>
        {!online && <p className="offline-notice" role="status">You’re offline. You can browse saved products. Stock, sign-in and checkout need a connection.</p>}
        <Outlet />
      </main>
      <Footer />
    </div>
  );
};

export default MainLayout;
