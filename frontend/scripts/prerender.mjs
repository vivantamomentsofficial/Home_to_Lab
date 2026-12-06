import fs from 'fs';
import path from 'path';
import { fileURLToPath, pathToFileURL } from 'url';
import { build } from 'vite';
import { BLOG_POSTS } from '../src/data/blogData.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const frontendRoot = path.resolve(__dirname, '..');
const distDir = path.resolve(frontendRoot, 'dist');
const ssrOutDir = path.resolve(frontendRoot, 'dist-ssr');

const APP_ROUTES = ['/login', '/register', '/dashboard', '/admin', '/admin/login'];

function escapeHtmlAttr(value = '') {
  return String(value)
    .replace(/&/g, '&amp;')
    .replace(/"/g, '&quot;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');
}

function escapeHtmlText(value = '') {
  return String(value)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');
}

function applySeoToHtml(template, seo, appHtml, isHome = false) {
  let out = template;

  if (seo.title) {
    const safeTitle = escapeHtmlText(seo.title);
    const safeTitleAttr = escapeHtmlAttr(seo.title);
    out = out.replace(/<title>[\s\S]*?<\/title>/, `<title>${safeTitle}</title>`);
    out = out.replace(
      /<meta property="og:title" content="[^"]*"\s*\/>/,
      `<meta property="og:title" content="${safeTitleAttr}" />`
    );
    out = out.replace(
      /<meta name="twitter:title" content="[^"]*"\s*\/>/,
      `<meta name="twitter:title" content="${safeTitleAttr}" />`
    );
  }

  if (seo.description) {
    const safeDesc = escapeHtmlAttr(seo.description);
    out = out.replace(
      /<meta name="description" content="[^"]*"\s*\/>/,
      `<meta name="description" content="${safeDesc}" />`
    );
    out = out.replace(
      /<meta property="og:description" content="[^"]*"\s*\/>/,
      `<meta property="og:description" content="${safeDesc}" />`
    );
    out = out.replace(
      /<meta name="twitter:description" content="[^"]*"\s*\/>/,
      `<meta name="twitter:description" content="${safeDesc}" />`
    );
  }

  if (seo.keywords) {
    const safeKw = escapeHtmlAttr(seo.keywords);
    out = out.replace(
      /<meta name="keywords" content="[^"]*"\s*\/>/,
      `<meta name="keywords" content="${safeKw}" />`
    );
  }

  if (seo.robots) {
    const safeRobots = escapeHtmlAttr(seo.robots);
    out = out.replace(
      /<meta name="robots" content="[^"]*"\s*\/>/,
      `<meta name="robots" content="${safeRobots}" />`
    );
  }

  if (seo.canonical) {
    const safeCanon = escapeHtmlAttr(seo.canonical);
    out = out.replace(
      /<link rel="canonical" href="[^"]*"\s*\/>/,
      `<link rel="canonical" href="${safeCanon}" />`
    );
    out = out.replace(
      /<meta property="og:url" content="[^"]*"\s*\/>/,
      `<meta property="og:url" content="${safeCanon}" />`
    );
    out = out.replace(
      /<meta name="twitter:url" content="[^"]*"\s*\/>/,
      `<meta name="twitter:url" content="${safeCanon}" />`
    );
  } else if (!isHome) {
    out = out.replace(/<link rel="canonical" href="[^"]*"\s*\/>/, '');
    out = out.replace(/<meta (?:property="og:url"|name="twitter:url") content="[^"]*"\s*\/>/g, '');
  }

  if (seo.jsonLd || !isHome) {
    const structuredData = seo.jsonLd
      ? `<script type="application/ld+json" data-seo-jsonld="true">${JSON.stringify(seo.jsonLd).replace(/</g, '\\u003c')}</script>`
      : '';
    out = out.replace(
      /<script type="application\/ld\+json" data-seo-jsonld="true">[\s\S]*?<\/script>/,
      () => structuredData
    );
  }

  if (appHtml !== null) {
    out = out.replace('<div id="root"></div>', `<div id="root">${appHtml}</div>`);
  }

  return out;
}

async function runPrerender() {
  console.log('[Prerender] Building SSR bundle...');
  await build({
    root: frontendRoot,
    logLevel: 'warn',
    build: {
      ssr: path.resolve(frontendRoot, 'src/entry-server.jsx'),
      outDir: ssrOutDir,
      emptyOutDir: true,
    },
  });

  const templatePath = path.resolve(distDir, 'index.html');
  const templateHtml = fs.readFileSync(templatePath, 'utf8');

  const appShellHtml = applySeoToHtml(
    templateHtml,
    { title: 'CloudVault | Home to Lab', robots: 'noindex, nofollow' },
    null
  );
  for (const route of APP_ROUTES) {
    const targetDir = path.join(distDir, route.slice(1));
    fs.mkdirSync(targetDir, { recursive: true });
    fs.writeFileSync(path.join(targetDir, 'index.html'), appShellHtml, 'utf8');
  }

  // 2. Load compiled SSR bundle
  const ssrEntryFile = fs.readdirSync(ssrOutDir).find((f) => f.endsWith('.js') || f.endsWith('.mjs'));
  if (!ssrEntryFile) {
    throw new Error('Could not locate compiled SSR entry file in dist-ssr.');
  }

  const { renderRoute } = await import(pathToFileURL(path.resolve(ssrOutDir, ssrEntryFile)).href);

  const routes = [
    '/',
    '/about',
    '/contact',
    '/privacy-policy',
    '/terms',
    '/disclaimer',
    '/acceptable-use-policy',
    '/compiler',
    '/pdf-tools',
    '/lab-report',
    '/image-tools',
    '/blog',
    ...BLOG_POSTS.map((post) => `/blog/${post.slug}`),
  ];

  for (const route of routes) {
    const { html, seo } = renderRoute(route);
    const renderedHtml = applySeoToHtml(templateHtml, seo, html, route === '/');

    const targetPath =
      route === '/'
        ? path.resolve(distDir, 'index.html')
        : path.resolve(distDir, route.replace(/^\//, ''), 'index.html');

    fs.mkdirSync(path.dirname(targetPath), { recursive: true });
    fs.writeFileSync(targetPath, renderedHtml, 'utf8');
  }

  const notFound = renderRoute('/404');
  fs.writeFileSync(path.join(distDir, '404.html'), applySeoToHtml(templateHtml, notFound.seo, notFound.html), 'utf8');

  // 3. Clean up temporary SSR directory
  fs.rmSync(ssrOutDir, { recursive: true, force: true });
  console.log(`[Prerender] Built ${routes.length} public pages, ${APP_ROUTES.length} app entry points, and a 404 page.`);
}

runPrerender().catch((err) => {
  console.error('[Prerender] Failed:', err);
  process.exit(1);
});
