import React, { useEffect, useState } from 'react';
import { useParams, Link } from 'react-router-dom';
import { BLOG_POSTS } from '../data/blogData';
import { ArrowLeft, Clock, Calendar, User, Share2, Check, ArrowRight, CheckCircle2, Square } from 'lucide-react';
import { useToast } from '../context/ToastContext';
import PublicNavbar from '../components/PublicNavbar';
import PublicFooter from '../components/PublicFooter';
import SEO from '../components/SEO';

/**
 * Safely renders inline markdown: **bold**, *italic*, `code`, and [label](url).
 */
const renderInlineMarkdown = (text, keyPrefix = 'inline') => {
  if (!text) return null;

  const tokenRegex = /(\[[^\]]+\]\([^)]+\)|\*\*[^*]+\*\*|`[^`]+`|\*[^*]+\*)/g;
  const parts = text.split(tokenRegex);

  return parts.map((part, idx) => {
    if (!part) return null;
    const key = `${keyPrefix}-${idx}`;

    // Markdown link [label](url)
    if (part.startsWith('[') && part.includes('](') && part.endsWith(')')) {
      const splitIdx = part.indexOf('](');
      const label = part.slice(1, splitIdx);
      const rawUrl = part.slice(splitIdx + 2, -1).trim();

      if (rawUrl.startsWith('/')) {
        return (
          <Link key={key} to={rawUrl} className="text-brand-primary font-semibold hover:underline">
            {renderInlineMarkdown(label, `${key}-lbl`)}
          </Link>
        );
      }

      if (rawUrl.startsWith('https://www.hometolab.in/') || rawUrl === 'https://www.hometolab.in') {
        const internalPath = rawUrl.replace('https://www.hometolab.in', '') || '/';
        return (
          <Link key={key} to={internalPath} className="text-brand-primary font-semibold hover:underline">
            {renderInlineMarkdown(label, `${key}-lbl`)}
          </Link>
        );
      }

      if (rawUrl.startsWith('http://') || rawUrl.startsWith('https://')) {
        return (
          <a
            key={key}
            href={rawUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="text-brand-primary font-semibold hover:underline"
          >
            {renderInlineMarkdown(label, `${key}-lbl`)}
          </a>
        );
      }

      return <span key={key}>{label}</span>;
    }

    // Bold **text**
    if (part.startsWith('**') && part.endsWith('**') && part.length > 4) {
      return (
        <strong key={key} className="font-bold text-slate-900 dark:text-white">
          {renderInlineMarkdown(part.slice(2, -2), `${key}-b`)}
        </strong>
      );
    }

    // Inline code `code`
    if (part.startsWith('`') && part.endsWith('`') && part.length > 2) {
      return (
        <code
          key={key}
          className="px-1.5 py-0.5 mx-0.5 rounded bg-slate-100 dark:bg-slate-800 border border-slate-200/80 dark:border-slate-700 font-mono text-[0.85em] text-brand-primary dark:text-sky-300"
        >
          {part.slice(1, -1)}
        </code>
      );
    }

    // Italic *text*
    if (part.startsWith('*') && part.endsWith('*') && part.length > 2) {
      return (
        <em key={key} className="italic text-slate-800 dark:text-slate-200">
          {part.slice(1, -1)}
        </em>
      );
    }

    return <React.Fragment key={key}>{part}</React.Fragment>;
  });
};

/**
 * Renders normalized article markdown blocks cleanly into React elements.
 */
const renderArticleBlocks = (rawContent = '') => {
  const blocks = rawContent
    .split(/\n\s*\n/)
    .map((b) => b.trim())
    .filter(Boolean);

  return blocks.map((block, index) => {
    const lines = block.split('\n').map((l) => l.trim()).filter(Boolean);
    const firstLine = lines[0] || '';

    // Horizontal rule
    if (block === '---' || /^-{3,}$/.test(block)) {
      return <hr key={index} className="my-6 border-slate-200/90 dark:border-slate-800" />;
    }

    // H2 heading
    if (firstLine.startsWith('## ')) {
      const heading = firstLine.replace(/^##\s+/, '');
      const rest = lines.slice(1).join(' ');
      return (
        <React.Fragment key={index}>
          <h2 className="text-lg sm:text-xl font-bold font-display text-slate-900 dark:text-white mt-8 mb-2 pt-4 border-t border-slate-100 dark:border-slate-800">
            {renderInlineMarkdown(heading, `h2-${index}`)}
          </h2>
          {rest && (
            <p className="leading-relaxed">{renderInlineMarkdown(rest, `h2p-${index}`)}</p>
          )}
        </React.Fragment>
      );
    }

    // H3 heading (plus optional body lines directly under it in the same block)
    if (firstLine.startsWith('### ')) {
      const heading = firstLine.replace(/^###\s+/, '');
      const rest = lines.slice(1).join(' ');
      return (
        <React.Fragment key={index}>
          <h3 className="text-base sm:text-lg font-bold font-display text-slate-900 dark:text-white mt-6 mb-2">
            {renderInlineMarkdown(heading, `h3-${index}`)}
          </h3>
          {rest && (
            <p className="leading-relaxed">{renderInlineMarkdown(rest, `h3p-${index}`)}</p>
          )}
        </React.Fragment>
      );
    }

    // Markdown table
    if (lines.length >= 2 && lines[0].startsWith('|') && lines[1].includes('---')) {
      const parseRow = (row) =>
        row
          .replace(/^\|/, '')
          .replace(/\|$/, '')
          .split('|')
          .map((cell) => cell.trim());

      const headers = parseRow(lines[0]);
      const bodyRows = lines.slice(2).map(parseRow);

      return (
        <div key={index} className="my-5 overflow-x-auto rounded-xl border border-slate-200 dark:border-slate-800">
          <table className="w-full text-left border-collapse text-xs sm:text-sm">
            <thead className="bg-slate-100/80 dark:bg-slate-800/80 text-slate-900 dark:text-white">
              <tr>
                {headers.map((h, hIdx) => (
                  <th key={hIdx} className="px-4 py-3 font-bold border-b border-slate-200 dark:border-slate-700 whitespace-nowrap">
                    {renderInlineMarkdown(h, `th-${index}-${hIdx}`)}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200/80 dark:divide-slate-800 bg-white dark:bg-slate-900/50">
              {bodyRows.map((row, rIdx) => (
                <tr key={rIdx} className="hover:bg-slate-50/70 dark:hover:bg-slate-800/40 transition-colors">
                  {row.map((cell, cIdx) => (
                    <td key={cIdx} className="px-4 py-2.5 text-slate-700 dark:text-slate-300">
                      {renderInlineMarkdown(cell, `td-${index}-${rIdx}-${cIdx}`)}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      );
    }

    // Checklist (- [ ] ...)
    if (lines.every((l) => l.startsWith('- [ ] ') || l.startsWith('- [x] '))) {
      return (
        <ul key={index} className="space-y-2.5 my-4 pl-3 border-l-2 border-emerald-500/40 text-xs sm:text-sm">
          {lines.map((item, i) => {
            const checked = item.startsWith('- [x] ');
            const text = item.replace(/^- \[[ x]\]\s+/, '');
            return (
              <li key={i} className="flex items-start gap-2.5">
                {checked ? (
                  <CheckCircle2 className="w-4 h-4 text-emerald-500 shrink-0 mt-0.5" />
                ) : (
                  <Square className="w-4 h-4 text-brand-primary shrink-0 mt-0.5" />
                )}
                <span className="text-slate-700 dark:text-slate-300">
                  {renderInlineMarkdown(text, `chk-${index}-${i}`)}
                </span>
              </li>
            );
          })}
        </ul>
      );
    }

    // Unordered list (- ...)
    if (lines.every((l) => l.startsWith('- '))) {
      return (
        <ul key={index} className="space-y-2.5 my-4 pl-3 border-l-2 border-brand-primary/40 text-xs sm:text-sm">
          {lines.map((item, i) => (
            <li key={i} className="flex items-start gap-2">
              <CheckCircle2 className="w-3.5 h-3.5 text-brand-primary shrink-0 mt-0.5" />
              <span className="text-slate-700 dark:text-slate-300">
                {renderInlineMarkdown(item.replace(/^-\s+/, ''), `ul-${index}-${i}`)}
              </span>
            </li>
          ))}
        </ul>
      );
    }

    // Ordered list (1. ..., 2. ...)
    if (lines.every((l) => /^\d+\.\s+/.test(l))) {
      return (
        <ol key={index} className="space-y-2.5 my-4 pl-1 text-xs sm:text-sm">
          {lines.map((item, i) => {
            const numMatch = item.match(/^(\d+)\.\s+(.*)$/);
            const num = numMatch ? numMatch[1] : i + 1;
            const body = numMatch ? numMatch[2] : item;
            return (
              <li key={i} className="flex items-start gap-2.5">
                <span className="w-5 h-5 rounded-md bg-brand-primary/10 text-brand-primary font-bold text-[11px] flex items-center justify-center shrink-0 mt-0.5">
                  {num}
                </span>
                <span className="text-slate-700 dark:text-slate-300 leading-relaxed">
                  {renderInlineMarkdown(body, `ol-${index}-${i}`)}
                </span>
              </li>
            );
          })}
        </ol>
      );
    }

    // Fallback paragraph (supports multi-line paragraphs or mixed bullet lines)
    return (
      <p key={index} className="leading-relaxed">
        {renderInlineMarkdown(lines.join(' '), `p-${index}`)}
      </p>
    );
  });
};

const BlogPost = () => {
  const { slug } = useParams();
  const { showToast } = useToast();
  const [copiedLink, setCopiedLink] = useState(false);

  const post = BLOG_POSTS.find(p => p.slug === slug);

  useEffect(() => {
    window.scrollTo(0, 0);
  }, [slug]);

  const handleShare = () => {
    const url = window.location.href;
    if (navigator.clipboard) {
      navigator.clipboard.writeText(url);
      setCopiedLink(true);
      showToast('Article link copied to clipboard!', 'success');
      setTimeout(() => setCopiedLink(false), 2000);
    }
  };

  if (!post) {
    return (
      <div className="min-h-screen flex flex-col bg-brand-bg-light dark:bg-brand-bg-dark text-slate-800 dark:text-slate-100">
        <SEO
          title="Guide Not Found | Hometolab.in"
          description="The requested guide could not be found."
          canonical="https://www.hometolab.in/blog"
          robots="noindex, follow"
        />
        <PublicNavbar />
        <div className="flex-1 flex flex-col items-center justify-center p-6 text-center pt-32">
          <h1 className="text-2xl font-bold font-display text-slate-900 dark:text-white mb-2">Guide Not Found</h1>
          <p className="text-xs text-slate-500 dark:text-slate-400 mb-6">The article you are looking for does not exist or may have moved.</p>
          <Link to="/blog" className="btn-primary py-2 px-4 text-xs font-bold inline-flex items-center gap-1.5">
            <ArrowLeft className="w-3.5 h-3.5" /> Back to Guides
          </Link>
        </div>
        <PublicFooter />
      </div>
    );
  }

  const relatedPosts = BLOG_POSTS.filter(p => p.slug !== slug).slice(0, 2);

  const articleJsonLd = {
    '@context': 'https://schema.org',
    '@type': 'BlogPosting',
    'headline': post.title,
    'description': post.summary || post.subtitle,
    'author': {
      '@type': 'Person',
      'name': post.author,
      'url': 'https://www.hometolab.in/about'
    },
    'datePublished': post.date,
    'publisher': {
      '@type': 'Organization',
      'name': 'CloudVault - Home to Lab',
      'url': 'https://www.hometolab.in',
      'logo': 'https://www.hometolab.in/assets/favicon.svg'
    },
    'mainEntityOfPage': `https://www.hometolab.in/blog/${post.slug}`,
  };

  return (
    <div className="min-h-screen flex flex-col bg-brand-bg-light dark:bg-brand-bg-dark text-slate-800 dark:text-slate-200 font-sans relative overflow-x-hidden transition-colors duration-300">
      <SEO 
        title={`${post.title} | Hometolab.in`} 
        description={post.summary || post.subtitle} 
        keywords={`hometolab, college lab transfer, ${post.category}, ${post.title}`} 
        canonical={`https://www.hometolab.in/blog/${post.slug}`} 
        jsonLd={articleJsonLd}
      />
      
      <PublicNavbar />

      <main className="max-w-3xl mx-auto px-4 sm:px-6 py-12 pt-28 sm:pt-36 flex-1 w-full">
        {/* Top Back Link */}
        <div className="mb-6 flex items-center justify-between gap-2">
          <Link
            to="/blog"
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-white dark:bg-slate-900 border border-slate-200/90 dark:border-slate-800 text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white text-xs font-semibold transition shadow-2xs"
          >
            <ArrowLeft className="w-3.5 h-3.5 text-brand-primary" /> Back to Guides
          </Link>
          <span className="text-[11px] text-slate-400 font-mono hidden sm:inline">
            hometolab.in / blog
          </span>
        </div>

        <article className="p-6 sm:p-10 rounded-2xl bg-white/95 dark:bg-slate-900/90 border border-slate-200/90 dark:border-slate-800 shadow-sm space-y-8 animate-scale-up">
          {/* Header Section */}
          <div className="border-b border-slate-200/90 dark:border-slate-800 pb-6 space-y-4">
            <div className="flex items-center justify-between gap-3 flex-wrap">
              <span className="px-2.5 py-0.5 bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 text-[11px] font-semibold rounded-md">
                {post.category}
              </span>
              <div className="flex items-center gap-3 text-xs text-slate-500 dark:text-slate-400">
                <span className="flex items-center gap-1 font-medium">
                  <Clock className="w-3.5 h-3.5" /> {post.readTime}
                </span>
                <span>•</span>
                <button
                  type="button"
                  onClick={handleShare}
                  className="flex items-center gap-1 text-brand-primary hover:underline font-semibold cursor-pointer"
                  title="Copy share link"
                >
                  {copiedLink ? (
                    <>
                      <Check className="w-3.5 h-3.5 text-emerald-500" />
                      <span className="text-emerald-500">Link Copied</span>
                    </>
                  ) : (
                    <>
                      <Share2 className="w-3.5 h-3.5" />
                      <span>Share</span>
                    </>
                  )}
                </button>
              </div>
            </div>

            <h1 className="text-2xl sm:text-3xl md:text-4xl font-extrabold font-display text-slate-900 dark:text-white leading-tight tracking-tight">
              {post.title}
            </h1>

            {post.subtitle && (
              <p className="text-sm sm:text-base text-slate-600 dark:text-slate-400 leading-relaxed font-normal">
                {post.subtitle}
              </p>
            )}

            <div className="flex items-center gap-3 pt-2 text-xs text-slate-500 dark:text-slate-400">
              <div className="flex items-center gap-1.5 font-semibold text-slate-700 dark:text-slate-300">
                <User className="w-3.5 h-3.5 text-brand-primary" />
                <span>{post.author}</span>
              </div>
              <span>•</span>
              <div className="flex items-center gap-1">
                <Calendar className="w-3.5 h-3.5" />
                <span>{post.date}</span>
              </div>
            </div>
          </div>

          {/* Article Body Content */}
          <div className="space-y-5 text-sm sm:text-[15px] text-slate-700 dark:text-slate-300 leading-relaxed font-sans">
            {renderArticleBlocks(post.content)}
          </div>

          {/* Author Bio Card */}
          <div className="p-5 rounded-xl bg-slate-50/70 dark:bg-slate-900/60 border border-slate-200/90 dark:border-slate-800 flex items-center gap-4">
            <div className="w-10 h-10 rounded-xl bg-brand-primary/10 text-brand-primary flex items-center justify-center shrink-0">
              <User className="w-5 h-5 stroke-[2.2]" />
            </div>
            <div className="min-w-0">
              <h3 className="font-bold text-slate-900 dark:text-white text-xs sm:text-sm">{post.author}</h3>
              <p className="text-[11px] text-brand-primary font-medium">{post.authorRole || 'Founder & Engineering Student'}</p>
              <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
                Building Hometolab.in to replace pendrives and solve computer lab file transfer hassles in Anand, Gujarat.
              </p>
            </div>
          </div>
        </article>

        {/* Related Articles */}
        {relatedPosts.length > 0 && (
          <div className="mt-10 space-y-4">
            <h3 className="text-base font-bold font-display text-slate-900 dark:text-white">More Guides</h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {relatedPosts.map(rel => (
                <Link
                  key={rel.id}
                  to={`/blog/${rel.slug}`}
                  className="p-5 rounded-xl bg-white/95 dark:bg-slate-900/90 border border-slate-200/90 dark:border-slate-800 hover:border-slate-300 dark:hover:border-slate-700 transition flex flex-col justify-between group shadow-2xs"
                >
                  <div>
                    <span className="text-[10px] font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wider block mb-1">
                      {rel.category}
                    </span>
                    <h4 className="font-bold text-slate-900 dark:text-white text-xs sm:text-sm group-hover:text-brand-primary transition-colors leading-snug">
                      {rel.title}
                    </h4>
                  </div>
                  <div className="mt-3 text-xs font-semibold text-brand-primary flex items-center gap-1 group-hover:translate-x-0.5 transition-transform">
                    <span>Read Guide</span>
                    <ArrowRight className="w-3 h-3" />
                  </div>
                </Link>
              ))}
            </div>
          </div>
        )}
      </main>

      <PublicFooter />
    </div>
  );
};

export default BlogPost;
