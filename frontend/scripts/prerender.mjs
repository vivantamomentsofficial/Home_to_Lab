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

const ADSENSE_SCRIPT = `<script async src="https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=ca-pub-4885884049874914" crossorigin="anonymous"></script>`;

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

function applySeoToHtml(template, seo, appHtml, includeAdsense) {
  let out = template;

  out = out.replace(
    '<!--ADSENSE_SCRIPT_PLACEHOLDER-->',
    includeAdsense ? ADSENSE_SCRIPT : ''
  );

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
  }

  if (seo.jsonLd) {
    const jsonString = JSON.stringify(seo.jsonLd).replace(/<\/script/gi, '<\\/script');
    out = out.replace(
      /<script type="application\/ld\+json" data-seo-jsonld="true">[\s\S]*?<\/script>/,
      `<script type="application/ld+json" data-seo-jsonld="true">${jsonString}</script>`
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

  // 1. Write non-AdSense app shell for private/auth routes (/login, /register, /dashboard, /admin)
  const appShellHtml = applySeoToHtml(
    templateHtml,
    { robots: 'noindex, nofollow' },
    null,
    false
  );
  fs.writeFileSync(path.resolve(distDir, 'app.html'), appShellHtml, 'utf8');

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
    const renderedHtml = applySeoToHtml(templateHtml, seo, html, true);

    const targetPath =
      route === '/'
        ? path.resolve(distDir, 'index.html')
        : path.resolve(distDir, route.replace(/^\//, ''), 'index.html');

    fs.mkdirSync(path.dirname(targetPath), { recursive: true });
    fs.writeFileSync(targetPath, renderedHtml, 'utf8');
  }

  // 3. Clean up temporary SSR directory
  fs.rmSync(ssrOutDir, { recursive: true, force: true });
  console.log(`[Prerender] Successfully prerendered ${routes.length} public routes + app.html shell.`);
}

runPrerender().catch((err) => {
  console.error('[Prerender] Failed:', err);
  process.exit(1);
});
