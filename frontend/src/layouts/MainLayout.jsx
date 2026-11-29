import { useLayoutEffect, useRef } from 'react';
import { Outlet, useLocation, useNavigationType } from 'react-router-dom';
import Header from '../components/Header';
import Footer from '../components/Footer';

const MainLayout = () => {
  const { pathname, hash } = useLocation();
  const navigationType = useNavigationType();
  const previousPath = useRef(pathname);
  const main = useRef(null);

  useLayoutEffect(() => {
    const changedPage = previousPath.current !== pathname;
    previousPath.current = pathname;
    if (!changedPage || navigationType === 'POP' || hash) return;
    window.scrollTo({ top: 0, behavior: 'instant' });
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

    const entrance = main.current.animate?.(
      [{ opacity: 0.55 }, { opacity: 1 }],
      { duration: 300, easing: 'ease-out' },
    );
    return () => entrance?.cancel();
  }, [pathname, hash, navigationType]);

  return (
    <div className="app-container">
      <Header />
      <main className="main-content" ref={main}>
        <Outlet />
      </main>
      <Footer />
    </div>
  );
};

export default MainLayout;
