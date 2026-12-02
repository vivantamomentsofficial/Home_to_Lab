import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import SEO from '../components/SEO';
import PublicFooter from '../components/PublicFooter';
import { Home, Shield, Code2, Terminal, Copy, Check, BookOpen, ArrowRight } from 'lucide-react';

const LAB_TEMPLATES = [
  {
    lang: 'C++ (Lab Practical)',
    code: `#include <iostream>\nusing namespace std;\n\nint main() {\n    int n;\n    cin >> n;\n    cout << "Square: " << (n * n) << endl;\n    return 0;\n}`
  },
  {
    lang: 'Python 3',
    code: `nums = list(map(int, input().split()))\nprint("Count:", len(nums))\nprint("Sum:", sum(nums))`
  },
  {
    lang: 'Java (Main Class)',
    code: `import java.util.Scanner;\n\npublic class Main {\n    public static void main(String[] args) {\n        Scanner sc = new Scanner(System.in);\n        int n = sc.hasNextInt() ? sc.nextInt() : 5;\n        System.out.println("Result: " + (n * 2));\n    }\n}`
  },
  {
    lang: 'SQL (MySQL / SQLite)',
    code: `CREATE TABLE Students (id INT, name VARCHAR(50), marks INT);\nINSERT INTO Students VALUES (1, 'Aarav', 92), (2, 'Diya', 88);\nSELECT * FROM Students WHERE marks >= 85;`
  }
];

const OneCompilerStudio = () => {
  const [copiedIdx, setCopiedIdx] = useState(null);

  const structuredData = {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "WebApplication",
        "@id": "https://www.hometolab.in/compiler#app",
        "name": "CloudVault ✕ OneCompiler Free Online Compiler & IDE",
        "url": "https://www.hometolab.in/compiler",
        "applicationCategory": "DeveloperApplication",
        "operatingSystem": "All",
        "browserRequirements": "Requires JavaScript. Requires HTML5.",
        "description": "Best free in-browser online compiler and IDE supporting 60+ programming languages including C, C++, Java, Python, JavaScript, and SQL.",
        "offers": {
          "@type": "Offer",
          "price": "0",
          "priceCurrency": "USD"
        }
      }
    ]
  };

  const handleCopyTemplate = (code, idx) => {
    if (navigator?.clipboard) {
      navigator.clipboard.writeText(code);
      setCopiedIdx(idx);
      setTimeout(() => setCopiedIdx(null), 1800);
    }
  };

  return (
    <div className="min-h-screen w-full flex flex-col bg-slate-100 text-slate-800 font-sans">
      <SEO
        title="Free Online Compiler & IDE - Run C, C++, Java, Python, SQL Online | CloudVault"
        description="Best free online compiler & in-browser IDE for students. Write, compile, and execute code in C, C++, Java, Python, JavaScript, and 60+ languages with STDIN input. Zero software installation required on college lab computers."
        canonical="https://www.hometolab.in/compiler"
        keywords="online compiler, free online compiler, c online compiler, cpp online compiler, java online compiler, python online compiler, sql online compiler, run code online, in browser ide, online code editor, college lab compiler, cloudvault onecompiler, onecompiler embed, code runner online"
        jsonLd={structuredData}
      />

      {/* Top Navbar: Clean, Minimal & Fully Responsive */}
      <header className="h-14 px-3 sm:px-6 bg-white border-b border-slate-200/90 flex items-center justify-between gap-2 sm:gap-3 shrink-0 z-20 shadow-xs sticky top-0">
        <div className="flex items-center gap-2 sm:gap-3 min-w-0">
          <Link
            to="/"
            className="flex items-center gap-1.5 px-2.5 sm:px-3 py-1.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-800 text-xs sm:text-sm font-bold border border-slate-200 transition-colors shadow-2xs cursor-pointer shrink-0"
            title="Return to CloudVault Home"
          >
            <Home className="w-4 h-4 text-brand-primary" />
            <span className="hidden sm:inline">Home</span>
          </Link>

          <div className="h-4 sm:h-5 w-[1px] bg-slate-200 shrink-0"></div>

          <Link to="/" className="flex items-center gap-1.5 sm:gap-2 group cursor-pointer shrink-0" title="CloudVault Home">
            <div className="bg-sky-100 w-7 h-7 sm:w-8 sm:h-8 rounded-full flex items-center justify-center text-sky-600 group-hover:scale-105 transition-transform shadow-xs">
              <Shield className="w-4 h-4 sm:w-4.5 sm:h-4.5 stroke-[2.2]" />
            </div>
            <span className="font-bold text-base sm:text-lg text-slate-900 tracking-tight font-display">
              CloudVault
            </span>
          </Link>

          <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
            <div className="flex items-center gap-1.5 px-2 sm:px-2.5 py-1 rounded-xl bg-blue-50 border border-blue-200 text-blue-700 shadow-2xs">
              <Code2 className="w-3.5 h-3.5 text-blue-600" />
              <span className="font-bold text-xs tracking-tight text-slate-900">OneCompiler</span>
            </div>
          </div>
        </div>

        <div className="flex items-center gap-2 sm:gap-3 shrink-0">
          <Link to="/blog/how-to-run-code-in-college-labs-without-admin-rights-online-compiler" className="hidden sm:inline-flex items-center gap-1 text-xs font-semibold text-slate-600 hover:text-brand-primary transition-colors">
            <BookOpen className="w-3.5 h-3.5" /> Lab Guide
          </Link>
          <div className="flex items-center gap-1.5 text-xs font-semibold text-slate-500">
            <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse"></span>
            <span className="hidden md:inline">60+ Languages Supported</span>
            <span className="md:hidden text-[11px] font-bold text-emerald-600">Online</span>
          </div>
        </div>
      </header>

      {/* Main Studio: Interactive Compiler Interface */}
      <main className="w-full p-0 sm:p-3 flex flex-col bg-slate-100">
        <div className="w-full h-[76vh] min-h-[540px] rounded-none sm:rounded-2xl overflow-hidden border-0 sm:border border-slate-200 shadow-sm bg-white relative">
          <iframe
            id="oc-editor"
            src="https://onecompiler.com/embed/?codeChangeEvent=true&listenToEvents=true"
            frameBorder="0"
            width="100%"
            height="100%"
            className="w-full h-full block border-none"
            title="CloudVault ✕ OneCompiler Free Online Compiler & IDE"
            allow="clipboard-read; clipboard-write"
          />
        </div>

        {/* Original Student Documentation & Lab Starter Reference */}
        <section className="max-w-6xl mx-auto w-full px-4 sm:px-6 py-10 space-y-8">
          <div className="bg-white rounded-2xl border border-slate-200 p-6 sm:p-8 shadow-xs space-y-4">
            <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md bg-blue-50 text-blue-700 text-xs font-bold">
              <Terminal className="w-3.5 h-3.5" /> Student Practical Reference
            </div>
            <h1 className="text-2xl sm:text-3xl font-extrabold font-display text-slate-900">
              Free In-Browser Online Compiler for College Labs
            </h1>
            <p className="text-sm text-slate-600 leading-relaxed">
              Many university and college computer labs lock Windows administrator rights, ship outdated Turbo C/GCC versions, or lack Java/Python runtimes entirely. CloudVault integrates OneCompiler directly inside your browser so you can write, test with STDIN test cases, and debug programs across 60+ languages with zero installation. Once your program passes, transfer the file to your home laptop or submission folder via a{' '}
              <Link to="/" className="text-brand-primary font-semibold hover:underline">
                6-digit CloudVault PIN
              </Link>.
            </p>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-4 pt-2">
              <div className="p-4 rounded-xl bg-slate-50 border border-slate-200/80 space-y-1.5">
                <h2 className="text-sm font-bold text-slate-900">1. Choose Your Language</h2>
                <p className="text-xs text-slate-600 leading-relaxed">
                  Use the top-left language dropdown in the editor to switch between C, C++, Java, Python 3, Node.js, MySQL, PostgreSQL, and 55+ additional runtimes.
                </p>
              </div>
              <div className="p-4 rounded-xl bg-slate-50 border border-slate-200/80 space-y-1.5">
                <h2 className="text-sm font-bold text-slate-900">2. Provide STDIN Inputs</h2>
                <p className="text-xs text-slate-600 leading-relaxed">
                  Programs using <code className="font-mono text-brand-primary">scanf</code>, <code className="font-mono text-brand-primary">cin</code>, <code className="font-mono text-brand-primary">Scanner</code>, or <code className="font-mono text-brand-primary">input()</code> read from the STDIN box before you press Run.
                </p>
              </div>
              <div className="p-4 rounded-xl bg-slate-50 border border-slate-200/80 space-y-1.5">
                <h2 className="text-sm font-bold text-slate-900">3. Sync Home to Lab</h2>
                <p className="text-xs text-slate-600 leading-relaxed">
                  Keep your lab code safe without signing into personal email on shared PCs—generate a temporary 6-digit transfer code on the{' '}
                  <Link to="/" className="text-brand-primary font-semibold hover:underline">Home page</Link>.
                </p>
              </div>
            </div>
          </div>

          {/* Starter Snippets */}
          <div className="space-y-4">
            <div className="flex items-center justify-between gap-2 flex-wrap">
              <h2 className="text-lg font-bold font-display text-slate-900">
                Quick Starter Templates for Lab Practicals
              </h2>
              <Link to="/blog" className="text-xs font-bold text-brand-primary hover:underline inline-flex items-center gap-1">
                Read Lab Guides <ArrowRight className="w-3.5 h-3.5" />
              </Link>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {LAB_TEMPLATES.map((tpl, idx) => (
                <div key={tpl.lang} className="bg-white rounded-2xl border border-slate-200 p-5 shadow-xs space-y-3">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold text-slate-900 font-display">{tpl.lang}</span>
                    <button
                      type="button"
                      onClick={() => handleCopyTemplate(tpl.code, idx)}
                      className="px-2.5 py-1 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 text-[11px] font-bold inline-flex items-center gap-1 cursor-pointer transition-colors"
                    >
                      {copiedIdx === idx ? (
                        <>
                          <Check className="w-3 h-3 text-emerald-600" /> Copied
                        </>
                      ) : (
                        <>
                          <Copy className="w-3 h-3" /> Copy Snippet
                        </>
                      )}
                    </button>
                  </div>
                  <pre className="p-3 rounded-xl bg-slate-950 text-slate-100 font-mono text-xs overflow-x-auto leading-relaxed">
                    {tpl.code}
                  </pre>
                </div>
              ))}
            </div>
          </div>
        </section>
      </main>

      <PublicFooter />
    </div>
  );
};

export default OneCompilerStudio;
