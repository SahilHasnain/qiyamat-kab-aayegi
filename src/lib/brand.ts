import Constants from 'expo-constants';

import addawlatulBrand from '../../brands/addawlatul-makkiyyah/brand.json';
import ikhteyarateBrand from '../../brands/ikhteyarate-mustafa/brand.json';
import qiyamatBrand from '../../brands/qiyamat-kab-aayegi/brand.json';

type Palette = typeof qiyamatBrand.palette;

export type BrandConfig = {
  id: string;
  app: {
    name: string;
    slug: string;
    scheme: string;
    packageId?: string;
    versionCode?: number;
    easProjectId?: string;
  };
  assets: Record<string, string>;
  splash: {
    backgroundColor: string;
    imageWidth: number;
  };
  storageNamespace: string;
  ui: {
    tagline: string;
    homeDescription: string;
    aboutDescription: string;
    searchSuggestions: string[];
    featuredTopicIds?: number[];
  };
  palette: Palette;
};

const catalog: Record<string, BrandConfig> = {
  'addawlatul-makkiyyah': addawlatulBrand as BrandConfig,
  'ikhteyarate-mustafa': ikhteyarateBrand as BrandConfig,
  'qiyamat-kab-aayegi': qiyamatBrand as BrandConfig,
};

type ExpoExtra = {
  projectId?: string;
  projectIds?: string[];
  brand?: BrandConfig;
};

const extra = (Constants.expoConfig?.extra ?? {}) as ExpoExtra;

export const projectId =
  process.env.EXPO_PUBLIC_PROJECT_ID || extra.projectId || qiyamatBrand.id;
export const projectIds = extra.projectIds || Object.keys(catalog);
export const brand: BrandConfig = catalog[projectId] ?? (qiyamatBrand as BrandConfig);

export const APP_NAME = brand.app.name;
export const STORAGE_NAMESPACE = brand.storageNamespace;
