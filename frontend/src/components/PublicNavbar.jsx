import React, { useState, useEffect, useRef } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import {
  Shield, Menu, X, BookOpen, Code2, ArrowRight, FileText,
  Image as ImageIcon, Sparkles, ChevronDown
} from 'lucide-react';

const TOOL_LINKS = [
  {
    to: '/compiler',
    label: 'Online Compiler & IDE',
    desc: 'Run C, C++, Java, Python & SQL in browser',
    icon: Code2,
  },
  {
    to: '/pdf-tools',
    label: 'PDF Studio',
    desc: 'Merge, split, rotate & compress PDFs locally',
    icon: FileText,
  },
  {
    to: '/image-tools',
    label: 'Image Resizer & Compressor',
    desc: 'Exact KB target (<20KB/<50KB) & passport sizes',
    icon: ImageIcon,
  },
  {
    to: '/lab-report',
    label: 'Lab Report PDF Maker',
    desc: 'Convert code & screenshots to A4 practical PDF',
    icon: Sparkles,
  },
];

const PublicNavbar = () => {
  const { user } = useAuth();
  const [isDrawerOpen, setIsDrawerOpen] = useState(false);
  const [isToolsOpen, setIsToolsOpen] = useState(false);
  const dropdownRef = useRef(null);
  const location = useLocation();

  const isActive = (path) => {
    if (path === '/') return location.pathname === '/';
    return location.pathname.startsWith(path);
  };

  const isToolActive = TOOL_LINKS.some((t) => location.pathname.startsWith(t.to));

  useEffect(() => {
    setIsToolsOpen(false);
    setIsDrawerOpen(false);
  }, [location.pathname]);

  useEffect(() => {
    const handleClickOutside = (e) => {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target)) {
        setIsToolsOpen(false);
      }
    };
    const handleKeyDown = (e) => {
      if (e.key === 'Escape') {
        setIsToolsOpen(false);
        setIsDrawerOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, []);

  return (
    <>
      {/* Clean Floating SaaS Navbar */}
      <header className="public-navbar fixed top-3 sm:top-4 left-3 right-3 sm:left-6 sm:right-6 lg:left-1/2 lg:-translate-x-1/2 lg:w-full lg:max-w-6xl px-4 sm:px-5 py-2 flex items-center justify-between z-50 bg-white/95 dark:bg-slate-950/95 backdrop-blur-md border border-slate-200/90 dark:border-slate-800/90 shadow-sm rounded-2xl">
        {/* Brand Logo */}
        <Link to="/" className="flex items-center gap-2.5 group cursor-pointer shrink-0">
          <div className="bg-sky-100 dark:bg-sky-500/15 w-9 h-9 rounded-lg flex items-center justify-center text-sky-600 dark:text-sky-300 group-hover:scale-105 transition-transform">
            <Shield className="w-5 h-5 stroke-[2.2]" />
          </div>
          <span className="font-bold text-lg sm:text-xl text-slate-900 dark:text-white tracking-tight font-display">
            Cloud<span className="text-brand-primary">Vault</span>
          </span>
        </Link>

        {/* Clean 5-Item Desktop Navigation */}
        <nav className="hidden lg:flex items-center gap-1" aria-label="Main navigation">
          <Link
            to="/"
            className={`px-3.5 py-2 rounded-lg text-sm font-semibold whitespace-nowrap transition-colors ${
              isActive('/')
                ? 'text-brand-primary bg-sky-50 dark:bg-sky-500/10 font-bold'
                : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 hover:bg-slate-100/80 dark:hover:bg-slate-800'
            }`}
          >
            Home
          </Link>

          {/* Student Tools Dropdown */}
          <div
            ref={dropdownRef}
            className="relative"
            onMouseEnter={() => setIsToolsOpen(true)}
            onMouseLeave={() => setIsToolsOpen(false)}
          >
            <button
              type="button"
              onClick={() => setIsToolsOpen((prev) => !prev)}
              aria-expanded={isToolsOpen}
              className={`px-3.5 py-2 rounded-lg text-sm font-semibold whitespace-nowrap inline-flex items-center gap-1.5 transition-colors cursor-pointer ${
                isToolActive
                  ? 'text-brand-primary bg-sky-50 dark:bg-sky-500/10 font-bold'
                  : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 hover:bg-slate-100/80 dark:hover:bg-slate-800'
              }`}
            >
              <span>Tools</span>
              <ChevronDown className={`w-3.5 h-3.5 transition-transform duration-150 ${isToolsOpen ? 'rotate-180' : ''}`} />
            </button>

            <div
              className={`absolute left-1/2 -translate-x-1/2 top-full pt-2 w-80 transition-all duration-150 ${
                isToolsOpen
                  ? 'opacity-100 translate-y-0 pointer-events-auto'
                  : 'opacity-0 -translate-y-1 pointer-events-none'
              }`}
            >
              <div className="bg-white dark:bg-slate-900 border border-slate-200/90 dark:border-slate-800 rounded-2xl shadow-xl p-2 space-y-1">
                {TOOL_LINKS.map((tool) => {
                  const Icon = tool.icon;
                  const active = location.pathname.startsWith(tool.to);
                  return (
                    <Link
                      key={tool.to}
                      to={tool.to}
                      onClick={() => setIsToolsOpen(false)}
                      className={`flex items-start gap-3 p-2.5 rounded-lg transition-colors ${
                        active
                          ? 'bg-sky-50 dark:bg-sky-500/10 text-brand-primary'
                          : 'hover:bg-slate-50 dark:hover:bg-slate-800/80 text-slate-700 dark:text-slate-200'
                      }`}
                    >
                      <div className={`w-8 h-8 rounded-lg flex items-center justify-center shrink-0 mt-0.5 ${
                        active
                          ? 'bg-brand-primary text-white'
                          : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300'
                      }`}>
                        <Icon className="w-4 h-4" />
                      </div>
                      <div className="min-w-0">
                        <div className="text-xs font-bold text-slate-900 dark:text-white leading-snug">
                          {tool.label}
                        </div>
                        <div className="text-[11px] text-slate-500 dark:text-slate-400 leading-snug mt-0.5">
                          {tool.desc}
                        </div>
                      </div>
                    </Link>
                  );
                })}
              </div>
            </div>
          </div>

          <Link
            to="/blog"
            className={`px-3.5 py-2 rounded-lg text-sm font-semibold whitespace-nowrap transition-colors ${
              isActive('/blog')
                ? 'text-brand-primary bg-sky-50 dark:bg-sky-500/10 font-bold'
                : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 hover:bg-slate-100/80 dark:hover:bg-slate-800'
            }`}
          >
            Blog
          </Link>

          <Link
            to="/about"
            className={`px-3.5 py-2 rounded-lg text-sm font-semibold whitespace-nowrap transition-colors ${
              isActive('/about')
                ? 'text-brand-primary bg-sky-50 dark:bg-sky-500/10 font-bold'
                : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 hover:bg-slate-100/80 dark:hover:bg-slate-800'
            }`}
          >
            About
          </Link>

          <Link
            to="/contact"
            className={`px-3.5 py-2 rounded-lg text-sm font-semibold whitespace-nowrap transition-colors ${
              isActive('/contact')
                ? 'text-brand-primary bg-sky-50 dark:bg-sky-500/10 font-bold'
                : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 hover:bg-slate-100/80 dark:hover:bg-slate-800'
            }`}
          >
            Contact
          </Link>
        </nav>

        {/* Right Action Buttons */}
        <div className="flex items-center gap-2.5 shrink-0">
          {user ? (
            <Link
              to="/dashboard"
              className="bg-brand-primary hover:bg-brand-primary-hover text-white py-2 px-4 text-xs sm:text-sm font-bold shadow-xs cursor-pointer inline-flex items-center gap-1.5 rounded-lg transition-colors"
            >
              <span>Dashboard</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          ) : (
            <div className="hidden sm:flex items-center gap-2">
              <Link
                to="/login"
                className="px-3.5 py-2 rounded-lg text-sm font-semibold text-slate-700 dark:text-slate-300 hover:text-slate-900 hover:bg-slate-100/80 transition-colors"
              >
                Sign In
              </Link>
              <Link
                to="/register"
                className="bg-brand-primary hover:bg-brand-primary-hover text-white py-2 px-4 text-sm font-bold rounded-lg shadow-xs transition-colors cursor-pointer inline-flex items-center"
              >
                Sign Up
              </Link>
            </div>
          )}

          {/* Mobile Menu Hamburger */}
          <button
            type="button"
            onClick={() => setIsDrawerOpen(true)}
            className="lg:hidden p-2 bg-slate-100 dark:bg-slate-800 rounded-lg text-slate-700 dark:text-slate-200 cursor-pointer"
            aria-label="Open Navigation Menu"
          >
            <Menu className="w-5 h-5" />
          </button>
        </div>
      </header>

      {/* Mobile Drawer Overlay */}
      {isDrawerOpen && (
        <div className="fixed inset-0 z-[100] flex">
          <div
            className="fixed inset-0 bg-slate-950/60 backdrop-blur-sm transition-opacity"
            onClick={() => setIsDrawerOpen(false)}
          ></div>
          <div className="relative w-80 max-w-[88vw] bg-white dark:bg-slate-950 h-full p-5 sm:p-6 flex flex-col gap-5 shadow-2xl z-10 overflow-y-auto">
            <div className="flex justify-between items-center pb-4 border-b border-slate-100 dark:border-slate-800">
              <div className="flex items-center gap-2.5">
                <div className="bg-sky-100 w-9 h-9 rounded-lg flex items-center justify-center text-sky-600">
                  <Shield className="w-5 h-5 stroke-[2.2]" />
                </div>
                <span className="font-bold text-xl text-slate-900 dark:text-white font-display">
                  Cloud<span className="text-brand-primary">Vault</span>
                </span>
              </div>
              <button
                type="button"
                onClick={() => setIsDrawerOpen(false)}
                className="p-2 rounded-lg text-slate-400 hover:text-slate-600 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
                aria-label="Close Navigation Menu"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="space-y-1">
              <div className="px-3 pb-1 text-[10px] font-bold uppercase tracking-wider text-slate-400">
                Navigation
              </div>
              <Link
                to="/"
                onClick={() => setIsDrawerOpen(false)}
                className="py-2.5 px-3 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 flex items-center gap-2.5 text-sm font-semibold text-slate-700 dark:text-slate-200"
              >
                <Shield className="w-4 h-4 text-brand-primary" /> Home (Quick Transfer)
              </Link>
              <Link
                to="/blog"
                onClick={() => setIsDrawerOpen(false)}
                className="py-2.5 px-3 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 flex items-center gap-2.5 text-sm font-semibold text-slate-700 dark:text-slate-200"
              >
                <BookOpen className="w-4 h-4 text-slate-500" /> Engineering Blog
              </Link>
              <Link
                to="/about"
                onClick={() => setIsDrawerOpen(false)}
                className="py-2.5 px-3 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 flex items-center gap-2.5 text-sm font-semibold text-slate-700 dark:text-slate-200"
              >
                About Us
              </Link>
              <Link
                to="/contact"
                onClick={() => setIsDrawerOpen(false)}
                className="py-2.5 px-3 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 flex items-center gap-2.5 text-sm font-semibold text-slate-700 dark:text-slate-200"
              >
                Contact Support
              </Link>
            </div>

            <div className="space-y-1 pt-2 border-t border-slate-100 dark:border-slate-800">
              <div className="px-3 pb-1 text-[10px] font-bold uppercase tracking-wider text-slate-400">
                Free Student Tools
              </div>
              {TOOL_LINKS.map((tool) => {
                const Icon = tool.icon;
                return (
                  <Link
                    key={tool.to}
                    to={tool.to}
                    onClick={() => setIsDrawerOpen(false)}
                    className="py-2.5 px-3 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 flex items-center gap-2.5 text-sm font-semibold text-slate-700 dark:text-slate-200"
                  >
                    <Icon className="w-4 h-4 text-brand-primary shrink-0" />
                    <span>{tool.label}</span>
                  </Link>
                );
              })}
            </div>

            <div className="mt-auto pt-4 border-t border-slate-100 dark:border-slate-800 flex flex-col gap-2.5">
              {user ? (
                <Link
                  to="/dashboard"
                  onClick={() => setIsDrawerOpen(false)}
                  className="w-full bg-brand-primary text-white py-2.5 rounded-lg text-center text-sm font-bold"
                >
                  Go to Dashboard
                </Link>
              ) : (
                <>
                  <Link
                    to="/login"
                    onClick={() => setIsDrawerOpen(false)}
                    className="w-full btn-secondary py-2.5 rounded-lg text-center text-sm font-semibold"
                  >
                    Sign In
                  </Link>
                  <Link
                    to="/register"
                    onClick={() => setIsDrawerOpen(false)}
                    className="w-full bg-brand-primary text-white py-2.5 rounded-lg text-center text-sm font-bold shadow-sm"
                  >
                    Sign Up Free
                  </Link>
                </>
              )}
            </div>
          </div>
        </div>
      )}
    </>
  );
};

export default PublicNavbar;
