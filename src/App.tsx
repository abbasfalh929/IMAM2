/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useEffect, useMemo, useRef, useState } from 'react';
import { CheckCircle2 } from 'lucide-react';
import type { PhotoCategory, PhotoItem, ViewMode } from './types/gallery';
import { INITIAL_PHOTOS, PHOTO_CATEGORIES, buildAlbums } from './data/samplePhotos';
import { Header } from './components/Header';
import { HeroShowcase } from './components/HeroShowcase';
import { ArchiveToolbar } from './components/ArchiveToolbar';
import { PhotoGrid } from './components/PhotoGrid';
import { AlbumsView } from './components/AlbumsView';
import { LightboxModal } from './components/LightboxModal';
import { UploadDrawer } from './components/UploadDrawer';
import { Footer } from './components/Footer';
import { OfflineIndicator } from './components/OfflineIndicator';
import { copyTextToClipboard, downloadPhotoAsset } from './utils/imageExport';

const STORAGE_USER_PHOTOS_KEY = 'arabic_photo_archive_user_items_v1';
const STORAGE_THEME_KEY = 'arabic_photo_archive_theme_v1';

function loadInitialPhotos(): PhotoItem[] {
  try {
    const raw = window.localStorage.getItem(STORAGE_USER_PHOTOS_KEY);
    if (!raw) return INITIAL_PHOTOS;
    const parsed = JSON.parse(raw);
    if (Array.isArray(parsed) && parsed.length > 0) {
      return [...parsed, ...INITIAL_PHOTOS];
    }
  } catch {
    // Ignore malformed storage
  }
  return INITIAL_PHOTOS;
}

export default function App() {
  const [isDark, setIsDark] = useState<boolean>(() => {
    try {
      const saved = window.localStorage.getItem(STORAGE_THEME_KEY);
      if (saved === 'light') return false;
      if (saved === 'dark') return true;
    } catch {
      // Fallback to dark institutional default
    }
    return true;
  });

  const [photos, setPhotos] = useState<PhotoItem[]>(loadInitialPhotos);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<PhotoCategory>('الكل');
  const [viewMode, setViewMode] = useState<ViewMode>('photos');
  const [selectedAlbum, setSelectedAlbum] = useState<string | null>(null);
  const [selectedTag, setSelectedTag] = useState<string | null>(null);

  const [activePhotoId, setActivePhotoId] = useState<string | null>(null);
  const [isUploadOpen, setIsUploadOpen] = useState(false);
  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const toastTimerRef = useRef<number | null>(null);

  // Sync `.dark` class on <html>
  useEffect(() => {
    const root = document.documentElement;
    if (isDark) {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
    try {
      window.localStorage.setItem(STORAGE_THEME_KEY, isDark ? 'dark' : 'light');
    } catch {
      // Ignore storage restrictions
    }
  }, [isDark]);

  // Open shared deep-link `?photo=<id>` on initial mount if present
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const sharedId = params.get('photo');
    if (sharedId && photos.some((p) => p.id === sharedId)) {
      setActivePhotoId(sharedId);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const showToast = (msg: string) => {
    setToastMessage(msg);
    if (toastTimerRef.current) {
      window.clearTimeout(toastTimerRef.current);
    }
    toastTimerRef.current = window.setTimeout(() => {
      setToastMessage(null);
    }, 3000);
  };

  // Persist user-added photos cleanly
  const saveUserPhotoToStorage = (newPhoto: PhotoItem) => {
    try {
      const existingRaw = window.localStorage.getItem(STORAGE_USER_PHOTOS_KEY);
      const existing: PhotoItem[] = existingRaw ? JSON.parse(existingRaw) : [];
      const next = [newPhoto, ...existing].slice(0, 12);
      window.localStorage.setItem(STORAGE_USER_PHOTOS_KEY, JSON.stringify(next));
    } catch {
      // LocalStorage quota might be reached for huge base64 images; keep in memory gracefully
    }
  };

  // Filter logic for Search, Category, Album, and Tag
  const filteredPhotos = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return photos.filter((photo) => {
      if (selectedCategory !== 'الكل' && photo.category !== selectedCategory) {
        return false;
      }
      if (selectedAlbum && photo.album !== selectedAlbum) {
        return false;
      }
      if (selectedTag && !photo.tags.includes(selectedTag)) {
        return false;
      }
      if (!q) return true;

      const haystack = [
        photo.title,
        photo.description,
        photo.photographer,
        photo.location,
        photo.album,
        photo.category,
        photo.accessionCode,
        ...photo.tags,
      ]
        .join(' ')
        .toLowerCase();

      return haystack.includes(q);
    });
  }, [photos, searchQuery, selectedCategory, selectedAlbum, selectedTag]);

  // Category counts reflecting current search/album/tag context
  const categoryCounts = useMemo(() => {
    const counts = {} as Record<PhotoCategory, number>;
    for (const cat of PHOTO_CATEGORIES) {
      counts[cat] = 0;
    }
    const q = searchQuery.trim().toLowerCase();
    for (const photo of photos) {
      if (selectedAlbum && photo.album !== selectedAlbum) continue;
      if (selectedTag && !photo.tags.includes(selectedTag)) continue;
      if (q) {
        const haystack = [
          photo.title,
          photo.description,
          photo.photographer,
          photo.location,
          photo.album,
          photo.category,
          ...photo.tags,
        ]
          .join(' ')
          .toLowerCase();
        if (!haystack.includes(q)) continue;
      }
      counts['الكل'] += 1;
      counts[photo.category] = (counts[photo.category] ?? 0) + 1;
    }
    return counts;
  }, [photos, searchQuery, selectedAlbum, selectedTag]);

  const featuredPhotos = useMemo(() => {
    const marked = photos.filter((p) => p.featured);
    return marked.length > 0 ? marked : photos.slice(0, 4);
  }, [photos]);

  const allAlbums = useMemo(() => buildAlbums(photos), [photos]);
  const filteredAlbums = useMemo(() => buildAlbums(filteredPhotos), [filteredPhotos]);
  const existingAlbumNames = useMemo(() => allAlbums.map((a) => a.name), [allAlbums]);

  // Lightbox active photo lookup (navigates within filtered list if present, else full catalog)
  const lightboxList = useMemo(() => {
    if (!activePhotoId) return filteredPhotos;
    if (filteredPhotos.some((p) => p.id === activePhotoId)) {
      return filteredPhotos;
    }
    return photos;
  }, [activePhotoId, filteredPhotos, photos]);

  const activePhotoIndex = useMemo(
    () => lightboxList.findIndex((p) => p.id === activePhotoId),
    [lightboxList, activePhotoId]
  );

  const activePhoto = activePhotoIndex >= 0 ? lightboxList[activePhotoIndex] : null;

  const handleOpenPhoto = (photo: PhotoItem) => {
    setActivePhotoId(photo.id);
    setPhotos((prev) =>
      prev.map((item) =>
        item.id === photo.id ? { ...item, views: item.views + 1 } : item
      )
    );
  };

  const handleLightboxPrev = () => {
    if (lightboxList.length <= 1 || activePhotoIndex < 0) return;
    const nextIdx = (activePhotoIndex - 1 + lightboxList.length) % lightboxList.length;
    handleOpenPhoto(lightboxList[nextIdx]);
  };

  const handleLightboxNext = () => {
    if (lightboxList.length <= 1 || activePhotoIndex < 0) return;
    const nextIdx = (activePhotoIndex + 1) % lightboxList.length;
    handleOpenPhoto(lightboxList[nextIdx]);
  };

  const handleDownload = async (photo: PhotoItem) => {
    await downloadPhotoAsset(photo);
    setPhotos((prev) =>
      prev.map((item) =>
        item.id === photo.id ? { ...item, downloads: item.downloads + 1 } : item
      )
    );
    showToast(`بدأ تحميل الصورة (${photo.accessionCode})`);
  };

  const handleShare = async (photo: PhotoItem) => {
    const url = new URL(window.location.href);
    url.searchParams.set('photo', photo.id);
    const copied = await copyTextToClipboard(url.toString());
    showToast(
      copied
        ? 'تم نسخ رابط الصورة إلى الحافظة بنجاح'
        : 'تعذر النسخ التلقائي — يمكنك نسخ الرابط من شريط العنوان'
    );
  };

  const handleAddPhoto = (newPhoto: PhotoItem) => {
    setPhotos((prev) => [newPhoto, ...prev]);
    saveUserPhotoToStorage(newPhoto);
    setSelectedCategory('الكل');
    setSelectedAlbum(null);
    setSelectedTag(null);
    setSearchQuery('');
    setViewMode('photos');
    showToast(`تمت إضافة "${newPhoto.title}" إلى الأرشيف بنجاح`);
  };

  const scrollToWorkspace = () => {
    document
      .getElementById('archive-workspace')
      ?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  const scrollToHero = () => {
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleOpenAlbum = (albumName: string) => {
    setSelectedAlbum(albumName);
    setViewMode('photos');
    scrollToWorkspace();
  };

  const handleSelectTag = (tag: string) => {
    setSelectedTag(tag);
    setViewMode('photos');
    scrollToWorkspace();
  };

  const handleResetFilters = () => {
    setSearchQuery('');
    setSelectedCategory('الكل');
    setSelectedAlbum(null);
    setSelectedTag(null);
  };

  const totalViews = useMemo(
    () => photos.reduce((sum, p) => sum + p.views, 0),
    [photos]
  );
  const totalDownloads = useMemo(
    () => photos.reduce((sum, p) => sum + p.downloads, 0),
    [photos]
  );

  return (
    <div className="min-h-screen flex flex-col bg-[#F7F6F2] text-slate-900 transition-colors duration-200 dark:bg-[#0B1117] dark:text-slate-100">
      <Header
        isDark={isDark}
        onToggleTheme={() => setIsDark((prev) => !prev)}
        viewMode={viewMode}
        onNavigateView={(mode) => {
          setViewMode(mode);
          if (mode === 'albums') {
            setSelectedAlbum(null);
          }
          scrollToWorkspace();
        }}
        onScrollToHero={scrollToHero}
        onOpenUpload={() => setIsUploadOpen(true)}
      />

      <main className="flex-1">
        <HeroShowcase
          featuredPhotos={featuredPhotos}
          onQuickView={handleOpenPhoto}
          onSelectAlbum={handleOpenAlbum}
        />

        <ArchiveToolbar
          searchQuery={searchQuery}
          onSearchChange={setSearchQuery}
          selectedCategory={selectedCategory}
          onSelectCategory={(cat) => {
            setSelectedCategory(cat);
          }}
          categoryCounts={categoryCounts}
          viewMode={viewMode}
          onChangeViewMode={(mode) => {
            setViewMode(mode);
            if (mode === 'albums') {
              setSelectedAlbum(null);
            }
          }}
          selectedAlbum={selectedAlbum}
          onClearAlbum={() => setSelectedAlbum(null)}
          selectedTag={selectedTag}
          onClearTag={() => setSelectedTag(null)}
          totalFilteredCount={filteredPhotos.length}
        />

        {/* Main Gallery / Albums Canvas */}
        <section
          aria-label={viewMode === 'photos' ? 'معرض الصور الفوتوغرافية' : 'ألبومات الأرشيف'}
          className="mx-auto max-w-[1440px] px-4 py-8 sm:px-6 lg:px-10 lg:py-10"
        >
          {viewMode === 'photos' ? (
            <PhotoGrid
              photos={filteredPhotos}
              onOpenPhoto={handleOpenPhoto}
              onQuickDownload={handleDownload}
              onResetFilters={handleResetFilters}
            />
          ) : (
            <AlbumsView albums={filteredAlbums} onOpenAlbum={handleOpenAlbum} />
          )}
        </section>
      </main>

      <Footer
        totalPhotos={photos.length}
        totalAlbums={allAlbums.length}
        totalViews={totalViews}
        totalDownloads={totalDownloads}
        onSelectCategory={(cat) => {
          setSelectedCategory(cat);
          setSelectedAlbum(null);
          setViewMode('photos');
          scrollToWorkspace();
        }}
      />

      {/* Full-Screen Lightbox Viewer */}
      <LightboxModal
        photo={activePhoto}
        currentIndex={activePhotoIndex}
        totalCount={lightboxList.length}
        onClose={() => setActivePhotoId(null)}
        onPrev={handleLightboxPrev}
        onNext={handleLightboxNext}
        onDownload={handleDownload}
        onShare={handleShare}
        onSelectAlbum={handleOpenAlbum}
        onSelectTag={handleSelectTag}
      />

      {/* Admin / Upload Slide-Over Drawer */}
      <UploadDrawer
        isOpen={isUploadOpen}
        existingAlbums={existingAlbumNames}
        onClose={() => setIsUploadOpen(false)}
        onAddPhoto={handleAddPhoto}
      />

      {/* Accessible Notification Toast */}
      {toastMessage && (
        <div
          role="status"
          aria-live="polite"
          className="fixed bottom-5 right-5 z-50 flex max-w-sm items-center gap-2.5 rounded-lg border border-emerald-700/30 bg-slate-900 px-4 py-3 text-sm font-medium text-white shadow-xl dark:border-amber-400/35 dark:bg-[#131E2A]"
        >
          <CheckCircle2 className="h-4.5 w-4.5 shrink-0 text-emerald-400 dark:text-amber-400" aria-hidden="true" />
          <span>{toastMessage}</span>
        </div>
      )}

      <OfflineIndicator />
    </div>
  );
}
