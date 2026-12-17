'use client';

import { useEffect, useId, useRef, useState } from 'react';
import { RIGHTS_UNLOCK_PASSWORD } from '@/lib/rightsUnlock';

type Props = {
  open: boolean;
  onClose: () => void;
  onSuccess: () => void;
  title?: string;
  hint?: string;
  inputId?: string;
  password?: string;
};

export function RightsUnlockModal({
  open,
  onClose,
  onSuccess,
  title = '잠금 해제',
  hint = '비밀번호를 입력하세요.',
  inputId = 'rights-unlock-pw',
  password: expectedPassword = RIGHTS_UNLOCK_PASSWORD,
}: Props) {
  const titleId = useId();
  const inputRef = useRef<HTMLInputElement>(null);
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');

  useEffect(() => {
    if (!open) return;
    setPassword('');
    setError('');
    const t = window.setTimeout(() => inputRef.current?.focus(), 50);
    return () => window.clearTimeout(t);
  }, [open]);

  if (!open) return null;

  function submit(e: React.FormEvent) {
    e.preventDefault();
    if (password.trim() === expectedPassword) {
      onSuccess();
      onClose();
      return;
    }
    setError('비밀번호가 올바르지 않습니다.');
    setPassword('');
    inputRef.current?.focus();
  }

  return (
    <div
      className="modal-backdrop"
      role="dialog"
      aria-modal="true"
      aria-labelledby={titleId}
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="modal rights-unlock-modal">
        <h3 id={titleId}>{title}</h3>
        <p className="field-hint">{hint}</p>
        <form onSubmit={submit}>
          <div className="field">
            <label htmlFor={inputId}>비밀번호</label>
            <input
              ref={inputRef}
              id={inputId}
              type="password"
              inputMode="numeric"
              autoComplete="off"
              value={password}
              onChange={(e) => {
                setPassword(e.target.value.replace(/\D/g, '').slice(0, 8));
                setError('');
              }}
            />
            {error ? <p className="field-hint rights-unlock-error">{error}</p> : null}
          </div>
          <div className="modal-actions">
            <button type="button" className="btn-text" onClick={onClose}>
              취소
            </button>
            <button type="submit" className="btn btn-primary">
              확인
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
