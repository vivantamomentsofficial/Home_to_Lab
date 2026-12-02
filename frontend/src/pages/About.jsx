import React, { useEffect } from 'react';
import { Link } from 'react-router-dom';
import { Server, Cpu, Lock, Mail, Users, HardDrive, Terminal, BookOpen, ShieldCheck } from 'lucide-react';
import PublicNavbar from '../components/PublicNavbar';
import PublicFooter from '../components/PublicFooter';
import SEO from '../components/SEO';

const About = () => {
  useEffect(() => {
    window.scrollTo(0, 0);
  }, []);

  return (
    <div className="min-h-screen flex flex-col bg-brand-bg-light dark:bg-brand-bg-dark text-slate-800 dark:text-slate-200 font-sans relative overflow-x-hidden transition-colors duration-300">
      <SEO 
        title="About - Hometolab.in (CloudVault)" 
        description="Learn why Hometolab.in was built by students to eliminate pendrive shortcut viruses, blocked USB ports, and personal logins on college computer lab machines." 
        keywords="about hometolab, cloudvault about, college lab file transfer, student cloud vault" 
        canonical="https://www.hometolab.in/about" 
      />
      <PublicNavbar />

      <main className="max-w-4xl mx-auto px-4 sm:px-6 py-12 pt-28 sm:pt-36 relative z-10 flex-1 w-full">
        <div className="p-6 sm:p-10 rounded-2xl bg-white/95 dark:bg-slate-900/90 border border-slate-200/90 dark:border-slate-800 shadow-sm space-y-10 animate-scale-up">
          
          {/* Header Title */}
          <div className="border-b border-slate-200/90 dark:border-slate-800 pb-6">
            <h1 className="text-2xl sm:text-3xl font-extrabold font-display text-slate-900 dark:text-white tracking-tight">
              About Hometolab.in (CloudVault)
            </h1>
            <p className="text-sm text-slate-600 dark:text-slate-400 mt-2 leading-relaxed">
              A fast, privacy-first transfer bridge and developer utility created in Anand, Gujarat to replace pendrives and risky personal logins on college lab computers.
            </p>
          </div>

          {/* Mission Section */}
          <section className="space-y-3">
            <h2 className="text-lg font-bold font-display text-slate-900 dark:text-white flex items-center gap-2">
              <Users className="w-4 h-4 text-brand-primary" />
              The Problem We Solved
            </h2>
            <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
              Every computer engineering and IT student knows the struggle of college lab sessions. Lab admins disable USB ports with registry locks, PCs are infected with shortcut viruses that corrupt your assignments, and logging into personal Gmail or WhatsApp Web on shared systems is a major security risk with keyloggers and un-cleared browser cookies.
            </p>
            <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
              <strong>Hometolab.in</strong> (CloudVault) was created by <strong>Aayush Parekh</strong> to make file and code transfers between your home setup and lab machines effortless. Drop your assignment file or paste your code snippet at home, grab an instant 6-digit PIN, punch it into the lab browser, and download your work in 5 seconds.
            </p>
          </section>

          {/* Key Features Grid */}
          <section className="space-y-4">
            <h2 className="text-lg font-bold font-display text-slate-900 dark:text-white flex items-center gap-2">
              <Server className="w-4 h-4 text-brand-primary" />
              Core Capabilities
            </h2>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="p-5 rounded-xl bg-slate-50/70 dark:bg-slate-900/60 border border-slate-200/90 dark:border-slate-800 space-y-2">
                <div className="font-bold text-sm text-slate-900 dark:text-white flex items-center gap-2">
                  <Cpu className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
                  No-Login Quick Transfer
                </div>
                <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
                  Send files up to 25MB or code snippets up to 100KB without creating an account. Retrieve instantly with a temporary 6-digit PIN.
                </p>
              </div>

              <div className="p-5 rounded-xl bg-slate-50/70 dark:bg-slate-900/60 border border-slate-200/90 dark:border-slate-800 space-y-2">
                <div className="font-bold text-sm text-slate-900 dark:text-white flex items-center gap-2">
                  <Lock className="w-4 h-4 text-brand-primary" />
                  Self-Destructing PINs
                </div>
                <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
                  Enable burn-after-reading so files and snippets delete permanently the moment you finish downloading them on the lab PC.
                </p>
              </div>

              <div className="p-5 rounded-xl bg-slate-50/70 dark:bg-slate-900/60 border border-slate-200/90 dark:border-slate-800 space-y-2">
                <div className="font-bold text-sm text-slate-900 dark:text-white flex items-center gap-2">
                  <Terminal className="w-4 h-4 text-blue-600 dark:text-blue-400" />
                  Built-in Online Compiler
                </div>
                <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
                  Execute C, C++, Java, Python, and SQL directly inside the browser. No local compiler installation or admin privileges needed.
                </p>
              </div>

              <div className="p-5 rounded-xl bg-slate-50/70 dark:bg-slate-900/60 border border-slate-200/90 dark:border-slate-800 space-y-2">
                <div className="font-bold text-sm text-slate-900 dark:text-white flex items-center gap-2">
                  <HardDrive className="w-4 h-4 text-indigo-600 dark:text-indigo-400" />
                  Student Cloud Vault
                </div>
                <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
                  Optional free student accounts with 100MB persistent storage for semester notes, manuals, and client-side AES-256 encrypted snippets.
                </p>
              </div>
            </div>
          </section>

          {/* Editorial & Sustainability Section */}
          <section className="space-y-4">
            <h2 className="text-lg font-bold font-display text-slate-900 dark:text-white flex items-center gap-2">
              <BookOpen className="w-4 h-4 text-brand-primary" />
              Engineering Guides &amp; Free Access Model
            </h2>
            <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
              Alongside our transfer bridge and online IDE, we publish practical <Link to="/blog" className="text-brand-primary font-semibold hover:underline">Engineering Guides &amp; Lab Notes</Link> covering campus cybersecurity, exam preparation checklists, and safe file workflows for CS and IT students. Every guide is written from hands-on student engineering experience and reviewed for accuracy.
            </p>
            <div className="p-4 rounded-xl bg-emerald-500/5 border border-emerald-500/20 flex items-start gap-3">
              <ShieldCheck className="w-5 h-5 text-emerald-600 shrink-0 mt-0.5" />
              <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
                <strong>100% Free for Students:</strong> CloudVault has no paid subscriptions or paywalls. Server, database, and cloud storage expenses are supported by non-intrusive Google AdSense placements on public pages, while private workspace dashboards remain completely ad-free.
              </p>
            </div>
          </section>

          {/* Contact Support */}
          <section className="p-5 rounded-xl bg-slate-50 dark:bg-slate-900/50 border border-slate-200/90 dark:border-slate-800 space-y-2">
            <h2 className="text-sm font-bold font-display text-slate-900 dark:text-white flex items-center gap-2">
              <Mail className="w-4 h-4 text-brand-primary" />
              Direct Developer Contact
            </h2>
            <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
              Have suggestions, college feature requests, or encountered an issue in your computer lab? Reach out via our <Link to="/contact" className="text-brand-primary font-semibold hover:underline">Contact page</Link> or email directly:
            </p>
            <div className="text-xs font-mono font-bold text-brand-primary">
              <a href="mailto:aayushparekh26@gmail.com" className="hover:underline">aayushparekh26@gmail.com</a>
            </div>
          </section>

        </div>
      </main>

      <PublicFooter />
    </div>
  );
};

export default About;
