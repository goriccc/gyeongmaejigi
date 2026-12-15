import { describe, expect, it } from 'vitest';
import {
  DEVICE_BACKUP_VERSION,
  type DeviceBackup,
} from '@/lib/deviceBackup';

describe('DeviceBackup shape', () => {
  it('version constant is 1', () => {
    expect(DEVICE_BACKUP_VERSION).toBe(1);
  });

  it('minimal backup satisfies required fields', () => {
    const backup: DeviceBackup = {
      version: DEVICE_BACKUP_VERSION,
      exportedAt: '2026-12-15T00:00:00.000Z',
      cases: [],
      activeCaseId: null,
      entryProfile: null,
      rightsUnlocked: false,
    };
    expect(backup.cases).toEqual([]);
    expect(backup.version).toBe(1);
  });
});
