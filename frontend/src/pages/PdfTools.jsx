import React, { useState, useEffect, useRef } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { PDFDocument, degrees } from 'pdf-lib';
import JSZip from 'jszip';
import {
  FileText, Merge, Scissors, Image as ImageIcon, Minimize2, RotateCw, RotateCcw,
  UploadCloud, Trash2, ArrowUp, ArrowDown, Download, Send, CheckSquare, Square,
  ShieldCheck, Lock, Zap, CheckCircle2, AlertTriangle, Loader2, ArrowRight, Eye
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

let cachedPdfJs = null;
const loadPdfJs = async () => {
  if (cachedPdfJs) return cachedPdfJs;
  const pdfjsLib = await import('pdfjs-dist');
  pdfjsLib.GlobalWorkerOptions.workerSrc = '/pdf.worker.min.mjs';
  cachedPdfJs = pdfjsLib;
  return pdfjsLib;
};

/**
 * Render a PDF page from an ArrayBuffer into a crisp JPEG data URL thumbnail.
 */
const renderPdfThumbnail = async (pdfJsDoc, pageNum, maxWidth = 220) => {
  const page = await pdfJsDoc.getPage(pageNum);
  const baseVp = page.getViewport({ scale: 1.0 });
  const scale = Math.min(1.2, maxWidth / Math.max(1, baseVp.width));
  const viewport = page.getViewport({ scale });

  const canvas = document.createElement('canvas');
  canvas.width = Math.max(1, Math.floor(viewport.width));
  canvas.height = Math.max(1, Math.floor(viewport.height));
  const ctx = canvas.getContext('2d');
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  await page.render({ canvasContext: ctx, viewport }).promise;
  return canvas.toDataURL('image/jpeg', 0.8);
};

/**
 * Parse page range strings like "1-3, 5, 7-9" into 0-based unique sorted indices.
 */
const parsePageRange = (rangeStr, maxPages) => {
  if (!rangeStr || !rangeStr.trim()) {
    throw new Error('Please enter page numbers (e.g., 1-3, 5).');
  }
  const indices = new Set();
  const tokens = rangeStr.split(',').map((t) => t.trim()).filter(Boolean);

  for (const token of tokens) {
    if (token.includes('-')) {
      const parts = token.split('-').map((p) => p.trim());
      if (parts.length !== 2) throw new Error(`Invalid range "${token}".`);
      const start = parseInt(parts[0], 10);
      const end = parseInt(parts[1], 10);
      if (Number.isNaN(start) || Number.isNaN(end) || start < 1 || end > maxPages || start > end) {
        throw new Error(`Range "${token}" must be between 1 and ${maxPages}.`);
      }
      for (let p = start; p <= end; p++) indices.add(p - 1);
    } else {
      const num = parseInt(token, 10);
      if (Number.isNaN(num) || num < 1 || num > maxPages) {
        throw new Error(`Page "${token}" must be between 1 and ${maxPages}.`);
      }
      indices.add(num - 1);
    }
  }

  if (indices.size === 0) throw new Error('No valid pages selected.');
  return Array.from(indices).sort((a, b) => a - b);
};

/**
 * Format 0-based page indices into compact range notation like "1-3, 5".
 */
const formatSelectedRanges = (zeroBasedSet, total) => {
  const nums = [];
  for (let i = 0; i < total; i++) {
    if (zeroBasedSet.has(i)) nums.push(i + 1);
  }
  if (nums.length === 0) return '';
  const ranges = [];
  let start = nums[0];
  let prev = nums[0];
  for (let i = 1; i < nums.length; i++) {
    if (nums[i] === prev + 1) {
      prev = nums[i];
    } else {
      ranges.push(start === prev ? `${start}` : `${start}-${prev}`);
      start = nums[i];
      prev = nums[i];
    }
  }
  ranges.push(start === prev ? `${start}` : `${start}-${prev}`);
  return ranges.join(', ');
};

/**
 * Normalize any browser image (including EXIF-rotated phone JPEGs & WEBP/PNG)
 * through canvas so orientation in the final PDF always matches what the user sees.
 */
const normalizeImageForPdf = (file) =>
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

        const isPngLike =
          file.type === 'image/png' ||
          file.name.toLowerCase().endsWith('.png');

        if (!isPngLike) {
          ctx.fillStyle = '#ffffff';
          ctx.fillRect(0, 0, w, h);
        }
        ctx.drawImage(img, 0, 0, w, h);

        const targetMime = isPngLike ? 'image/png' : 'image/jpeg';
        const quality = isPngLike ? undefined : 0.92;

        canvas.toBlob(
          async (blob) => {
            URL.revokeObjectURL(url);
            if (!blob) {
              reject(new Error(`Failed to process image "${file.name}".`));
              return;
            }
            resolve({
              bytes: new Uint8Array(await blob.arrayBuffer()),
              format: isPngLike ? 'png' : 'jpg',
            });
          },
          targetMime,
          quality
        );
      } catch (err) {
        URL.revokeObjectURL(url);
        reject(err);
      }
    };
    img.onerror = () => {
      URL.revokeObjectURL(url);
      reject(new Error(`Could not decode image "${file.name}".`));
    };
    img.src = url;
  });

const TOOL_TABS = [
  { id: 'merge', label: 'Merge PDF', icon: Merge, desc: 'Combine & reorder PDFs with page previews' },
  { id: 'split', label: 'Split & Organize', icon: Scissors, desc: 'Pick pages visually, split by range, or ZIP' },
  { id: 'img2pdf', label: 'JPG / PNG to PDF', icon: ImageIcon, desc: 'EXIF-accurate phone photos to PDF' },
  { id: 'compress', label: 'Compress PDF', icon: Minimize2, desc: 'Smart shrink for 2MB–5MB portal limits' },
  { id: 'rotate', label: 'Rotate PDF', icon: RotateCw, desc: 'Lossless 90°/180° page rotation preview' },
];

const PdfTools = () => {
  const { showToast } = useToast();
  const navigate = useNavigate();

  const [activeTool, setActiveTool] = useState('merge');
  const [processing, setProcessing] = useState(false);
  const [progressText, setProgressText] = useState('');
  const [result, setResult] = useState(null);

  // 1. Merge PDF state
  const [mergeFiles, setMergeFiles] = useState([]); // [{ id, file, name, size, pageCount, thumbUrl }]

  // 2. Split & Organize state
  const [splitFile, setSplitFile] = useState(null); // { file, name, size, pageCount }
  const [splitPages, setSplitPages] = useState([]); // [{ origIndex, pageNum, thumbUrl, rotation }]
  const [splitMode, setSplitMode] = useState('visual'); // 'visual' | 'fixed' | 'all-zip'
  const [selectedPageSet, setSelectedPageSet] = useState(new Set());
  const [pageRangeInput, setPageRangeInput] = useState('');
  const [fixedChunkSize, setFixedChunkSize] = useState(2);
  const [mergeExtracted, setMergeExtracted] = useState(true);

  // 3. Images to PDF state
  const [imageItems, setImageItems] = useState([]); // [{ id, file, name, size, previewUrl }]
  const [pageSizePreset, setPageSizePreset] = useState('a4'); // 'a4' | 'letter' | 'fit'
  const [orientationPreset, setOrientationPreset] = useState('auto'); // 'auto' | 'portrait' | 'landscape'
  const [marginSize, setMarginSize] = useState('small'); // 'none' | 'small' | 'normal'

  // 4. Compress PDF state
  const [compressFile, setCompressFile] = useState(null); // { file, name, size, pageCount, thumbUrl }
  const [compressQuality, setCompressQuality] = useState('balanced'); // 'extreme' | 'balanced' | 'high'

  // 5. Rotate PDF state
  const [rotateFile, setRotateFile] = useState(null); // { file, name, size, pageCount }
  const [rotatePages, setRotatePages] = useState([]); // [{ pageNum, thumbUrl, deltaDeg }]

  const resultUrlRef = useRef(null);
  const imageUrlsRef = useRef(new Set());

  useEffect(() => {
    window.scrollTo(0, 0);
    return () => {
      if (resultUrlRef.current) URL.revokeObjectURL(resultUrlRef.current);
      imageUrlsRef.current.forEach((u) => URL.revokeObjectURL(u));
      imageUrlsRef.current.clear();
    };
  }, []);

  const clearResult = () => {
    if (resultUrlRef.current) {
      URL.revokeObjectURL(resultUrlRef.current);
      resultUrlRef.current = null;
    }
    setResult(null);
  };

  const switchTool = (toolId) => {
    setActiveTool(toolId);
    clearResult();
    setProgressText('');
  };

  const setNewResult = (blob, filename, originalSize = null, type = 'pdf', note = '') => {
    if (resultUrlRef.current) {
      URL.revokeObjectURL(resultUrlRef.current);
    }
    const url = URL.createObjectURL(blob);
    resultUrlRef.current = url;
    setResult({
      blob,
      url,
      filename,
      size: blob.size,
      originalSize,
      type,
      note,
    });
  };

  const loadPdfDocumentWithThumbnails = async (file, maxPreviewPages = 40) => {
    const buffer = await file.arrayBuffer();
    const libDoc = await PDFDocument.load(buffer, { ignoreEncryption: false });
    const pageCount = libDoc.getPageCount();

    const pdfjsLib = await loadPdfJs();
    const pdfJsDoc = await pdfjsLib.getDocument({
      data: new Uint8Array(buffer),
      cMapUrl: '/cmaps/',
      cMapPacked: true,
      standardFontDataUrl: '/standard_fonts/',
      isEvalSupported: false,
    }).promise;

    const previewLimit = Math.min(pageCount, maxPreviewPages);
    const pages = [];
    for (let p = 1; p <= pageCount; p++) {
      let thumbUrl = null;
      if (p <= previewLimit) {
        try {
          thumbUrl = await renderPdfThumbnail(pdfJsDoc, p, 200);
        } catch {
          thumbUrl = null;
        }
      }
      pages.push({
        origIndex: p - 1,
        pageNum: p,
        thumbUrl,
        rotation: 0,
        deltaDeg: 0,
      });
    }

    return { pageCount, pages };
  };

  // ---------------- 1. MERGE PDF HANDLERS ----------------
  const handleAddMergeFiles = async (fileList) => {
    const incoming = Array.from(fileList || []).filter(
      (f) => f.type === 'application/pdf' || f.name.toLowerCase().endsWith('.pdf')
    );
    if (incoming.length === 0) {
      showToast('Please select valid PDF files.', 'warning');
      return;
    }

    clearResult();
    setProcessing(true);
    setProgressText('Reading PDF previews...');

    try {
      const added = [];
      for (const file of incoming) {
        try {
          const buffer = await file.arrayBuffer();
          const libDoc = await PDFDocument.load(buffer, { ignoreEncryption: false });
          const pageCount = libDoc.getPageCount();

          let thumbUrl = null;
          try {
            const pdfjsLib = await loadPdfJs();
            const pdfJsDoc = await pdfjsLib.getDocument({
              data: new Uint8Array(buffer),
              cMapUrl: '/cmaps/',
              cMapPacked: true,
              standardFontDataUrl: '/standard_fonts/',
              isEvalSupported: false,
            }).promise;
            thumbUrl = await renderPdfThumbnail(pdfJsDoc, 1, 180);
          } catch {
            thumbUrl = null;
          }

          added.push({
            id: `${Date.now()}_${Math.random().toString(36).slice(2, 8)}`,
            file,
            name: file.name,
            size: file.size,
            pageCount,
            thumbUrl,
          });
        } catch (err) {
          console.warn('Merge PDF read warning:', err);
          showToast(`Could not load "${file.name}". Password-protected or damaged PDFs are unsupported.`, 'danger');
        }
      }

      if (added.length > 0) {
        setMergeFiles((prev) => [...prev, ...added]);
      }
    } finally {
      setProcessing(false);
      setProgressText('');
    }
  };

  const moveMergeItem = (index, direction) => {
    setMergeFiles((prev) => {
      const target = index + direction;
      if (target < 0 || target >= prev.length) return prev;
      const copy = [...prev];
      const [item] = copy.splice(index, 1);
      copy.splice(target, 0, item);
      return copy;
    });
    clearResult();
  };

  const handleMergeSubmit = async () => {
    if (mergeFiles.length < 2) {
      showToast('Please add at least 2 PDF files to merge.', 'warning');
      return;
    }

    setProcessing(true);
    setProgressText('Merging PDFs...');
    try {
      const mergedPdf = await PDFDocument.create();
      let totalInputSize = 0;

      for (let i = 0; i < mergeFiles.length; i++) {
        const item = mergeFiles[i];
        totalInputSize += item.size;
        setProgressText(`Merging file ${i + 1} of ${mergeFiles.length}: ${item.name}`);
        const bytes = await item.file.arrayBuffer();
        const srcDoc = await PDFDocument.load(bytes);
        const copiedPages = await mergedPdf.copyPages(srcDoc, srcDoc.getPageIndices());
        copiedPages.forEach((p) => mergedPdf.addPage(p));
      }

      const mergedBytes = await mergedPdf.save({ useObjectStreams: true });
      const blob = new Blob([mergedBytes], { type: 'application/pdf' });
      setNewResult(blob, 'CloudVault_Merged.pdf', totalInputSize, 'pdf');
      showToast(`Merged ${mergeFiles.length} PDFs successfully!`, 'success');
    } catch (err) {
      console.error('Merge error:', err);
      showToast(err.message || 'Failed to merge PDFs.', 'danger');
    } finally {
      setProcessing(false);
      setProgressText('');
    }
  };

  // ---------------- 2. SPLIT & ORGANIZE HANDLERS ----------------
  const handleSelectSplitFile = async (file) => {
    if (!file || (!file.name.toLowerCase().endsWith('.pdf') && file.type !== 'application/pdf')) {
      showToast('Please select a valid PDF file.', 'warning');
      return;
    }

    clearResult();
    setProcessing(true);
    setProgressText('Rendering page thumbnails...');
    try {
      const { pageCount, pages } = await loadPdfDocumentWithThumbnails(file, 48);
      setSplitFile({ file, name: file.name, size: file.size, pageCount });
      setSplitPages(pages);

      const allSet = new Set(pages.map((_, idx) => idx));
      setSelectedPageSet(allSet);
      setPageRangeInput(pageCount > 1 ? `1-${pageCount}` : '1');
    } catch (err) {
      console.warn('Split load error:', err);
      showToast('Could not read PDF. Ensure it is not password-protected.', 'danger');
    } finally {
      setProcessing(false);
      setProgressText('');
    }
  };

  const toggleSplitPageSelect = (origIndex) => {
    if (!splitFile) return;
    setSelectedPageSet((prev) => {
      const next = new Set(prev);
      if (next.has(origIndex)) next.delete(origIndex);
      else next.add(origIndex);
      setPageRangeInput(formatSelectedRanges(next, splitFile.pageCount));
      return next;
    });
    clearResult();
  };

  const handleRangeTextChange = (val) => {
    setPageRangeInput(val);
    clearResult();
    if (!splitFile) return;
    try {
      const parsed = parsePageRange(val, splitFile.pageCount);
      setSelectedPageSet(new Set(parsed));
    } catch {
      // Allow user to finish typing range without throwing error mid-keystroke
    }
  };

  const rotateSplitPage = (idx) => {
    setSplitPages((prev) =>
      prev.map((p, i) => (i === idx ? { ...p, rotation: (p.rotation + 90) % 360 } : p))
    );
    clearResult();
  };

  const moveSplitPage = (idx, dir) => {
    setSplitPages((prev) => {
      const target = idx + dir;
      if (target < 0 || target >= prev.length) return prev;
      const copy = [...prev];
      const [item] = copy.splice(idx, 1);
      copy.splice(target, 0, item);
      return copy;
    });
    clearResult();
  };

  const handleSplitSubmit = async () => {
    if (!splitFile) {
      showToast('Please select a PDF file first.', 'warning');
      return;
    }

    setProcessing(true);
    try {
      const srcBytes = await splitFile.file.arrayBuffer();
      const srcDoc = await PDFDocument.load(srcBytes);
      const totalPages = srcDoc.getPageCount();
      const baseName = splitFile.name.replace(/\.pdf$/i, '');

      if (splitMode === 'visual') {
        const orderedSelected = splitPages.filter((p) => selectedPageSet.has(p.origIndex));
        let finalItems = orderedSelected;

        // If user edited range text directly and order wasn't modified visually
        if (pageRangeInput.trim()) {
          const parsedIndices = parsePageRange(pageRangeInput, totalPages);
          const parsedSet = new Set(parsedIndices);
          const visualMatch = splitPages.filter((p) => parsedSet.has(p.origIndex));
          finalItems = visualMatch;
        }

        if (finalItems.length === 0) {
          throw new Error('Select at least 1 page to extract.');
        }

        if (mergeExtracted) {
          setProgressText(`Building PDF with ${finalItems.length} page(s)...`);
          const outDoc = await PDFDocument.create();
          const copied = await outDoc.copyPages(
            srcDoc,
            finalItems.map((item) => item.origIndex)
          );
          copied.forEach((page, idx) => {
            const extraRot = finalItems[idx].rotation || 0;
            if (extraRot !== 0) {
              const cur = page.getRotation().angle || 0;
              page.setRotation(degrees((cur + extraRot) % 360));
            }
            outDoc.addPage(page);
          });
          const outBytes = await outDoc.save({ useObjectStreams: true });
          const blob = new Blob([outBytes], { type: 'application/pdf' });
          setNewResult(blob, `${baseName}_organized.pdf`, splitFile.size, 'pdf');
          showToast(`Created PDF with ${finalItems.length} page(s)!`, 'success');
        } else {
          const zip = new JSZip();
          for (let i = 0; i < finalItems.length; i++) {
            const item = finalItems[i];
            setProgressText(`Extracting page ${item.pageNum}...`);
            const single = await PDFDocument.create();
            const [page] = await single.copyPages(srcDoc, [item.origIndex]);
            if (item.rotation) {
              const cur = page.getRotation().angle || 0;
              page.setRotation(degrees((cur + item.rotation) % 360));
            }
            single.addPage(page);
            zip.file(`${baseName}_page_${String(item.pageNum).padStart(2, '0')}.pdf`, await single.save());
          }
          const zipBlob = await zip.generateAsync({ type: 'blob' });
          setNewResult(zipBlob, `${baseName}_extracted_pages.zip`, splitFile.size, 'zip');
          showToast(`Extracted ${finalItems.length} separate PDF(s) into ZIP!`, 'success');
        }
      } else if (splitMode === 'fixed') {
        const chunk = Math.max(1, parseInt(fixedChunkSize, 10) || 1);
        const zip = new JSZip();
        let partNum = 1;
        for (let start = 0; start < totalPages; start += chunk) {
          const end = Math.min(start + chunk, totalPages);
          setProgressText(`Creating part ${partNum} (pages ${start + 1}-${end})...`);
          const partDoc = await PDFDocument.create();
          const indices = [];
          for (let idx = start; idx < end; idx++) indices.push(idx);
          const copied = await partDoc.copyPages(srcDoc, indices);
          copied.forEach((p) => partDoc.addPage(p));
          zip.file(`${baseName}_part_${partNum}_p${start + 1}-${end}.pdf`, await partDoc.save());
          partNum++;
        }
        const zipBlob = await zip.generateAsync({ type: 'blob' });
        setNewResult(zipBlob, `${baseName}_split_parts.zip`, splitFile.size, 'zip');
        showToast(`Split into ${partNum - 1} PDF parts inside ZIP!`, 'success');
      } else {
        const zip = new JSZip();
        for (let i = 0; i < totalPages; i++) {
          setProgressText(`Splitting page ${i + 1} of ${totalPages}...`);
          const singleDoc = await PDFDocument.create();
          const [page] = await singleDoc.copyPages(srcDoc, [i]);
          singleDoc.addPage(page);
          zip.file(`${baseName}_page_${String(i + 1).padStart(2, '0')}.pdf`, await singleDoc.save());
        }
        setProgressText('Creating ZIP archive...');
        const zipBlob = await zip.generateAsync({ type: 'blob' });
        setNewResult(zipBlob, `${baseName}_all_pages.zip`, splitFile.size, 'zip');
        showToast(`Split all ${totalPages} pages into ZIP!`, 'success');
      }
    } catch (err) {
      console.error('Split error:', err);
      showToast(err.message || 'Failed to split PDF.', 'danger');
    } finally {
      setProcessing(false);
      setProgressText('');
    }
  };

  // ---------------- 3. IMAGES TO PDF HANDLERS ----------------
  const handleAddImages = (fileList) => {
    const incoming = Array.from(fileList || []).filter((f) => f.type.startsWith('image/'));
    if (incoming.length === 0) {
      showToast('Please select valid image files (JPG, PNG, WEBP).', 'warning');
      return;
    }
    clearResult();
    const mapped = incoming.map((file) => {
      const previewUrl = URL.createObjectURL(file);
      imageUrlsRef.current.add(previewUrl);
      return {
        id: `${Date.now()}_${Math.random().toString(36).slice(2, 8)}`,
        file,
        name: file.name,
        size: file.size,
        previewUrl,
      };
    });
    setImageItems((prev) => [...prev, ...mapped]);
  };

  const removeImageItem = (id) => {
    setImageItems((prev) => {
      const item = prev.find((i) => i.id === id);
      if (item?.previewUrl) {
        URL.revokeObjectURL(item.previewUrl);
        imageUrlsRef.current.delete(item.previewUrl);
      }
      return prev.filter((i) => i.id !== id);
    });
    clearResult();
  };

  const moveImageItem = (index, direction) => {
    setImageItems((prev) => {
      const target = index + direction;
      if (target < 0 || target >= prev.length) return prev;
      const copy = [...prev];
      const [item] = copy.splice(index, 1);
      copy.splice(target, 0, item);
      return copy;
    });
    clearResult();
  };

  const handleImagesToPdfSubmit = async () => {
    if (imageItems.length === 0) {
      showToast('Please add at least 1 image.', 'warning');
      return;
    }

    setProcessing(true);
    setProgressText('Normalizing EXIF orientation & creating PDF...');
    try {
      const pdfDoc = await PDFDocument.create();
      const marginPt = marginSize === 'none' ? 0 : marginSize === 'small' ? 20 : 40;
      let totalInputSize = 0;

      for (let i = 0; i < imageItems.length; i++) {
        const item = imageItems[i];
        totalInputSize += item.size;
        setProgressText(`Processing image ${i + 1} of ${imageItems.length}: ${item.name}`);

        const normalized = await normalizeImageForPdf(item.file);
        const embeddedImg =
          normalized.format === 'png'
            ? await pdfDoc.embedPng(normalized.bytes)
            : await pdfDoc.embedJpg(normalized.bytes);

        const imgW = embeddedImg.width;
        const imgH = embeddedImg.height;

        let pageW;
        let pageH;
        if (pageSizePreset === 'fit') {
          pageW = imgW + marginPt * 2;
          pageH = imgH + marginPt * 2;
        } else {
          const baseShort = pageSizePreset === 'letter' ? 612 : 595.28;
          const baseLong = pageSizePreset === 'letter' ? 792 : 841.89;
          const isLandscape =
            orientationPreset === 'landscape' ||
            (orientationPreset === 'auto' && imgW > imgH);
          pageW = isLandscape ? baseLong : baseShort;
          pageH = isLandscape ? baseShort : baseLong;
        }

        const page = pdfDoc.addPage([pageW, pageH]);
        const availW = Math.max(10, pageW - marginPt * 2);
        const availH = Math.max(10, pageH - marginPt * 2);
        const scale = Math.min(availW / imgW, availH / imgH);
        const drawW = imgW * scale;
        const drawH = imgH * scale;

        page.drawImage(embeddedImg, {
          x: (pageW - drawW) / 2,
          y: (pageH - drawH) / 2,
          width: drawW,
          height: drawH,
        });
      }

      const pdfBytes = await pdfDoc.save({ useObjectStreams: true });
      const blob = new Blob([pdfBytes], { type: 'application/pdf' });
      setNewResult(blob, 'CloudVault_Images_to_PDF.pdf', totalInputSize, 'pdf');
      showToast('Images converted to PDF cleanly!', 'success');
    } catch (err) {
      console.error('Images to PDF error:', err);
      showToast(err.message || 'Failed to convert images to PDF.', 'danger');
    } finally {
      setProcessing(false);
      setProgressText('');
    }
  };

  // ---------------- 4. COMPRESS PDF HANDLERS ----------------
  const handleSelectCompressFile = async (file) => {
    if (!file || (!file.name.toLowerCase().endsWith('.pdf') && file.type !== 'application/pdf')) {
      showToast('Please select a valid PDF file.', 'warning');
      return;
    }
    clearResult();
    setProcessing(true);
    setProgressText('Inspecting PDF...');
    try {
      const buffer = await file.arrayBuffer();
      const libDoc = await PDFDocument.load(buffer, { ignoreEncryption: false });
      const pageCount = libDoc.getPageCount();
      let thumbUrl = null;
      try {
        const pdfjsLib = await loadPdfJs();
        const pdfJsDoc = await pdfjsLib.getDocument({
          data: new Uint8Array(buffer),
          cMapUrl: '/cmaps/',
          cMapPacked: true,
          standardFontDataUrl: '/standard_fonts/',
          isEvalSupported: false,
        }).promise;
        thumbUrl = await renderPdfThumbnail(pdfJsDoc, 1, 180);
      } catch {
        thumbUrl = null;
      }
      setCompressFile({ file, name: file.name, size: file.size, pageCount, thumbUrl });
    } catch (err) {
      console.warn('Compress load error:', err);
      showToast('Could not read PDF. Ensure it is not password-protected.', 'danger');
    } finally {
      setProcessing(false);
      setProgressText('');
    }
  };

  const handleCompressSubmit = async () => {
    if (!compressFile) {
      showToast('Please select a PDF file first.', 'warning');
      return;
    }

    setProcessing(true);
    setProgressText('Analyzing PDF structure...');
    try {
      const srcBuffer = await compressFile.file.arrayBuffer();
      const baseName = compressFile.name.replace(/\.pdf$/i, '');

      // Candidate 1: Lossless structural repack & metadata cleanup
      const losslessDoc = await PDFDocument.load(srcBuffer);
      losslessDoc.setTitle('');
      losslessDoc.setAuthor('');
      losslessDoc.setSubject('');
      losslessDoc.setKeywords([]);
      losslessDoc.setProducer('CloudVault PDF Studio');
      losslessDoc.setCreator('CloudVault PDF Studio');
      const losslessBytes = await losslessDoc.save({ useObjectStreams: true });
      const losslessBlob = new Blob([losslessBytes], { type: 'application/pdf' });

      // Candidate 2: Raster-repacked compression via pdfjs-dist + canvas
      const pdfjsLib = await loadPdfJs();
      const preset =
        compressQuality === 'extreme'
          ? { scale: 1.0, jpegQuality: 0.45 }
          : compressQuality === 'high'
          ? { scale: 1.7, jpegQuality: 0.82 }
          : { scale: 1.3, jpegQuality: 0.65 };

      const pdfJsDoc = await pdfjsLib.getDocument({
        data: new Uint8Array(srcBuffer),
        cMapUrl: '/cmaps/',
        cMapPacked: true,
        standardFontDataUrl: '/standard_fonts/',
        isEvalSupported: false,
      }).promise;

      const total = pdfJsDoc.numPages;
      const rasterDoc = await PDFDocument.create();

      for (let pageNum = 1; pageNum <= total; pageNum++) {
        setProgressText(`Compressing page ${pageNum} of ${total}...`);
        const page = await pdfJsDoc.getPage(pageNum);
        const origVp = page.getViewport({ scale: 1.0 });
        const renderVp = page.getViewport({ scale: preset.scale });

        const canvas = document.createElement('canvas');
        canvas.width = Math.max(1, Math.floor(renderVp.width));
        canvas.height = Math.max(1, Math.floor(renderVp.height));
        const ctx = canvas.getContext('2d');
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(0, 0, canvas.width, canvas.height);

        await page.render({ canvasContext: ctx, viewport: renderVp }).promise;
        const jpgBlob = await new Promise((resolve) =>
          canvas.toBlob(resolve, 'image/jpeg', preset.jpegQuality)
        );
        const jpgBytes = new Uint8Array(await jpgBlob.arrayBuffer());
        const jpgImage = await rasterDoc.embedJpg(jpgBytes);

        const outPage = rasterDoc.addPage([origVp.width, origVp.height]);
        outPage.drawImage(jpgImage, {
          x: 0,
          y: 0,
          width: origVp.width,
          height: origVp.height,
        });
      }

      const rasterBytes = await rasterDoc.save({ useObjectStreams: true });
      const rasterBlob = new Blob([rasterBytes], { type: 'application/pdf' });

      // Pick whichever is genuinely smallest without bloating!
      let bestBlob = rasterBlob;
      let note = 'Compressed via image re-encoding.';

      if (losslessBlob.size < bestBlob.size && compressQuality !== 'extreme') {
        bestBlob = losslessBlob;
        note = 'Used lossless structural optimization (preserved crisp selectable text).';
      }

      if (bestBlob.size >= compressFile.size) {
        if (losslessBlob.size < compressFile.size) {
          bestBlob = losslessBlob;
          note = 'Used lossless optimization to keep file smaller and text selectable.';
        } else {
          bestBlob = new Blob([srcBuffer], { type: 'application/pdf' });
          note = 'Your original PDF is already maximally compact — kept smallest version without bloat.';
          showToast('This PDF is already tightly compressed!', 'info');
        }
      } else {
        showToast('PDF compressed successfully!', 'success');
      }

      setNewResult(bestBlob, `${baseName}_compressed.pdf`, compressFile.size, 'pdf', note);
    } catch (err) {
      console.error('Compress error:', err);
      showToast(err.message || 'Failed to compress PDF.', 'danger');
    } finally {
      setProcessing(false);
      setProgressText('');
    }
  };

  // ---------------- 5. ROTATE PDF HANDLERS ----------------
  const handleSelectRotateFile = async (file) => {
    if (!file || (!file.name.toLowerCase().endsWith('.pdf') && file.type !== 'application/pdf')) {
      showToast('Please select a valid PDF file.', 'warning');
      return;
    }

    clearResult();
    setProcessing(true);
    setProgressText('Rendering page previews...');
    try {
      const { pageCount, pages } = await loadPdfDocumentWithThumbnails(file, 48);
      setRotateFile({ file, name: file.name, size: file.size, pageCount });
      setRotatePages(pages);
    } catch (err) {
      console.warn('Rotate load error:', err);
      showToast('Could not read PDF. Ensure it is not password-protected.', 'danger');
    } finally {
      setProcessing(false);
      setProgressText('');
    }
  };

  const rotateAllPages = (delta) => {
    setRotatePages((prev) =>
      prev.map((p) => ({ ...p, deltaDeg: (p.deltaDeg + delta + 360) % 360 }))
    );
    clearResult();
  };

  const rotateSinglePage = (index, delta) => {
    setRotatePages((prev) =>
      prev.map((p, idx) => (idx === index ? { ...p, deltaDeg: (p.deltaDeg + delta + 360) % 360 } : p))
    );
    clearResult();
  };

  const handleRotateSubmit = async () => {
    if (!rotateFile) {
      showToast('Please select a PDF file first.', 'warning');
      return;
    }

    setProcessing(true);
    setProgressText('Applying lossless rotation...');
    try {
      const srcBytes = await rotateFile.file.arrayBuffer();
      const doc = await PDFDocument.load(srcBytes);
      const pdfPages = doc.getPages();

      pdfPages.forEach((page, idx) => {
        const delta = rotatePages[idx]?.deltaDeg || 0;
        if (delta !== 0) {
          const current = page.getRotation().angle || 0;
          page.setRotation(degrees((current + delta) % 360));
        }
      });

      const outBytes = await doc.save({ useObjectStreams: true });
      const blob = new Blob([outBytes], { type: 'application/pdf' });
      const baseName = rotateFile.name.replace(/\.pdf$/i, '');
      setNewResult(blob, `${baseName}_rotated.pdf`, rotateFile.size, 'pdf', 'Lossless rotation applied (text remains sharp and selectable).');
      showToast('PDF rotated successfully!', 'success');
    } catch (err) {
      console.error('Rotate submit error:', err);
      showToast(err.message || 'Failed to rotate PDF.', 'danger');
    } finally {
      setProcessing(false);
      setProgressText('');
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
      showToast('Generated file exceeds 25 MB Quick Send guest limit. Compress it first or upload via Dashboard.', 'warning');
      return;
    }
    const mime = result.type === 'zip' ? 'application/zip' : 'application/pdf';
    const fileObj = new File([result.blob], result.filename, { type: mime });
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
    '@id': 'https://www.hometolab.in/pdf-tools#app',
    name: 'CloudVault Free PDF Studio (Merge, Split, Compress, Rotate & Image to PDF)',
    url: 'https://www.hometolab.in/pdf-tools',
    applicationCategory: 'UtilitiesApplication',
    operatingSystem: 'All',
    description:
      'Free 100% browser-based PDF tools for students. Merge PDFs with page previews, visually split & organize pages, convert EXIF-accurate photos to PDF, rotate, and compress PDFs locally.',
    offers: {
      '@type': 'Offer',
      price: '0',
      priceCurrency: 'USD',
    },
  };

  return (
    <div className="min-h-screen flex flex-col bg-slate-50 dark:bg-slate-950 text-slate-800 dark:text-slate-200 font-sans relative overflow-x-hidden">
      <SEO
        title="Free PDF Tools - Merge, Split, Compress, Rotate & Image to PDF | CloudVault"
        description="100% private browser-based PDF Studio just like iLovePDF — with visual page thumbnails, lossless rotation, EXIF-safe photo to PDF, smart compression, and direct 6-digit PIN lab transfer."
        keywords="merge pdf free, split pdf visually, image to pdf online, compress pdf under 2mb, rotate pdf pages, student pdf tools, hometolab pdf tools, cloudvault pdf studio"
        canonical="https://www.hometolab.in/pdf-tools"
        jsonLd={structuredData}
      />

      <PublicNavbar />

      <main className="max-w-6xl mx-auto px-4 sm:px-6 py-12 pt-28 sm:pt-36 flex-1 w-full space-y-10">
        {/* Hero Header */}
        <section className="text-center space-y-3">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-rose-500/10 border border-rose-500/20 text-rose-600 text-xs font-bold">
            <ShieldCheck className="w-3.5 h-3.5" />
            <span>100% Browser-Side • Zero Watermarks • Files Never Leave Your Device</span>
          </div>
          <h1 className="text-3xl sm:text-4xl font-black font-display text-slate-900 dark:text-white tracking-tight">
            CloudVault Free <span className="text-brand-primary">PDF Studio</span>
          </h1>
          <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-400 max-w-2xl mx-auto leading-relaxed">
            Visual PDF thumbnails, exact page selection, EXIF-accurate photo conversion, lossless rotation, and smart compression — built for students and fast 6-digit PIN lab handoffs.
          </p>
        </section>

        {/* Tool Selector Tabs */}
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3">
          {TOOL_TABS.map((tool) => {
            const Icon = tool.icon;
            const active = activeTool === tool.id;
            return (
              <button
                key={tool.id}
                type="button"
                onClick={() => switchTool(tool.id)}
                className={`p-3.5 rounded-2xl border text-left transition-all cursor-pointer ${
                  active
                    ? 'bg-white dark:bg-slate-900 border-brand-primary shadow-sm ring-2 ring-brand-primary/15'
                    : 'bg-white/75 dark:bg-slate-900/60 border-slate-200 dark:border-slate-800 hover:border-slate-300'
                }`}
              >
                <div className={`w-8 h-8 rounded-xl flex items-center justify-center mb-2 ${
                  active ? 'bg-brand-primary text-white' : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300'
                }`}>
                  <Icon className="w-4 h-4" />
                </div>
                <div className="font-bold text-xs sm:text-sm text-slate-900 dark:text-white">{tool.label}</div>
                <div className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5 leading-snug">{tool.desc}</div>
              </button>
            );
          })}
        </div>

        {/* Active Tool Workspace */}
        <section className="p-5 sm:p-8 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-sm space-y-6">
          {/* 1. MERGE PDF */}
          {activeTool === 'merge' && (
            <div className="space-y-5">
              <div className="flex items-center justify-between flex-wrap gap-2">
                <div>
                  <h2 className="text-lg font-bold font-display text-slate-900 dark:text-white">Merge PDFs</h2>
                  <p className="text-xs text-slate-500">Add 2 or more PDF files, verify page 1 thumbnails, adjust order, and combine.</p>
                </div>
                {mergeFiles.length > 0 && (
                  <button
                    type="button"
                    onClick={() => { setMergeFiles([]); clearResult(); }}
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
                  handleAddMergeFiles(e.dataTransfer.files);
                }}
                className="border-2 border-dashed border-slate-300 dark:border-slate-700 hover:border-brand-primary rounded-2xl p-6 flex flex-col items-center justify-center text-center cursor-pointer bg-slate-50/70 dark:bg-slate-950/50 transition-colors"
              >
                <UploadCloud className="w-8 h-8 text-brand-primary mb-2" />
                <span className="text-sm font-bold text-slate-800 dark:text-slate-100">
                  Select PDF files or drag &amp; drop here
                </span>
                <span className="text-xs text-slate-400 mt-1">Supports multiple .pdf files • Renders live page previews</span>
                <input
                  type="file"
                  accept=".pdf,application/pdf"
                  multiple
                  onChange={(e) => {
                    handleAddMergeFiles(e.target.files);
                    e.target.value = '';
                  }}
                  className="hidden"
                />
              </label>

              {mergeFiles.length > 0 && (
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                  {mergeFiles.map((item, idx) => (
                    <div
                      key={item.id}
                      className="p-3.5 rounded-2xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 flex flex-col justify-between gap-3"
                    >
                      <div className="flex items-start gap-3">
                        <div className="w-16 h-22 rounded-lg border border-slate-200 dark:border-slate-800 bg-white overflow-hidden flex items-center justify-center shrink-0">
                          {item.thumbUrl ? (
                            <img src={item.thumbUrl} alt={item.name} className="w-full h-full object-contain" />
                          ) : (
                            <FileText className="w-6 h-6 text-slate-400" />
                          )}
                        </div>
                        <div className="min-w-0 flex-1">
                          <span className="inline-block px-2 py-0.5 rounded bg-brand-primary/10 text-brand-primary text-[10px] font-bold mb-1">
                            #{idx + 1}
                          </span>
                          <div className="text-xs font-bold text-slate-900 dark:text-white truncate" title={item.name}>
                            {item.name}
                          </div>
                          <div className="text-[11px] text-slate-500 font-mono mt-0.5">
                            {item.pageCount} page(s) • {formatBytes(item.size)}
                          </div>
                        </div>
                      </div>
                      <div className="flex items-center justify-end gap-1 pt-2 border-t border-slate-200/70 dark:border-slate-800">
                        <button
                          type="button"
                          onClick={() => moveMergeItem(idx, -1)}
                          disabled={idx === 0}
                          className="p-1.5 rounded-lg hover:bg-slate-200 dark:hover:bg-slate-800 disabled:opacity-30 cursor-pointer"
                          title="Move earlier"
                        >
                          <ArrowUp className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => moveMergeItem(idx, 1)}
                          disabled={idx === mergeFiles.length - 1}
                          className="p-1.5 rounded-lg hover:bg-slate-200 dark:hover:bg-slate-800 disabled:opacity-30 cursor-pointer"
                          title="Move later"
                        >
                          <ArrowDown className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            setMergeFiles((prev) => prev.filter((f) => f.id !== item.id));
                            clearResult();
                          }}
                          className="p-1.5 rounded-lg text-rose-500 hover:bg-rose-500/10 cursor-pointer"
                          title="Remove"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}

              <button
                type="button"
                onClick={handleMergeSubmit}
                disabled={processing || mergeFiles.length < 2}
                className="w-full btn-primary py-3 text-xs sm:text-sm font-bold flex items-center justify-center gap-2 rounded-xl cursor-pointer disabled:opacity-50"
              >
                {processing ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" />
                    <span>{progressText || 'Working...'}</span>
                  </>
                ) : (
                  <>
                    <Merge className="w-4 h-4" />
                    <span>Merge {mergeFiles.length} PDF{mergeFiles.length === 1 ? '' : 's'} Now</span>
                  </>
                )}
              </button>
            </div>
          )}

          {/* 2. SPLIT & ORGANIZE PDF */}
          {activeTool === 'split' && (
            <div className="space-y-5">
              <div className="flex items-center justify-between flex-wrap gap-2">
                <div>
                  <h2 className="text-lg font-bold font-display text-slate-900 dark:text-white">Split, Extract &amp; Organize Pages</h2>
                  <p className="text-xs text-slate-500">Click visual page thumbnails to select, reorder, or rotate — or split by fixed page interval.</p>
                </div>
                {splitFile && (
                  <button
                    type="button"
                    onClick={() => { setSplitFile(null); setSplitPages([]); clearResult(); }}
                    className="text-xs font-semibold text-rose-600 hover:underline cursor-pointer"
                  >
                    Change PDF
                  </button>
                )}
              </div>

              {!splitFile && (
                <label
                  onDragOver={(e) => e.preventDefault()}
                  onDrop={(e) => {
                    e.preventDefault();
                    if (e.dataTransfer.files?.[0]) handleSelectSplitFile(e.dataTransfer.files[0]);
                  }}
                  className="border-2 border-dashed border-slate-300 dark:border-slate-700 hover:border-brand-primary rounded-2xl p-7 flex flex-col items-center justify-center text-center cursor-pointer bg-slate-50/70 dark:bg-slate-950/50 transition-colors"
                >
                  <Scissors className="w-8 h-8 text-brand-primary mb-2" />
                  <span className="text-sm font-bold text-slate-800 dark:text-slate-100">
                    Select a PDF file or drag &amp; drop
                  </span>
                  <span className="text-xs text-slate-400 mt-1">All pages render visually so you can pick exact pages</span>
                  <input
                    type="file"
                    accept=".pdf,application/pdf"
                    onChange={(e) => {
                      if (e.target.files?.[0]) handleSelectSplitFile(e.target.files[0]);
                      e.target.value = '';
                    }}
                    className="hidden"
                  />
                </label>
              )}

              {splitFile && (
                <div className="space-y-4">
                  <div className="p-3.5 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 flex flex-wrap items-center justify-between gap-2 text-xs">
                    <div className="font-bold text-slate-900 dark:text-white">
                      {splitFile.name} <span className="font-mono text-slate-500 font-normal">({splitFile.pageCount} pages • {formatBytes(splitFile.size)})</span>
                    </div>
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => {
                          const all = new Set(splitPages.map((p) => p.origIndex));
                          setSelectedPageSet(all);
                          setPageRangeInput(`1-${splitFile.pageCount}`);
                        }}
                        className="px-2.5 py-1 rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 font-semibold cursor-pointer hover:border-brand-primary"
                      >
                        Select All
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setSelectedPageSet(new Set());
                          setPageRangeInput('');
                        }}
                        className="px-2.5 py-1 rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 font-semibold cursor-pointer hover:border-brand-primary"
                      >
                        Clear
                      </button>
                    </div>
                  </div>

                  {/* Mode Selector */}
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 text-xs">
                    <button
                      type="button"
                      onClick={() => setSplitMode('visual')}
                      className={`p-3 rounded-xl border text-left cursor-pointer transition-all ${
                        splitMode === 'visual'
                          ? 'bg-brand-primary/5 border-brand-primary font-bold text-slate-900 dark:text-white'
                          : 'border-slate-200 dark:border-slate-800 text-slate-600'
                      }`}
                    >
                      Visual Pick / Range
                    </button>
                    <button
                      type="button"
                      onClick={() => setSplitMode('fixed')}
                      className={`p-3 rounded-xl border text-left cursor-pointer transition-all ${
                        splitMode === 'fixed'
                          ? 'bg-brand-primary/5 border-brand-primary font-bold text-slate-900 dark:text-white'
                          : 'border-slate-200 dark:border-slate-800 text-slate-600'
                      }`}
                    >
                      Fixed Interval (Every N Pages)
                    </button>
                    <button
                      type="button"
                      onClick={() => setSplitMode('all-zip')}
                      className={`p-3 rounded-xl border text-left cursor-pointer transition-all ${
                        splitMode === 'all-zip'
                          ? 'bg-brand-primary/5 border-brand-primary font-bold text-slate-900 dark:text-white'
                          : 'border-slate-200 dark:border-slate-800 text-slate-600'
                      }`}
                    >
                      All Pages as Separate PDFs (ZIP)
                    </button>
                  </div>

                  {splitMode === 'visual' && (
                    <div className="space-y-4">
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs items-end">
                        <div>
                          <label className="font-bold text-slate-700 dark:text-slate-300 block mb-1">
                            Page Range (synced with thumbnails below)
                          </label>
                          <input
                            type="text"
                            value={pageRangeInput}
                            onChange={(e) => handleRangeTextChange(e.target.value)}
                            placeholder="e.g. 1-3, 5, 7-9"
                            className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded-xl px-3.5 py-2.5 font-mono text-xs outline-none focus:border-brand-primary"
                          />
                        </div>
                        <label className="flex items-center gap-2 p-2.5 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 cursor-pointer select-none">
                          <input
                            type="checkbox"
                            checked={mergeExtracted}
                            onChange={(e) => setMergeExtracted(e.target.checked)}
                            className="w-4 h-4 rounded text-brand-primary cursor-pointer"
                          />
                          <span className="font-semibold text-slate-700 dark:text-slate-300">
                            Merge selected pages into 1 PDF (uncheck for ZIP)
                          </span>
                        </label>
                      </div>

                      {/* Visual Page Thumbnail Grid */}
                      <div className="grid grid-cols-2 sm:grid-cols-4 md:grid-cols-6 gap-3 max-h-[420px] overflow-y-auto p-1">
                        {splitPages.map((p, idx) => {
                          const isSelected = selectedPageSet.has(p.origIndex);
                          return (
                            <div
                              key={p.pageNum}
                              className={`rounded-xl border p-2 flex flex-col gap-2 transition-all ${
                                isSelected
                                  ? 'border-brand-primary bg-brand-primary/5 ring-2 ring-brand-primary/15'
                                  : 'border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-950 opacity-70'
                              }`}
                            >
                              <button
                                type="button"
                                onClick={() => toggleSplitPageSelect(p.origIndex)}
                                className="w-full aspect-[3/4] rounded-lg bg-slate-100 dark:bg-slate-900 overflow-hidden flex items-center justify-center relative cursor-pointer"
                              >
                                {p.thumbUrl ? (
                                  <img
                                    src={p.thumbUrl}
                                    alt={`Page ${p.pageNum}`}
                                    style={{ transform: `rotate(${p.rotation}deg)` }}
                                    className="w-full h-full object-contain transition-transform duration-200"
                                  />
                                ) : (
                                  <span className="text-xs font-mono text-slate-400">Page {p.pageNum}</span>
                                )}
                                <span className="absolute top-1.5 right-1.5 bg-white/95 dark:bg-slate-900/95 rounded-md p-0.5 shadow-xs">
                                  {isSelected ? (
                                    <CheckSquare className="w-4 h-4 text-brand-primary" />
                                  ) : (
                                    <Square className="w-4 h-4 text-slate-400" />
                                  )}
                                </span>
                              </button>

                              <div className="flex items-center justify-between text-[11px] font-mono text-slate-600 dark:text-slate-400">
                                <span className="font-bold">P.{p.pageNum}</span>
                                <div className="flex items-center gap-0.5">
                                  <button
                                    type="button"
                                    onClick={() => moveSplitPage(idx, -1)}
                                    disabled={idx === 0}
                                    className="p-1 rounded hover:bg-slate-200 dark:hover:bg-slate-800 disabled:opacity-30 cursor-pointer"
                                    title="Move left"
                                  >
                                    <ArrowUp className="w-3 h-3 -rotate-90" />
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => moveSplitPage(idx, 1)}
                                    disabled={idx === splitPages.length - 1}
                                    className="p-1 rounded hover:bg-slate-200 dark:hover:bg-slate-800 disabled:opacity-30 cursor-pointer"
                                    title="Move right"
                                  >
                                    <ArrowDown className="w-3 h-3 -rotate-90" />
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => rotateSplitPage(idx)}
                                    className="p-1 rounded hover:bg-slate-200 dark:hover:bg-slate-800 cursor-pointer"
                                    title="Rotate 90°"
                                  >
                                    <RotateCw className="w-3 h-3" />
                                  </button>
                                </div>
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  )}

                  {splitMode === 'fixed' && (
                    <div className="p-4 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 text-xs space-y-2">
                      <label className="font-bold text-slate-700 dark:text-slate-300 block">
                        Pages per split file (fixed range)
                      </label>
                      <input
                        type="number"
                        min={1}
                        max={splitFile.pageCount}
                        value={fixedChunkSize}
                        onChange={(e) => setFixedChunkSize(e.target.value)}
                        className="w-32 bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded-xl px-3 py-2 font-mono text-xs outline-none focus:border-brand-primary"
                      />
                      <p className="text-[11px] text-slate-500">
                        Splits your {splitFile.pageCount}-page PDF into chunks of {Math.max(1, parseInt(fixedChunkSize, 10) || 1)} page(s) inside a ZIP archive.
                      </p>
                    </div>
                  )}
                </div>
              )}

              <button
                type="button"
                onClick={handleSplitSubmit}
                disabled={processing || !splitFile}
                className="w-full btn-primary py-3 text-xs sm:text-sm font-bold flex items-center justify-center gap-2 rounded-xl cursor-pointer disabled:opacity-50"
              >
                {processing ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" />
                    <span>{progressText || 'Processing...'}</span>
                  </>
                ) : (
                  <>
                    <Scissors className="w-4 h-4" />
                    <span>
                      {splitMode === 'visual'
                        ? `Export ${selectedPageSet.size} Selected Page(s)`
                        : splitMode === 'fixed'
                        ? 'Split into Fixed Parts (ZIP)'
                        : 'Split All Pages (ZIP)'}
                    </span>
                  </>
                )}
              </button>
            </div>
          )}

          {/* 3. IMAGES TO PDF */}
          {activeTool === 'img2pdf' && (
            <div className="space-y-5">
              <div className="flex items-center justify-between flex-wrap gap-2">
                <div>
                  <h2 className="text-lg font-bold font-display text-slate-900 dark:text-white">JPG / PNG / WEBP to PDF</h2>
                  <p className="text-xs text-slate-500">Phone camera EXIF orientation is automatically corrected so pages never appear sideways.</p>
                </div>
                {imageItems.length > 0 && (
                  <button
                    type="button"
                    onClick={() => {
                      imageItems.forEach((i) => URL.revokeObjectURL(i.previewUrl));
                      imageUrlsRef.current.clear();
                      setImageItems([]);
                      clearResult();
                    }}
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
                  handleAddImages(e.dataTransfer.files);
                }}
                className="border-2 border-dashed border-slate-300 dark:border-slate-700 hover:border-brand-primary rounded-2xl p-6 flex flex-col items-center justify-center text-center cursor-pointer bg-slate-50/70 dark:bg-slate-950/50 transition-colors"
              >
                <ImageIcon className="w-8 h-8 text-brand-primary mb-2" />
                <span className="text-sm font-bold text-slate-800 dark:text-slate-100">
                  Select photos or drag &amp; drop here
                </span>
                <span className="text-xs text-slate-400 mt-1">JPG, PNG, WEBP supported • Reorder before converting</span>
                <input
                  type="file"
                  accept="image/*"
                  multiple
                  onChange={(e) => {
                    handleAddImages(e.target.files);
                    e.target.value = '';
                  }}
                  className="hidden"
                />
              </label>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
                <div>
                  <label className="font-bold text-slate-700 dark:text-slate-300 block mb-1">Page Size</label>
                  <select
                    value={pageSizePreset}
                    onChange={(e) => setPageSizePreset(e.target.value)}
                    className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl px-3 py-2 outline-none focus:border-brand-primary"
                  >
                    <option value="a4">A4 (210 × 297 mm)</option>
                    <option value="letter">US Letter</option>
                    <option value="fit">Fit to Image Size</option>
                  </select>
                </div>
                <div>
                  <label className="font-bold text-slate-700 dark:text-slate-300 block mb-1">Orientation</label>
                  <select
                    value={orientationPreset}
                    onChange={(e) => setOrientationPreset(e.target.value)}
                    disabled={pageSizePreset === 'fit'}
                    className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl px-3 py-2 outline-none focus:border-brand-primary disabled:opacity-50"
                  >
                    <option value="auto">Auto (Match Each Image)</option>
                    <option value="portrait">Portrait</option>
                    <option value="landscape">Landscape</option>
                  </select>
                </div>
                <div>
                  <label className="font-bold text-slate-700 dark:text-slate-300 block mb-1">Page Margin</label>
                  <select
                    value={marginSize}
                    onChange={(e) => setMarginSize(e.target.value)}
                    className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl px-3 py-2 outline-none focus:border-brand-primary"
                  >
                    <option value="none">No Margin</option>
                    <option value="small">Small Margin (Recommended)</option>
                    <option value="normal">Wide Margin</option>
                  </select>
                </div>
              </div>

              {imageItems.length > 0 && (
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                  {imageItems.map((img, idx) => (
                    <div
                      key={img.id}
                      className="p-2.5 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 flex items-center justify-between gap-2.5"
                    >
                      <div className="flex items-center gap-2.5 min-w-0">
                        <img
                          src={img.previewUrl}
                          alt={img.name}
                          className="w-12 h-12 rounded-lg object-cover border border-slate-200 dark:border-slate-800 shrink-0"
                        />
                        <div className="min-w-0">
                          <div className="text-xs font-bold text-slate-900 dark:text-white truncate">{idx + 1}. {img.name}</div>
                          <div className="text-[11px] text-slate-500 font-mono">{formatBytes(img.size)}</div>
                        </div>
                      </div>
                      <div className="flex items-center gap-0.5 shrink-0">
                        <button
                          type="button"
                          onClick={() => moveImageItem(idx, -1)}
                          disabled={idx === 0}
                          className="p-1.5 rounded-lg hover:bg-slate-200 dark:hover:bg-slate-800 disabled:opacity-30 cursor-pointer"
                          title="Move up"
                        >
                          <ArrowUp className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => moveImageItem(idx, 1)}
                          disabled={idx === imageItems.length - 1}
                          className="p-1.5 rounded-lg hover:bg-slate-200 dark:hover:bg-slate-800 disabled:opacity-30 cursor-pointer"
                          title="Move down"
                        >
                          <ArrowDown className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => removeImageItem(img.id)}
                          className="p-1.5 rounded-lg text-rose-500 hover:bg-rose-500/10 cursor-pointer"
                          title="Remove"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}

              <button
                type="button"
                onClick={handleImagesToPdfSubmit}
                disabled={processing || imageItems.length === 0}
                className="w-full btn-primary py-3 text-xs sm:text-sm font-bold flex items-center justify-center gap-2 rounded-xl cursor-pointer disabled:opacity-50"
              >
                {processing ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" />
                    <span>{progressText || 'Converting...'}</span>
                  </>
                ) : (
                  <>
                    <FileText className="w-4 h-4" />
                    <span>Convert {imageItems.length} Image{imageItems.length === 1 ? '' : 's'} to PDF</span>
                  </>
                )}
              </button>
            </div>
          )}

          {/* 4. COMPRESS PDF */}
          {activeTool === 'compress' && (
            <div className="space-y-5">
              <div>
                <h2 className="text-lg font-bold font-display text-slate-900 dark:text-white">Compress PDF</h2>
                <p className="text-xs text-slate-500">Smart dual-pass compression: automatically keeps whichever method gives the smallest file size without bloat.</p>
              </div>

              <label
                onDragOver={(e) => e.preventDefault()}
                onDrop={(e) => {
                  e.preventDefault();
                  if (e.dataTransfer.files?.[0]) handleSelectCompressFile(e.dataTransfer.files[0]);
                }}
                className="border-2 border-dashed border-slate-300 dark:border-slate-700 hover:border-brand-primary rounded-2xl p-6 flex flex-col items-center justify-center text-center cursor-pointer bg-slate-50/70 dark:bg-slate-950/50 transition-colors"
              >
                {compressFile?.thumbUrl ? (
                  <img src={compressFile.thumbUrl} alt={compressFile.name} className="w-16 h-22 object-contain rounded-lg border border-slate-200 mb-2" />
                ) : (
                  <Minimize2 className="w-8 h-8 text-brand-primary mb-2" />
                )}
                <span className="text-sm font-bold text-slate-800 dark:text-slate-100">
                  {compressFile ? `${compressFile.name} (${compressFile.pageCount} pages • ${formatBytes(compressFile.size)})` : 'Select a PDF file or drag & drop'}
                </span>
                <span className="text-xs text-slate-400 mt-1">Great for shrinking heavy scanned PDFs under college portal limits</span>
                <input
                  type="file"
                  accept=".pdf,application/pdf"
                  onChange={(e) => {
                    if (e.target.files?.[0]) handleSelectCompressFile(e.target.files[0]);
                    e.target.value = '';
                  }}
                  className="hidden"
                />
              </label>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
                {[
                  { id: 'extreme', title: 'Extreme Compression', sub: 'Smallest size, lower image resolution' },
                  { id: 'balanced', title: 'Recommended Compression', sub: 'Best balance of size & readability' },
                  { id: 'high', title: 'Less Compression', sub: 'High clarity, moderate size reduction' },
                ].map((lvl) => (
                  <button
                    key={lvl.id}
                    type="button"
                    onClick={() => setCompressQuality(lvl.id)}
                    className={`p-3.5 rounded-xl border text-left cursor-pointer transition-all ${
                      compressQuality === lvl.id
                        ? 'bg-brand-primary/5 border-brand-primary ring-2 ring-brand-primary/15'
                        : 'border-slate-200 dark:border-slate-800 bg-slate-50/60 dark:bg-slate-950'
                    }`}
                  >
                    <div className="font-bold text-slate-900 dark:text-white">{lvl.title}</div>
                    <div className="text-[11px] text-slate-500 mt-0.5">{lvl.sub}</div>
                  </button>
                ))}
              </div>

              <button
                type="button"
                onClick={handleCompressSubmit}
                disabled={processing || !compressFile}
                className="w-full btn-primary py-3 text-xs sm:text-sm font-bold flex items-center justify-center gap-2 rounded-xl cursor-pointer disabled:opacity-50"
              >
                {processing ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" />
                    <span>{progressText || 'Compressing...'}</span>
                  </>
                ) : (
                  <>
                    <Minimize2 className="w-4 h-4" />
                    <span>Compress PDF Now</span>
                  </>
                )}
              </button>
            </div>
          )}

          {/* 5. ROTATE PDF */}
          {activeTool === 'rotate' && (
            <div className="space-y-5">
              <div className="flex items-center justify-between flex-wrap gap-2">
                <div>
                  <h2 className="text-lg font-bold font-display text-slate-900 dark:text-white">Rotate PDF Pages</h2>
                  <p className="text-xs text-slate-500">Rotate individual pages or the whole PDF with live preview — lossless and preserves selectable text.</p>
                </div>
                {rotateFile && (
                  <button
                    type="button"
                    onClick={() => { setRotateFile(null); setRotatePages([]); clearResult(); }}
                    className="text-xs font-semibold text-rose-600 hover:underline cursor-pointer"
                  >
                    Change PDF
                  </button>
                )}
              </div>

              {!rotateFile && (
                <label
                  onDragOver={(e) => e.preventDefault()}
                  onDrop={(e) => {
                    e.preventDefault();
                    if (e.dataTransfer.files?.[0]) handleSelectRotateFile(e.dataTransfer.files[0]);
                  }}
                  className="border-2 border-dashed border-slate-300 dark:border-slate-700 hover:border-brand-primary rounded-2xl p-7 flex flex-col items-center justify-center text-center cursor-pointer bg-slate-50/70 dark:bg-slate-950/50 transition-colors"
                >
                  <RotateCw className="w-8 h-8 text-brand-primary mb-2" />
                  <span className="text-sm font-bold text-slate-800 dark:text-slate-100">
                    Select a PDF file or drag &amp; drop
                  </span>
                  <span className="text-xs text-slate-400 mt-1">Preview &amp; rotate every page individually or all at once</span>
                  <input
                    type="file"
                    accept=".pdf,application/pdf"
                    onChange={(e) => {
                      if (e.target.files?.[0]) handleSelectRotateFile(e.target.files[0]);
                      e.target.value = '';
                    }}
                    className="hidden"
                  />
                </label>
              )}

              {rotateFile && (
                <div className="space-y-4">
                  <div className="flex flex-wrap items-center justify-between gap-2 p-3 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 text-xs">
                    <span className="font-bold text-slate-900 dark:text-white">
                      {rotateFile.name} ({rotateFile.pageCount} pages)
                    </span>
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => rotateAllPages(-90)}
                        className="px-3 py-1.5 rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 font-bold inline-flex items-center gap-1.5 cursor-pointer hover:border-brand-primary"
                      >
                        <RotateCcw className="w-3.5 h-3.5" /> Rotate All Left
                      </button>
                      <button
                        type="button"
                        onClick={() => rotateAllPages(90)}
                        className="px-3 py-1.5 rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 font-bold inline-flex items-center gap-1.5 cursor-pointer hover:border-brand-primary"
                      >
                        <RotateCw className="w-3.5 h-3.5" /> Rotate All Right
                      </button>
                    </div>
                  </div>

                  <div className="grid grid-cols-2 sm:grid-cols-4 md:grid-cols-6 gap-3 max-h-[420px] overflow-y-auto p-1">
                    {rotatePages.map((p, idx) => (
                      <div
                        key={p.pageNum}
                        className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-950 p-2 flex flex-col gap-2"
                      >
                        <div className="w-full aspect-[3/4] rounded-lg bg-slate-100 dark:bg-slate-900 overflow-hidden flex items-center justify-center">
                          {p.thumbUrl ? (
                            <img
                              src={p.thumbUrl}
                              alt={`Page ${p.pageNum}`}
                              style={{ transform: `rotate(${p.deltaDeg}deg)` }}
                              className="w-full h-full object-contain transition-transform duration-200"
                            />
                          ) : (
                            <span className="text-xs font-mono text-slate-400">Page {p.pageNum}</span>
                          )}
                        </div>
                        <div className="flex items-center justify-between text-[11px] font-mono">
                          <span className="font-bold text-slate-600 dark:text-slate-300">
                            P.{p.pageNum} {p.deltaDeg ? `(${p.deltaDeg}°)` : ''}
                          </span>
                          <div className="flex items-center gap-1">
                            <button
                              type="button"
                              onClick={() => rotateSinglePage(idx, -90)}
                              className="p-1 rounded hover:bg-slate-200 dark:hover:bg-slate-800 cursor-pointer"
                              title="Rotate 90° left"
                            >
                              <RotateCcw className="w-3.5 h-3.5" />
                            </button>
                            <button
                              type="button"
                              onClick={() => rotateSinglePage(idx, 90)}
                              className="p-1 rounded hover:bg-slate-200 dark:hover:bg-slate-800 cursor-pointer"
                              title="Rotate 90° right"
                            >
                              <RotateCw className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              <button
                type="button"
                onClick={handleRotateSubmit}
                disabled={processing || !rotateFile}
                className="w-full btn-primary py-3 text-xs sm:text-sm font-bold flex items-center justify-center gap-2 rounded-xl cursor-pointer disabled:opacity-50"
              >
                {processing ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" />
                    <span>{progressText || 'Rotating...'}</span>
                  </>
                ) : (
                  <>
                    <RotateCw className="w-4 h-4" />
                    <span>Save Rotated PDF</span>
                  </>
                )}
              </button>
            </div>
          )}

          {/* Output Result Card */}
          {result && (
            <div className="p-5 rounded-2xl bg-emerald-500/10 border border-emerald-500/25 space-y-4 animate-fade-in">
              <div className="flex items-start justify-between gap-3 flex-wrap">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-xl bg-emerald-500 text-white flex items-center justify-center shrink-0">
                    <CheckCircle2 className="w-5 h-5" />
                  </div>
                  <div>
                    <div className="font-bold text-sm text-slate-900 dark:text-white">{result.filename}</div>
                    <div className="text-xs text-slate-600 dark:text-slate-300 font-mono">
                      Output Size: <strong>{formatBytes(result.size)}</strong>
                      {result.originalSize && result.originalSize > 0 && (
                        <span>
                          {' '}
                          (Input: {formatBytes(result.originalSize)}
                          {result.size < result.originalSize
                            ? ` • Saved ${Math.round(((result.originalSize - result.size) / result.originalSize) * 100)}%`
                            : ''}
                          )
                        </span>
                      )}
                    </div>
                    {result.note && (
                      <div className="text-[11px] text-emerald-700 dark:text-emerald-300 mt-0.5">{result.note}</div>
                    )}
                  </div>
                </div>
                {result.type === 'pdf' && (
                  <a
                    href={result.url}
                    target="_blank"
                    rel="noreferrer"
                    className="px-3 py-1.5 rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-xs font-bold inline-flex items-center gap-1.5 hover:border-brand-primary"
                  >
                    <Eye className="w-3.5 h-3.5" /> Preview PDF
                  </a>
                )}
              </div>

              <div className="flex flex-col sm:flex-row gap-2.5">
                <button
                  type="button"
                  onClick={handleDownloadResult}
                  className="flex-1 btn-primary py-2.5 px-4 text-xs font-bold flex items-center justify-center gap-2 rounded-xl cursor-pointer"
                >
                  <Download className="w-4 h-4" /> Download {result.type === 'zip' ? 'ZIP' : 'PDF'}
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

        {/* Publisher Info & Privacy Section */}
        <section className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div className="p-5 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 space-y-2">
            <div className="w-8 h-8 rounded-lg bg-emerald-500/10 text-emerald-600 flex items-center justify-center">
              <Lock className="w-4 h-4" />
            </div>
            <h3 className="font-bold text-sm text-slate-900 dark:text-white">Zero Server Uploads</h3>
            <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
              Every merge, visual split, rotation, image conversion, and compression runs locally inside your browser. Your documents stay completely private on your device.
            </p>
          </div>
          <div className="p-5 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 space-y-2">
            <div className="w-8 h-8 rounded-lg bg-brand-primary/10 text-brand-primary flex items-center justify-center">
              <Zap className="w-4 h-4" />
            </div>
            <h3 className="font-bold text-sm text-slate-900 dark:text-white">Instant Lab Transfer</h3>
            <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
              Once your PDF is ready, click <strong>Send to Lab PC</strong> to generate a temporary 6-digit PIN and download it on any college computer without logging into personal accounts.
            </p>
          </div>
          <div className="p-5 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 space-y-2">
            <div className="w-8 h-8 rounded-lg bg-amber-500/10 text-amber-600 flex items-center justify-center">
              <AlertTriangle className="w-4 h-4" />
            </div>
            <h3 className="font-bold text-sm text-slate-900 dark:text-white">Smart Size Guard</h3>
            <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
              Unlike basic compressors that bloat vector PDFs, CloudVault compares lossless vs. raster output and automatically picks the smallest valid file.
            </p>
          </div>
        </section>

        {/* Cross-link to Compiler & Blog */}
        <section className="p-6 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
          <div className="space-y-1">
            <h2 className="text-base font-bold font-display text-slate-900 dark:text-white">
              Need to run code or transfer assignments?
            </h2>
            <p className="text-xs text-slate-600 dark:text-slate-400">
              Combine CloudVault PDF Studio with our 6-digit Quick Send bridge and 60+ language Online Compiler.
            </p>
          </div>
          <div className="flex flex-wrap gap-2 shrink-0">
            <Link to="/" className="btn-secondary py-2 px-3.5 text-xs font-bold rounded-xl inline-flex items-center gap-1.5">
              Quick Send <ArrowRight className="w-3.5 h-3.5" />
            </Link>
            <Link to="/compiler" className="btn-primary py-2 px-3.5 text-xs font-bold rounded-xl inline-flex items-center gap-1.5">
              Online Compiler <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>
        </section>
      </main>

      <PublicFooter />
    </div>
  );
};

export default PdfTools;
