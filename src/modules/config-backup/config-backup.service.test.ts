import { beforeEach, describe, expect, it } from 'vitest';
import {
  applyConfigBackup,
  buildConfigBackup,
  buildConfigBackupFilename,
  parseConfigBackup,
  serializeConfigBackup,
} from './config-backup.service';

describe('config-backup', () => {
  beforeEach(() => {
    localStorage.clear();
  });

  describe('buildConfigBackup', () => {
    it('keeps the favorite tools order as stored', () => {
      localStorage.setItem('favoriteToolsName', JSON.stringify(['/b', '/a', '/c']));

      expect(buildConfigBackup().favorites).to.deep.equal(['/b', '/a', '/c']);
    });

    it('exports the stored preferences', () => {
      localStorage.setItem('locale', 'fr');
      localStorage.setItem('vueuse-color-scheme', 'dark');
      localStorage.setItem('isMenuCollapsed', 'true');
      localStorage.setItem('menu-tool-option:collapsed-categories', JSON.stringify({ Crypto: true, Network: false }));

      expect(buildConfigBackup().settings).to.deep.equal({
        locale: 'fr',
        colorScheme: 'dark',
        isMenuCollapsed: true,
        collapsedCategories: { Crypto: true, Network: false },
      });
    });

    it('falls back to empty values when nothing is stored', () => {
      const backup = buildConfigBackup();

      expect(backup.app).to.equal('it-tools');
      expect(backup.favorites).to.deep.equal([]);
      expect(backup.settings).to.deep.equal({});
    });

    it('ignores unknown or corrupted values', () => {
      localStorage.setItem('locale', 'klingon');
      localStorage.setItem('vueuse-color-scheme', 'neon');
      localStorage.setItem('isMenuCollapsed', 'maybe');
      localStorage.setItem('menu-tool-option:collapsed-categories', 'not-json');
      localStorage.setItem('favoriteToolsName', '{"not":"an array"}');

      const backup = buildConfigBackup();

      expect(backup.favorites).to.deep.equal([]);
      expect(backup.settings).to.deep.equal({});
    });
  });

  describe('parseConfigBackup', () => {
    it('rejects invalid json', () => {
      expect(parseConfigBackup('not json')).to.deep.equal({ success: false, errorCode: 'invalid-json' });
    });

    it('rejects files that are not an it-tools backup', () => {
      expect(parseConfigBackup('[]').success).to.equal(false);
      expect(parseConfigBackup('{}')).to.deep.equal({ success: false, errorCode: 'invalid-format' });
      expect(parseConfigBackup('{"app":"other","favorites":[]}')).to.deep.equal({ success: false, errorCode: 'invalid-format' });
      expect(parseConfigBackup('{"favorites":"nope"}')).to.deep.equal({ success: false, errorCode: 'invalid-format' });
    });

    it('rejects backups from a newer version', () => {
      expect(parseConfigBackup('{"version":99,"favorites":[]}')).to.deep.equal({ success: false, errorCode: 'unsupported-version' });
    });

    it('normalizes favorites and drops invalid entries', () => {
      const result = parseConfigBackup('{"favorites":["/a","/a"," ","/b",42], "settings":{}}');

      expect(result.success).to.equal(true);
      expect(result.success && result.backup.favorites).to.deep.equal(['/a', '/b']);
    });

    it('ignores a locale that is not available', () => {
      const result = parseConfigBackup('{"settings":{"locale":"fr"}}', { availableLocales: ['en', 'zh'] });

      expect(result.success && result.backup.settings.locale).to.equal(undefined);
    });
  });

  describe('applyConfigBackup', () => {
    it('restores favorites, order and preferences', () => {
      const result = parseConfigBackup(JSON.stringify({
        version: 1,
        favorites: ['/c', '/a'],
        settings: {
          locale: 'zh',
          colorScheme: 'light',
          isMenuCollapsed: true,
          collapsedCategories: { Crypto: true },
        },
      }));

      expect(result.success).to.equal(true);
      expect(result.success && applyConfigBackup(result.backup)).to.equal(true);

      expect(localStorage.getItem('favoriteToolsName')).to.equal('["/c","/a"]');
      expect(localStorage.getItem('locale')).to.equal('zh');
      expect(localStorage.getItem('vueuse-color-scheme')).to.equal('light');
      expect(localStorage.getItem('isMenuCollapsed')).to.equal('true');
      expect(localStorage.getItem('menu-tool-option:collapsed-categories')).to.equal('{"Crypto":true}');
    });

    it('restores a full export without losing anything', () => {
      localStorage.setItem('favoriteToolsName', JSON.stringify(['/b', '/a']));
      localStorage.setItem('locale', 'en');

      const exported = serializeConfigBackup(buildConfigBackup());

      localStorage.clear();

      const result = parseConfigBackup(exported);
      expect(result.success && applyConfigBackup(result.backup)).to.equal(true);
      expect(JSON.parse(localStorage.getItem('favoriteToolsName') ?? '[]')).to.deep.equal(['/b', '/a']);
      expect(localStorage.getItem('locale')).to.equal('en');
    });
  });

  describe('buildConfigBackupFilename', () => {
    it('builds a dated json filename', () => {
      expect(buildConfigBackupFilename(new Date(2026, 10, 4))).to.equal('it-tools-config-2026-11-04.json');
    });
  });
});
