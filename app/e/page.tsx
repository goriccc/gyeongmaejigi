import { redirect } from 'next/navigation';

/** 명도 코칭 진입점 제거 — 기존 북마크는 입찰사건으로 보냅니다. */
export default function EvictionCoachPage() {
  redirect('/a');
}
