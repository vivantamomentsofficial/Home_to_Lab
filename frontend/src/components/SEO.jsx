import React, { createContext, useContext, useEffect } from 'react';

const SEOCollectorContext = createContext(null);

export const SEOProvider = ({ collector, children }) => (
  <SEOCollectorContext.Provider value={collector}>
    {children}
  </SEOCollectorContext.Provider>
);

const DEFAULT_ROBOTS = 'index, follow, max-image-preview:large, max-snippet:-1, max-video-preview:-1';

const SEO = ({ title, description, canonical, keywords, jsonLd, robots }) => {
  const collector = useContext(SEOCollectorContext);

  if (collector) {
    if (title) collector.title = title;
    if (description) collector.description = description;
    if (canonical) collector.canonical = canonical;
    if (keywords) collector.keywords = keywords;
    if (robots) collector.robots = robots;
    if (jsonLd) collector.jsonLd = jsonLd;
  }

  useEffect(() => {
    // Document Title
    if (title) {
      document.title = title;
      const ogTitle = document.querySelector('meta[property="og:title"]');
      if (ogTitle) ogTitle.content = title;
      const twitterTitle = document.querySelector('meta[name="twitter:title"]');
      if (twitterTitle) twitterTitle.content = title;
    }

    // Meta Description
    if (description) {
      let metaDesc = document.querySelector('meta[name="description"]');
      if (!metaDesc) {
        metaDesc = document.createElement('meta');
        metaDesc.name = 'description';
        document.head.appendChild(metaDesc);
      }
      metaDesc.content = description;

      const ogDesc = document.querySelector('meta[property="og:description"]');
      if (ogDesc) ogDesc.content = description;

      const twitterDesc = document.querySelector('meta[name="twitter:description"]');
      if (twitterDesc) twitterDesc.content = description;
    }

    // Meta Keywords
    if (keywords) {
      let metaKw = document.querySelector('meta[name="keywords"]');
      if (!metaKw) {
        metaKw = document.createElement('meta');
        metaKw.name = 'keywords';
        document.head.appendChild(metaKw);
      }
      metaKw.content = keywords;
    }

    // Meta Robots
    let metaRobots = document.querySelector('meta[name="robots"]');
    if (!metaRobots) {
      metaRobots = document.createElement('meta');
      metaRobots.name = 'robots';
      document.head.appendChild(metaRobots);
    }
    metaRobots.content = robots || DEFAULT_ROBOTS;

    // Canonical Link & OpenGraph URL
    const currentUrl = canonical || `https://www.hometolab.in${window.location.pathname}`;
    let canonicalLink = document.querySelector('link[rel="canonical"]');
    if (!canonicalLink) {
      canonicalLink = document.createElement('link');
      canonicalLink.rel = 'canonical';
      document.head.appendChild(canonicalLink);
    }
    canonicalLink.href = currentUrl;

    const ogUrl = document.querySelector('meta[property="og:url"]');
    if (ogUrl) ogUrl.content = currentUrl;

    const twitterUrl = document.querySelector('meta[name="twitter:url"]');
    if (twitterUrl) twitterUrl.content = currentUrl;

    // JSON-LD Structured Data
    let scriptTag = document.querySelector('script[data-seo-jsonld="true"]');
    if (jsonLd) {
      if (!scriptTag) {
        scriptTag = document.createElement('script');
        scriptTag.type = 'application/ld+json';
        scriptTag.setAttribute('data-seo-jsonld', 'true');
        document.head.appendChild(scriptTag);
      }
      scriptTag.textContent = JSON.stringify(jsonLd);
    } else {
      scriptTag?.remove();
    }
  }, [title, description, canonical, keywords, jsonLd, robots]);

  return null;
};

export default SEO;
