import React from 'react';
import { renderToString } from 'react-dom/server';
import { StaticRouter, Routes, Route } from 'react-router-dom';
import { AuthProvider } from './context/AuthContext';
import { ThemeProvider } from './context/ThemeContext';
import { ToastProvider } from './context/ToastContext';
import { SEOProvider } from './components/SEO';
import Home from './pages/Home';
import About from './pages/About';
import Contact from './pages/Contact';
import PrivacyPolicy from './pages/PrivacyPolicy';
import TermsOfService from './pages/TermsOfService';
import Disclaimer from './pages/Disclaimer';
import AcceptableUsePolicy from './pages/AcceptableUsePolicy';
import Blog from './pages/Blog';
import BlogPost from './pages/BlogPost';
import OneCompilerStudio from './pages/OneCompilerStudio';
import PdfTools from './pages/PdfTools';
import LabReportMaker from './pages/LabReportMaker';
import ImageTools from './pages/ImageTools';
import NotFound from './pages/NotFound';

export function renderRoute(url) {
  const seoCollector = {};

  const appHtml = renderToString(
    <SEOProvider collector={seoCollector}>
      <StaticRouter location={url}>
        <AuthProvider>
          <ThemeProvider>
            <ToastProvider>
              <Routes>
                <Route path="/" element={<Home />} />
                <Route path="/about" element={<About />} />
                <Route path="/contact" element={<Contact />} />
                <Route path="/disclaimer" element={<Disclaimer />} />
                <Route path="/privacy-policy" element={<PrivacyPolicy />} />
                <Route path="/terms" element={<TermsOfService />} />
                <Route path="/acceptable-use-policy" element={<AcceptableUsePolicy />} />
                <Route path="/blog" element={<Blog />} />
                <Route path="/blog/:slug" element={<BlogPost />} />
                <Route path="/compiler" element={<OneCompilerStudio />} />
                <Route path="/pdf-tools" element={<PdfTools />} />
                <Route path="/lab-report" element={<LabReportMaker />} />
                <Route path="/image-tools" element={<ImageTools />} />
                <Route path="*" element={<NotFound />} />
              </Routes>
            </ToastProvider>
          </ThemeProvider>
        </AuthProvider>
      </StaticRouter>
    </SEOProvider>
  );

  return { html: appHtml, seo: seoCollector };
}
