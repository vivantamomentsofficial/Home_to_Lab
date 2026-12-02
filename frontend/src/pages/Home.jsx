import React, { useState, useEffect, useRef } from 'react';
import { Link } from 'react-router-dom';
import HCaptcha from '@hcaptcha/react-hcaptcha';
import { track } from '@vercel/analytics';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { useTheme } from '../context/ThemeContext';
import { sanitizeInput } from '../utils/sanitize';
import { checkBlockedExtension } from '../utils/fileSecurity';
import {
  Shield, ArrowRight, DownloadCloud, Download,
  FileCode, FileText, ChevronDown, MessageSquare, Send, X,
  FileCheck, AlertTriangle, UploadCloud, ShieldCheck, CheckCircle2, Zap,
  QrCode, Lock, Key, Check, Copy, ShieldAlert, Play, Code2, Terminal,
  HardDrive, Flame
} from 'lucide-react';
import PublicNavbar from '../components/PublicNavbar';
import PublicFooter from '../components/PublicFooter';
import SEO from '../components/SEO';
import QRCodeModal from '../components/QRCodeModal';
import AnimatedBackground from '../components/AnimatedBackground';

const formatBytes = (bytes, decimals = 2) => {
  if (!bytes || bytes === 0) return '0 Bytes';
  const k = 1024;
  const dm = decimals < 0 ? 0 : decimals;
  const sizes = ['Bytes', 'KB', 'MB', 'GB'];
  const i = Math.floor(Math.log(bytes) / Math.log(k));
  return parseFloat((bytes / Math.pow(k, i)).toFixed(dm)) + ' ' + sizes[i];
};

const Home = () => {
  const { user, supabase } = useAuth();
  const { showToast } = useToast();
  const { theme } = useTheme();
  const sendCaptchaRef = useRef(null);

  // Tab State for Quick Card: 'receive' vs 'send'
  const [activeTab, setActiveTab] = useState('receive');

  // Share Code Retrieval State
  const [shareCode, setShareCode] = useState('');
  const [loading, setLoading] = useState(false);
  const [retrievedFile, setRetrievedFile] = useState(null);
  const [showRetrieveModal, setShowRetrieveModal] = useState(false);
  const [shareTimeLeft, setShareTimeLeft] = useState(0);
  const countdownIntervalRef = useRef(null);

  // Quick Send Form State (No Account Needed)
  const [sendKind, setSendKind] = useState('file'); // 'file' | 'text'
  const [sendFile, setSendFile] = useState(null);
  const [sendText, setSendText] = useState('');
  const [sendTitle, setSendTitle] = useState('');
  const [sendExpiry, setSendExpiry] = useState('30m');
  const [sendSelfDestruct, setSendSelfDestruct] = useState(false);
  const [sendCaptchaToken, setSendCaptchaToken] = useState('');
  const [sendLoading, setSendLoading] = useState(false);
  const [sendResult, setSendResult] = useState(null);
  const [sendTimeLeft, setSendTimeLeft] = useState(0);
  const [showSendQR, setShowSendQR] = useState(false);
  const [copiedTextContent, setCopiedTextContent] = useState(false);
  const sendCountdownIntervalRef = useRef(null);

  // FAQ Accordion Active Index State
  const [activeFaq, setActiveFaq] = useState(0);

  // Feedback Form State
  const [feedbackName, setFeedbackName] = useState('');
  const [feedbackEmail, setFeedbackEmail] = useState('');
  const [feedbackTopic, setFeedbackTopic] = useState('Feature Request');
  const [feedbackMessage, setFeedbackMessage] = useState('');
  const [feedbackSending, setFeedbackSending] = useState(false);
  const [showFeedbackSuccessModal, setShowFeedbackSuccessModal] = useState(false);

  // Scroll Helper
  const scrollToSection = (id) => {
    const el = document.getElementById(id);
    if (el) {
      el.scrollIntoView({ behavior: 'smooth' });
    }
  };

  // Code Retrieval Function
  const handleRetrieveCode = async (e, customCode = null) => {
    if (e) e.preventDefault();
    const codeToUse = (customCode || shareCode).trim().toUpperCase();
    if (!codeToUse || codeToUse.length !== 6) {
      showToast('Please enter a 6-character access code.', 'warning');
      return;
    }

    setLoading(true);
    setRetrievedFile(null);
    try {
      let fileData = null;

      // 1. Try Backend API endpoint first
      try {
        const apiUrl = import.meta.env.VITE_API_URL || '';
        let res = await fetch(`${apiUrl}/api/share/${codeToUse}`);

        if (res.status === 401) {
          const errRes = await res.json();
          if (errRes.pin_required) {
            const enteredPin = window.prompt('This code is PIN protected. Please enter the 4-digit PIN:');
            if (enteredPin) {
              res = await fetch(`${apiUrl}/api/share/${codeToUse}?pin=${encodeURIComponent(enteredPin)}`);
            } else {
              throw new Error('PIN is required to access this share code.');
            }
          }
        }

        if (res.ok) {
          fileData = await res.json();
        } else if (res.status === 429) {
          throw new Error('Too many lookup attempts. Please wait a moment.');
        } else if (res.status === 404 || res.status === 401) {
          const errRes = await res.json();
          throw new Error(errRes.error || 'Code not found, expired, or incorrect PIN.');
        }
      } catch (apiErr) {
        if (apiErr.message?.includes('limit') || apiErr.message?.includes('found') || apiErr.message?.includes('PIN')) throw apiErr;
        console.warn('Backend API unavailable, executing RPC fallback:', apiErr);
      }

      // 2. Direct Supabase RPC fallback
      if (!fileData && supabase) {
        const { data: rpcData, error: rpcErr } = await supabase.rpc('get_shared_file_by_code', {
          p_code: codeToUse
        });

        if (rpcErr) {
          console.error('RPC Error:', rpcErr);
        } else if (rpcData && rpcData.length > 0) {
          fileData = rpcData[0];
          fileData.kind = 'file';
        }
      }

      // 3. Built-in interactive demo showcase codes (Instant sample try)
      if (!fileData) {
        if (codeToUse === '8F3K9A') {
          fileData = {
            kind: 'text',
            file_id: 'demo-code-script',
            filename: 'Lab_Assignment_Code.cpp',
            size: 3840,
            file_type: 'code',
            text_content: `// CloudVault Demo - College Lab C++ Assignment\n// Transferred from home to college lab terminal without login\n\n#include <iostream>\n#include <vector>\n#include <algorithm>\n\nusing namespace std;\n\nint main() {\n    vector<int> labScores = {88, 92, 79, 95, 84};\n    sort(labScores.begin(), labScores.end());\n    \n    cout << "[CloudVault] Code retrieved and compiled in lab!" << endl;\n    cout << "Top score: " << labScores.back() << " marks" << endl;\n    return 0;\n}`,
            expires_at: new Date(Date.now() + 1800 * 1000).toISOString(),
            self_destruct: false,
          };
        } else if (codeToUse === 'K7M2P9') {
          fileData = {
            kind: 'file',
            file_id: 'demo-doc-pdf',
            filename: 'Lab_Instruction_Manual.pdf',
            size: 2516582,
            file_type: 'document',
            signed_url: 'https://raw.githubusercontent.com/mozilla/pdf.js/master/examples/learning/helloworld.pdf',
            expires_at: new Date(Date.now() + 1800 * 1000).toISOString(),
            self_destruct: false,
          };
        }
      }

      if (!fileData) {
        throw new Error('Code not found, expired, or already used.');
      }

      setRetrievedFile(fileData);
      setShowRetrieveModal(true);

      const expiryTime = new Date(fileData.expires_at);
      const remainingSeconds = Math.max(0, Math.floor((expiryTime - new Date()) / 1000));
      setShareTimeLeft(remainingSeconds);

      if (countdownIntervalRef.current) clearInterval(countdownIntervalRef.current);
      countdownIntervalRef.current = setInterval(() => {
        setShareTimeLeft((prev) => {
          if (prev <= 1) {
            clearInterval(countdownIntervalRef.current);
            return 0;
          }
          return prev - 1;
        });
      }, 1000);

      try {
        track('quick_receive_success', { kind: fileData.kind || 'file' });
      } catch (trackErr) { }

      showToast('File verified! Ready to download or copy.', 'success');
    } catch (err) {
      console.error(err);
      showToast(err.message || 'Invalid or expired code.', 'danger');
    } finally {
      setLoading(false);
    }
  };

  // Quick Send Form Submit Handler
  const handleQuickSendSubmit = async (e) => {
    e.preventDefault();

    if (sendKind === 'file') {
      if (!sendFile) {
        showToast('Please select a file to upload.', 'warning');
        return;
      }
      if (sendFile.size > 25 * 1024 * 1024) {
        showToast('File size exceeds maximum limit of 25 MB.', 'danger');
        return;
      }
      const checkExt = checkBlockedExtension(sendFile.name);
      if (checkExt.isBlocked) {
        showToast(`Prohibited file format (${checkExt.extension}). Executable/script files cannot be shared.`, 'danger');
        return;
      }
    }

    if (sendKind === 'text') {
      if (!sendText || sendText.trim().length === 0) {
        showToast('Please enter text or code content to send.', 'warning');
        return;
      }
      if (new Blob([sendText]).size > 100 * 1024) {
        showToast('Text content exceeds maximum limit of 100 KB.', 'danger');
        return;
      }
    }

    setSendLoading(true);
    try {
      const apiUrl = import.meta.env.VITE_API_URL || '';

      let captchaToken = sendCaptchaToken;
      if (!captchaToken && window.turnstile) {
        try {
          if (typeof window.turnstile.getResponse === 'function') {
            captchaToken = window.turnstile.getResponse() || '';
          }
        } catch (tErr) { }
      }

      if (sendKind === 'text') {
        const res = await fetch(`${apiUrl}/api/quick/init`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            kind: 'text',
            filename: sendTitle.trim() || 'snippet.txt',
            text_content: sendText,
            expiry_option: sendExpiry,
            self_destruct: sendSelfDestruct,
            captchaToken,
          }),
        });

        const data = await res.json();
        if (!res.ok) throw new Error(data.error || 'Failed to create quick text share.');

        setSendResult(data);
        startSendCountdown(data.expires_at);

        try { track('quick_send_created', { kind: 'text' }); } catch (trackErr) { }
        showToast('Quick text code generated successfully!', 'success');
      } else {
        const initRes = await fetch(`${apiUrl}/api/quick/init`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            kind: 'file',
            filename: sendFile.name,
            size: sendFile.size,
            mime: sendFile.type || 'application/octet-stream',
            expiry_option: sendExpiry,
            self_destruct: sendSelfDestruct,
            captchaToken,
          }),
        });

        const initData = await initRes.json();
        if (!initRes.ok) throw new Error(initData.error || 'Failed to initialize file upload.');

        const uploadRes = await fetch(initData.signed_upload_url, {
          method: 'PUT',
          headers: {
            'Content-Type': sendFile.type || 'application/octet-stream',
          },
          body: sendFile,
        });

        if (!uploadRes.ok) {
          throw new Error('Direct file upload to storage failed. Please try again.');
        }

        const compRes = await fetch(`${apiUrl}/api/quick/${initData.id}/complete`, {
          method: 'POST',
        });

        const compData = await compRes.json();
        if (!compRes.ok) throw new Error(compData.error || 'Failed to verify file upload.');

        setSendResult({
          code: compData.code,
          kind: 'file',
          filename: compData.filename,
          size: compData.size,
          expires_at: compData.expires_at,
          self_destruct: sendSelfDestruct,
        });

        startSendCountdown(compData.expires_at);

        try { track('quick_send_created', { kind: 'file' }); } catch (trackErr) { }
        showToast('Quick file upload code generated successfully!', 'success');
      }
    } catch (err) {
      console.error('Quick send error:', err);
      showToast(err.message || 'Quick send failed. Please try again.', 'danger');
    } finally {
      setSendLoading(false);
    }
  };

  const startSendCountdown = (expiresAt) => {
    const expiryTime = new Date(expiresAt);
    const remainingSeconds = Math.max(0, Math.floor((expiryTime - new Date()) / 1000));
    setSendTimeLeft(remainingSeconds);

    if (sendCountdownIntervalRef.current) clearInterval(sendCountdownIntervalRef.current);
    sendCountdownIntervalRef.current = setInterval(() => {
      setSendTimeLeft((prev) => {
        if (prev <= 1) {
          clearInterval(sendCountdownIntervalRef.current);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
  };

  const handleDownloadFile = () => {
    if (!retrievedFile || !retrievedFile.signed_url) return;
    const a = document.createElement('a');
    a.href = retrievedFile.signed_url;
    a.download = retrievedFile.filename;
    a.target = '_blank';
    a.rel = 'noreferrer';
    a.click();
    showToast('Download started!', 'success');
  };

  const handleFeedbackSubmit = async (e) => {
    e.preventDefault();
    setFeedbackSending(true);

    const cleanName = sanitizeInput(feedbackName);
    const cleanEmail = sanitizeInput(feedbackEmail);
    const cleanTopic = sanitizeInput(feedbackTopic);
    const cleanMessage = sanitizeInput(feedbackMessage);

    try {
      const response = await fetch('https://formspree.io/f/mnpajoyg', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Accept': 'application/json'
        },
        body: JSON.stringify({
          name: cleanName,
          email: cleanEmail,
          topic: cleanTopic,
          message: cleanMessage
        })
      });

      if (response.ok) {
        setShowFeedbackSuccessModal(true);
        showToast('Message sent successfully!', 'success');
        setFeedbackName('');
        setFeedbackEmail('');
        setFeedbackTopic('Feature Request');
        setFeedbackMessage('');
      } else {
        throw new Error('Formspree delivery failed');
      }
    } catch (err) {
      console.warn('Formspree submission error:', err);
      const mailtoUrl = `mailto:aayushparekh26@gmail.com?subject=${encodeURIComponent(`[${cleanTopic}] CloudVault Feedback from ${cleanName}`)}&body=${encodeURIComponent(`Name: ${cleanName}\nEmail: ${cleanEmail}\n\n${cleanMessage}`)}`;
      window.location.href = mailtoUrl;
      showToast('Opened your email app to send feedback directly to aayushparekh26@gmail.com.', 'info');
    } finally {
      setFeedbackSending(false);
    }
  };

  useEffect(() => {
    const handleDroppedFile = (files) => {
      if (files && files.length > 0) {
        const file = files[0];
        setSendKind('file');
        setSendFile(file);
        setActiveTab('send');
        showToast(`Dropped file "${file.name}" ready to send!`, 'info');
        setTimeout(() => scrollToSection('retrieve-section'), 200);
      }
    };

    if (window.droppedFilesCache && window.droppedFilesCache.length > 0) {
      handleDroppedFile(window.droppedFilesCache);
      window.droppedFilesCache = null;
    }

    const onDropEvent = (e) => {
      if (e.detail) handleDroppedFile(e.detail);
    };
    window.addEventListener('cloudvault-dropped-files', onDropEvent);

    const params = new URLSearchParams(window.location.search);
    const codeParam = params.get('code');
    if (codeParam && codeParam.trim().length === 6) {
      const code = codeParam.trim().toUpperCase();
      setShareCode(code);
      setTimeout(() => {
        scrollToSection('retrieve-section');
        handleRetrieveCode(null, code);
      }, 500);
    }

    return () => {
      window.removeEventListener('cloudvault-dropped-files', onDropEvent);
      if (countdownIntervalRef.current) clearInterval(countdownIntervalRef.current);
      if (sendCountdownIntervalRef.current) clearInterval(sendCountdownIntervalRef.current);
    };
  }, []);

  return (
    <div className="home-page relative min-h-screen flex flex-col overflow-x-hidden bg-slate-50 dark:bg-slate-950 text-slate-800 dark:text-slate-100 antialiased selection:bg-brand-primary selection:text-white">
      <SEO
        title="CloudVault - Send Code & Files to Your College Lab PC in 5 Seconds"
        description="Fast college lab file transfer & free in-browser online compiler for students. Move C, C++, Java, Python, and SQL code to restricted lab machines with a 6-digit PIN. No USB pendrives, no logins."
        keywords="online compiler, college lab file transfer, hometolab, home to lab, send files without login, bypass blocked usb, pendrive shortcut virus, online code runner, temporary file sharing, student cloud storage, 6 digit pin share"
        canonical="https://www.hometolab.in/"
        jsonLd={{
          "@context": "https://schema.org",
          "@graph": [
            {
              "@type": "WebSite",
              "@id": "https://www.hometolab.in/#website",
              "url": "https://www.hometolab.in/",
              "name": "CloudVault - College Lab File Transfer & In-Browser IDE",
              "alternateName": ["hometolab", "Home to Lab", "hometolab.in", "CloudVault"],
              "description": "Fast temporary file & code transfer bridge built for Indian college computer labs."
            },
            {
              "@type": "WebApplication",
              "@id": "https://www.hometolab.in/compiler#app",
              "name": "CloudVault Online Compiler & IDE",
              "url": "https://www.hometolab.in/compiler",
              "applicationCategory": "DeveloperApplication",
              "operatingSystem": "All",
              "description": "Free in-browser online compiler supporting 60+ programming languages including C, C++, Java, Python, JavaScript, and SQL.",
              "offers": {
                "@type": "Offer",
                "price": "0",
                "priceCurrency": "USD"
              }
            }
          ]
        }}
      />

      {/* Subtle Background Layer */}
      <AnimatedBackground />

      {/* Main Navbar */}
      <PublicNavbar />

      {/* ========================================================================= */}
      {/* 1. HERO SECTION: ACTION-FIRST, REAL STUDENT VOICE                         */}
      {/* ========================================================================= */}
      <section className="flex flex-col items-center justify-center pt-24 sm:pt-32 pb-10 px-4 sm:px-6 lg:px-[8%] text-center z-10 max-w-5xl mx-auto w-full relative">
        
        {/* Crisp Monospace Status Bar */}
        <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-300 text-xs font-mono mb-5 shadow-xs">
          <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse"></span>
          <span>hometolab.in • zero-login college lab bridge</span>
        </div>

        {/* Action-First Heading */}
        <h1 className="text-3xl sm:text-5xl lg:text-6xl font-black tracking-tight text-slate-900 dark:text-white mb-4 leading-[1.1]">
          Send Code &amp; Files to Your Lab PC in <span className="text-brand-primary">5 Seconds</span>
        </h1>

        {/* Punchy Real Student Context */}
        <p className="text-sm sm:text-base text-slate-600 dark:text-slate-400 max-w-2xl leading-relaxed mb-8 mx-auto font-normal">
          No pendrive shortcut viruses, no blocked USB ports, and zero risk of leaving your personal Gmail or WhatsApp logged in on college systems. Drop your file or code, get a 6-digit PIN, and open it on your lab PC.
        </p>

        {/* ========================================================================= */}
        {/* CENTERPIECE ACTION CARD (RECEIVE VS SEND)                                 */}
        {/* ========================================================================= */}
        <div
          id="retrieve-section"
          className="w-full max-w-lg text-left p-5 sm:p-7 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-sm relative overflow-hidden"
        >
          {/* Clean Minimalist Mode Tabs */}
          <div className="grid grid-cols-2 bg-slate-100 dark:bg-slate-800/80 p-1 rounded-xl mb-5 font-medium text-xs border border-slate-200/80 dark:border-slate-700/80">
            <button
              onClick={() => setActiveTab('receive')}
              className={`py-2 px-3 rounded-lg flex items-center justify-center gap-2 transition-all cursor-pointer text-xs ${
                activeTab === 'receive'
                  ? 'bg-white dark:bg-slate-700 text-slate-900 dark:text-white font-bold shadow-xs'
                  : 'text-slate-500 dark:text-slate-400 hover:text-slate-800 dark:hover:text-slate-200'
              }`}
            >
              <DownloadCloud className="w-3.5 h-3.5 shrink-0" />
              <span>Receive on Lab PC</span>
            </button>

            <button
              onClick={() => setActiveTab('send')}
              className={`py-2 px-3 rounded-lg flex items-center justify-center gap-2 transition-all cursor-pointer text-xs ${
                activeTab === 'send'
                  ? 'bg-brand-primary text-white font-bold shadow-xs'
                  : 'text-slate-500 hover:text-slate-800'
              }`}
            >
              <Send className="w-3.5 h-3.5 shrink-0" />
              <span>Send from Home</span>
            </button>
          </div>

          {activeTab === 'receive' ? (
            /* RECEIVE TAB */
            <div className="space-y-4">
              <div>
                <h2 className="text-sm font-bold text-slate-900 dark:text-white flex items-center gap-2">
                  <Key className="w-4 h-4 text-brand-primary" />
                  <span>Enter 6-Digit PIN</span>
                </h2>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                  Type the code you created at home or on your phone to open your file or script.
                </p>
              </div>

              <form onSubmit={handleRetrieveCode} className="flex flex-col sm:flex-row gap-2.5">
                <input
                  type="text"
                  maxLength={6}
                  placeholder="XXXXXX"
                  value={shareCode}
                  onChange={(e) => setShareCode(e.target.value.replace(/[^a-zA-Z0-9]/g, '').toUpperCase())}
                  className="w-full sm:w-44 text-center font-bold font-mono tracking-[4px] sm:tracking-[6px] text-lg sm:text-xl uppercase h-11 bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-700 focus:border-brand-primary focus:ring-1 focus:ring-brand-primary rounded-xl outline-none transition-all text-slate-900 dark:text-white"
                  required
                  aria-label="6-Digit Access Code"
                />
                <button
                  type="submit"
                  disabled={loading}
                  className="flex-1 btn-primary h-11 flex items-center justify-center gap-2 text-xs font-bold cursor-pointer rounded-xl"
                >
                  {loading ? (
                    <div className="w-4 h-4 rounded-full border-2 border-white border-t-transparent animate-spin"></div>
                  ) : (
                    <>
                      <Download className="w-4 h-4" /> Open on Lab PC
                    </>
                  )}
                </button>
              </form>

              {/* Instant Try Demo Codes */}
              <div className="pt-3 border-t border-slate-100 dark:border-slate-800 flex flex-wrap items-center justify-between gap-2 text-xs text-slate-500 dark:text-slate-400">
                <span className="font-mono text-[11px] text-slate-500">Test Codes:</span>
                <div className="flex flex-wrap gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      setShareCode('8F3K9A');
                      handleRetrieveCode(null, '8F3K9A');
                    }}
                    className="font-mono text-xs px-2.5 py-1 rounded-lg bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-800 dark:text-slate-200 border border-slate-200 dark:border-slate-700 transition-colors cursor-pointer flex items-center gap-1.5"
                    title="Load Assignment Code Script"
                  >
                    <FileCode className="w-3 h-3 text-brand-primary" />
                    <span className="font-bold">8F3K9A</span>
                    <span className="text-[10px] text-slate-500">(C++ Code)</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      setShareCode('K7M2P9');
                      handleRetrieveCode(null, 'K7M2P9');
                    }}
                    className="font-mono text-xs px-2.5 py-1 rounded-lg bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-800 dark:text-slate-200 border border-slate-200 dark:border-slate-700 transition-colors cursor-pointer flex items-center gap-1.5"
                    title="Load Lab Manual PDF"
                  >
                    <FileText className="w-3 h-3 text-emerald-600" />
                    <span className="font-bold">K7M2P9</span>
                    <span className="text-[10px] text-slate-500">(PDF Doc)</span>
                  </button>
                </div>
              </div>
            </div>
          ) : (
            /* SEND TAB (NO ACCOUNT NEEDED) */
            <div>
              {sendResult ? (
                /* Success Result Panel */
                <div className="space-y-4 animate-fade-in text-center">
                  <div className="p-5 bg-slate-50 dark:bg-slate-800/50 border border-slate-200 dark:border-slate-700 rounded-xl">
                    <CheckCircle2 className="w-7 h-7 text-emerald-600 dark:text-emerald-400 mx-auto mb-1.5" />
                    <div className="font-bold text-sm text-slate-900 dark:text-white">
                      Code Created Successfully
                    </div>
                    <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                      Type this PIN into hometolab.in on the lab PC:
                    </p>

                    <div className="my-3 font-mono font-black tracking-[6px] text-2xl text-brand-primary bg-white dark:bg-slate-900 py-2.5 px-4 rounded-xl border border-slate-200 dark:border-slate-700 inline-block select-all">
                      {sendResult.code}
                    </div>

                    <div className="flex items-center justify-center gap-2 mt-2">
                      <button
                        onClick={() => {
                          navigator.clipboard.writeText(sendResult.code);
                          showToast('Access code copied to clipboard!', 'success');
                        }}
                        className="px-3 py-1.5 bg-brand-primary text-white text-xs font-semibold rounded-lg flex items-center gap-1.5 hover:bg-brand-primary-hover transition-colors cursor-pointer shadow-xs"
                      >
                        <Copy className="w-3.5 h-3.5" /> Copy Code
                      </button>

                      <button
                        onClick={() => setShowSendQR(true)}
                        className="px-3 py-1.5 bg-slate-200 dark:bg-slate-700 text-slate-800 dark:text-slate-200 text-xs font-semibold rounded-lg flex items-center gap-1.5 hover:bg-slate-300 dark:hover:bg-slate-600 transition-colors cursor-pointer"
                      >
                        <QrCode className="w-3.5 h-3.5" /> Show QR
                      </button>
                    </div>

                    <div className="text-[11px] text-slate-500 dark:text-slate-400 mt-3 font-mono">
                      Expires in: <strong className="text-amber-600 dark:text-amber-400">{Math.floor(sendTimeLeft / 60)}m {sendTimeLeft % 60}s</strong>
                    </div>
                  </div>

                  <button
                    onClick={() => {
                      setSendResult(null);
                      setSendFile(null);
                      setSendText('');
                      setSendTitle('');
                    }}
                    className="w-full btn-secondary py-2 text-xs font-semibold cursor-pointer rounded-xl"
                  >
                    Send Another File or Code
                  </button>
                </div>
              ) : (
                /* Form Panel */
                <form onSubmit={handleQuickSendSubmit} className="space-y-3.5">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-semibold text-slate-700 dark:text-slate-300">Payload Type:</span>
                    <div className="flex gap-1 bg-slate-100 dark:bg-slate-800 p-1 rounded-lg text-xs font-medium border border-slate-200 dark:border-slate-700">
                      <button
                        type="button"
                        onClick={() => setSendKind('file')}
                        className={`px-2.5 py-1 rounded-md transition-all cursor-pointer ${
                          sendKind === 'file'
                            ? 'bg-white dark:bg-slate-700 text-slate-900 dark:text-white font-bold shadow-xs'
                            : 'text-slate-500 hover:text-slate-800 dark:hover:text-slate-200'
                        }`}
                      >
                        File (Max 25MB)
                      </button>
                      <button
                        type="button"
                        onClick={() => setSendKind('text')}
                        className={`px-2.5 py-1 rounded-md transition-all cursor-pointer ${
                          sendKind === 'text'
                            ? 'bg-white dark:bg-slate-700 text-slate-900 dark:text-white font-bold shadow-xs'
                            : 'text-slate-500 hover:text-slate-800 dark:hover:text-slate-200'
                        }`}
                      >
                        Code Snippet (Max 100KB)
                      </button>
                    </div>
                  </div>

                  {sendKind === 'file' ? (
                    <div>
                      <label className="border border-dashed border-slate-300 dark:border-slate-700 hover:border-brand-primary dark:hover:border-brand-primary rounded-xl p-5 flex flex-col items-center justify-center cursor-pointer bg-slate-50/50 dark:bg-slate-950/40 hover:bg-slate-50 dark:hover:bg-slate-900 transition-all text-center">
                        <UploadCloud className="w-7 h-7 text-slate-400 dark:text-slate-500 mb-1.5" />
                        <span className="text-xs font-semibold text-slate-800 dark:text-slate-200">
                          {sendFile ? sendFile.name : 'Select assignment file or drag & drop'}
                        </span>
                        <span className="text-[11px] text-slate-400 mt-1 font-mono">
                          {sendFile ? `${formatBytes(sendFile.size)} selected` : 'Max 25 MB • Source files, PDFs, Archives'}
                        </span>
                        <input
                          type="file"
                          onChange={(e) => {
                            if (e.target.files && e.target.files[0]) {
                              setSendFile(e.target.files[0]);
                            }
                          }}
                          className="hidden"
                        />
                      </label>
                    </div>
                  ) : (
                    <div className="space-y-2">
                      <input
                        type="text"
                        placeholder="Filename (e.g. Lab3_Assignment.cpp or db_queries.sql)"
                        value={sendTitle}
                        onChange={(e) => setSendTitle(e.target.value)}
                        className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-700 rounded-xl px-3 py-2 text-xs text-slate-800 dark:text-slate-200 outline-none focus:border-brand-primary"
                      />
                      <textarea
                        rows={4}
                        placeholder="Paste your C, C++, Java, Python, or SQL code here (Max 100 KB)..."
                        value={sendText}
                        onChange={(e) => setSendText(e.target.value)}
                        className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-700 rounded-xl px-3 py-2 text-xs text-slate-800 dark:text-slate-200 outline-none focus:border-brand-primary font-mono resize-none leading-relaxed"
                        required
                      ></textarea>
                    </div>
                  )}

                  {/* Expiry & Options */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                    <div>
                      <label className="text-[10px] font-mono text-slate-500 uppercase tracking-wider block mb-1">Expires In</label>
                      <select
                        value={sendExpiry}
                        onChange={(e) => setSendExpiry(e.target.value)}
                        className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-700 rounded-xl px-3 py-2 text-xs text-slate-800 dark:text-slate-200 outline-none focus:border-brand-primary cursor-pointer font-medium"
                      >
                        <option value="10m">10 Minutes</option>
                        <option value="30m">30 Minutes (Default)</option>
                        <option value="1h">1 Hour</option>
                        <option value="6h">6 Hours</option>
                        <option value="24h">24 Hours</option>
                      </select>
                    </div>

                    <div className="flex items-center pt-2 sm:pt-4">
                      <label className="flex items-center gap-2 cursor-pointer select-none">
                        <input
                          type="checkbox"
                          checked={sendSelfDestruct}
                          onChange={(e) => setSendSelfDestruct(e.target.checked)}
                          className="w-4 h-4 rounded text-brand-primary focus:ring-brand-primary border-slate-300 dark:border-slate-700 cursor-pointer"
                        />
                        <span className="text-xs font-medium text-slate-700 dark:text-slate-300 flex items-center gap-1">
                          <Flame className="w-3.5 h-3.5 text-amber-500" /> Burn after 1st download
                        </span>
                      </label>
                    </div>
                  </div>

                  {/* hCaptcha Widget */}
                  <div className="flex justify-center my-2 min-h-[78px]">
                    <HCaptcha
                      ref={sendCaptchaRef}
                      sitekey={import.meta.env.VITE_HCAPTCHA_SITEKEY || "719e93c2-4358-4bfa-810e-fe50c19eebba"}
                      onVerify={(token) => setSendCaptchaToken(token)}
                      onExpire={() => setSendCaptchaToken('')}
                      onError={() => setSendCaptchaToken('')}
                      theme={theme === 'dark' ? 'dark' : 'light'}
                    />
                  </div>

                  <button
                    type="submit"
                    disabled={sendLoading}
                    className="w-full btn-primary h-11 flex items-center justify-center gap-2 text-xs font-bold cursor-pointer rounded-xl"
                  >
                    {sendLoading ? (
                      <div className="w-4 h-4 rounded-full border-2 border-white border-t-transparent animate-spin"></div>
                    ) : (
                      <>
                        <Send className="w-3.5 h-3.5" /> Generate 6-Digit PIN
                      </>
                    )}
                  </button>

                  <p className="text-[11px] text-center text-slate-400 font-mono">
                    Temporary handoff • Automatic wipe on expiration
                  </p>
                </form>
              )}
            </div>
          )}

          {/* Student Account Callout */}
          <div className="mt-5 pt-3.5 border-t border-slate-100 dark:border-slate-800 flex flex-col sm:flex-row items-center justify-between gap-2 text-xs text-slate-500 dark:text-slate-400">
            <span>Need permanent storage for your semester assignments?</span>
            <Link to="/register" className="font-semibold text-brand-primary hover:underline flex items-center gap-1 shrink-0">
              <span>Free Student Vault (100MB)</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>
        </div>
      </section>

      {/* ========================================================================= */}
      {/* 2. IN-BROWSER ONLINE COMPILER (CLEAN DEVELOPER SPOTLIGHT)                 */}
      {/* ========================================================================= */}
      <section className="px-4 sm:px-6 lg:px-[8%] pb-12 z-10 relative">
        <div className="max-w-4xl mx-auto">
          <div className="rounded-2xl p-6 sm:p-7 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-xs flex flex-col md:flex-row items-start md:items-center justify-between gap-6">
            <div className="space-y-2 max-w-xl text-left">
              <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 text-xs font-mono">
                <Code2 className="w-3.5 h-3.5 text-blue-600 dark:text-blue-400" />
                <span>CloudVault ✕ OneCompiler Code Studio</span>
              </div>

              <h2 className="text-xl sm:text-2xl font-bold tracking-tight text-slate-900 dark:text-white">
                Run Code in the Lab Without Installing Compilers
              </h2>

              <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-400 leading-relaxed">
                College lab PCs often lack modern GCC, Python, or Java runtimes, and Windows admin rights are locked. Write, compile, and execute code in C, C++, Java, Python, JavaScript, and SQL right inside the browser with interactive console and STDIN.
              </p>

              <div className="flex flex-wrap items-center gap-1.5 pt-2 font-mono text-[11px]">
                {['C / C++', 'Java', 'Python', 'JavaScript', 'SQL & DB'].map((lang) => (
                  <span
                    key={lang}
                    className="inline-flex items-center px-2 py-0.5 rounded bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300 font-semibold"
                  >
                    {lang}
                  </span>
                ))}
                <span className="text-xs font-mono text-slate-400 pl-1">+55 languages</span>
              </div>
            </div>

            <div className="shrink-0 w-full sm:w-auto flex flex-wrap gap-2">
              <Link
                to="/compiler"
                className="w-full sm:w-auto px-4 py-2.5 rounded-xl bg-slate-900 hover:bg-slate-800 dark:bg-white dark:hover:bg-slate-100 text-white dark:text-slate-900 font-bold text-xs flex items-center justify-center gap-2 transition-all cursor-pointer"
              >
                <Play className="w-3.5 h-3.5 fill-current" />
                <span>Online Compiler</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </Link>
              <Link
                to="/pdf-tools"
                className="flex-1 sm:flex-none px-3.5 py-2.5 rounded-xl bg-rose-50 hover:bg-rose-100 text-rose-700 border border-rose-200 font-bold text-xs flex items-center justify-center gap-1.5 transition-all cursor-pointer"
              >
                <FileText className="w-3.5 h-3.5" />
                <span>PDF Studio</span>
              </Link>
              <Link
                to="/image-tools"
                className="flex-1 sm:flex-none px-3.5 py-2.5 rounded-xl bg-emerald-50 hover:bg-emerald-100 text-emerald-700 border border-emerald-200 font-bold text-xs flex items-center justify-center gap-1.5 transition-all cursor-pointer"
              >
                <span>Image Resizer</span>
              </Link>
              <Link
                to="/lab-report"
                className="flex-1 sm:flex-none px-3.5 py-2.5 rounded-xl bg-indigo-50 hover:bg-indigo-100 text-brand-primary border border-indigo-200 font-bold text-xs flex items-center justify-center gap-1.5 transition-all cursor-pointer"
              >
                <span>Lab Report PDF</span>
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* ========================================================================= */}
      {/* 3. REAL PROBLEMS SOLVED: WHY PENDRIVES FAIL IN LABS                        */}
      {/* ========================================================================= */}
      <section className="py-14 px-4 sm:px-6 lg:px-[8%] bg-white dark:bg-slate-900 border-y border-slate-200 dark:border-slate-800 z-10">
        <div className="max-w-5xl mx-auto space-y-8">
          <div className="text-center space-y-1.5">
            <h2 className="text-2xl sm:text-3xl font-bold tracking-tight text-slate-900 dark:text-white">
              Why Pendrives Fail in College Computer Labs
            </h2>
            <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 max-w-xl mx-auto">
              Built by an Indian IT student to fix the daily headaches of campus lab practicals.
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="p-5 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 space-y-2.5 flex flex-col justify-between">
              <div className="space-y-2">
                <div className="w-8 h-8 rounded-lg bg-amber-500/10 text-amber-600 dark:text-amber-400 flex items-center justify-center font-bold">
                  <ShieldAlert className="w-4 h-4" />
                </div>
                <h3 className="font-bold text-sm text-slate-900 dark:text-white">Blocked USB Ports</h3>
                <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
                  College lab admins lock USB mass storage in BIOS or Windows registry to prevent malware. CloudVault transfers your work directly over the browser.
                </p>
              </div>
              <div className="pt-2 text-[11px] font-mono font-medium text-amber-600 dark:text-amber-400">
                100% Web-Based Transfer
              </div>
            </div>

            <div className="p-5 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 space-y-2.5 flex flex-col justify-between">
              <div className="space-y-2">
                <div className="w-8 h-8 rounded-lg bg-rose-500/10 text-rose-600 dark:text-rose-400 flex items-center justify-center font-bold">
                  <Lock className="w-4 h-4" />
                </div>
                <h3 className="font-bold text-sm text-slate-900 dark:text-white">Shortcut Viruses</h3>
                <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
                  Plug in once on a shared lab terminal, and every folder on your pendrive becomes a hidden .lnk shortcut virus. Keep your storage clean.
                </p>
              </div>
              <div className="pt-2 text-[11px] font-mono font-medium text-emerald-600 dark:text-emerald-400">
                No Corrupted Pendrives
              </div>
            </div>

            <div className="p-5 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 space-y-2.5 flex flex-col justify-between">
              <div className="space-y-2">
                <div className="w-8 h-8 rounded-lg bg-sky-500/10 text-sky-600 dark:text-sky-400 flex items-center justify-center font-bold">
                  <ShieldCheck className="w-4 h-4" />
                </div>
                <h3 className="font-bold text-sm text-slate-900 dark:text-white">Left-Behind Logins</h3>
                <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
                  Students constantly forget to sign out of personal WhatsApp Web, Gmail, or Google Drive on shared lab PCs. Guest transfers need zero credentials.
                </p>
              </div>
              <div className="pt-2 text-[11px] font-mono font-medium text-sky-600 dark:text-sky-400">
                Keylogger &amp; Session Safe
              </div>
            </div>

            <div className="p-5 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 space-y-2.5 flex flex-col justify-between">
              <div className="space-y-2">
                <div className="w-8 h-8 rounded-lg bg-blue-500/10 text-blue-600 dark:text-blue-400 flex items-center justify-center font-bold">
                  <Terminal className="w-4 h-4" />
                </div>
                <h3 className="font-bold text-sm text-slate-900 dark:text-white">Missing Compilers</h3>
                <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
                  Lab terminals frequently run outdated Turbo C or restrict software installs. Transfer your scripts via CloudVault or compile directly in the web IDE.
                </p>
              </div>
              <div className="pt-2 text-[11px] font-mono font-medium text-blue-600 dark:text-blue-400">
                In-Browser Execution
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ========================================================================= */}
      {/* 4. HOW IT WORKS (CLEAN 3-STEP FLOW)                                       */}
      {/* ========================================================================= */}
      <section id="how-it-works" className="py-16 px-4 sm:px-6 lg:px-[8%] z-10 text-center">
        <div className="max-w-5xl mx-auto space-y-10">
          <div className="space-y-1.5">
            <h2 className="text-2xl sm:text-3xl font-bold tracking-tight text-slate-900 dark:text-white">
              How It Works
            </h2>
            <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 max-w-lg mx-auto">
              Simple 3-step handoff from your bedroom laptop to the college lab computer.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-5 text-left">
            {/* Step 1 */}
            <div className="p-6 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 space-y-2.5">
              <div className="font-mono text-xs font-bold text-slate-400 dark:text-slate-500">
                01. SEND FROM HOME
              </div>
              <h3 className="font-bold text-base text-slate-900 dark:text-white">
                Drop File or Paste Code
              </h3>
              <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
                Upload your assignment PDF, project zip (up to 25MB), or paste your raw code (up to 100KB). No account or phone number needed.
              </p>
            </div>

            {/* Step 2 */}
            <div className="p-6 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 space-y-2.5">
              <div className="font-mono text-xs font-bold text-brand-primary">
                02. GET 6-DIGIT PIN
              </div>
              <h3 className="font-bold text-base text-slate-900 dark:text-white">
                Instant Access Token &amp; QR
              </h3>
              <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
                CloudVault creates a 6-character code (like <code className="px-1.5 py-0.5 rounded bg-slate-100 dark:bg-slate-800 font-mono text-brand-primary font-bold">8F3K9A</code>). Optional self-destruct deletes it after retrieval.
              </p>
            </div>

            {/* Step 3 */}
            <div className="p-6 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 space-y-2.5">
              <div className="font-mono text-xs font-bold text-emerald-600 dark:text-emerald-400">
                03. RETRIEVE ON LAB PC
              </div>
              <h3 className="font-bold text-base text-slate-900 dark:text-white">
                Download or Run Code
              </h3>
              <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
                Open <strong className="text-slate-800 dark:text-slate-200 font-mono">hometolab.in</strong> on the lab PC, type the 6 digits, and your work appears immediately for download or copying.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* ========================================================================= */}
      {/* 5. TWO WAYS TO USE CLOUDVAULT: GUEST VS STUDENT VAULT                     */}
      {/* ========================================================================= */}
      <section className="py-16 px-4 sm:px-6 lg:px-[8%] bg-slate-100/50 dark:bg-slate-950 border-y border-slate-200 dark:border-slate-800 z-10 text-center">
        <div className="max-w-4xl mx-auto space-y-8">
          <div className="space-y-1.5">
            <h2 className="text-2xl sm:text-3xl font-bold tracking-tight text-slate-900 dark:text-white">
              Choose How You Want to Transfer
            </h2>
            <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 max-w-lg mx-auto">
              Instant guest transfers for daily lab practicals, or a free permanent student vault for your semester.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-5 text-left">
            {/* Direct Guest Transfer Card */}
            <div className="p-6 sm:p-7 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 space-y-5 flex flex-col justify-between shadow-xs">
              <div className="space-y-3.5">
                <div className="flex items-center justify-between pb-3 border-b border-slate-100 dark:border-slate-800">
                  <div>
                    <span className="text-[10px] font-mono font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400 bg-slate-100 dark:bg-slate-800 px-2 py-0.5 rounded">
                      No Login Required
                    </span>
                    <h3 className="text-lg font-bold text-slate-900 dark:text-white mt-1">Direct Guest Transfer</h3>
                  </div>
                  <div className="p-2 bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 rounded-lg">
                    <Zap className="w-4 h-4" />
                  </div>
                </div>

                <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
                  Best for quick lab practicals when you just need to get your code or document onto a shared PC without signing in.
                </p>

                <ul className="space-y-2 text-xs text-slate-700 dark:text-slate-300">
                  <li className="flex items-center gap-2">
                    <Check className="w-3.5 h-3.5 text-emerald-500 shrink-0" />
                    <span>Send files up to <strong>25 MB</strong> per transfer</span>
                  </li>
                  <li className="flex items-center gap-2">
                    <Check className="w-3.5 h-3.5 text-emerald-500 shrink-0" />
                    <span>Send code &amp; text snippets up to <strong>100 KB</strong></span>
                  </li>
                  <li className="flex items-center gap-2">
                    <Check className="w-3.5 h-3.5 text-emerald-500 shrink-0" />
                    <span>Instant <strong>6-digit PIN &amp; QR Code</strong> generation</span>
                  </li>
                  <li className="flex items-center gap-2">
                    <Check className="w-3.5 h-3.5 text-emerald-500 shrink-0" />
                    <span>Optional <strong>Burn after 1st download</strong></span>
                  </li>
                  <li className="flex items-center gap-2">
                    <Check className="w-3.5 h-3.5 text-emerald-500 shrink-0" />
                    <span>Auto-expires safely (10 mins to 24 hours)</span>
                  </li>
                </ul>
              </div>

              <div className="pt-3">
                <button
                  type="button"
                  onClick={() => {
                    setActiveTab('send');
                    scrollToSection('retrieve-section');
                  }}
                  className="w-full btn-secondary py-2.5 text-xs font-semibold rounded-xl cursor-pointer"
                >
                  Start Guest Transfer
                </button>
              </div>
            </div>

            {/* Student Cloud Vault Card */}
            <div className="p-6 sm:p-7 rounded-2xl bg-white dark:bg-slate-900 border-2 border-brand-primary/40 space-y-5 flex flex-col justify-between shadow-xs relative">
              <div className="space-y-3.5">
                <div className="flex items-center justify-between pb-3 border-b border-slate-100 dark:border-slate-800">
                  <div>
                    <span className="text-[10px] font-mono font-bold uppercase tracking-wider text-brand-primary bg-brand-primary/10 px-2 py-0.5 rounded">
                      Recommended For Students
                    </span>
                    <h3 className="text-lg font-bold text-slate-900 dark:text-white mt-1">Personal Cloud Vault</h3>
                  </div>
                  <div className="p-2 bg-brand-primary/10 text-brand-primary rounded-lg">
                    <HardDrive className="w-4 h-4" />
                  </div>
                </div>

                <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
                  Your private cloud vault for your entire semester. Store assignments, notes, project files, and sync your clipboard everywhere.
                </p>

                <ul className="space-y-2 text-xs text-slate-700 dark:text-slate-300">
                  <li className="flex items-center gap-2">
                    <Check className="w-3.5 h-3.5 text-brand-primary shrink-0" />
                    <span><strong>100 MB Free Storage</strong> on signup (upgradeable to 2GB)</span>
                  </li>
                  <li className="flex items-center gap-2">
                    <Check className="w-3.5 h-3.5 text-brand-primary shrink-0" />
                    <span><strong>Cloud Clipboard:</strong> Paste code at home, retrieve on lab PC</span>
                  </li>
                  <li className="flex items-center gap-2">
                    <Check className="w-3.5 h-3.5 text-brand-primary shrink-0" />
                    <span><strong>Send to Server:</strong> Permanent storage for files, manuals &amp; zips</span>
                  </li>
                  <li className="flex items-center gap-2">
                    <Check className="w-3.5 h-3.5 text-brand-primary shrink-0" />
                    <span><strong>Cross-Device:</strong> Log in from phone, laptop, or lab browser</span>
                  </li>
                  <li className="flex items-center gap-2">
                    <Check className="w-3.5 h-3.5 text-brand-primary shrink-0" />
                    <span><strong>Shareable Links:</strong> Easily collaborate with lab partners</span>
                  </li>
                </ul>
              </div>

              <div className="pt-3">
                <Link
                  to="/register"
                  className="w-full btn-primary py-2.5 text-xs font-bold rounded-xl flex items-center justify-center gap-2 cursor-pointer"
                >
                  <span>Create Free Account (Get 100MB)</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </Link>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ========================================================================= */}
      {/* 5B. SUPPORTED FORMATS & LAB SECURITY ARCHITECTURE                         */}
      {/* ========================================================================= */}
      <section className="py-14 px-4 sm:px-6 lg:px-[8%] bg-white dark:bg-slate-900 border-b border-slate-200 dark:border-slate-800 z-10">
        <div className="max-w-5xl mx-auto space-y-8">
          <div className="text-center space-y-1.5">
            <h2 className="text-2xl sm:text-3xl font-bold tracking-tight text-slate-900 dark:text-white">
              Supported Lab File Formats &amp; Security Standards
            </h2>
            <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 max-w-2xl mx-auto">
              Every transfer passes automated extension filtering, HTTPS transport encryption, and strict expiration controls designed for campus networks.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-5 text-left">
            <div className="p-5 rounded-2xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 space-y-2.5">
              <h3 className="text-sm font-bold text-slate-900 dark:text-white">Permitted Academic Formats</h3>
              <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
                Upload source files (<code className="font-mono text-brand-primary">.c, .cpp, .java, .py, .js, .sql</code>), documents (<code className="font-mono text-brand-primary">.pdf, .docx, .pptx</code>), datasets (<code className="font-mono text-brand-primary">.csv, .json</code>), images, and compressed <code className="font-mono text-brand-primary">.zip</code> project archives up to 25 MB (100 MB in Student Vault).
              </p>
            </div>
            <div className="p-5 rounded-2xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 space-y-2.5">
              <h3 className="text-sm font-bold text-slate-900 dark:text-white">Anti-Malware Extension Guard</h3>
              <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
                Dangerous executable and macro formats (<code className="font-mono text-rose-600">.exe, .bat, .cmd, .vbs, .msi, .apk, .scr</code>) are automatically blocked on both frontend and backend API checks to keep shared lab terminals safe.
              </p>
            </div>
            <div className="p-5 rounded-2xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 space-y-2.5">
              <h3 className="text-sm font-bold text-slate-900 dark:text-white">Zero-Retention Cleanup</h3>
              <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
                Guest PINs expire automatically in 10 minutes to 24 hours, and Burn-After-Reading codes self-destruct after first retrieval. Explore more safety guides in our{' '}
                <Link to="/blog" className="text-brand-primary font-semibold hover:underline">Engineering Blog</Link>.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* ========================================================================= */}
      {/* 6. COMMON QUESTIONS (FAQ)                                                 */}
      {/* ========================================================================= */}
      <section id="faq" className="py-16 px-4 sm:px-6 lg:px-[8%] z-10 text-center">
        <div className="max-w-3xl mx-auto space-y-7">
          <div className="space-y-1.5">
            <h2 className="text-2xl sm:text-3xl font-bold tracking-tight text-slate-900 dark:text-white">
              Common Questions
            </h2>
            <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400">
              Straightforward answers about storage limits, privacy, and file security.
            </p>
          </div>

          <div className="flex flex-col gap-2.5 text-left">
            {[
              {
                q: 'Is CloudVault really free to use?',
                a: 'Yes, 100% free. Both the Direct Guest Transfer (send files up to 25MB and code up to 100KB without login) and the Student Cloud Vault (100MB free initial storage, upgradeable up to 2GB) are completely free.'
              },
              {
                q: 'What is the difference between Guest Transfer and having a Student Account?',
                a: 'Guest Transfer requires no account — you get a 6-digit PIN & QR code to download files or code on any lab PC, and items expire automatically. A Student Account gives you a permanent 100MB to 2GB personal cloud vault where you can store assignments, manuals, and use the Cloud Clipboard to sync code across all your devices.'
              },
              {
                q: 'How does the 100MB to 2GB storage upgrade request work?',
                a: 'Every registered student begins with 100MB of free cloud storage. As your semester progresses, you can submit a storage upgrade request directly within your student dashboard to increase your capacity up to 2 GB completely free.'
              },
              {
                q: 'What is the Cloud Clipboard feature for registered users?',
                a: 'Cloud Clipboard lets you paste text, terminal commands, or code snippets from your personal laptop or phone and immediately access, view, or copy them when you log in on any college lab workstation.'
              },
              {
                q: 'How long do Direct Guest Transfer files remain active?',
                a: 'For guest transfers, you can select an expiration period between 10 minutes, 30 minutes (default), 1 hour, 6 hours, or 24 hours. You can also turn on "Burn after 1st download" (self-destruct) so it disappears immediately after you retrieve it in the lab.'
              },
              {
                q: 'How does the CloudVault ✕ OneCompiler Studio work?',
                a: 'CloudVault features an embedded in-browser IDE powered by OneCompiler. It supports 60+ programming languages (C, C++, Java, Python, JavaScript, SQL, HTML/CSS) with interactive console and STDIN inputs, allowing you to run code without installing compilers on lab computers.'
              },
              {
                q: 'Are executable files (.exe, .bat, .cmd) allowed?',
                a: 'No. Executable files are strictly blocked by automated security checks to prevent accidental malware spread across college computer labs. Permitted files include code scripts (.c, .cpp, .java, .py, .js), PDFs, documents, images, and project archives (.zip).'
              }
            ].map((item, idx) => (
              <div
                key={idx}
                onClick={() => setActiveFaq(activeFaq === idx ? null : idx)}
                className={`p-4 cursor-pointer rounded-xl bg-white dark:bg-slate-900 border transition-all ${
                  activeFaq === idx
                    ? 'border-slate-300 dark:border-slate-700 shadow-xs'
                    : 'border-slate-200 dark:border-slate-800 hover:border-slate-300 dark:hover:border-slate-700'
                }`}
              >
                <div className="flex justify-between items-center font-semibold text-slate-900 dark:text-white text-xs sm:text-sm">
                  <span>{item.q}</span>
                  <ChevronDown
                    className={`w-4 h-4 text-slate-400 transition-transform duration-200 shrink-0 ml-2 ${
                      activeFaq === idx ? 'rotate-180 text-brand-primary' : ''
                    }`}
                  />
                </div>
                <div
                  className={`transition-all duration-200 overflow-hidden text-xs text-slate-600 dark:text-slate-400 leading-relaxed ${
                    activeFaq === idx ? 'max-h-40 mt-2 pt-2 border-t border-slate-100 dark:border-slate-800' : 'max-h-0'
                  }`}
                >
                  {item.a}
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ========================================================================= */}
      {/* 7. SUPPORT & FEEDBACK                                                     */}
      {/* ========================================================================= */}
      <section id="feedback" className="py-14 px-4 sm:px-6 lg:px-[8%] bg-white dark:bg-slate-900 border-t border-slate-200 dark:border-slate-800 z-10">
        <div className="max-w-4xl mx-auto space-y-7">
          <div className="text-center space-y-1.5">
            <h2 className="text-2xl sm:text-3xl font-bold tracking-tight text-slate-900 dark:text-white">
              Got a Bug Report or Feedback?
            </h2>
            <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400">
              Built for students, by students. Reach out directly if you find an issue in your college lab.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-5 items-start">
            {/* Direct Info Card */}
            <div className="p-6 rounded-2xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 space-y-3.5">
              <div className="flex items-center gap-3">
                <div className="p-2 bg-brand-primary/10 text-brand-primary rounded-lg">
                  <Shield className="w-4 h-4" />
                </div>
                <div>
                  <h3 className="font-bold text-sm text-slate-900 dark:text-white">Direct Developer Support</h3>
                  <p className="text-xs text-slate-500 dark:text-slate-400">Fast Response (24-48h)</p>
                </div>
              </div>

              <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
                If your college network blocks transfers, file extraction fails, or you need a custom feature for your lab syllabus, email directly:
              </p>

              <div className="p-3 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-xs">
                <div className="text-slate-400 font-mono text-[10px] uppercase tracking-wider">Developer Email</div>
                <a href="mailto:aayushparekh26@gmail.com" className="text-brand-primary font-mono font-semibold hover:underline break-all">
                  aayushparekh26@gmail.com
                </a>
              </div>
            </div>

            {/* Direct Form */}
            <div className="p-6 rounded-2xl bg-white dark:bg-slate-950 border border-slate-200 dark:border-slate-800 shadow-xs">
              <h3 className="text-sm font-bold text-slate-900 dark:text-white mb-3 flex items-center gap-2">
                <MessageSquare className="w-4 h-4 text-brand-primary" /> Send Feedback Message
              </h3>

              <form onSubmit={handleFeedbackSubmit} className="space-y-3">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  <div>
                    <label className="label-title text-[10px]">Your Name</label>
                    <input
                      type="text"
                      placeholder="Name"
                      value={feedbackName}
                      onChange={(e) => setFeedbackName(e.target.value)}
                      className="input-field py-2 text-xs"
                      required
                    />
                  </div>
                  <div>
                    <label className="label-title text-[10px]">Your Email</label>
                    <input
                      type="email"
                      placeholder="student@example.com"
                      value={feedbackEmail}
                      onChange={(e) => setFeedbackEmail(e.target.value)}
                      className="input-field py-2 text-xs"
                      required
                    />
                  </div>
                </div>

                <div>
                  <label className="label-title text-[10px]">Topic</label>
                  <select
                    value={feedbackTopic}
                    onChange={(e) => setFeedbackTopic(e.target.value)}
                    className="w-full bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-xl px-3 py-2 text-xs text-slate-800 dark:text-slate-200 outline-none focus:border-brand-primary cursor-pointer font-medium"
                  >
                    <option value="Feature Request">Request a Feature</option>
                    <option value="Bug Report">Report a Bug / Issue</option>
                    <option value="General Feedback">General Feedback</option>
                  </select>
                </div>

                <div>
                  <label className="label-title text-[10px]">Message</label>
                  <textarea
                    rows={3}
                    placeholder="Describe your suggestion or issue..."
                    value={feedbackMessage}
                    onChange={(e) => setFeedbackMessage(e.target.value)}
                    className="input-field py-2 text-xs resize-none"
                    required
                  ></textarea>
                </div>

                <button
                  type="submit"
                  disabled={feedbackSending}
                  className="w-full btn-primary py-2.5 text-xs font-bold flex items-center justify-center gap-2 cursor-pointer rounded-xl"
                >
                  <Send className="w-3.5 h-3.5" /> {feedbackSending ? 'Sending...' : 'Send Message'}
                </button>
              </form>
            </div>
          </div>
        </div>
      </section>

      {/* ========================================================================= */}
      {/* VERIFIED RETRIEVAL MODAL (HIGH CONTRAST, CLEAN DEVELOPER STYLING)        */}
      {/* ========================================================================= */}
      {showRetrieveModal && retrievedFile && (
        <div className="fixed inset-0 z-[99999] flex items-center justify-center bg-slate-950/70 backdrop-blur-xs p-4 animate-fade-in">
          <div className="bg-white dark:bg-slate-900 max-w-md w-full p-6 shadow-2xl rounded-2xl relative border border-slate-200 dark:border-slate-800 animate-scale-up">
            <button
              onClick={() => setShowRetrieveModal(false)}
              className="absolute top-4 right-4 text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 transition-colors p-1 cursor-pointer"
              aria-label="Close modal"
            >
              <X className="w-5 h-5" />
            </button>

            <div className="flex items-center gap-2 mb-2 text-emerald-600 dark:text-emerald-400 font-bold text-sm">
              <FileCheck className="w-5 h-5 stroke-[2.2]" />
              <span>{retrievedFile.kind === 'text' ? 'Code Snippet Ready' : 'File Verified & Ready'}</span>
            </div>

            <p className="text-xs text-slate-500 dark:text-slate-400 mb-4">
              Your 6-digit access code is valid. Details below:
            </p>

            {retrievedFile.self_destruct && (
              <div className="mb-4 p-3 bg-amber-50 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-900/50 rounded-xl text-xs text-amber-800 dark:text-amber-300 flex items-start gap-2">
                <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5 text-amber-500" />
                <div>
                  <span className="font-bold">Single-Use Code:</span> This code has self-destructed and will not work again after this session.
                </div>
              </div>
            )}

            {retrievedFile.kind === 'text' ? (
              <div className="space-y-3 mb-5">
                <div className="flex justify-between items-center text-xs">
                  <span className="font-bold text-slate-900 dark:text-white truncate max-w-[200px]">{retrievedFile.filename || 'Text Snippet'}</span>
                  <span className="text-[11px] text-slate-400 font-mono">{formatBytes(retrievedFile.size)}</span>
                </div>

                <div className="relative">
                  <pre className="bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100 p-3.5 rounded-xl font-mono text-xs overflow-x-auto max-h-56 select-all border border-slate-200 dark:border-slate-800 whitespace-pre-wrap leading-relaxed">
                    {retrievedFile.text_content}
                  </pre>
                  <button
                    onClick={() => {
                      navigator.clipboard.writeText(retrievedFile.text_content);
                      setCopiedTextContent(true);
                      showToast('Copied text to clipboard!', 'success');
                      setTimeout(() => setCopiedTextContent(false), 2000);
                    }}
                    className="absolute top-2 right-2 p-1.5 rounded-lg bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-brand-primary hover:bg-slate-50 dark:hover:bg-slate-700 transition-colors cursor-pointer shadow-xs"
                    title="Copy text"
                  >
                    {copiedTextContent ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5" />}
                  </button>
                </div>
              </div>
            ) : (
              <div className="border border-slate-200 dark:border-slate-800 rounded-xl p-3.5 mb-5 flex flex-col gap-2 text-xs text-slate-700 dark:text-slate-300 bg-slate-50/50 dark:bg-slate-950 font-mono">
                <div className="flex justify-between items-center gap-2">
                  <span className="text-slate-500 font-sans">Filename</span>
                  <span className="font-bold text-slate-900 dark:text-white truncate max-w-[200px]" title={retrievedFile.filename}>
                    {retrievedFile.filename}
                  </span>
                </div>
                <div className="flex justify-between items-center gap-2">
                  <span className="text-slate-500 font-sans">Size</span>
                  <span className="font-bold text-slate-900 dark:text-white">
                    {formatBytes(retrievedFile.size)}
                  </span>
                </div>
                <div className="flex justify-between items-center gap-2">
                  <span className="text-slate-500 font-sans">Format</span>
                  <span className="font-bold text-slate-900 dark:text-white uppercase">
                    {retrievedFile.file_type || 'File'}
                  </span>
                </div>
                <div className="flex justify-between items-center gap-2">
                  <span className="text-slate-500 font-sans">Code Expiry</span>
                  <span className="font-bold text-amber-600 dark:text-amber-400">
                    {Math.floor(shareTimeLeft / 60)}m {shareTimeLeft % 60}s remaining
                  </span>
                </div>
              </div>
            )}

            <div className="flex flex-wrap gap-2 justify-end">
              <button
                onClick={() => setShowRetrieveModal(false)}
                className="btn-secondary py-2 px-3.5 text-xs font-semibold cursor-pointer rounded-xl"
              >
                Close
              </button>

              {retrievedFile.kind === 'text' ? (
                <button
                  onClick={() => {
                    navigator.clipboard.writeText(retrievedFile.text_content);
                    showToast('Copied text snippet to clipboard!', 'success');
                  }}
                  className="btn-primary py-2 px-4 text-xs font-bold flex items-center gap-1.5 cursor-pointer rounded-xl"
                >
                  <Copy className="w-3.5 h-3.5" /> Copy Code Snippet
                </button>
              ) : (
                <button
                  onClick={handleDownloadFile}
                  className="btn-primary py-2 px-4 text-xs font-bold flex items-center gap-1.5 cursor-pointer rounded-xl"
                >
                  <Download className="w-3.5 h-3.5" /> Download File Now
                </button>
              )}
            </div>
          </div>
        </div>
      )}

      {/* QR Code Modal for Quick Send result */}
      {showSendQR && sendResult && (
        <QRCodeModal
          isOpen={showSendQR}
          onClose={() => setShowSendQR(false)}
          code={sendResult.code}
          filename={sendResult.filename}
        />
      )}

      {/* Feedback Submission Success Modal */}
      {showFeedbackSuccessModal && (
        <div className="fixed inset-0 z-[99999] flex items-center justify-center bg-slate-950/70 backdrop-blur-xs p-4 animate-fade-in">
          <div className="bg-white dark:bg-slate-900 max-w-sm w-full p-6 sm:p-7 shadow-2xl rounded-2xl relative border border-slate-200 dark:border-slate-800 text-center animate-scale-up">
            <button
              onClick={() => setShowFeedbackSuccessModal(false)}
              className="absolute top-4 right-4 text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 transition-colors p-1 cursor-pointer"
              aria-label="Close modal"
            >
              <X className="w-5 h-5" />
            </button>

            <div className="w-12 h-12 rounded-full bg-emerald-100 dark:bg-emerald-950/50 text-emerald-600 dark:text-emerald-400 flex items-center justify-center mx-auto mb-3">
              <CheckCircle2 className="w-7 h-7 stroke-[2.2]" />
            </div>

            <h3 className="text-lg font-bold text-slate-900 dark:text-white mb-1.5">
              Message Sent Successfully
            </h3>

            <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed mb-5">
              Thank you for reaching out! We have received your message via Formspree and will review it shortly.
            </p>

            <button
              type="button"
              onClick={() => setShowFeedbackSuccessModal(false)}
              className="btn-primary w-full py-2.5 text-xs font-bold rounded-xl cursor-pointer"
            >
              Close
            </button>
          </div>
        </div>
      )}

      {/* Footer */}
      <PublicFooter />
    </div>
  );
};

export default Home;
