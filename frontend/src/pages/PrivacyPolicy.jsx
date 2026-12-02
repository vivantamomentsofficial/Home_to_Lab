import React, { useEffect } from 'react';
import { Link } from 'react-router-dom';
import { Mail, ExternalLink } from 'lucide-react';
import PublicNavbar from '../components/PublicNavbar';
import PublicFooter from '../components/PublicFooter';
import SEO from '../components/SEO';

const PrivacyPolicy = () => {
  useEffect(() => {
    window.scrollTo(0, 0);
  }, []);

  return (
    <div className="min-h-screen flex flex-col bg-brand-bg-light dark:bg-brand-bg-dark text-slate-800 dark:text-slate-200 font-sans relative overflow-x-hidden transition-colors duration-300">
      <SEO 
        title="Privacy Policy - Hometolab.in (CloudVault)" 
        description="Privacy Policy for Hometolab.in (CloudVault) - explaining zero-retention temporary transfers, data protection, cookies, and Google AdSense compliance." 
        keywords="hometolab privacy policy, cloudvault privacy policy, data privacy, google adsense cookies" 
        canonical="https://www.hometolab.in/privacy-policy" 
      />
      <PublicNavbar />

      <main className="max-w-4xl mx-auto px-4 sm:px-6 py-12 pt-28 sm:pt-36 relative z-10 flex-1 w-full">
        <div className="p-6 sm:p-10 rounded-2xl bg-white/95 dark:bg-slate-900/90 border border-slate-200/90 dark:border-slate-800 shadow-sm space-y-8 animate-scale-up">
          
          {/* Title Header */}
          <div className="border-b border-slate-200/90 dark:border-slate-800 pb-6">
            <h1 className="text-2xl sm:text-3xl font-extrabold font-display text-slate-900 dark:text-white tracking-tight">
              Privacy Policy
            </h1>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-2">
              Effective Date: September 4, 2026 | Last Updated: December 2, 2026
            </p>
          </div>

          <div className="space-y-6 text-xs sm:text-sm text-slate-600 dark:text-slate-300 leading-relaxed font-sans">
            <p>
              Welcome to <strong>CloudVault</strong> (also known as <em>Home to Lab</em>), operated by Aayush Parekh in Anand, Gujarat, India. We are committed to protecting your privacy, securing your personal assignment files, and ensuring transparent data management practices. This Privacy Policy explains how we collect, use, store, and protect your information when you visit or use <code className="text-brand-primary font-mono text-xs bg-brand-primary/10 px-1.5 py-0.5 rounded">https://www.hometolab.in</code>.
            </p>

            {/* Section 1 */}
            <section className="space-y-3">
              <h2 className="text-base sm:text-lg font-bold font-display text-slate-800 dark:text-white flex items-center gap-2">
                <span className="w-6 h-6 rounded-lg bg-brand-primary/10 text-brand-primary text-xs flex items-center justify-center font-bold">1</span>
                Information We Collect
              </h2>
              <p>We collect only the essential information required to deliver temporary file transfers, personal cloud storage, and online clipboard services:</p>
              <ul className="list-disc list-inside space-y-1.5 text-slate-500 dark:text-slate-400 pl-2">
                <li><strong className="text-slate-800 dark:text-slate-200">Account Data:</strong> When you optionally register a Student Vault account, we collect your email address, full display name, and college/school name.</li>
                <li><strong className="text-slate-800 dark:text-slate-200">User Content:</strong> Files, clipboard notes, and temporary 6-digit share codes you explicitly upload or create.</li>
                <li><strong className="text-slate-800 dark:text-slate-200">No-Login Quick Shares:</strong> Files and text shared without an account automatically delete permanently upon code expiration (10 minutes to 24 hours) or immediately upon retrieval if Burn-After-Reading is enabled. Anonymized SHA-256 hashed IP addresses are temporarily used for rate limiting and abuse prevention.</li>
                <li><strong className="text-slate-800 dark:text-slate-200">Security &amp; Audit Logs:</strong> IP address, browser user agent, and login timestamps recorded for registered account security monitoring.</li>
              </ul>
            </section>

            {/* Section 2 - Google AdSense & Cookies */}
            <section className="space-y-3 p-6 rounded-2xl bg-slate-50 dark:bg-slate-900/60 border border-slate-200 dark:border-slate-800">
              <h2 className="text-base sm:text-lg font-bold font-display text-slate-800 dark:text-white flex items-center gap-2">
                <span className="w-6 h-6 rounded-lg bg-brand-primary/10 text-brand-primary text-xs flex items-center justify-center font-bold">2</span>
                Google AdSense, Cookies &amp; Third-Party Advertising
              </h2>
              <p>
                We use <strong>Google AdSense</strong> on public pages to help fund server, bandwidth, and database hosting costs so CloudVault remains free for students. Google and third-party advertising vendors use cookies and web beacons to serve ads based on your prior visits to this website or other websites on the internet.
              </p>
              <ul className="list-disc list-inside space-y-2 text-slate-500 dark:text-slate-400">
                <li><strong>How Google Uses Your Data:</strong> Learn how Google collects and processes data when you use partner sites at{' '}
                  <a href="https://policies.google.com/technologies/partner-sites" target="_blank" rel="noopener noreferrer" className="text-brand-primary font-bold hover:underline inline-flex items-center gap-1">
                    Google Privacy &amp; Terms (Partner Sites) <ExternalLink className="w-3 h-3" />
                  </a>.
                </li>
                <li><strong>Personalized Ads Opt-Out:</strong> You may opt out of personalized advertising at any time by visiting{' '}
                  <a href="https://www.google.com/settings/ads" target="_blank" rel="noopener noreferrer" className="text-brand-primary font-bold hover:underline inline-flex items-center gap-1">
                    Google Ads Settings <ExternalLink className="w-3 h-3" />
                  </a>{' '}
                  or{' '}
                  <a href="https://www.aboutads.info/choices/" target="_blank" rel="noopener noreferrer" className="text-brand-primary font-bold hover:underline inline-flex items-center gap-1">
                    www.aboutads.info <ExternalLink className="w-3 h-3" />
                  </a>.
                </li>
                <li><strong>Essential vs. Non-Essential Cookies:</strong> Essential cookies maintain authenticated vault sessions and security rate limits. You can choose "Essential Only" in our cookie consent banner or manage cookie permissions directly through your browser settings.</li>
                <li><strong>Ad-Free Private Screens:</strong> Authenticated student dashboards and administrative pages do not display third-party advertisements.</li>
              </ul>
            </section>

            {/* Section 3 - Third-Party Infrastructure */}
            <section className="space-y-3">
              <h2 className="text-base sm:text-lg font-bold font-display text-slate-800 dark:text-white flex items-center gap-2">
                <span className="w-6 h-6 rounded-lg bg-brand-primary/10 text-brand-primary text-xs flex items-center justify-center font-bold">3</span>
                Third-Party Service Providers
              </h2>
              <p>CloudVault relies on trusted infrastructure providers strictly to operate the service:</p>
              <ul className="list-disc list-inside space-y-1.5 text-slate-500 dark:text-slate-400 pl-2">
                <li><strong>Supabase:</strong> Authentication, PostgreSQL database, and encrypted file object storage.</li>
                <li><strong>Vercel &amp; Render:</strong> Frontend CDN hosting, performance telemetry, and backend API processing.</li>
                <li><strong>hCaptcha:</strong> Bot and spam protection on file transfers, login, and registration forms.</li>
                <li><strong>Formspree:</strong> Processing contact and feedback form submissions.</li>
                <li><strong>OneCompiler:</strong> Embedded in-browser code execution environment on our <Link to="/compiler" className="text-brand-primary font-semibold hover:underline">Online Compiler</Link> page.</li>
              </ul>
            </section>

            {/* Section 4 - GDPR & CCPA Rights */}
            <section className="space-y-3">
              <h2 className="text-base sm:text-lg font-bold font-display text-slate-800 dark:text-white flex items-center gap-2">
                <span className="w-6 h-6 rounded-lg bg-brand-primary/10 text-brand-primary text-xs flex items-center justify-center font-bold">4</span>
                GDPR, CCPA &amp; Data Retention Rights
              </h2>
              <p>Under applicable data privacy regulations (including GDPR and CCPA), you have the right to:</p>
              <ul className="list-disc list-inside space-y-1.5 text-slate-500 dark:text-slate-400 pl-2">
                <li><strong>Right to Access:</strong> Request copies of personal account data stored on CloudVault.</li>
                <li><strong>Right to Erasure:</strong> Permanently delete your account, files, and clipboard notes directly from your dashboard settings or by emailing support.</li>
                <li><strong>Right to Rectification:</strong> Update or correct inaccurate profile details at any time.</li>
                <li><strong>Data Retention:</strong> Expired guest transfers are purged automatically every 10 minutes. Registered account data is retained only until you delete the files or close your account.</li>
              </ul>
            </section>

            {/* Section 5 - Security & Children's Privacy */}
            <section className="space-y-3">
              <h2 className="text-base sm:text-lg font-bold font-display text-slate-800 dark:text-white flex items-center gap-2">
                <span className="w-6 h-6 rounded-lg bg-brand-primary/10 text-brand-primary text-xs flex items-center justify-center font-bold">5</span>
                Data Security &amp; Children's Privacy
              </h2>
              <p>
                All data transfers are protected via HTTPS (SSL/TLS) encryption, and database records are isolated using PostgreSQL Row Level Security (RLS) policies. Optional client-side AES-256-GCM encryption allows users to lock sensitive files and notes with a local passphrase before upload.
              </p>
              <p>
                CloudVault is intended for high school, college, and university students aged 13 and older. We do not knowingly collect personally identifiable information from children under 13. If you believe a child under 13 has provided personal data, please contact us for immediate removal.
              </p>
            </section>

            {/* Section 6 */}
            <section className="space-y-3">
              <h2 className="text-base sm:text-lg font-bold font-display text-slate-800 dark:text-white flex items-center gap-2">
                <span className="w-6 h-6 rounded-lg bg-brand-primary/10 text-brand-primary text-xs flex items-center justify-center font-bold">6</span>
                Contact Support
              </h2>
              <p>For privacy questions or account data deletion requests, contact our administrator or use our <Link to="/contact" className="text-brand-primary font-semibold hover:underline">Contact form</Link>:</p>
              <div className="flex items-center gap-2 text-brand-primary font-bold">
                <Mail className="w-4 h-4" />
                <a href="mailto:aayushparekh26@gmail.com" className="hover:underline">aayushparekh26@gmail.com</a>
              </div>
            </section>
          </div>

        </div>
      </main>

      <PublicFooter />
    </div>
  );
};

export default PrivacyPolicy;
