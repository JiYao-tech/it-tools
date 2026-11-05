export const configBackupAppId = 'it-tools';
export const configBackupVersion = 1;

export const configStorageKeys = {
  favorites: 'favoriteToolsName',
  locale: 'locale',
  colorScheme: 'vueuse-color-scheme',
  isMenuCollapsed: 'isMenuCollapsed',
  collapsedCategories: 'menu-tool-option:collapsed-categories',
} as const;

export const configBackupLocales = ['en', 'zh', 'de', 'es', 'fr', 'no', 'pt', 'uk', 'vi'] as const;

export const configBackupColorSchemes = ['auto', 'light', 'dark'] as const;

export type ConfigBackupColorScheme = typeof configBackupColorSchemes[number];

export interface ConfigBackupSettings {
  locale?: string;
  colorScheme?: ConfigBackupColorScheme;
  isMenuCollapsed?: boolean;
  collapsedCategories?: Record<string, boolean>;
}

export interface ConfigBackup {
  app: typeof configBackupAppId;
  version: number;
  exportedAt: string;
  favorites: string[];
  settings: ConfigBackupSettings;
}

export type ConfigBackupErrorCode = 'invalid-json' | 'invalid-format' | 'unsupported-version';

export type ConfigBackupParseResult =
  | { success: true; backup: ConfigBackup }
  | { success: false; errorCode: ConfigBackupErrorCode };

function getStorage(): Storage | null {
  try {
    return typeof window === 'undefined' ? null : window.localStorage;
  }
  catch {
    return null;
  }
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function isSupportedLocale(value: string, availableLocales: readonly string[] = configBackupLocales) {
  return availableLocales.includes(value);
}

function isColorScheme(value: string | undefined): value is ConfigBackupColorScheme {
  return value !== undefined && (configBackupColorSchemes as readonly string[]).includes(value);
}

function readString(storage: Storage | null, key: string): string | undefined {
  try {
    const value = storage?.getItem(key);
    return typeof value === 'string' ? value : undefined;
  }
  catch {
    return undefined;
  }
}

function readJson(storage: Storage | null, key: string): unknown {
  const raw = readString(storage, key);

  if (raw === undefined) {
    return undefined;
  }

  try {
    return JSON.parse(raw);
  }
  catch {
    return undefined;
  }
}

function normalizeFavorites(value: unknown): string[] {
  if (!Array.isArray(value)) {
    return [];
  }

  const favorites = value
    .filter((item): item is string => typeof item === 'string')
    .map(item => item.trim())
    .filter(item => item.length > 0);

  return [...new Set(favorites)];
}

function normalizeCollapsedCategories(value: unknown): Record<string, boolean> | undefined {
  if (!isRecord(value)) {
    return undefined;
  }

  const collapsedCategories: Record<string, boolean> = {};

  for (const [key, collapsed] of Object.entries(value)) {
    if (typeof collapsed === 'boolean') {
      collapsedCategories[key] = collapsed;
    }
  }

  return Object.keys(collapsedCategories).length > 0 ? collapsedCategories : undefined;
}

function normalizeSettings(value: unknown, availableLocales: readonly string[] = configBackupLocales): ConfigBackupSettings {
  if (!isRecord(value)) {
    return {};
  }

  const settings: ConfigBackupSettings = {};

  if (typeof value.locale === 'string' && isSupportedLocale(value.locale, availableLocales)) {
    settings.locale = value.locale;
  }

  if (typeof value.colorScheme === 'string' && isColorScheme(value.colorScheme)) {
    settings.colorScheme = value.colorScheme;
  }

  if (typeof value.isMenuCollapsed === 'boolean') {
    settings.isMenuCollapsed = value.isMenuCollapsed;
  }

  const collapsedCategories = normalizeCollapsedCategories(value.collapsedCategories);

  if (collapsedCategories) {
    settings.collapsedCategories = collapsedCategories;
  }

  return settings;
}

export function buildConfigBackup(): ConfigBackup {
  const storage = getStorage();

  const settings: ConfigBackupSettings = {};

  const locale = readString(storage, configStorageKeys.locale);
  if (locale && isSupportedLocale(locale)) {
    settings.locale = locale;
  }

  const colorScheme = readString(storage, configStorageKeys.colorScheme);
  if (isColorScheme(colorScheme)) {
    settings.colorScheme = colorScheme;
  }

  const isMenuCollapsed = readString(storage, configStorageKeys.isMenuCollapsed);
  if (isMenuCollapsed === 'true' || isMenuCollapsed === 'false') {
    settings.isMenuCollapsed = isMenuCollapsed === 'true';
  }

  const collapsedCategories = normalizeCollapsedCategories(readJson(storage, configStorageKeys.collapsedCategories));
  if (collapsedCategories) {
    settings.collapsedCategories = collapsedCategories;
  }

  return {
    app: configBackupAppId,
    version: configBackupVersion,
    exportedAt: new Date().toISOString(),
    favorites: normalizeFavorites(readJson(storage, configStorageKeys.favorites)),
    settings,
  };
}

export function serializeConfigBackup(backup: ConfigBackup): string {
  return JSON.stringify(backup, null, 2);
}

export function parseConfigBackup(
  rawContent: string,
  { availableLocales = configBackupLocales }: { availableLocales?: readonly string[] } = {},
): ConfigBackupParseResult {
  let parsed: unknown;

  try {
    parsed = JSON.parse(rawContent);
  }
  catch {
    return { success: false, errorCode: 'invalid-json' };
  }

  if (!isRecord(parsed)) {
    return { success: false, errorCode: 'invalid-format' };
  }

  if (parsed.app !== undefined && parsed.app !== configBackupAppId) {
    return { success: false, errorCode: 'invalid-format' };
  }

  if (typeof parsed.version === 'number' && parsed.version > configBackupVersion) {
    return { success: false, errorCode: 'unsupported-version' };
  }

  if (parsed.favorites === undefined && parsed.settings === undefined) {
    return { success: false, errorCode: 'invalid-format' };
  }

  if (parsed.favorites !== undefined && !Array.isArray(parsed.favorites)) {
    return { success: false, errorCode: 'invalid-format' };
  }

  return {
    success: true,
    backup: {
      app: configBackupAppId,
      version: configBackupVersion,
      exportedAt: typeof parsed.exportedAt === 'string' ? parsed.exportedAt : '',
      favorites: normalizeFavorites(parsed.favorites),
      settings: normalizeSettings(parsed.settings, availableLocales),
    },
  };
}

export function applyConfigBackup(
  backup: ConfigBackup,
  { availableLocales = configBackupLocales }: { availableLocales?: readonly string[] } = {},
): boolean {
  const storage = getStorage();

  if (!storage) {
    return false;
  }

  try {
    storage.setItem(configStorageKeys.favorites, JSON.stringify(backup.favorites));

    const { locale, colorScheme, isMenuCollapsed, collapsedCategories } = backup.settings;

    if (locale && isSupportedLocale(locale, availableLocales)) {
      storage.setItem(configStorageKeys.locale, locale);
    }

    if (colorScheme) {
      storage.setItem(configStorageKeys.colorScheme, colorScheme);
    }

    if (typeof isMenuCollapsed === 'boolean') {
      storage.setItem(configStorageKeys.isMenuCollapsed, String(isMenuCollapsed));
    }

    if (collapsedCategories) {
      storage.setItem(configStorageKeys.collapsedCategories, JSON.stringify(collapsedCategories));
    }

    return true;
  }
  catch {
    return false;
  }
}

export function buildConfigBackupFilename(date = new Date()): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');

  return `it-tools-config-${year}-${month}-${day}.json`;
}

export function downloadConfigBackup(backup: ConfigBackup = buildConfigBackup()): string {
  const filename = buildConfigBackupFilename();
  const blob = new Blob([serializeConfigBackup(backup)], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement('a');

  anchor.href = url;
  anchor.download = filename;
  document.body.appendChild(anchor);
  anchor.click();
  anchor.remove();

  setTimeout(() => URL.revokeObjectURL(url), 1000);

  return filename;
}
