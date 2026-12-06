import { useLocation, Link } from 'react-router-dom';
import PublicNavbar from '../components/PublicNavbar';
import PublicFooter from '../components/PublicFooter';
import SEO from '../components/SEO';

export default function NotFound({ guide = false }) {
  const { pathname } = useLocation();
  const isGuide = guide || pathname.startsWith('/blog/');
  const title = isGuide ? 'Guide not found' : 'Page not found';

  return (
    <div className="min-h-screen flex flex-col bg-brand-bg-light dark:bg-brand-bg-dark text-slate-800 dark:text-slate-100">
      <SEO title={`${title} | Home to Lab`} description="The requested page could not be found." robots="noindex, follow" />
      <PublicNavbar />
      <main className="flex-1 flex flex-col items-center justify-center p-6 pt-32 text-center">
        <h1 className="text-2xl font-bold font-display mb-2">{title}</h1>
        <p className="text-sm text-slate-500 dark:text-slate-400 mb-6">
          The {isGuide ? 'guide' : 'page'} you requested may have moved or been removed.
        </p>
        <Link to={isGuide ? '/blog' : '/'} className="btn-primary py-2 px-4 text-sm font-bold">
          {isGuide ? 'Back to Guides' : 'Back to Home'}
        </Link>
      </main>
      <PublicFooter />
    </div>
  );
}
