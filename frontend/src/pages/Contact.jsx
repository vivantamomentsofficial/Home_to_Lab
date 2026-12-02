import React, { useState, useEffect } from 'react';
import { Mail, Send, MessageSquare, Clock, CheckCircle2, Copy, Check, MapPin } from 'lucide-react';
import { useToast } from '../context/ToastContext';
import PublicNavbar from '../components/PublicNavbar';
import PublicFooter from '../components/PublicFooter';
import SEO from '../components/SEO';

const Contact = () => {
  const { showToast } = useToast();

  useEffect(() => {
    window.scrollTo(0, 0);
  }, []);

  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [subject, setSubject] = useState('General Support');
  const [message, setMessage] = useState('');
  const [sending, setSending] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [copiedEmail, setCopiedEmail] = useState(false);

  const handleCopyEmail = () => {
    navigator.clipboard.writeText('aayushparekh26@gmail.com');
    setCopiedEmail(true);
    showToast('Email address copied to clipboard!', 'success');
    setTimeout(() => setCopiedEmail(false), 2000);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!name.trim() || !email.trim() || !message.trim()) {
      showToast('Please fill out all required fields.', 'error');
      return;
    }

    setSending(true);

    const mailtoUrl = `mailto:aayushparekh26@gmail.com?subject=${encodeURIComponent(`[${subject}] Contact Request from ${name}`)}&body=${encodeURIComponent(`Name: ${name}\nEmail: ${email}\nSubject: ${subject}\n\nMessage:\n${message}`)}`;

    try {
      const response = await fetch('https://formspree.io/f/mnpajoyg', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Accept': 'application/json'
        },
        body: JSON.stringify({
          name: name.trim(),
          email: email.trim(),
          subject: subject,
          message: message.trim()
        })
      });

      if (response.ok) {
        setSubmitted(true);
        showToast('Your message has been sent successfully!', 'success');
        setName('');
        setEmail('');
        setMessage('');
      } else {
        throw new Error('Formspree delivery failed');
      }
    } catch (err) {
      console.warn('Formspree delivery failed, falling back to mailto client:', err);
      window.location.href = mailtoUrl;
      showToast('Opened email client to send your message to aayushparekh26@gmail.com!', 'info');
    } finally {
      setSending(false);
    }
  };

  return (
    <div className="min-h-screen flex flex-col bg-brand-bg-light dark:bg-brand-bg-dark text-slate-800 dark:text-slate-200 font-sans relative overflow-x-hidden transition-colors duration-300">
      <SEO 
        title="Contact Developer - Hometolab.in (CloudVault)" 
        description="Get in touch with the Hometolab.in developer team for college lab issues, feature requests, or account assistance." 
        keywords="contact hometolab, cloudvault contact, home to lab support, developer contact" 
        canonical="https://www.hometolab.in/contact" 
      />
      <PublicNavbar />

      {/* Main Content */}
      <main className="max-w-5xl mx-auto px-4 sm:px-6 py-12 pt-28 sm:pt-36 relative z-10 flex-1 w-full">
        <div className="p-6 sm:p-10 rounded-2xl bg-white/95 dark:bg-slate-900/90 border border-slate-200/90 dark:border-slate-800 shadow-sm space-y-8 animate-scale-up">
          
          {/* Header Title */}
          <div className="border-b border-slate-200/90 dark:border-slate-800 pb-6">
            <h1 className="text-2xl sm:text-3xl font-extrabold font-display text-slate-900 dark:text-white tracking-tight">
              Contact Developer
            </h1>
            <p className="text-sm text-slate-600 dark:text-slate-400 mt-2 leading-relaxed">
              Have questions, feedback on lab PC compatibility, or need assistance? Reach out directly.
            </p>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
            
            {/* Contact Info Sidebar (Spacious 5-column layout so email never wraps) */}
            <div className="lg:col-span-5 space-y-4">
              
              {/* Direct Email Card with One-Click Copy */}
              <div className="p-5 rounded-xl bg-slate-50/70 dark:bg-slate-900/60 border border-slate-200/90 dark:border-slate-800 space-y-4">
                <div>
                  <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400 block mb-1.5">
                    Direct Email
                  </span>
                  <div className="flex items-center justify-between gap-2 p-2.5 rounded-lg bg-white dark:bg-slate-950 border border-slate-200 dark:border-slate-800">
                    <div className="flex items-center gap-2 min-w-0">
                      <Mail className="w-4 h-4 text-brand-primary shrink-0" />
                      <a
                        href="mailto:aayushparekh26@gmail.com"
                        className="text-xs sm:text-[13px] font-mono font-semibold text-slate-800 dark:text-slate-200 hover:text-brand-primary transition-colors whitespace-nowrap overflow-hidden text-ellipsis"
                        title="aayushparekh26@gmail.com"
                      >
                        aayushparekh26@gmail.com
                      </a>
                    </div>
                    <button
                      type="button"
                      onClick={handleCopyEmail}
                      className="px-2 py-1 rounded bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-600 dark:text-slate-300 text-[11px] font-bold flex items-center gap-1 transition-colors shrink-0 cursor-pointer"
                      title="Copy email to clipboard"
                    >
                      {copiedEmail ? (
                        <>
                          <Check className="w-3 h-3 text-emerald-500" />
                          <span className="text-emerald-500">Copied</span>
                        </>
                      ) : (
                        <>
                          <Copy className="w-3 h-3" />
                          <span>Copy</span>
                        </>
                      )}
                    </button>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-3 pt-2 border-t border-slate-200/90 dark:border-slate-800 text-xs">
                  <div>
                    <span className="text-[10px] font-bold uppercase text-slate-500 dark:text-slate-400 block mb-0.5">
                      Response Window
                    </span>
                    <div className="flex items-center gap-1.5 font-medium text-slate-700 dark:text-slate-300">
                      <Clock className="w-3.5 h-3.5 text-amber-500" />
                      <span>Within 24 Hours</span>
                    </div>
                  </div>
                  <div>
                    <span className="text-[10px] font-bold uppercase text-slate-500 dark:text-slate-400 block mb-0.5">
                      Location
                    </span>
                    <div className="flex items-center gap-1.5 font-medium text-slate-700 dark:text-slate-300">
                      <MapPin className="w-3.5 h-3.5 text-brand-primary" />
                      <span>Anand, Gujarat</span>
                    </div>
                  </div>
                </div>
              </div>

              {/* Inquiry Topics Card */}
              <div className="p-4 rounded-xl bg-slate-50/50 dark:bg-slate-900/40 border border-slate-200/90 dark:border-slate-800 text-xs space-y-2">
                <h3 className="font-bold text-slate-900 dark:text-white flex items-center gap-1.5">
                  <MessageSquare className="w-3.5 h-3.5 text-brand-primary" />
                  Common Topics
                </h3>
                <ul className="space-y-1.5 text-slate-600 dark:text-slate-400 text-[11px] leading-relaxed">
                  <li>• Temporary 6-Digit PIN &amp; Transfer Help</li>
                  <li>• Online Compiler Language Additions</li>
                  <li>• College Lab Firewall &amp; Domain Whitelisting</li>
                  <li>• Student Vault Account Inquiries</li>
                </ul>
              </div>

            </div>

            {/* Contact Form (7-column layout) */}
            <div className="lg:col-span-7">
              {submitted ? (
                <div className="p-8 rounded-xl bg-emerald-500/10 border border-emerald-500/20 text-center space-y-4">
                  <div className="w-12 h-12 rounded-full bg-emerald-500 text-white flex items-center justify-center mx-auto">
                    <CheckCircle2 className="w-6 h-6" />
                  </div>
                  <h3 className="text-lg font-bold font-display text-slate-900 dark:text-white">
                    Message Sent Successfully
                  </h3>
                  <p className="text-xs text-slate-600 dark:text-slate-300 max-w-md mx-auto leading-relaxed">
                    Thank you for reaching out. We have received your note and will get back to your email address shortly.
                  </p>
                  <button
                    onClick={() => setSubmitted(false)}
                    className="btn-secondary py-2 px-4 text-xs font-bold mt-2 cursor-pointer"
                  >
                    Send Another Message
                  </button>
                </div>
              ) : (
                <form onSubmit={handleSubmit} className="space-y-4">
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label className="text-xs font-bold text-slate-700 dark:text-slate-300 block mb-1.5">Full Name *</label>
                      <input
                        type="text"
                        placeholder="Aayush Parekh"
                        value={name}
                        onChange={(e) => setName(e.target.value)}
                        className="w-full bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl px-3.5 py-2.5 text-xs text-slate-800 dark:text-slate-200 placeholder-slate-400 focus:outline-none focus:ring-1 focus:ring-brand-primary focus:border-brand-primary transition"
                        required
                      />
                    </div>
                    <div>
                      <label className="text-xs font-bold text-slate-700 dark:text-slate-300 block mb-1.5">Email Address *</label>
                      <input
                        type="email"
                        placeholder="student@college.edu"
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                        className="w-full bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl px-3.5 py-2.5 text-xs text-slate-800 dark:text-slate-200 placeholder-slate-400 focus:outline-none focus:ring-1 focus:ring-brand-primary focus:border-brand-primary transition"
                        required
                      />
                    </div>
                  </div>

                  <div>
                    <label className="text-xs font-bold text-slate-700 dark:text-slate-300 block mb-1.5">Topic / Inquiry Type *</label>
                    <select
                      value={subject}
                      onChange={(e) => setSubject(e.target.value)}
                      className="w-full bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl px-3.5 py-2.5 text-xs text-slate-800 dark:text-slate-200 outline-none focus:ring-1 focus:ring-brand-primary focus:border-brand-primary transition"
                      required
                    >
                      <option value="General Support">General Support</option>
                      <option value="Bug Report">Report a Bug / Issue</option>
                      <option value="Feature Request">Request a Feature</option>
                      <option value="Account Deletion">Account Data Deletion</option>
                      <option value="AdSense Policy Inquiry">AdSense / Business Inquiry</option>
                    </select>
                  </div>

                  <div>
                    <label className="text-xs font-bold text-slate-700 dark:text-slate-300 block mb-1.5">Your Message *</label>
                    <textarea
                      rows={5}
                      placeholder="Please describe your question, bug report, or college lab suggestion..."
                      value={message}
                      onChange={(e) => setMessage(e.target.value)}
                      className="w-full bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl px-3.5 py-2.5 text-xs text-slate-800 dark:text-slate-200 placeholder-slate-400 focus:outline-none focus:ring-1 focus:ring-brand-primary focus:border-brand-primary transition resize-none"
                      required
                    ></textarea>
                  </div>

                  <button
                    type="submit"
                    disabled={sending}
                    className="w-full btn-primary py-3 text-xs font-bold flex items-center justify-center gap-2 cursor-pointer"
                  >
                    {sending ? (
                      <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
                    ) : (
                      <>
                        <Send className="w-3.5 h-3.5" /> Send Message
                      </>
                    )}
                  </button>
                </form>
              )}
            </div>

          </div>

        </div>
      </main>

      <PublicFooter />
    </div>
  );
};

export default Contact;
