export type PhotoCategory =
  | 'الكل'
  | 'مناسبات وفعاليات'
  | 'معالم وعمارة'
  | 'تصوير جوي'
  | 'توثيق ومجتمع'
  | 'طبيعة';

export type AssignableCategory = Exclude<PhotoCategory, 'الكل'>;

export type ViewMode = 'photos' | 'albums';

export interface ExifMetadata {
  camera: string;
  lens: string;
  aperture: string;
  shutterSpeed: string;
  iso: string;
  dimensions: string;
}

export interface PhotoItem {
  id: string;
  accessionCode: string;
  title: string;
  description: string;
  imageUrl: string;
  category: AssignableCategory;
  album: string;
  date: string;
  isoDate: string;
  location: string;
  photographer: string;
  tags: string[];
  views: number;
  downloads: number;
  featured?: boolean;
  aspectClass?: string;
  imageFilterClass?: string;
  objectPositionClass?: string;
  canvasFilter?: string;
  exif: ExifMetadata;
}

export interface AlbumSummary {
  name: string;
  coverPhoto: PhotoItem;
  photos: PhotoItem[];
  primaryCategory: AssignableCategory;
  latestDate: string;
  location: string;
  totalViews: number;
  totalDownloads: number;
}
