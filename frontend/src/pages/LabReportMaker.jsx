import React, { useState, useEffect, useRef } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { PDFDocument, StandardFonts, rgb } from 'pdf-lib';
import {
  FileText, UploadCloud, Trash2, Download, Send, Eye, Sparkles,
  CheckCircle2, Loader2, Code2, ShieldCheck, BookOpen, ArrowRight, Plus
} from 'lucide-react';
import PublicNavbar from '../components/PublicNavbar';
import PublicFooter from '../components/PublicFooter';
import SEO from '../components/SEO';
import { useToast } from '../context/ToastContext';

const formatBytes = (bytes, decimals = 2) => {
  if (!bytes || bytes === 0) return '0 Bytes';
  const k = 1024;
  const dm = decimals < 0 ? 0 : decimals;
  const sizes = ['Bytes', 'KB', 'MB', 'GB'];
  const i = Math.floor(Math.log(bytes) / Math.log(k));
  return `${parseFloat((bytes / Math.pow(k, i)).toFixed(dm))} ${sizes[i]}`;
};

/**
 * Normalize text for pdf-lib StandardFonts (WinAnsi encoding) so special quotes,
 * dashes, tabs, or unsupported Unicode symbols never throw encoding errors.
 */
const sanitizeForPdfText = (input = '') =>
  String(input)
    .replace(/\r\n/g, '\n')
    .replace(/\r/g, '\n')
    .replace(/\t/g, '    ')
    .replace(/[\u2018\u2019]/g, "'")
    .replace(/[\u201C\u201D]/g, '"')
    .replace(/[\u2013\u2014]/g, '-')
    .replace(/\u2022/g, '*')
    .replace(/\u2192/g, '->')
    .replace(/\u2715/g, 'x')
    .replace(/[^\x20-\x7E\xA0-\xFF\n]/g, '?');

/**
 * Wrap a single line into multiple lines fitting within maxWidth.
 */
const wrapTextLine = (line, font, fontSize, maxWidth) => {
  if (!line) return [''];
  const words = line.split(' ');
  const wrapped = [];
  let current = '';

  for (const word of words) {
    const candidate = current ? `${current} ${word}` : word;
    if (font.widthOfTextAtSize(candidate, fontSize) <= maxWidth) {
      current = candidate;
    } else {
      if (current) wrapped.push(current);
      // Break ultra-long tokens (like long URLs or unspaced strings)
      if (font.widthOfTextAtSize(word, fontSize) > maxWidth) {
        let chunk = '';
        for (const ch of word) {
          if (font.widthOfTextAtSize(chunk + ch, fontSize) <= maxWidth) {
            chunk += ch;
          } else {
            if (chunk) wrapped.push(chunk);
            chunk = ch;
          }
        }
        current = chunk;
      } else {
        current = word;
      }
    }
  }
  if (current) wrapped.push(current);
  return wrapped.length > 0 ? wrapped : [''];
};

const wrapParagraphs = (text, font, fontSize, maxWidth) => {
  const safe = sanitizeForPdfText(text);
  const rawLines = safe.split('\n');
  const allLines = [];
  for (const raw of rawLines) {
    allLines.push(...wrapTextLine(raw, font, fontSize, maxWidth));
  }
  return allLines;
};

const normalizeScreenshotForPdf = (file) =>
  new Promise((resolve, reject) => {
    const url = URL.createObjectURL(file);
    const img = new window.Image();
    img.onload = () => {
      try {
        const w = img.naturalWidth || img.width;
        const h = img.naturalHeight || img.height;
        const canvas = document.createElement('canvas');
        canvas.width = w;
        canvas.height = h;
        const ctx = canvas.getContext('2d');
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(0, 0, w, h);
        ctx.drawImage(img, 0, 0, w, h);
        canvas.toBlob(async (blob) => {
          URL.revokeObjectURL(url);
          if (!blob) {
            reject(new Error(`Failed to process screenshot "${file.name}".`));
            return;
          }
          resolve(new Uint8Array(await blob.arrayBuffer()));
        }, 'image/png');
      } catch (err) {
        URL.revokeObjectURL(url);
        reject(err);
      }
    };
    img.onerror = () => {
      URL.revokeObjectURL(url);
      reject(new Error(`Could not decode screenshot "${file.name}".`));
    };
    img.src = url;
  });

const SAMPLE_REPORT = {
  collegeName: 'Department of Information Technology',
  subject: 'CS302 - Data Structures & Algorithms',
  practicalNo: 'Practical 04',
  practicalDate: new Date().toISOString().split('T')[0],
  studentName: 'Aarav Patel',
  rollNo: '22IT045',
  aim: 'To implement Binary Search on a sorted array of integers and verify worst-case O(log n) lookup time complexity.',
  algorithm:
    '1. Read array size N and N sorted elements.\n2. Set low = 0 and high = N - 1.\n3. Repeat while low <= high: compute mid = low + (high - low) / 2.\n4. Return mid if arr[mid] equals target; otherwise narrow search window.',
  language: 'C++',
  code: `#include <iostream>
#include <vector>
using namespace std;

int binarySearch(const vector<int>& arr, int target) {
    int low = 0, high = (int)arr.size() - 1;
    while (low <= high) {
        int mid = low + (high - low) / 2;
        if (arr[mid] == target) return mid;
        if (arr[mid] < target) low = mid + 1;
        else high = mid - 1;
    }
    return -1;
}

int main() {
    vector<int> nums = {12, 24, 35, 48, 59, 72, 88};
    int target = 48;
    int idx = binarySearch(nums, target);
    cout << "Target " << target << " found at index: " << idx << endl;
    return 0;
}`,
  conclusion:
    'Binary Search was successfully implemented and executed. Verified accurate index lookup for present and absent elements in O(log n) time.',
};

const LabReportMaker = () => {
  const { showToast } = useToast();
  const navigate = useNavigate();

  const [collegeName, setCollegeName] = useState('Department of Computer Engineering');
  const [subject, setSubject] = useState('');
  const [practicalNo, setPracticalNo] = useState('Practical 01');
  const [practicalDate, setPracticalDate] = useState(() => new Date().toISOString().split('T')[0]);
  const [studentName, setStudentName] = useState('');
  const [rollNo, setRollNo] = useState('');
  const [aim, setAim] = useState('');
  const [algorithm, setAlgorithm] = useState('');
  const [language, setLanguage] = useState('C++');
  const [code, setCode] = useState('');
  const [conclusion, setConclusion] = useState('');
  const [screenshots, setScreenshots] = useState([]); // [{ id, file, name, caption, previewUrl }]
  const [includePageNumbers, setIncludePageNumbers] = useState(true);

  const [generating, setGenerating] = useState(false);
  const [result, setResult] = useState(null); // { blob, url, filename, size, pageCount }

  const resultUrlRef = useRef(null);
  const screenshotUrlsRef = useRef(new Set());

  useEffect(() => {
    window.scrollTo(0, 0);
    return () => {
      if (resultUrlRef.current) URL.revokeObjectURL(resultUrlRef.current);
      screenshotUrlsRef.current.forEach((u) => URL.revokeObjectURL(u));
      screenshotUrlsRef.current.clear();
    };
  }, []);

  const clearResult = () => {
    if (resultUrlRef.current) {
      URL.revokeObjectURL(resultUrlRef.current);
      resultUrlRef.current = null;
    }
    setResult(null);
  };

  const handleLoadSample = () => {
    setCollegeName(SAMPLE_REPORT.collegeName);
    setSubject(SAMPLE_REPORT.subject);
    setPracticalNo(SAMPLE_REPORT.practicalNo);
    setPracticalDate(SAMPLE_REPORT.practicalDate);
    setStudentName(SAMPLE_REPORT.studentName);
    setRollNo(SAMPLE_REPORT.rollNo);
    setAim(SAMPLE_REPORT.aim);
    setAlgorithm(SAMPLE_REPORT.algorithm);
    setLanguage(SAMPLE_REPORT.language);
    setCode(SAMPLE_REPORT.code);
    setConclusion(SAMPLE_REPORT.conclusion);
    clearResult();
    showToast('Loaded sample C++ practical report!', 'info');
  };

  const handleAddScreenshots = (fileList) => {
    const incoming = Array.from(fileList || []).filter((f) => f.type.startsWith('image/'));
    if (incoming.length === 0) {
      showToast('Please select image files (PNG, JPG, WEBP) for output screenshots.', 'warning');
      return;
    }
    clearResult();
    const mapped = incoming.map((file, i) => {
      const previewUrl = URL.createObjectURL(file);
      screenshotUrlsRef.current.add(previewUrl);
      return {
        id: `${Date.now()}_${Math.random().toString(36).slice(2, 8)}`,
        file,
        name: file.name,
        caption: `Output Screenshot ${screenshots.length + i + 1}`,
        previewUrl,
      };
    });
    setScreenshots((prev) => [...prev, ...mapped]);
  };

  const removeScreenshot = (id) => {
    setScreenshots((prev) => {
      const item = prev.find((s) => s.id === id);
      if (item?.previewUrl) {
        URL.revokeObjectURL(item.previewUrl);
        screenshotUrlsRef.current.delete(item.previewUrl);
      }
      return prev.filter((s) => s.id !== id);
    });
    clearResult();
  };

  const handleGeneratePdf = async (e) => {
    if (e) e.preventDefault();
    if (!subject.trim() && !aim.trim() && !code.trim() && screenshots.length === 0) {
      showToast('Please fill at least Subject, Aim, or Code before generating PDF.', 'warning');
      return;
    }

    setGenerating(true);
    try {
      const pdfDoc = await PDFDocument.create();
      pdfDoc.setTitle(`${practicalNo || 'Practical'} - ${subject || 'Lab Report'}`);
      pdfDoc.setAuthor(studentName || 'CloudVault Student');
      pdfDoc.setCreator('CloudVault Lab Report Maker');

      const fontRegular = await pdfDoc.embedFont(StandardFonts.Helvetica);
      const fontBold = await pdfDoc.embedFont(StandardFonts.HelveticaBold);
      const fontMono = await pdfDoc.embedFont(StandardFonts.Courier);

      const PAGE_W = 595.28; // A4 width pt
      const PAGE_H = 841.89; // A4 height pt
      const MARGIN = 46;
      const CONTENT_W = PAGE_W - MARGIN * 2;
      const BOTTOM_LIMIT = 54;

      let page = pdfDoc.addPage([PAGE_W, PAGE_H]);
      let y = PAGE_H - MARGIN;

      const ensureSpace = (neededHeight) => {
        if (y - neededHeight < BOTTOM_LIMIT) {
          page = pdfDoc.addPage([PAGE_W, PAGE_H]);
          y = PAGE_H - MARGIN;
          return true;
        }
        return false;
      };

      const drawSectionTitle = (title) => {
        ensureSpace(34);
        y -= 8;
        page.drawText(sanitizeForPdfText(title.toUpperCase()), {
          x: MARGIN,
          y,
          size: 10.5,
          font: fontBold,
          color: rgb(0.24, 0.28, 0.78),
        });
        y -= 5;
        page.drawLine({
          start: { x: MARGIN, y },
          end: { x: MARGIN + CONTENT_W, y },
          thickness: 0.75,
          color: rgb(0.85, 0.88, 0.93),
        });
        y -= 15;
      };

      const drawWrappedBlock = (text, font = fontRegular, size = 10.5, lineHeight = 15, color = rgb(0.15, 0.18, 0.24)) => {
        const lines = wrapParagraphs(text, font, size, CONTENT_W);
        for (const line of lines) {
          ensureSpace(lineHeight + 4);
          if (line) {
            page.drawText(line, { x: MARGIN, y, size, font, color });
          }
          y -= lineHeight;
        }
        y -= 6;
      };

      // ---- Academic Header Card ----
      const headerHeight = 88;
      page.drawRectangle({
        x: MARGIN,
        y: y - headerHeight,
        width: CONTENT_W,
        height: headerHeight,
        color: rgb(0.965, 0.975, 0.995),
        borderColor: rgb(0.82, 0.86, 0.94),
        borderWidth: 1,
      });

      if (collegeName.trim()) {
        page.drawText(sanitizeForPdfText(collegeName.trim()), {
          x: MARGIN + 14,
          y: y - 20,
          size: 9.5,
          font: fontBold,
          color: rgb(0.35, 0.4, 0.5),
        });
      }

      const mainTitle = `${practicalNo.trim() || 'Lab Practical'}${subject.trim() ? `: ${subject.trim()}` : ''}`;
      const titleLines = wrapTextLine(sanitizeForPdfText(mainTitle), fontBold, 13.5, CONTENT_W - 28);
      page.drawText(titleLines[0] || 'Lab Practical Report', {
        x: MARGIN + 14,
        y: y - 40,
        size: 13.5,
        font: fontBold,
        color: rgb(0.08, 0.1, 0.16),
      });

      const metaParts = [];
      if (studentName.trim()) metaParts.push(`Name: ${studentName.trim()}`);
      if (rollNo.trim()) metaParts.push(`Roll No: ${rollNo.trim()}`);
      if (practicalDate.trim()) metaParts.push(`Date: ${practicalDate.trim()}`);
      if (metaParts.length > 0) {
        page.drawText(sanitizeForPdfText(metaParts.join('   |   ')), {
          x: MARGIN + 14,
          y: y - 66,
          size: 9.5,
          font: fontRegular,
          color: rgb(0.25, 0.3, 0.4),
        });
      }

      y -= headerHeight + 14;

      // ---- 1. Aim ----
      if (aim.trim()) {
        drawSectionTitle('1. Aim / Objective');
        drawWrappedBlock(aim.trim());
      }

      // ---- 2. Algorithm / Theory ----
      if (algorithm.trim()) {
        drawSectionTitle('2. Algorithm / Procedure');
        drawWrappedBlock(algorithm.trim());
      }

      // ---- 3. Source Code ----
      if (code.trim()) {
        drawSectionTitle(`Source Code (${language})`);
        const codePaddingX = 12;
        const codeFontSize = 9;
        const codeLineHeight = 13;
        const codeLines = wrapParagraphs(code, fontMono, codeFontSize, CONTENT_W - codePaddingX * 2);

        for (const cLine of codeLines) {
          ensureSpace(codeLineHeight + 6);
          page.drawRectangle({
            x: MARGIN,
            y: y - 3,
            width: CONTENT_W,
            height: codeLineHeight,
            color: rgb(0.96, 0.968, 0.985),
          });
          page.drawRectangle({
            x: MARGIN,
            y: y - 3,
            width: 3,
            height: codeLineHeight,
            color: rgb(0.31, 0.27, 0.9),
          });
          if (cLine) {
            page.drawText(cLine, {
              x: MARGIN + codePaddingX,
              y,
              size: codeFontSize,
              font: fontMono,
              color: rgb(0.1, 0.13, 0.2),
            });
          }
          y -= codeLineHeight;
        }
        y -= 10;
      }

      // ---- 4. Output Screenshots ----
      if (screenshots.length > 0) {
        drawSectionTitle('Program Output');
        for (let i = 0; i < screenshots.length; i++) {
          const shot = screenshots[i];
          const pngBytes = await normalizeScreenshotForPdf(shot.file);
          const embedded = await pdfDoc.embedPng(pngBytes);

          const maxImgW = CONTENT_W;
          const maxImgH = 340;
          const scale = Math.min(maxImgW / embedded.width, maxImgH / embedded.height, 1);
          const drawW = embedded.width * scale;
          const drawH = embedded.height * scale;

          ensureSpace(drawH + 30);

          if (shot.caption.trim()) {
            page.drawText(sanitizeForPdfText(shot.caption.trim()), {
              x: MARGIN,
              y,
              size: 9.5,
              font: fontBold,
              color: rgb(0.3, 0.35, 0.45),
            });
            y -= 14;
          }

          page.drawRectangle({
            x: MARGIN,
            y: y - drawH,
            width: drawW,
            height: drawH,
            borderColor: rgb(0.84, 0.87, 0.92),
            borderWidth: 0.8,
          });
          page.drawImage(embedded, {
            x: MARGIN,
            y: y - drawH,
            width: drawW,
            height: drawH,
          });

          y -= drawH + 16;
        }
      }

      // ---- 5. Conclusion ----
      if (conclusion.trim()) {
        drawSectionTitle('Conclusion');
        drawWrappedBlock(conclusion.trim());
      }

      // ---- Footer / Page Numbers ----
      const pages = pdfDoc.getPages();
      const total = pages.length;
      if (includePageNumbers) {
        pages.forEach((p, idx) => {
          const footerLabel = sanitizeForPdfText(
            `${rollNo.trim() ? `${rollNo.trim()} • ` : ''}${practicalNo.trim() || 'Lab Report'} — Page ${idx + 1} of ${total}`
          );
          p.drawText(footerLabel, {
            x: MARGIN,
            y: 26,
            size: 8.5,
            font: fontRegular,
            color: rgb(0.45, 0.5, 0.58),
          });
        });
      }

      const outBytes = await pdfDoc.save({ useObjectStreams: true });
      const blob = new Blob([outBytes], { type: 'application/pdf' });
      const cleanPrefix = (rollNo || studentName || practicalNo || 'Lab_Practical')
        .trim()
        .replace(/[^a-zA-Z0-9_-]/g, '_');
      const filename = `${cleanPrefix}_${(practicalNo || 'Report').replace(/[^a-zA-Z0-9_-]/g, '_')}.pdf`;

      clearResult();
      const url = URL.createObjectURL(blob);
      resultUrlRef.current = url;
      setResult({ blob, url, filename, size: blob.size, pageCount: total });
      showToast(`Generated ${total}-page A4 practical PDF!`, 'success');
    } catch (err) {
      console.error('Lab PDF generation error:', err);
      showToast(err.message || 'Failed to generate practical PDF.', 'danger');
    } finally {
      setGenerating(false);
    }
  };

  const handleDownloadResult = () => {
    if (!result) return;
    const a = document.createElement('a');
    a.href = result.url;
    a.download = result.filename;
    a.click();
    showToast(`Downloaded ${result.filename}`, 'success');
  };

  const handleSendToLabPin = () => {
    if (!result) return;
    const fileObj = new File([result.blob], result.filename, { type: 'application/pdf' });
    window.droppedFilesCache = [fileObj];
    window.dispatchEvent(new CustomEvent('cloudvault-dropped-files', { detail: [fileObj] }));
    navigate('/');
    setTimeout(() => {
      document.getElementById('retrieve-section')?.scrollIntoView({ behavior: 'smooth' });
    }, 250);
  };

  const structuredData = {
    '@context': 'https://schema.org',
    '@type': 'WebApplication',
    '@id': 'https://www.hometolab.in/lab-report#app',
    name: 'CloudVault Free Lab Practical Report PDF Maker',
    url: 'https://www.hometolab.in/lab-report',
    applicationCategory: 'EducationalApplication',
    operatingSystem: 'All',
    description:
      'Generate clean, submission-ready A4 college lab practical PDF reports with Aim, Algorithm, formatted source code, and output screenshots directly in the browser.',
    offers: { '@type': 'Offer', price: '0', priceCurrency: 'USD' },
  };

  return (
    <div className="min-h-screen flex flex-col bg-slate-50 dark:bg-slate-950 text-slate-800 dark:text-slate-200 font-sans relative overflow-x-hidden">
      <SEO
        title="Lab Practical Report PDF Maker for College Students | CloudVault"
        description="Stop wasting 30 minutes formatting college lab practicals in Word. Enter Aim, Code, and Output Screenshots to generate a clean A4 submission PDF in seconds."
        keywords="lab practical pdf maker, college assignment pdf generator, code and output screenshot to pdf, engineering lab report maker, hometolab lab report"
        canonical="https://www.hometolab.in/lab-report"
        jsonLd={structuredData}
      />

      <PublicNavbar />

      <main className="max-w-5xl mx-auto px-4 sm:px-6 py-12 pt-28 sm:pt-36 flex-1 w-full space-y-10">
        {/* Header */}
        <section className="text-center space-y-3">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-indigo-500/10 border border-indigo-500/20 text-brand-primary text-xs font-bold">
            <Sparkles className="w-3.5 h-3.5" />
            <span>Built for Engineering &amp; CS Practical Submissions</span>
          </div>
          <h1 className="text-3xl sm:text-4xl font-black font-display text-slate-900 dark:text-white tracking-tight">
            Lab Practical Report <span className="text-brand-primary">PDF Maker</span>
          </h1>
          <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-400 max-w-2xl mx-auto leading-relaxed">
            Paste your Aim, Source Code, and Output Screenshots — generate a clean, paginated A4 college practical PDF in 1 click without touching MS Word.
          </p>
          <div>
            <button
              type="button"
              onClick={handleLoadSample}
              className="px-3.5 py-1.5 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-xs font-bold text-brand-primary hover:border-brand-primary transition-colors cursor-pointer shadow-2xs"
            >
              Load Sample C++ Practical
            </button>
          </div>
        </section>

        {/* Form Card */}
        <form
          onSubmit={handleGeneratePdf}
          className="p-5 sm:p-8 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-sm space-y-6"
        >
          {/* Student & Subject Metadata */}
          <div className="space-y-4">
            <h2 className="text-base font-bold font-display text-slate-900 dark:text-white flex items-center gap-2 border-b border-slate-100 dark:border-slate-800 pb-2.5">
              <BookOpen className="w-4 h-4 text-brand-primary" />
              <span>1. Student &amp; Practical Details</span>
            </h2>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5 text-xs">
              <div>
                <label className="font-bold text-slate-700 dark:text-slate-300 block mb-1">Department / College</label>
                <input
                  type="text"
                  value={collegeName}
                  onChange={(e) => setCollegeName(e.target.value)}
                  placeholder="Department of Computer Engineering"
                  className="input-field py-2.5 text-xs"
                />
              </div>
              <div>
                <label className="font-bold text-slate-700 dark:text-slate-300 block mb-1">Subject Name &amp; Code *</label>
                <input
                  type="text"
                  value={subject}
                  onChange={(e) => setSubject(e.target.value)}
                  placeholder="e.g. CS302 - Data Structures"
                  className="input-field py-2.5 text-xs"
                />
              </div>
              <div>
                <label className="font-bold text-slate-700 dark:text-slate-300 block mb-1">Practical Number</label>
                <input
                  type="text"
                  value={practicalNo}
                  onChange={(e) => setPracticalNo(e.target.value)}
                  placeholder="Practical 01"
                  className="input-field py-2.5 text-xs"
                />
              </div>
              <div>
                <label className="font-bold text-slate-700 dark:text-slate-300 block mb-1">Date</label>
                <input
                  type="date"
                  value={practicalDate}
                  onChange={(e) => setPracticalDate(e.target.value)}
                  className="input-field py-2.5 text-xs"
                />
              </div>
              <div>
                <label className="font-bold text-slate-700 dark:text-slate-300 block mb-1">Student Name</label>
                <input
                  type="text"
                  value={studentName}
                  onChange={(e) => setStudentName(e.target.value)}
                  placeholder="Your Full Name"
                  className="input-field py-2.5 text-xs"
                />
              </div>
              <div>
                <label className="font-bold text-slate-700 dark:text-slate-300 block mb-1">Roll No / Enrollment ID</label>
                <input
                  type="text"
                  value={rollNo}
                  onChange={(e) => setRollNo(e.target.value)}
                  placeholder="e.g. 22IT045"
                  className="input-field py-2.5 text-xs"
                />
              </div>
            </div>
          </div>

          {/* Aim & Algorithm */}
          <div className="space-y-4">
            <h2 className="text-base font-bold font-display text-slate-900 dark:text-white flex items-center gap-2 border-b border-slate-100 dark:border-slate-800 pb-2.5">
              <FileText className="w-4 h-4 text-brand-primary" />
              <span>2. Aim &amp; Algorithm</span>
            </h2>

            <div className="space-y-3 text-xs">
              <div>
                <label className="font-bold text-slate-700 dark:text-slate-300 block mb-1">Aim / Objective</label>
                <textarea
                  rows={2}
                  value={aim}
                  onChange={(e) => setAim(e.target.value)}
                  placeholder="Write the aim of the practical..."
                  className="input-field py-2.5 text-xs resize-y"
                />
              </div>
              <div>
                <label className="font-bold text-slate-700 dark:text-slate-300 block mb-1">Algorithm / Theory (Optional)</label>
                <textarea
                  rows={3}
                  value={algorithm}
                  onChange={(e) => setAlgorithm(e.target.value)}
                  placeholder="Step-by-step algorithm or brief explanation..."
                  className="input-field py-2.5 text-xs resize-y"
                />
              </div>
            </div>
          </div>

          {/* Source Code */}
          <div className="space-y-3">
            <div className="flex items-center justify-between flex-wrap gap-2 border-b border-slate-100 dark:border-slate-800 pb-2.5">
              <h2 className="text-base font-bold font-display text-slate-900 dark:text-white flex items-center gap-2">
                <Code2 className="w-4 h-4 text-brand-primary" />
                <span>3. Source Code</span>
              </h2>
              <select
                value={language}
                onChange={(e) => setLanguage(e.target.value)}
                className="bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl px-3 py-1.5 text-xs font-bold outline-none focus:border-brand-primary"
              >
                {['C', 'C++', 'Java', 'Python', 'SQL', 'JavaScript', 'HTML/CSS', 'Other'].map((lang) => (
                  <option key={lang} value={lang}>{lang}</option>
                ))}
              </select>
            </div>
            <textarea
              rows={9}
              value={code}
              onChange={(e) => setCode(e.target.value)}
              placeholder="Paste your program code here (long programs automatically wrap across A4 pages)..."
              className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl p-3.5 font-mono text-xs outline-none focus:border-brand-primary leading-relaxed"
            />
          </div>

          {/* Output Screenshots */}
          <div className="space-y-3">
            <h2 className="text-base font-bold font-display text-slate-900 dark:text-white flex items-center gap-2 border-b border-slate-100 dark:border-slate-800 pb-2.5">
              <Plus className="w-4 h-4 text-brand-primary" />
              <span>4. Output Screenshots (Optional)</span>
            </h2>

            <label
              onDragOver={(e) => e.preventDefault()}
              onDrop={(e) => {
                e.preventDefault();
                handleAddScreenshots(e.dataTransfer.files);
              }}
              className="border-2 border-dashed border-slate-300 dark:border-slate-700 hover:border-brand-primary rounded-2xl p-6 flex flex-col items-center justify-center text-center cursor-pointer bg-slate-50/70 dark:bg-slate-950/50 transition-colors"
            >
              <UploadCloud className="w-7 h-7 text-brand-primary mb-1.5" />
              <span className="text-xs sm:text-sm font-bold text-slate-800 dark:text-slate-100">
                Upload terminal or browser output screenshots
              </span>
              <span className="text-[11px] text-slate-400 mt-1">PNG, JPG, WEBP • Automatically scaled to A4 width</span>
              <input
                type="file"
                accept="image/*"
                multiple
                onChange={(e) => {
                  handleAddScreenshots(e.target.files);
                  e.target.value = '';
                }}
                className="hidden"
              />
            </label>

            {screenshots.length > 0 && (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {screenshots.map((shot) => (
                  <div
                    key={shot.id}
                    className="p-3 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 space-y-2"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-bold truncate">{shot.name}</span>
                      <button
                        type="button"
                        onClick={() => removeScreenshot(shot.id)}
                        className="p-1 rounded-lg text-rose-500 hover:bg-rose-500/10 cursor-pointer"
                        title="Remove screenshot"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                    <img
                      src={shot.previewUrl}
                      alt={shot.name}
                      className="w-full max-h-36 object-contain rounded-lg bg-white border border-slate-200"
                    />
                    <input
                      type="text"
                      value={shot.caption}
                      onChange={(e) => {
                        const val = e.target.value;
                        setScreenshots((prev) =>
                          prev.map((s) => (s.id === shot.id ? { ...s, caption: val } : s))
                        );
                      }}
                      placeholder="Screenshot caption..."
                      className="w-full bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-lg px-2.5 py-1.5 text-xs outline-none focus:border-brand-primary"
                    />
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Conclusion & Options */}
          <div className="space-y-3 text-xs">
            <div>
              <label className="font-bold text-slate-700 dark:text-slate-300 block mb-1">5. Conclusion (Optional)</label>
              <textarea
                rows={2}
                value={conclusion}
                onChange={(e) => setConclusion(e.target.value)}
                placeholder="Summarize what you learned or observed..."
                className="input-field py-2.5 text-xs resize-y"
              />
            </div>

            <label className="inline-flex items-center gap-2 cursor-pointer select-none pt-1">
              <input
                type="checkbox"
                checked={includePageNumbers}
                onChange={(e) => setIncludePageNumbers(e.target.checked)}
                className="w-4 h-4 rounded text-brand-primary cursor-pointer"
              />
              <span className="font-semibold text-slate-700 dark:text-slate-300">
                Include Roll No &amp; Page Numbers in footer
              </span>
            </label>
          </div>

          <button
            type="submit"
            disabled={generating}
            className="w-full btn-primary py-3.5 text-xs sm:text-sm font-bold flex items-center justify-center gap-2 rounded-xl cursor-pointer disabled:opacity-50 shadow-md"
          >
            {generating ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" />
                <span>Generating A4 Practical PDF...</span>
              </>
            ) : (
              <>
                <FileText className="w-4 h-4" />
                <span>Generate Submission-Ready A4 PDF</span>
              </>
            )}
          </button>

          {/* Result Card */}
          {result && (
            <div className="p-5 rounded-2xl bg-emerald-500/10 border border-emerald-500/25 space-y-4 animate-fade-in">
              <div className="flex items-center justify-between flex-wrap gap-3">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-xl bg-emerald-500 text-white flex items-center justify-center shrink-0">
                    <CheckCircle2 className="w-5 h-5" />
                  </div>
                  <div>
                    <div className="font-bold text-sm text-slate-900 dark:text-white">{result.filename}</div>
                    <div className="text-xs text-slate-600 dark:text-slate-300 font-mono">
                      {result.pageCount} A4 page(s) • {formatBytes(result.size)}
                    </div>
                  </div>
                </div>
                <a
                  href={result.url}
                  target="_blank"
                  rel="noreferrer"
                  className="px-3 py-1.5 rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-xs font-bold inline-flex items-center gap-1.5 hover:border-brand-primary"
                >
                  <Eye className="w-3.5 h-3.5" /> Preview PDF
                </a>
              </div>

              <div className="flex flex-col sm:flex-row gap-2.5">
                <button
                  type="button"
                  onClick={handleDownloadResult}
                  className="flex-1 btn-primary py-2.5 px-4 text-xs font-bold flex items-center justify-center gap-2 rounded-xl cursor-pointer"
                >
                  <Download className="w-4 h-4" /> Download Practical PDF
                </button>
                <button
                  type="button"
                  onClick={handleSendToLabPin}
                  className="flex-1 btn-secondary py-2.5 px-4 text-xs font-bold flex items-center justify-center gap-2 rounded-xl cursor-pointer border-brand-primary/30 text-brand-primary"
                >
                  <Send className="w-4 h-4" /> Send to Lab PC (6-Digit PIN)
                </button>
              </div>
            </div>
          )}
        </form>

        {/* Info Section */}
        <section className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div className="p-5 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 space-y-2">
            <ShieldCheck className="w-5 h-5 text-emerald-600" />
            <h3 className="font-bold text-sm text-slate-900 dark:text-white">100% Private Local Builder</h3>
            <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
              Your assignment code and roll numbers never leave your browser when generating the PDF.
            </p>
          </div>
          <div className="p-5 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 space-y-2">
            <Code2 className="w-5 h-5 text-brand-primary" />
            <h3 className="font-bold text-sm text-slate-900 dark:text-white">Clean Code Formatting</h3>
            <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
              Source code renders inside a crisp bordered monospace block with automatic multi-page wrapping.
            </p>
          </div>
          <div className="p-5 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 space-y-2">
            <ArrowRight className="w-5 h-5 text-blue-600" />
            <h3 className="font-bold text-sm text-slate-900 dark:text-white">Works with Online Compiler</h3>
            <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
              Run your code in our <Link to="/compiler" className="text-brand-primary font-semibold hover:underline">Online Compiler</Link>, capture a screenshot, and build your submission PDF here.
            </p>
          </div>
        </section>
      </main>

      <PublicFooter />
    </div>
  );
};

export default LabReportMaker;
