import { useEffect, useRef, useState } from 'react';
import type { ChangeEvent, DragEvent, FormEvent } from 'react';
import { ImagePlus, Link2, Upload, X } from 'lucide-react';
import type { AssignableCategory, PhotoItem } from '../types/gallery';
import { ASSIGNABLE_CATEGORIES, formatArabicDateFromIso } from '../data/samplePhotos';
import { ResilientImage } from './ResilientImage';

interface UploadDrawerProps {
  isOpen: boolean;
  existingAlbums: string[];
  onClose: () => void;
  onAddPhoto: (photo: PhotoItem) => void;
}

const NEW_ALBUM_SENTINEL = '__NEW_ALBUM__';

export function UploadDrawer({
  isOpen,
  existingAlbums,
  onClose,
  onAddPhoto,
}: UploadDrawerProps) {
  const [sourceMode, setSourceMode] = useState<'file' | 'url'>('file');
  const [previewUrl, setPreviewUrl] = useState('');
  const [urlInput, setUrlInput] = useState('');
  const [detectedDimensions, setDetectedDimensions] = useState('4000 × 3000');
  const [isDragging, setIsDragging] = useState(false);

  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [category, setCategory] = useState<AssignableCategory>('معالم وعمارة');
  const [albumChoice, setAlbumChoice] = useState<string>(
    existingAlbums[0] ?? 'العمارة الإسلامية والمقدسات'
  );
  const [newAlbumName, setNewAlbumName] = useState('');
  const [photographer, setPhotographer] = useState('');
  const [location, setLocation] = useState('كربلاء المقدسة');
  const [tagsInput, setTagsInput] = useState('');
  const [featured, setFeatured] = useState(false);

  // EXIF fields
  const [camera, setCamera] = useState('Canon EOS R5');
  const [lens, setLens] = useState('RF 24-70mm f/2.8L');
  const [aperture, setAperture] = useState('f/2.8');
  const [shutterSpeed, setShutterSpeed] = useState('1/250s');
  const [iso, setIso] = useState('ISO 200');

  const [errorMsg, setErrorMsg] = useState('');
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    if (!isOpen) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const inspectDimensions = (src: string) => {
    const img = new Image();
    img.onload = () => {
      if (img.naturalWidth && img.naturalHeight) {
        setDetectedDimensions(`${img.naturalWidth} × ${img.naturalHeight}`);
      }
    };
    img.src = src;
  };

  const readLocalFile = (file: File) => {
    if (!file.type.startsWith('image/')) {
      setErrorMsg('يرجى اختيار ملف صورة صالح (JPG, PNG, WEBP).');
      return;
    }
    setErrorMsg('');
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        setPreviewUrl(reader.result);
        inspectDimensions(reader.result);
      }
    };
    reader.readAsDataURL(file);
  };

  const handleFileChange = (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) readLocalFile(file);
  };

  const handleDrop = (e: DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setIsDragging(false);
    const file = e.dataTransfer.files?.[0];
    if (file) readLocalFile(file);
  };

  const handleUrlChange = (val: string) => {
    setUrlInput(val);
    setErrorMsg('');
    const trimmed = val.trim();
    if (trimmed.startsWith('http://') || trimmed.startsWith('https://') || trimmed.startsWith('data:image/')) {
      setPreviewUrl(trimmed);
      inspectDimensions(trimmed);
    } else if (!trimmed) {
      setPreviewUrl('');
    }
  };

  const resetForm = () => {
    setPreviewUrl('');
    setUrlInput('');
    setTitle('');
    setDescription('');
    setPhotographer('');
    setTagsInput('');
    setNewAlbumName('');
    setFeatured(false);
    setErrorMsg('');
    if (fileInputRef.current) fileInputRef.current.value = '';
  };

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    const effectiveImageUrl = sourceMode === 'url' ? urlInput.trim() : previewUrl;

    if (!effectiveImageUrl) {
      setErrorMsg('يرجى رفع صورة من جهازك أو إدخال رابط صورة صالح.');
      return;
    }
    if (!title.trim()) {
      setErrorMsg('يرجى إدخال عنوان عربي للصورة.');
      return;
    }

    const finalAlbum =
      albumChoice === NEW_ALBUM_SENTINEL
        ? newAlbumName.trim() || 'ألبوم إضافات جديدة'
        : albumChoice;

    const nowIso = new Date().toISOString().slice(0, 10);
    const randomNum = Math.floor(200 + Math.random() * 799);
    const parsedTags = tagsInput
      .split(/[،,]/)
      .map((t) => t.trim().replace(/^#/, ''))
      .filter(Boolean);

    const newItem: PhotoItem = {
      id: `user-${Date.now()}`,
      accessionCode: `ARC-${nowIso.slice(0, 4)}-0${randomNum}`,
      title: title.trim(),
      description:
        description.trim() ||
        'صورة فوتوغرافية مضافة حديثاً إلى الأرشيف الرقمي المؤسسي.',
      imageUrl: effectiveImageUrl,
      category,
      album: finalAlbum,
      date: formatArabicDateFromIso(nowIso),
      isoDate: nowIso,
      location: location.trim() || 'كربلاء المقدسة',
      photographer: photographer.trim() || 'فريق التوثيق الفوتوغرافي',
      tags: parsedTags.length > 0 ? parsedTags : [category, finalAlbum],
      views: 1,
      downloads: 0,
      featured,
      aspectClass: 'aspect-[4/3]',
      exif: {
        camera: camera.trim() || 'غير محدد',
        lens: lens.trim() || 'غير محدد',
        aperture: aperture.trim() || 'f/2.8',
        shutterSpeed: shutterSpeed.trim() || '1/250s',
        iso: iso.trim() || 'ISO 200',
        dimensions: detectedDimensions,
      },
    };

    onAddPhoto(newItem);
    resetForm();
    onClose();
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="إضافة صورة أو ألبوم جديد"
      className="fixed inset-0 z-50 flex justify-end bg-slate-950/70 backdrop-blur-xs"
      onClick={onClose}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="flex h-full w-full max-w-xl flex-col bg-white text-slate-900 shadow-2xl dark:border-r dark:border-slate-800 dark:bg-[#0E1620] dark:text-slate-100"
      >
        {/* Drawer Header */}
        <div className="flex items-center justify-between border-b border-slate-200 px-5 py-4 dark:border-slate-800 sm:px-6">
          <div>
            <h2 className="font-display text-lg font-bold text-slate-950 dark:text-white">
              إضافة صورة / ألبوم إلى الأرشيف
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              أضف لقطة جديدة مع بياناتها التوثيقية وتظهر فوراً في المعرض.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="إغلاق نافذة الإضافة"
            className="flex h-10 w-10 items-center justify-center rounded-lg text-slate-500 transition-colors hover:bg-slate-100 hover:text-slate-900 dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-white"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Scrollable Form Content */}
        <form onSubmit={handleSubmit} className="flex-1 overflow-y-auto px-5 py-5 sm:px-6">
          {/* Source Mode Switcher */}
          <div className="grid grid-cols-2 gap-1 rounded-lg border border-slate-200 bg-slate-100 p-1 dark:border-slate-800 dark:bg-[#0B1117]">
            <button
              type="button"
              onClick={() => {
                setSourceMode('file');
                setErrorMsg('');
              }}
              className={`inline-flex h-9 items-center justify-center gap-2 rounded-md text-xs sm:text-sm font-semibold transition-colors ${
                sourceMode === 'file'
                  ? 'bg-white text-emerald-900 shadow-xs dark:bg-slate-800 dark:text-amber-300'
                  : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-200'
              }`}
            >
              <Upload className="h-4 w-4" aria-hidden="true" />
              <span>رفع ملف محلي</span>
            </button>

            <button
              type="button"
              onClick={() => {
                setSourceMode('url');
                setErrorMsg('');
              }}
              className={`inline-flex h-9 items-center justify-center gap-2 rounded-md text-xs sm:text-sm font-semibold transition-colors ${
                sourceMode === 'url'
                  ? 'bg-white text-emerald-900 shadow-xs dark:bg-slate-800 dark:text-amber-300'
                  : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-200'
              }`}
            >
              <Link2 className="h-4 w-4" aria-hidden="true" />
              <span>رابط صورة مباشر</span>
            </button>
          </div>

          {/* Image Input Area */}
          <div className="mt-4">
            {sourceMode === 'file' ? (
              <div
                onDragOver={(e) => {
                  e.preventDefault();
                  setIsDragging(true);
                }}
                onDragLeave={() => setIsDragging(false)}
                onDrop={handleDrop}
                onClick={() => fileInputRef.current?.click()}
                role="button"
                tabIndex={0}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    fileInputRef.current?.click();
                  }
                }}
                className={`flex cursor-pointer flex-col items-center justify-center rounded-xl border border-dashed p-5 text-center transition-colors ${
                  isDragging
                    ? 'border-emerald-700 bg-emerald-50/60 dark:border-amber-400 dark:bg-amber-400/10'
                    : 'border-slate-300 bg-slate-50/70 hover:border-emerald-700/60 dark:border-slate-700 dark:bg-[#0B1117]/80 dark:hover:border-amber-400/50'
                }`}
              >
                <input
                  ref={fileInputRef}
                  type="file"
                  accept="image/*"
                  onChange={handleFileChange}
                  className="hidden"
                />
                <ImagePlus className="h-7 w-7 text-emerald-800 dark:text-amber-300" aria-hidden="true" />
                <p className="mt-2 text-sm font-semibold text-slate-800 dark:text-slate-200">
                  اسحب الصورة وأفلتها هنا أو انقر للاختيار
                </p>
                <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                  يدعم JPG, PNG, WEBP — معاينة فورية داخل المتصفح
                </p>
              </div>
            ) : (
              <div>
                <label
                  htmlFor="photo-url-input"
                  className="block text-xs font-semibold text-slate-700 dark:text-slate-300"
                >
                  رابط الصورة (URL)
                </label>
                <input
                  id="photo-url-input"
                  type="url"
                  dir="ltr"
                  value={urlInput}
                  onChange={(e) => handleUrlChange(e.target.value)}
                  placeholder="https://example.com/photo.jpg"
                  className="mt-1.5 h-10 w-full rounded-lg border border-slate-300 bg-white px-3 text-sm text-slate-900 placeholder:text-slate-400 focus:border-emerald-700 focus:outline-none focus:ring-2 focus:ring-emerald-700/20 dark:border-slate-700 dark:bg-[#0B1117] dark:text-slate-100 dark:focus:border-amber-400"
                />
              </div>
            )}

            {/* Live Image Preview */}
            {previewUrl && (
              <div className="mt-3 overflow-hidden rounded-lg border border-slate-200 bg-slate-950 dark:border-slate-800">
                <div className="relative aspect-[16/9] w-full">
                  <ResilientImage
                    src={previewUrl}
                    alt="معاينة الصورة المختارة"
                    className="h-full w-full object-cover"
                  />
                  <span
                    dir="ltr"
                    className="absolute bottom-2 left-2 rounded bg-slate-950/75 px-2 py-0.5 font-mono text-[11px] text-slate-200 tabular-nums"
                  >
                    {detectedDimensions}
                  </span>
                </div>
              </div>
            )}
          </div>

          {errorMsg && (
            <p
              role="alert"
              className="mt-4 rounded-lg border border-red-300 bg-red-50 px-3.5 py-2.5 text-xs font-medium text-red-800 dark:border-red-900/70 dark:bg-red-950/40 dark:text-red-300"
            >
              {errorMsg}
            </p>
          )}

          {/* Core Archival Fields */}
          <div className="mt-5 space-y-4">
            <div>
              <label
                htmlFor="photo-title"
                className="block text-xs font-semibold text-slate-700 dark:text-slate-300"
              >
                عنوان الصورة <span className="text-red-600 dark:text-amber-400">*</span>
              </label>
              <input
                id="photo-title"
                type="text"
                required
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="مثال: إشراقة الفجر فوق الصحن الشريف"
                className="mt-1.5 h-10 w-full rounded-lg border border-slate-300 bg-white px-3 text-sm text-slate-900 placeholder:text-slate-400 focus:border-emerald-700 focus:outline-none focus:ring-2 focus:ring-emerald-700/20 dark:border-slate-700 dark:bg-[#0B1117] dark:text-slate-100 dark:focus:border-amber-400"
              />
            </div>

            <div>
              <label
                htmlFor="photo-desc"
                className="block text-xs font-semibold text-slate-700 dark:text-slate-300"
              >
                الوصف التوثيقي
              </label>
              <textarea
                id="photo-desc"
                rows={2}
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="نبذة موجزة عن المناسبة أو المعلم وتفاصيل اللقطة..."
                className="mt-1.5 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:border-emerald-700 focus:outline-none focus:ring-2 focus:ring-emerald-700/20 dark:border-slate-700 dark:bg-[#0B1117] dark:text-slate-100 dark:focus:border-amber-400"
              />
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <label
                  htmlFor="photo-category"
                  className="block text-xs font-semibold text-slate-700 dark:text-slate-300"
                >
                  التصنيف
                </label>
                <select
                  id="photo-category"
                  value={category}
                  onChange={(e) => setCategory(e.target.value as AssignableCategory)}
                  className="mt-1.5 h-10 w-full rounded-lg border border-slate-300 bg-white px-3 text-sm text-slate-900 focus:border-emerald-700 focus:outline-none focus:ring-2 focus:ring-emerald-700/20 dark:border-slate-700 dark:bg-[#0B1117] dark:text-slate-100 dark:focus:border-amber-400"
                >
                  {ASSIGNABLE_CATEGORIES.map((cat) => (
                    <option key={cat} value={cat}>
                      {cat}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label
                  htmlFor="photo-album"
                  className="block text-xs font-semibold text-slate-700 dark:text-slate-300"
                >
                  الألبوم
                </label>
                <select
                  id="photo-album"
                  value={albumChoice}
                  onChange={(e) => setAlbumChoice(e.target.value)}
                  className="mt-1.5 h-10 w-full rounded-lg border border-slate-300 bg-white px-3 text-sm text-slate-900 focus:border-emerald-700 focus:outline-none focus:ring-2 focus:ring-emerald-700/20 dark:border-slate-700 dark:bg-[#0B1117] dark:text-slate-100 dark:focus:border-amber-400"
                >
                  {existingAlbums.map((alb) => (
                    <option key={alb} value={alb}>
                      {alb}
                    </option>
                  ))}
                  <option value={NEW_ALBUM_SENTINEL}>+ إنشاء ألبوم جديد...</option>
                </select>
              </div>
            </div>

            {albumChoice === NEW_ALBUM_SENTINEL && (
              <div>
                <label
                  htmlFor="new-album-name"
                  className="block text-xs font-semibold text-slate-700 dark:text-slate-300"
                >
                  اسم الألبوم الجديد
                </label>
                <input
                  id="new-album-name"
                  type="text"
                  value={newAlbumName}
                  onChange={(e) => setNewAlbumName(e.target.value)}
                  placeholder="مثال: توثيق موسم الزيارة الأربعينية"
                  className="mt-1.5 h-10 w-full rounded-lg border border-slate-300 bg-white px-3 text-sm text-slate-900 placeholder:text-slate-400 focus:border-emerald-700 focus:outline-none focus:ring-2 focus:ring-emerald-700/20 dark:border-slate-700 dark:bg-[#0B1117] dark:text-slate-100 dark:focus:border-amber-400"
                />
              </div>
            )}

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <label
                  htmlFor="photo-photographer"
                  className="block text-xs font-semibold text-slate-700 dark:text-slate-300"
                >
                  اسم المصور
                </label>
                <input
                  id="photo-photographer"
                  type="text"
                  value={photographer}
                  onChange={(e) => setPhotographer(e.target.value)}
                  placeholder="مثال: أحمد الحسيني"
                  className="mt-1.5 h-10 w-full rounded-lg border border-slate-300 bg-white px-3 text-sm text-slate-900 placeholder:text-slate-400 focus:border-emerald-700 focus:outline-none focus:ring-2 focus:ring-emerald-700/20 dark:border-slate-700 dark:bg-[#0B1117] dark:text-slate-100 dark:focus:border-amber-400"
                />
              </div>

              <div>
                <label
                  htmlFor="photo-location"
                  className="block text-xs font-semibold text-slate-700 dark:text-slate-300"
                >
                  الموقع
                </label>
                <input
                  id="photo-location"
                  type="text"
                  value={location}
                  onChange={(e) => setLocation(e.target.value)}
                  placeholder="كربلاء المقدسة"
                  className="mt-1.5 h-10 w-full rounded-lg border border-slate-300 bg-white px-3 text-sm text-slate-900 placeholder:text-slate-400 focus:border-emerald-700 focus:outline-none focus:ring-2 focus:ring-emerald-700/20 dark:border-slate-700 dark:bg-[#0B1117] dark:text-slate-100 dark:focus:border-amber-400"
                />
              </div>
            </div>

            <div>
              <label
                htmlFor="photo-tags"
                className="block text-xs font-semibold text-slate-700 dark:text-slate-300"
              >
                الوسوم (مفصولة بفاصلة)
              </label>
              <input
                id="photo-tags"
                type="text"
                value={tagsInput}
                onChange={(e) => setTagsInput(e.target.value)}
                placeholder="عمارة، شفق، كربلاء، تراث"
                className="mt-1.5 h-10 w-full rounded-lg border border-slate-300 bg-white px-3 text-sm text-slate-900 placeholder:text-slate-400 focus:border-emerald-700 focus:outline-none focus:ring-2 focus:ring-emerald-700/20 dark:border-slate-700 dark:bg-[#0B1117] dark:text-slate-100 dark:focus:border-amber-400"
              />
            </div>

            {/* Camera EXIF Metadata Section */}
            <div className="border-t border-slate-200 pt-4 dark:border-slate-800">
              <h3 className="font-display text-sm font-bold text-slate-900 dark:text-slate-100">
                بيانات الكاميرا (EXIF)
              </h3>
              <div className="mt-3 grid grid-cols-2 gap-3">
                <div>
                  <label htmlFor="exif-camera" className="block text-[11px] text-slate-500 dark:text-slate-400">
                    الكاميرا
                  </label>
                  <input
                    id="exif-camera"
                    type="text"
                    dir="ltr"
                    value={camera}
                    onChange={(e) => setCamera(e.target.value)}
                    className="mt-1 h-9 w-full rounded-md border border-slate-300 bg-white px-2.5 font-mono text-xs text-slate-900 focus:border-emerald-700 focus:outline-none dark:border-slate-700 dark:bg-[#0B1117] dark:text-slate-100 dark:focus:border-amber-400"
                  />
                </div>
                <div>
                  <label htmlFor="exif-lens" className="block text-[11px] text-slate-500 dark:text-slate-400">
                    العدسة
                  </label>
                  <input
                    id="exif-lens"
                    type="text"
                    dir="ltr"
                    value={lens}
                    onChange={(e) => setLens(e.target.value)}
                    className="mt-1 h-9 w-full rounded-md border border-slate-300 bg-white px-2.5 font-mono text-xs text-slate-900 focus:border-emerald-700 focus:outline-none dark:border-slate-700 dark:bg-[#0B1117] dark:text-slate-100 dark:focus:border-amber-400"
                  />
                </div>
                <div>
                  <label htmlFor="exif-aperture" className="block text-[11px] text-slate-500 dark:text-slate-400">
                    فتحة العدسة
                  </label>
                  <input
                    id="exif-aperture"
                    type="text"
                    dir="ltr"
                    value={aperture}
                    onChange={(e) => setAperture(e.target.value)}
                    className="mt-1 h-9 w-full rounded-md border border-slate-300 bg-white px-2.5 font-mono text-xs text-slate-900 focus:border-emerald-700 focus:outline-none dark:border-slate-700 dark:bg-[#0B1117] dark:text-slate-100 dark:focus:border-amber-400"
                  />
                </div>
                <div>
                  <label htmlFor="exif-shutter" className="block text-[11px] text-slate-500 dark:text-slate-400">
                    سرعة الغالق
                  </label>
                  <input
                    id="exif-shutter"
                    type="text"
                    dir="ltr"
                    value={shutterSpeed}
                    onChange={(e) => setShutterSpeed(e.target.value)}
                    className="mt-1 h-9 w-full rounded-md border border-slate-300 bg-white px-2.5 font-mono text-xs text-slate-900 focus:border-emerald-700 focus:outline-none dark:border-slate-700 dark:bg-[#0B1117] dark:text-slate-100 dark:focus:border-amber-400"
                  />
                </div>
                <div className="col-span-2 sm:col-span-1">
                  <label htmlFor="exif-iso" className="block text-[11px] text-slate-500 dark:text-slate-400">
                    ISO
                  </label>
                  <input
                    id="exif-iso"
                    type="text"
                    dir="ltr"
                    value={iso}
                    onChange={(e) => setIso(e.target.value)}
                    className="mt-1 h-9 w-full rounded-md border border-slate-300 bg-white px-2.5 font-mono text-xs text-slate-900 focus:border-emerald-700 focus:outline-none dark:border-slate-700 dark:bg-[#0B1117] dark:text-slate-100 dark:focus:border-amber-400"
                  />
                </div>
              </div>
            </div>

            <label className="flex cursor-pointer items-center gap-2.5 pt-1 text-sm text-slate-700 dark:text-slate-300">
              <input
                type="checkbox"
                checked={featured}
                onChange={(e) => setFeatured(e.target.checked)}
                className="h-4 w-4 rounded border-slate-300 text-emerald-800 focus:ring-emerald-700 dark:border-slate-700 dark:bg-slate-900 dark:text-amber-500"
              />
              <span>إبراز الصورة ضمن شريط المختارات الرئيسي</span>
            </label>
          </div>

          {/* Sticky Footer Buttons */}
          <div className="mt-6 flex items-center justify-end gap-3 border-t border-slate-200 pt-4 dark:border-slate-800">
            <button
              type="button"
              onClick={onClose}
              className="h-10 rounded-lg border border-slate-300 px-4 text-sm font-medium text-slate-700 transition-colors hover:bg-slate-100 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800"
            >
              إلغاء
            </button>
            <button
              type="submit"
              className="h-10 rounded-lg bg-emerald-800 px-5 text-sm font-semibold text-white transition-colors hover:bg-emerald-900 dark:bg-amber-500 dark:text-slate-950 dark:hover:bg-amber-400"
            >
              حفظ وإضافة للمعرض
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
