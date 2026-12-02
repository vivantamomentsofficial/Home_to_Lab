import React, { useState, useEffect, useRef } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import JSZip from 'jszip';
import {
  Image as ImageIcon, Minimize2, Maximize2, RefreshCw, Crop,
  UploadCloud, Download, Send, CheckCircle2, Loader2, ShieldCheck, Lock, ArrowRight, Trash2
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

const loadImageElement = (file) =>
  new Promise((resolve, reject) => {
    const url = URL.createObjectURL(file);
    const img = new window.Image();
    img.onload = () => {
      resolve({
        img,
        width: img.naturalWidth || img.width,
        height: img.naturalHeight || img.height,
        cleanup: () => URL.revokeObjectURL(url),
      });
    };
    img.onerror = () => {
      URL.revokeObjectURL(url);
      reject(new Error(`Could not decode image "${file.name}".`));
    };
    img.src = url;
  });

const canvasToBlob = (canvas, mime, quality) =>
  new Promise((resolve, reject) => {
    canvas.toBlob(
      (blob) => {
        if (!blob) reject(new Error('Failed to encode image.'));
        else resolve(blob);
      },
      mime,
      quality
    );
  });

/**
 * Binary-search JPEG/WEBP compression to accurately hit <= targetBytes,
 * scaling dimensions down cleanly only if minimum quality still exceeds targetBytes.
 */
const compressImageToTargetBytes = async (img, origW, origH, targetBytes, mime = 'image/jpeg', maxWidthOverride = null) => {
  let w = maxWidthOverride && maxWidthOverride < origW ? maxWidthOverride : origW;
  let h = Math.max(1, Math.round((origH * w) / origW));

  for (let pass = 0; pass < 7; pass++) {
    const canvas = document.createElement('canvas');
    canvas.width = w;
    canvas.height = h;
    const ctx = canvas.getContext('2d');
    if (mime === 'image/jpeg') {
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(0, 0, w, h);
    }
    ctx.drawImage(img, 0, 0, w, h);

    // Check high quality first — maybe already under target!
    const highBlob = await canvasToBlob(canvas, mime, 0.94);
    if (highBlob.size <= targetBytes) {
      return { blob: highBlob, width: w, height: h, quality: 0.94 };
    }

    // Binary search quality between 0.08 and 0.92
    let lo = 0.08;
    let hi = 0.92;
    let bestBlob = null;
    let bestQuality = 0.08;

    for (let iter = 0; iter < 9; iter++) {
      const mid = (lo + hi) / 2;
      const attempt = await canvasToBlob(canvas, mime, mid);
      if (attempt.size <= targetBytes) {
        bestBlob = attempt;
        bestQuality = mid;
        lo = mid;
      } else {
        hi = mid;
      }
    }

    if (bestBlob) {
      return { blob: bestBlob, width: w, height: h, quality: bestQuality };
    }

    // If even quality=0.08 exceeds targetBytes, scale dimensions down by 0.82x and retry
    const minDimBlob = await canvasToBlob(canvas, mime, 0.06);
    if (minDimBlob.size <= targetBytes || w <= 120 || h <= 120) {
      return { blob: minDimBlob, width: w, height: h, quality: 0.06 };
    }
    w = Math.max(100, Math.round(w * 0.82));
    h = Math.max(100, Math.round(h * 0.82));
  }

  const fallbackCanvas = document.createElement('canvas');
  fallbackCanvas.width = w;
  fallbackCanvas.height = h;
  const ctx = fallbackCanvas.getContext('2d');
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(0, 0, w, h);
  ctx.drawImage(img, 0, 0, w, h);
  return {
    blob: await canvasToBlob(fallbackCanvas, mime, 0.5),
    width: w,
    height: h,
    quality: 0.5,
  };
};

const EXAM_PRESETS = [
  { id: 'passport', label: 'Passport Photo (3.5×4.5 cm • 300 DPI)', w: 413, h: 531, kb: 50 },
  { id: 'signature', label: 'Exam Signature (3.5×1.5 cm • 300 DPI)', w: 413, h: 177, kb: 20 },
  { id: 'pan', label: 'PAN / Portal Square (213×213 px)', w: 213, h: 213, kb: 30 },
  { id: 'fhd', label: 'Full HD (1920×1080 px)', w: 1920, h: 1080, kb: 200 },
  { id: 'custom', label: 'Custom Dimensions', w: null, h: null, kb: null },
];

const TOOL_TABS = [
  { id: 'compress', label: 'Compress to Exact KB', icon: Minimize2, desc: 'Hit <20KB, <50KB, or <100KB for exam portals' },
  { id: 'resize', label: 'Resize & Crop', icon: Crop, desc: 'Passport/Signature presets in px or cm' },
  { id: 'convert', label: 'Convert Format', icon: RefreshCw, desc: 'Batch convert JPG ↔ PNG ↔ WEBP' },
];

const ImageTools = () => {
  const { showToast } = useToast();
  const navigate = useNavigate();

  const [activeTool, setActiveTool] = useState('compress');
  const [processing, setProcessing] = useState(false);
  const [result, setResult] = useState(null); // { blob, url, filename, size, originalSize, width, height, isZip }

  // 1. Compress state
  const [compressItem, setCompressItem] = useState(null); // { file, name, size, width, height, previewUrl }
  const [targetKb, setTargetKb] = useState(50);
  const [compressFormat, setCompressFormat] = useState('image/jpeg');

  // 2. Resize & Crop state
  const [resizeItem, setResizeItem] = useState(null);
  const [selectedPreset, setSelectedPreset] = useState('passport');
  const [unitMode, setUnitMode] = useState('px'); // 'px' | 'cm'
  const [dpi, setDpi] = useState(300);
  const [targetW, setTargetW] = useState(413);
  const [targetH, setTargetH] = useState(531);
  const [lockAspect, setLockAspect] = useState(false);
  const [fitMode, setFitMode] = useState('cover'); // 'cover' | 'contain' | 'stretch'
  const [cropZoom, setCropZoom] = useState(100); // 100% - 200%

  // 3. Batch Convert state
  const [convertItems, setConvertItems] = useState([]); // [{ id, file, name, size, previewUrl }]
  const [targetFormat, setTargetFormat] = useState('image/jpeg');

  const resultUrlRef = useRef(null);
  const previewUrlsRef = useRef(new Set());

  useEffect(() => {
    window.scrollTo(0, 0);
    return () => {
      if (resultUrlRef.current) URL.revokeObjectURL(resultUrlRef.current);
      previewUrlsRef.current.forEach((u) => URL.revokeObjectURL(u));
      previewUrlsRef.current.clear();
    };
  }, []);

  const clearResult = () => {
    if (resultUrlRef.current) {
      URL.revokeObjectURL(resultUrlRef.current);
      resultUrlRef.current = null;
    }
    setResult(null);
  };

  const setNewResult = (blob, filename, originalSize, width = null, height = null, isZip = false) => {
    clearResult();
    const url = URL.createObjectURL(blob);
    resultUrlRef.current = url;
    setResult({ blob, url, filename, size: blob.size, originalSize, width, height, isZip });
  };

  const switchTool = (id) => {
    setActiveTool(id);
    clearResult();
  };

  const registerPreviewUrl = (file) => {
    const url = URL.createObjectURL(file);
    previewUrlsRef.current.add(url);
    return url;
  };

  // ---------------- 1. COMPRESS TO TARGET KB ----------------
  const handleSelectCompressImage = async (file) => {
    if (!file || !file.type.startsWith('image/')) {
      showToast('Please select a valid image file.', 'warning');
      return;
    }
    clearResult();
    try {
      const loaded = await loadImageElement(file);
      const previewUrl = registerPreviewUrl(file);
      setCompressItem({
        file,
        name: file.name,
        size: file.size,
        width: loaded.width,
        height: loaded.height,
        previewUrl,
      });
      loaded.cleanup();
    } catch (err) {
      showToast(err.message || 'Could not load image.', 'danger');
    }
  };

  const handleCompressSubmit = async () => {
    if (!compressItem) {
      showToast('Please select an image first.', 'warning');
      return;
    }
    const kbNum = Math.max(5, parseInt(targetKb, 10) || 50);
    const targetBytes = kbNum * 1024;

    setProcessing(true);
    try {
      const loaded = await loadImageElement(compressItem.file);
      try {
        const out = await compressImageToTargetBytes(
          loaded.img,
          loaded.width,
          loaded.height,
          targetBytes,
          compressFormat
        );
        const ext = compressFormat === 'image/webp' ? 'webp' : 'jpg';
        const baseName = compressItem.name.replace(/\.[^.]+$/, '');
        setNewResult(
          out.blob,
          `${baseName}_${kbNum}kb.${ext}`,
          compressItem.size,
          out.width,
          out.height,
          false
        );
        showToast(`Compressed to ${formatBytes(out.blob.size)}!`, 'success');
      } finally {
        loaded.cleanup();
      }
    } catch (err) {
      console.error('Compress image error:', err);
      showToast(err.message || 'Compression failed.', 'danger');
    } finally {
      setProcessing(false);
    }
  };

  // ---------------- 2. RESIZE & CROP ----------------
  const handleSelectResizeImage = async (file) => {
    if (!file || !file.type.startsWith('image/')) {
      showToast('Please select a valid image file.', 'warning');
      return;
    }
    clearResult();
    try {
      const loaded = await loadImageElement(file);
      const previewUrl = registerPreviewUrl(file);
      setResizeItem({
        file,
        name: file.name,
        size: file.size,
        width: loaded.width,
        height: loaded.height,
        previewUrl,
      });
      if (selectedPreset === 'custom') {
        setTargetW(loaded.width);
        setTargetH(loaded.height);
      }
      loaded.cleanup();
    } catch (err) {
      showToast(err.message || 'Could not load image.', 'danger');
    }
  };

  const applyPreset = (presetId) => {
    setSelectedPreset(presetId);
    setUnitMode('px');
    clearResult();
    const found = EXAM_PRESETS.find((p) => p.id === presetId);
    if (found && found.w && found.h) {
      setTargetW(found.w);
      setTargetH(found.h);
      setLockAspect(false);
    } else if (resizeItem) {
      setTargetW(resizeItem.width);
      setTargetH(resizeItem.height);
    }
  };

  const handleWidthInput = (val) => {
    const num = Math.max(1, parseFloat(val) || 1);
    setTargetW(num);
    if (lockAspect && resizeItem) {
      const ratio = resizeItem.height / resizeItem.width;
      setTargetH(unitMode === 'cm' ? Number((num * ratio).toFixed(2)) : Math.max(1, Math.round(num * ratio)));
    }
  };

  const handleHeightInput = (val) => {
    const num = Math.max(1, parseFloat(val) || 1);
    setTargetH(num);
    if (lockAspect && resizeItem) {
      const ratio = resizeItem.width / resizeItem.height;
      setTargetW(unitMode === 'cm' ? Number((num * ratio).toFixed(2)) : Math.max(1, Math.round(num * ratio)));
    }
  };

  const handleResizeSubmit = async () => {
    if (!resizeItem) {
      showToast('Please select an image first.', 'warning');
      return;
    }

    const outW =
      unitMode === 'cm'
        ? Math.max(10, Math.round((parseFloat(targetW) / 2.54) * dpi))
        : Math.max(10, Math.round(parseFloat(targetW) || resizeItem.width));
    const outH =
      unitMode === 'cm'
        ? Math.max(10, Math.round((parseFloat(targetH) / 2.54) * dpi))
        : Math.max(10, Math.round(parseFloat(targetH) || resizeItem.height));

    setProcessing(true);
    try {
      const loaded = await loadImageElement(resizeItem.file);
      try {
        const canvas = document.createElement('canvas');
        canvas.width = outW;
        canvas.height = outH;
        const ctx = canvas.getContext('2d');
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(0, 0, outW, outH);

        const zoomScale = Math.max(1, cropZoom / 100);
        const srcW = loaded.width / zoomScale;
        const srcH = loaded.height / zoomScale;
        const srcX = (loaded.width - srcW) / 2;
        const srcY = (loaded.height - srcH) / 2;

        if (fitMode === 'stretch') {
          ctx.drawImage(loaded.img, srcX, srcY, srcW, srcH, 0, 0, outW, outH);
        } else if (fitMode === 'contain') {
          const scale = Math.min(outW / srcW, outH / srcH);
          const dw = srcW * scale;
          const dh = srcH * scale;
          ctx.drawImage(loaded.img, srcX, srcY, srcW, srcH, (outW - dw) / 2, (outH - dh) / 2, dw, dh);
        } else {
          // Cover crop centered
          const scale = Math.max(outW / srcW, outH / srcH);
          const cropW = outW / scale;
          const cropH = outH / scale;
          const cx = srcX + (srcW - cropW) / 2;
          const cy = srcY + (srcH - cropH) / 2;
          ctx.drawImage(loaded.img, cx, cy, cropW, cropH, 0, 0, outW, outH);
        }

        const blob = await canvasToBlob(canvas, 'image/jpeg', 0.92);
        const baseName = resizeItem.name.replace(/\.[^.]+$/, '');
        setNewResult(blob, `${baseName}_${outW}x${outH}.jpg`, resizeItem.size, outW, outH, false);
        showToast(`Resized cleanly to ${outW} × ${outH} px!`, 'success');
      } finally {
        loaded.cleanup();
      }
    } catch (err) {
      console.error('Resize error:', err);
      showToast(err.message || 'Failed to resize image.', 'danger');
    } finally {
      setProcessing(false);
    }
  };

  // ---------------- 3. CONVERT FORMAT ----------------
  const handleAddConvertImages = (fileList) => {
    const incoming = Array.from(fileList || []).filter((f) => f.type.startsWith('image/'));
    if (incoming.length === 0) {
      showToast('Please select valid image files.', 'warning');
      return;
    }
    clearResult();
    const mapped = incoming.map((file) => ({
      id: `${Date.now()}_${Math.random().toString(36).slice(2, 8)}`,
      file,
      name: file.name,
      size: file.size,
      previewUrl: registerPreviewUrl(file),
    }));
    setConvertItems((prev) => [...prev, ...mapped]);
  };

  const handleConvertSubmit = async () => {
    if (convertItems.length === 0) {
      showToast('Please add at least 1 image.', 'warning');
      return;
    }

    setProcessing(true);
    try {
      const ext = targetFormat === 'image/png' ? 'png' : targetFormat === 'image/webp' ? 'webp' : 'jpg';
      const totalInput = convertItems.reduce((acc, i) => acc + i.size, 0);

      if (convertItems.length === 1) {
        const item = convertItems[0];
        const loaded = await loadImageElement(item.file);
        try {
          const canvas = document.createElement('canvas');
          canvas.width = loaded.width;
          canvas.height = loaded.height;
          const ctx = canvas.getContext('2d');
          if (targetFormat === 'image/jpeg') {
            ctx.fillStyle = '#ffffff';
            ctx.fillRect(0, 0, loaded.width, loaded.height);
          }
          ctx.drawImage(loaded.img, 0, 0);
          const blob = await canvasToBlob(canvas, targetFormat, 0.92);
          const baseName = item.name.replace(/\.[^.]+$/, '');
          setNewResult(blob, `${baseName}.${ext}`, item.size, loaded.width, loaded.height, false);
          showToast(`Converted to ${ext.toUpperCase()}!`, 'success');
        } finally {
          loaded.cleanup();
        }
      } else {
        const zip = new JSZip();
        for (const item of convertItems) {
          const loaded = await loadImageElement(item.file);
          try {
            const canvas = document.createElement('canvas');
            canvas.width = loaded.width;
            canvas.height = loaded.height;
            const ctx = canvas.getContext('2d');
            if (targetFormat === 'image/jpeg') {
              ctx.fillStyle = '#ffffff';
              ctx.fillRect(0, 0, loaded.width, loaded.height);
            }
            ctx.drawImage(loaded.img, 0, 0);
            const blob = await canvasToBlob(canvas, targetFormat, 0.92);
            const baseName = item.name.replace(/\.[^.]+$/, '');
            zip.file(`${baseName}.${ext}`, await blob.arrayBuffer());
          } finally {
            loaded.cleanup();
          }
        }
        const zipBlob = await zip.generateAsync({ type: 'blob' });
        setNewResult(zipBlob, `CloudVault_Converted_${ext.toUpperCase()}.zip`, totalInput, null, null, true);
        showToast(`Converted ${convertItems.length} images into ZIP!`, 'success');
      }
    } catch (err) {
      console.error('Convert error:', err);
      showToast(err.message || 'Image conversion failed.', 'danger');
    } finally {
      setProcessing(false);
    }
  };

  // ---------------- RESULT ACTIONS ----------------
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
    if (result.size > 25 * 1024 * 1024) {
      showToast('File exceeds 25 MB Quick Send limit.', 'warning');
      return;
    }
    const fileObj = new File([result.blob], result.filename, {
      type: result.blob.type || 'application/octet-stream',
    });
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
    '@id': 'https://www.hometolab.in/image-tools#app',
    name: 'CloudVault Image Compressor & Exam-Form Photo Resizer',
    url: 'https://www.hometolab.in/image-tools',
    applicationCategory: 'MultimediaApplication',
    operatingSystem: 'All',
    description:
      'Compress images to exact target KB (<20KB, <50KB, <100KB), resize passport photos and signatures in px or cm, and convert JPG, PNG, and WEBP locally in the browser.',
    offers: { '@type': 'Offer', price: '0', priceCurrency: 'USD' },
  };

  return (
    <div className="min-h-screen flex flex-col bg-slate-50 dark:bg-slate-950 text-slate-800 dark:text-slate-200 font-sans relative overflow-x-hidden">
      <SEO
        title="Image Compressor to Exact KB & Exam Photo Resizer | CloudVault"
        description="Free browser-based image compressor and exam-form photo/signature resizer. Compress photos under 20KB, 50KB, or 100KB, resize in px or cm, and convert JPG/PNG/WEBP privately."
        keywords="compress image to 50kb, resize passport photo 3.5x4.5 cm, signature size 20kb, jpg to png converter, exam form photo resizer, hometolab image tools"
        canonical="https://www.hometolab.in/image-tools"
        jsonLd={structuredData}
      />

      <PublicNavbar />

      <main className="max-w-5xl mx-auto px-4 sm:px-6 py-12 pt-28 sm:pt-36 flex-1 w-full space-y-10">
        {/* Header */}
        <section className="text-center space-y-3">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-emerald-500/10 border border-emerald-500/20 text-emerald-700 text-xs font-bold">
            <ShieldCheck className="w-3.5 h-3.5" />
            <span>100% Browser-Side • Built for Exam Portals &amp; College Forms</span>
          </div>
          <h1 className="text-3xl sm:text-4xl font-black font-display text-slate-900 dark:text-white tracking-tight">
            Image Compressor &amp; <span className="text-brand-primary">Exam Resizer</span>
          </h1>
          <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-400 max-w-2xl mx-auto leading-relaxed">
            Compress photos under 20 KB or 50 KB accurately, resize passport photos &amp; signatures in pixels or cm, and convert JPG, PNG, or WEBP locally.
          </p>
        </section>

        {/* Tabs */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          {TOOL_TABS.map((tool) => {
            const Icon = tool.icon;
            const active = activeTool === tool.id;
            return (
              <button
                key={tool.id}
                type="button"
                onClick={() => switchTool(tool.id)}
                className={`p-4 rounded-2xl border text-left transition-all cursor-pointer ${
                  active
                    ? 'bg-white dark:bg-slate-900 border-brand-primary shadow-sm ring-2 ring-brand-primary/15'
                    : 'bg-white/75 dark:bg-slate-900/60 border-slate-200 dark:border-slate-800 hover:border-slate-300'
                }`}
              >
                <div className={`w-9 h-9 rounded-xl flex items-center justify-center mb-2 ${
                  active ? 'bg-brand-primary text-white' : 'bg-slate-100 dark:bg-slate-800 text-slate-600'
                }`}>
                  <Icon className="w-4.5 h-4.5" />
                </div>
                <div className="font-bold text-sm text-slate-900 dark:text-white">{tool.label}</div>
                <div className="text-[11px] text-slate-500 mt-0.5">{tool.desc}</div>
              </button>
            );
          })}
        </div>

        {/* Workspace Card */}
        <section className="p-5 sm:p-8 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-sm space-y-6">
          {/* 1. COMPRESS TO TARGET KB */}
          {activeTool === 'compress' && (
            <div className="space-y-5">
              <div>
                <h2 className="text-lg font-bold font-display text-slate-900 dark:text-white">Compress Photo to Exact KB</h2>
                <p className="text-xs text-slate-500">Binary-search compression hits your target KB limit accurately without guessing quality sliders.</p>
              </div>

              <label
                onDragOver={(e) => e.preventDefault()}
                onDrop={(e) => {
                  e.preventDefault();
                  if (e.dataTransfer.files?.[0]) handleSelectCompressImage(e.dataTransfer.files[0]);
                }}
                className="border-2 border-dashed border-slate-300 dark:border-slate-700 hover:border-brand-primary rounded-2xl p-6 flex flex-col items-center justify-center text-center cursor-pointer bg-slate-50/70 dark:bg-slate-950/50 transition-colors"
              >
                {compressItem ? (
                  <img src={compressItem.previewUrl} alt={compressItem.name} className="max-h-36 rounded-xl border border-slate-200 mb-2 object-contain" />
                ) : (
                  <UploadCloud className="w-8 h-8 text-brand-primary mb-2" />
                )}
                <span className="text-sm font-bold text-slate-800 dark:text-slate-100">
                  {compressItem
                    ? `${compressItem.name} (${compressItem.width}×${compressItem.height} • ${formatBytes(compressItem.size)})`
                    : 'Select an image or drag & drop here'}
                </span>
                <span className="text-xs text-slate-400 mt-1">JPG, PNG, WEBP supported</span>
                <input
                  type="file"
                  accept="image/*"
                  onChange={(e) => {
                    if (e.target.files?.[0]) handleSelectCompressImage(e.target.files[0]);
                    e.target.value = '';
                  }}
                  className="hidden"
                />
              </label>

              {/* Quick KB Presets */}
              <div className="space-y-2 text-xs">
                <label className="font-bold text-slate-700 dark:text-slate-300 block">Quick Exam Portal Targets</label>
                <div className="flex flex-wrap gap-2">
                  {[
                    { label: 'Signature (<20 KB)', kb: 20 },
                    { label: 'Passport Photo (<50 KB)', kb: 50 },
                    { label: 'Document Scan (<100 KB)', kb: 100 },
                    { label: 'Portal Max (<200 KB)', kb: 200 },
                  ].map((p) => (
                    <button
                      key={p.kb}
                      type="button"
                      onClick={() => setTargetKb(p.kb)}
                      className={`px-3 py-1.5 rounded-xl font-bold border cursor-pointer transition-colors ${
                        Number(targetKb) === p.kb
                          ? 'bg-brand-primary text-white border-brand-primary'
                          : 'bg-slate-50 dark:bg-slate-950 border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-300 hover:border-brand-primary'
                      }`}
                    >
                      {p.label}
                    </button>
                  ))}
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                <div>
                  <label className="font-bold text-slate-700 dark:text-slate-300 block mb-1">Custom Target Size (KB)</label>
                  <input
                    type="number"
                    min={5}
                    max={5000}
                    value={targetKb}
                    onChange={(e) => setTargetKb(e.target.value)}
                    className="input-field py-2.5 text-xs font-mono"
                  />
                </div>
                <div>
                  <label className="font-bold text-slate-700 dark:text-slate-300 block mb-1">Output Format</label>
                  <select
                    value={compressFormat}
                    onChange={(e) => setCompressFormat(e.target.value)}
                    className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl px-3 py-2.5 outline-none focus:border-brand-primary"
                  >
                    <option value="image/jpeg">JPG (Accepted on all exam portals)</option>
                    <option value="image/webp">WEBP (Smaller modern format)</option>
                  </select>
                </div>
              </div>

              <button
                type="button"
                onClick={handleCompressSubmit}
                disabled={processing || !compressItem}
                className="w-full btn-primary py-3 text-xs sm:text-sm font-bold flex items-center justify-center gap-2 rounded-xl cursor-pointer disabled:opacity-50"
              >
                {processing ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" />
                    <span>Compressing to ≤ {targetKb} KB...</span>
                  </>
                ) : (
                  <>
                    <Minimize2 className="w-4 h-4" />
                    <span>Compress Under {targetKb} KB</span>
                  </>
                )}
              </button>
            </div>
          )}

          {/* 2. RESIZE & CROP */}
          {activeTool === 'resize' && (
            <div className="space-y-5">
              <div>
                <h2 className="text-lg font-bold font-display text-slate-900 dark:text-white">Resize &amp; Crop for Exam Forms</h2>
                <p className="text-xs text-slate-500">Pick Passport Photo (3.5×4.5 cm), Signature (3.5×1.5 cm), or custom dimensions in px or cm.</p>
              </div>

              <label
                onDragOver={(e) => e.preventDefault()}
                onDrop={(e) => {
                  e.preventDefault();
                  if (e.dataTransfer.files?.[0]) handleSelectResizeImage(e.dataTransfer.files[0]);
                }}
                className="border-2 border-dashed border-slate-300 dark:border-slate-700 hover:border-brand-primary rounded-2xl p-6 flex flex-col items-center justify-center text-center cursor-pointer bg-slate-50/70 dark:bg-slate-950/50 transition-colors"
              >
                {resizeItem ? (
                  <img src={resizeItem.previewUrl} alt={resizeItem.name} className="max-h-36 rounded-xl border border-slate-200 mb-2 object-contain" />
                ) : (
                  <Maximize2 className="w-8 h-8 text-brand-primary mb-2" />
                )}
                <span className="text-sm font-bold text-slate-800 dark:text-slate-100">
                  {resizeItem
                    ? `${resizeItem.name} (${resizeItem.width}×${resizeItem.height} px • ${formatBytes(resizeItem.size)})`
                    : 'Select photo or signature image'}
                </span>
                <input
                  type="file"
                  accept="image/*"
                  onChange={(e) => {
                    if (e.target.files?.[0]) handleSelectResizeImage(e.target.files[0]);
                    e.target.value = '';
                  }}
                  className="hidden"
                />
              </label>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2 text-xs">
                {EXAM_PRESETS.map((preset) => (
                  <button
                    key={preset.id}
                    type="button"
                    onClick={() => applyPreset(preset.id)}
                    className={`p-2.5 rounded-xl border text-left font-semibold cursor-pointer transition-colors ${
                      selectedPreset === preset.id
                        ? 'bg-brand-primary/10 border-brand-primary text-brand-primary'
                        : 'bg-slate-50 dark:bg-slate-950 border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-300'
                    }`}
                  >
                    {preset.label}
                  </button>
                ))}
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
                <div>
                  <label className="font-bold text-slate-700 dark:text-slate-300 block mb-1">Unit</label>
                  <select
                    value={unitMode}
                    onChange={(e) => {
                      const nextUnit = e.target.value;
                      if (nextUnit === 'cm' && unitMode === 'px') {
                        setTargetW(Number(((targetW / dpi) * 2.54).toFixed(2)));
                        setTargetH(Number(((targetH / dpi) * 2.54).toFixed(2)));
                      } else if (nextUnit === 'px' && unitMode === 'cm') {
                        setTargetW(Math.round((targetW / 2.54) * dpi));
                        setTargetH(Math.round((targetH / 2.54) * dpi));
                      }
                      setUnitMode(nextUnit);
                    }}
                    className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl px-3 py-2.5 outline-none"
                  >
                    <option value="px">Pixels (px)</option>
                    <option value="cm">Centimeters (cm)</option>
                  </select>
                </div>
                <div>
                  <label className="font-bold text-slate-700 dark:text-slate-300 block mb-1">Width ({unitMode})</label>
                  <input
                    type="number"
                    step={unitMode === 'cm' ? '0.1' : '1'}
                    value={targetW}
                    onChange={(e) => handleWidthInput(e.target.value)}
                    className="input-field py-2.5 text-xs font-mono"
                  />
                </div>
                <div>
                  <label className="font-bold text-slate-700 dark:text-slate-300 block mb-1">Height ({unitMode})</label>
                  <input
                    type="number"
                    step={unitMode === 'cm' ? '0.1' : '1'}
                    value={targetH}
                    onChange={(e) => handleHeightInput(e.target.value)}
                    className="input-field py-2.5 text-xs font-mono"
                  />
                </div>
                <div>
                  <label className="font-bold text-slate-700 dark:text-slate-300 block mb-1">Fit Mode</label>
                  <select
                    value={fitMode}
                    onChange={(e) => setFitMode(e.target.value)}
                    className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl px-3 py-2.5 outline-none"
                  >
                    <option value="cover">Center Crop (Cover)</option>
                    <option value="contain">Fit Inside (White Pad)</option>
                    <option value="stretch">Exact Stretch</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs items-center">
                <label className="flex items-center gap-2 cursor-pointer select-none">
                  <input
                    type="checkbox"
                    checked={lockAspect}
                    onChange={(e) => setLockAspect(e.target.checked)}
                    className="w-4 h-4 rounded text-brand-primary cursor-pointer"
                  />
                  <span className="font-semibold text-slate-700 dark:text-slate-300">Lock Original Aspect Ratio</span>
                </label>

                <div className="flex items-center gap-3">
                  <span className="font-bold text-slate-700 dark:text-slate-300 whitespace-nowrap">
                    Center Zoom: {cropZoom}%
                  </span>
                  <input
                    type="range"
                    min={100}
                    max={200}
                    step={5}
                    value={cropZoom}
                    onChange={(e) => setCropZoom(parseInt(e.target.value, 10))}
                    className="w-full accent-brand-primary cursor-pointer"
                  />
                </div>
              </div>

              {unitMode === 'cm' && (
                <div className="text-xs flex items-center gap-2">
                  <span className="font-bold text-slate-600">DPI:</span>
                  {[150, 200, 300].map((d) => (
                    <button
                      key={d}
                      type="button"
                      onClick={() => setDpi(d)}
                      className={`px-2.5 py-1 rounded-lg border font-mono cursor-pointer ${
                        dpi === d ? 'bg-brand-primary text-white border-brand-primary' : 'bg-slate-50 border-slate-200'
                      }`}
                    >
                      {d} DPI
                    </button>
                  ))}
                </div>
              )}

              <button
                type="button"
                onClick={handleResizeSubmit}
                disabled={processing || !resizeItem}
                className="w-full btn-primary py-3 text-xs sm:text-sm font-bold flex items-center justify-center gap-2 rounded-xl cursor-pointer disabled:opacity-50"
              >
                {processing ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" />
                    <span>Resizing...</span>
                  </>
                ) : (
                  <>
                    <Crop className="w-4 h-4" />
                    <span>Resize &amp; Crop Image</span>
                  </>
                )}
              </button>
            </div>
          )}

          {/* 3. CONVERT FORMAT */}
          {activeTool === 'convert' && (
            <div className="space-y-5">
              <div className="flex items-center justify-between flex-wrap gap-2">
                <div>
                  <h2 className="text-lg font-bold font-display text-slate-900 dark:text-white">Convert JPG ↔ PNG ↔ WEBP</h2>
                  <p className="text-xs text-slate-500">Select 1 or multiple images to convert formats cleanly (multi-file exports as ZIP).</p>
                </div>
                {convertItems.length > 0 && (
                  <button
                    type="button"
                    onClick={() => { setConvertItems([]); clearResult(); }}
                    className="text-xs font-semibold text-rose-600 hover:underline cursor-pointer"
                  >
                    Clear All
                  </button>
                )}
              </div>

              <label
                onDragOver={(e) => e.preventDefault()}
                onDrop={(e) => {
                  e.preventDefault();
                  handleAddConvertImages(e.dataTransfer.files);
                }}
                className="border-2 border-dashed border-slate-300 dark:border-slate-700 hover:border-brand-primary rounded-2xl p-6 flex flex-col items-center justify-center text-center cursor-pointer bg-slate-50/70 dark:bg-slate-950/50 transition-colors"
              >
                <ImageIcon className="w-8 h-8 text-brand-primary mb-2" />
                <span className="text-sm font-bold text-slate-800 dark:text-slate-100">
                  Select image(s) or drag &amp; drop here
                </span>
                <span className="text-xs text-slate-400 mt-1">Batch conversion supported</span>
                <input
                  type="file"
                  accept="image/*"
                  multiple
                  onChange={(e) => {
                    handleAddConvertImages(e.target.files);
                    e.target.value = '';
                  }}
                  className="hidden"
                />
              </label>

              {convertItems.length > 0 && (
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                  {convertItems.map((item) => (
                    <div
                      key={item.id}
                      className="p-2.5 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 flex items-center justify-between gap-2"
                    >
                      <div className="flex items-center gap-2.5 min-w-0">
                        <img src={item.previewUrl} alt={item.name} className="w-10 h-10 rounded-lg object-cover border border-slate-200 shrink-0" />
                        <div className="min-w-0">
                          <div className="text-xs font-bold truncate">{item.name}</div>
                          <div className="text-[11px] text-slate-500 font-mono">{formatBytes(item.size)}</div>
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() => {
                          setConvertItems((prev) => prev.filter((i) => i.id !== item.id));
                          clearResult();
                        }}
                        className="p-1.5 rounded-lg text-rose-500 hover:bg-rose-500/10 cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  ))}
                </div>
              )}

              <div className="text-xs">
                <label className="font-bold text-slate-700 dark:text-slate-300 block mb-1">Convert To Format</label>
                <select
                  value={targetFormat}
                  onChange={(e) => setTargetFormat(e.target.value)}
                  className="w-full sm:w-64 bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl px-3 py-2.5 outline-none"
                >
                  <option value="image/jpeg">JPG / JPEG</option>
                  <option value="image/png">PNG (Lossless Transparency)</option>
                  <option value="image/webp">WEBP (Lightweight)</option>
                </select>
              </div>

              <button
                type="button"
                onClick={handleConvertSubmit}
                disabled={processing || convertItems.length === 0}
                className="w-full btn-primary py-3 text-xs sm:text-sm font-bold flex items-center justify-center gap-2 rounded-xl cursor-pointer disabled:opacity-50"
              >
                {processing ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" />
                    <span>Converting...</span>
                  </>
                ) : (
                  <>
                    <RefreshCw className="w-4 h-4" />
                    <span>Convert {convertItems.length} Image{convertItems.length === 1 ? '' : 's'}</span>
                  </>
                )}
              </button>
            </div>
          )}

          {/* Output Result Card */}
          {result && (
            <div className="p-5 rounded-2xl bg-emerald-500/10 border border-emerald-500/25 space-y-4 animate-fade-in">
              <div className="flex items-center justify-between flex-wrap gap-3">
                <div className="flex items-center gap-3">
                  {!result.isZip ? (
                    <img src={result.url} alt={result.filename} className="w-14 h-14 rounded-xl object-contain bg-white border border-slate-200 shrink-0" />
                  ) : (
                    <div className="w-10 h-10 rounded-xl bg-emerald-500 text-white flex items-center justify-center shrink-0">
                      <CheckCircle2 className="w-5 h-5" />
                    </div>
                  )}
                  <div>
                    <div className="font-bold text-sm text-slate-900 dark:text-white">{result.filename}</div>
                    <div className="text-xs text-slate-600 dark:text-slate-300 font-mono">
                      Final Size: <strong>{formatBytes(result.size)}</strong>
                      {result.width && result.height ? ` • ${result.width}×${result.height} px` : ''}
                      {result.originalSize ? ` (Original: ${formatBytes(result.originalSize)})` : ''}
                    </div>
                  </div>
                </div>
              </div>

              <div className="flex flex-col sm:flex-row gap-2.5">
                <button
                  type="button"
                  onClick={handleDownloadResult}
                  className="flex-1 btn-primary py-2.5 px-4 text-xs font-bold flex items-center justify-center gap-2 rounded-xl cursor-pointer"
                >
                  <Download className="w-4 h-4" /> Download {result.isZip ? 'ZIP' : 'Image'}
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
        </section>

        {/* Privacy & Cross-links */}
        <section className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div className="p-5 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 space-y-2">
            <Lock className="w-5 h-5 text-emerald-600" />
            <h3 className="font-bold text-sm text-slate-900 dark:text-white">Private Exam Documents</h3>
            <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
              Your ID photos, signatures, and certificates stay 100% inside your browser Canvas memory — zero server uploads.
            </p>
          </div>
          <div className="p-5 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 space-y-2">
            <Minimize2 className="w-5 h-5 text-brand-primary" />
            <h3 className="font-bold text-sm text-slate-900 dark:text-white">Exact KB Guarantee</h3>
            <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
              Binary-search quality tuning hits strict 20 KB or 50 KB portal limits reliably without blurry guesswork.
            </p>
          </div>
          <div className="p-5 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 space-y-2">
            <ArrowRight className="w-5 h-5 text-rose-600" />
            <h3 className="font-bold text-sm text-slate-900 dark:text-white">Convert Images to PDF?</h3>
            <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
              Need to combine multiple photos into a PDF? Use our <Link to="/pdf-tools" className="text-brand-primary font-semibold hover:underline">CloudVault PDF Studio</Link>.
            </p>
          </div>
        </section>
      </main>

      <PublicFooter />
    </div>
  );
};

export default ImageTools;
