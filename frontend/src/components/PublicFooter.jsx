import React, { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import { Link } from 'react-router-dom';
import { Shield, Code2, FileText, Image as ImageIcon, Sparkles } from 'lucide-react';

const PublicFooter = () => {
  const [isCreatorOpen, setIsCreatorOpen] = useState(false);

  useEffect(() => {
    if (!isCreatorOpen) return undefined;

    const previousOverflow = document.body.style.overflow;
    const handleKeyDown = (event) => {
      if (event.key === 'Escape') setIsCreatorOpen(false);
    };

    document.body.style.overflow = 'hidden';
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.body.style.overflow = previousOverflow;
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [isCreatorOpen]);

  return (
    <footer className="w-full bg-white dark:bg-slate-950 border-t border-slate-200/80 dark:border-slate-800 relative z-20 mt-auto text-slate-600 dark:text-slate-300">
      <div className="max-w-6xl mx-auto px-5 sm:px-6 py-12">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-12 gap-8 lg:gap-10 mb-10">
          {/* Brand Column */}
          <div className="sm:col-span-2 lg:col-span-4 space-y-4">
            <Link to="/" className="inline-flex items-center gap-2.5 group">
              <div className="bg-sky-100 dark:bg-sky-500/15 w-9 h-9 rounded-lg flex items-center justify-center text-sky-600 dark:text-sky-300">
                <Shield className="w-5 h-5 stroke-[2.2]" />
              </div>
              <span className="font-bold text-xl text-slate-900 dark:text-white tracking-tight font-display">
                Cloud<span className="text-brand-primary">Vault</span>
              </span>
            </Link>
            <p className="text-xs leading-relaxed text-slate-500 dark:text-slate-400 max-w-xs">
              Fast, zero-login temporary file &amp; clipboard bridge between home laptops and college computer labs — with free browser-based PDF, Image, and Compiler utilities.
            </p>
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-emerald-500/10 text-emerald-600 font-mono text-[11px] font-bold border border-emerald-500/20">
              <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse"></span>
              All Systems Operational
            </div>
          </div>

          {/* Student Tools Column */}
          <div className="lg:col-span-3 space-y-3.5">
            <h3 className="text-[11px] font-bold uppercase tracking-wider text-slate-900 dark:text-white font-display">
              Student Tools
            </h3>
            <ul className="space-y-2.5 text-xs font-medium text-slate-600 dark:text-slate-400">
              <li>
                <Link
                  to="/compiler"
                  className="hover:text-brand-primary transition-colors inline-flex items-center gap-2"
                  title="Free In-Browser Online Compiler & IDE"
                >
                  <Code2 className="w-3.5 h-3.5 text-slate-400" />
                  <span>Online Compiler &amp; IDE</span>
                </Link>
              </li>
              <li>
                <Link
                  to="/pdf-tools"
                  className="hover:text-brand-primary transition-colors inline-flex items-center gap-2"
                  title="Free Client-Side PDF Merge, Split, Compress & Image to PDF"
                >
                  <FileText className="w-3.5 h-3.5 text-slate-400" />
                  <span>PDF Studio (Merge &amp; Split)</span>
                </Link>
              </li>
              <li>
                <Link
                  to="/image-tools"
                  className="hover:text-brand-primary transition-colors inline-flex items-center gap-2"
                  title="Compress Photo to Exact KB & Exam Resizer"
                >
                  <ImageIcon className="w-3.5 h-3.5 text-slate-400" />
                  <span>Image Compressor &amp; Resizer</span>
                </Link>
              </li>
              <li>
                <Link
                  to="/lab-report"
                  className="hover:text-brand-primary transition-colors inline-flex items-center gap-2"
                  title="Generate Submission-Ready A4 Lab Practical PDF"
                >
                  <Sparkles className="w-3.5 h-3.5 text-slate-400" />
                  <span>Lab Report PDF Maker</span>
                </Link>
              </li>
            </ul>
          </div>

          {/* Platform & Resources Column */}
          <div className="lg:col-span-2 space-y-3.5">
            <h3 className="text-[11px] font-bold uppercase tracking-wider text-slate-900 dark:text-white font-display">
              Resources
            </h3>
            <ul className="space-y-2.5 text-xs font-medium text-slate-600 dark:text-slate-400">
              <li>
                <Link to="/" className="hover:text-brand-primary transition-colors">
                  Lab File Transfer
                </Link>
              </li>
              <li>
                <Link to="/blog" className="hover:text-brand-primary transition-colors">
                  Engineering Blog
                </Link>
              </li>
              <li>
                <Link to="/about" className="hover:text-brand-primary transition-colors">
                  About Us
                </Link>
              </li>
              <li>
                <Link to="/contact" className="hover:text-brand-primary transition-colors">
                  Contact Support
                </Link>
              </li>
            </ul>
          </div>

          {/* Legal & Compliance Column */}
          <div className="lg:col-span-3 space-y-3.5">
            <h3 className="text-[11px] font-bold uppercase tracking-wider text-slate-900 dark:text-white font-display">
              Legal &amp; Policies
            </h3>
            <ul className="space-y-2.5 text-xs font-medium text-slate-600 dark:text-slate-400">
              <li>
                <Link to="/privacy-policy" className="hover:text-brand-primary transition-colors">
                  Privacy Policy
                </Link>
              </li>
              <li>
                <Link to="/terms" className="hover:text-brand-primary transition-colors">
                  Terms of Service
                </Link>
              </li>
              <li>
                <Link to="/acceptable-use-policy" className="hover:text-brand-primary transition-colors">
                  Acceptable Use Policy
                </Link>
              </li>
              <li>
                <Link to="/disclaimer" className="hover:text-brand-primary transition-colors">
                  Website Disclaimer
                </Link>
              </li>
            </ul>
          </div>
        </div>

        {/* Bottom Copyright Bar */}
        <div className="pt-6 border-t border-slate-200/80 dark:border-slate-800 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-slate-500 dark:text-slate-400">
          <p>© 2025–2026 CloudVault (hometolab.in). Built by Aayush Parekh in Anand, Gujarat.</p>
          <div className="flex items-center gap-3 text-xs">
            <button
              type="button"
              onClick={() => setIsCreatorOpen(true)}
              className="font-semibold text-slate-700 dark:text-slate-300 hover:text-brand-primary transition-colors cursor-pointer"
              aria-haspopup="dialog"
              aria-label="About the creator"
            >
              Developer Info
            </button>
            <span className="text-slate-300 dark:text-slate-700">•</span>
            <Link to="/contact" className="hover:text-brand-primary transition-colors font-medium">
              Support
            </Link>
            <span className="text-slate-300 dark:text-slate-700">•</span>
            <Link to="/privacy-policy" className="hover:text-brand-primary transition-colors font-medium">
              Privacy
            </Link>
          </div>
        </div>
      </div>

      {isCreatorOpen && createPortal(
        <div
          className="creator-modal-backdrop fixed inset-0 z-[9999] flex items-center justify-center px-5"
          role="presentation"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget) setIsCreatorOpen(false);
          }}
        >
          <div
            className="creator-glass-modal relative w-full max-w-md text-center"
            role="dialog"
            aria-modal="true"
            aria-labelledby="creator-modal-title"
            onMouseDown={(event) => event.stopPropagation()}
          >
            <button
              type="button"
              onClick={(event) => {
                event.preventDefault();
                event.stopPropagation();
                setIsCreatorOpen(false);
              }}
              className="creator-modal-close absolute right-5 top-5 z-20"
              aria-label="Close creator information"
            >
              <i className="fa-solid fa-xmark" aria-hidden="true"></i>
            </button>
            <div className="creator-modal-content relative z-10 px-8 py-10 sm:px-12 sm:py-12">
              <div className="creator-modal-mark" aria-hidden="true">
                <i className="fa-solid fa-code"></i>
              </div>
              <p className="mt-4 text-[11px] font-bold uppercase tracking-[0.2em] text-rose-600 dark:text-rose-300">
                The person behind CloudVault
              </p>
              <h2 id="creator-modal-title" className="mt-2 text-3xl font-black text-slate-900 dark:text-white">
                Aayush Parekh
              </h2>
              <p className="mx-auto mt-4 max-w-xs text-sm leading-6 text-slate-600 dark:text-slate-300">
                Built with care to make moving from home to the lab feel simple. Need help or want to say hello?
              </p>
              <div className="mt-6 flex flex-col items-center gap-3 text-sm">
                <a className="creator-contact-link" href="mailto:aayushparekh26@gmail.com">
                  <i className="fa-solid fa-envelope" aria-hidden="true"></i>
                  aayushparekh26@gmail.com
                </a>
                <a
                  className="creator-contact-link"
                  href="https://www.instagram.com/aayush.2667/"
                  target="_blank"
                  rel="noreferrer"
                >
                  <i className="fa-brands fa-instagram" aria-hidden="true"></i>
                  @aayush.2667
                </a>
              </div>
            </div>
          </div>
        </div>
      , document.body)}
    </footer>
  );
};

export default PublicFooter;
