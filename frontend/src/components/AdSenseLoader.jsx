import { useEffect } from 'react';
import { useLocation } from 'react-router-dom';

/**
 * AdSenseLoader Component
 * Dynamically injects Google AdSense script strictly on public content pages.
 * AdSense policy requires script exclusion on private/authenticated/login screens
 * (e.g. /dashboard, /admin, /login, /register) that lack publisher content.
 */
const PUBLIC_PATHS = [
  '/',
  '/about',
  '/contact',
  '/privacy-policy',
  '/terms',
  '/disclaimer',
  '/acceptable-use-policy',
  '/blog',
  '/compiler',
  '/pdf-tools',
  '/lab-report',
  '/image-tools',
];

const ADSENSE_CLIENT_ID = 'ca-pub-4885884049874914';

const AdSenseLoader = () => {
  const location = useLocation();

  useEffect(() => {
    const currentPath = location.pathname;
    const isPublicRoute =
      PUBLIC_PATHS.includes(currentPath) || currentPath.startsWith('/blog/');

    if (!isPublicRoute) {
      return;
    }

    const existingScript = document.querySelector(
      `script[src*="pagead2.googlesyndication.com"]`
    );

    if (!existingScript) {
      const script = document.createElement('script');
      script.src = `https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=${ADSENSE_CLIENT_ID}`;
      script.async = true;
      script.crossOrigin = 'anonymous';
      document.head.appendChild(script);
    }
  }, [location.pathname]);

  return null;
};

export default AdSenseLoader;
