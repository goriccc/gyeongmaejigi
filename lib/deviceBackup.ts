import type { CaseFile } from '@/types/case';
import { CASES_KEY, ACTIVE_CASE_KEY } from '@/lib/store';
import {
  ENTRY_PROFILE_KEY,
  type EntryProfile,
} from '@/lib/entryProfile';
import {
  RIGHTS_UNLOCK_STORAGE_KEY,
  writeRightsUnlocked,
} from '@/lib/rightsUnlock';

export const DEVICE_BACKUP_VERSION = 1;
export const DEVICE_BACKUP_MIME = 'application/json';

export type DeviceBackup = {
  version: number;
  exportedAt: string;
  cases: CaseFile[];
  activeCaseId: string | null;
  entryProfile: EntryProfile | null;
  rightsUnlocked: boolean;
};

function readJson<T>(key: string): T | null {
  if (typeof window === 'undefined') return null;
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return null;
    return JSON.parse(raw) as T;
  } catch {
    return null;
  }
}

/** 현재 기기 localStorage 스냅샷 */
export function buildDeviceBackup(): DeviceBackup {
  const cases = readJson<CaseFile[]>(CASES_KEY);
  const activeCaseId =
    typeof window !== 'undefined'
      ? localStorage.getItem(ACTIVE_CASE_KEY)
      : null;
  const rightsUnlocked =
    typeof window !== 'undefined' &&
    localStorage.getItem(RIGHTS_UNLOCK_STORAGE_KEY) === '1';

  return {
    version: DEVICE_BACKUP_VERSION,
    exportedAt: new Date().toISOString(),
    cases: Array.isArray(cases) ? cases : [],
    activeCaseId,
    entryProfile: readJson<EntryProfile>(ENTRY_PROFILE_KEY),
    rightsUnlocked,
  };
}

export function downloadDeviceBackup(backup?: DeviceBackup): void {
  if (typeof window === 'undefined') return;
  const data = backup ?? buildDeviceBackup();
  const blob = new Blob([JSON.stringify(data, null, 2)], {
    type: DEVICE_BACKUP_MIME,
  });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  const day = data.exportedAt.slice(0, 10);
  a.href = url;
  a.download = `gyeongmaejigi-backup-${day}.json`;
  a.click();
  URL.revokeObjectURL(url);
}

export type RestoreResult =
  | { ok: true; caseCount: number }
  | { ok: false; error: string };

function isBackupShape(raw: unknown): raw is DeviceBackup {
  if (!raw || typeof raw !== 'object') return false;
  const o = raw as Record<string, unknown>;
  if (typeof o.version !== 'number') return false;
  if (!Array.isArray(o.cases)) return false;
  return true;
}

/** 백업 JSON으로 덮어쓰기 — 기존 데이터는 대체됩니다 */
export function restoreDeviceBackup(raw: unknown): RestoreResult {
  if (typeof window === 'undefined') {
    return { ok: false, error: '브라우저에서만 복원할 수 있습니다.' };
  }
  if (!isBackupShape(raw)) {
    return {
      ok: false,
      error: '경매지기 백업 파일이 아닙니다. JSON 형식을 확인하세요.',
    };
  }
  if (raw.version > DEVICE_BACKUP_VERSION) {
    return {
      ok: false,
      error: `이 앱보다 새 버전 백업입니다(v${raw.version}). 앱을 업데이트한 뒤 다시 시도하세요.`,
    };
  }

  try {
    localStorage.setItem(CASES_KEY, JSON.stringify(raw.cases));
    if (raw.activeCaseId) {
      localStorage.setItem(ACTIVE_CASE_KEY, raw.activeCaseId);
    } else {
      localStorage.removeItem(ACTIVE_CASE_KEY);
    }
    if (raw.entryProfile) {
      localStorage.setItem(
        ENTRY_PROFILE_KEY,
        JSON.stringify(raw.entryProfile),
      );
    } else {
      localStorage.removeItem(ENTRY_PROFILE_KEY);
    }
    writeRightsUnlocked(Boolean(raw.rightsUnlocked));
    return { ok: true, caseCount: raw.cases.length };
  } catch {
    return {
      ok: false,
      error: '저장 공간이 부족하거나 쓰기에 실패했습니다.',
    };
  }
}

export async function parseBackupFile(file: File): Promise<RestoreResult & { data?: DeviceBackup }> {
  let text: string;
  try {
    text = await file.text();
  } catch {
    return { ok: false, error: '파일을 읽을 수 없습니다.' };
  }
  let parsed: unknown;
  try {
    parsed = JSON.parse(text);
  } catch {
    return { ok: false, error: 'JSON 파싱에 실패했습니다.' };
  }
  if (!isBackupShape(parsed)) {
    return {
      ok: false,
      error: '경매지기 백업 파일이 아닙니다. JSON 형식을 확인하세요.',
    };
  }
  return { ok: true, caseCount: parsed.cases.length, data: parsed };
}
