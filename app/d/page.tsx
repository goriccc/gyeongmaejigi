import { redirect } from 'next/navigation';

/** 구 경로 호환 — 임장후 입찰가로 이동 */
export default function BidCalcLegacyRedirect() {
  redirect('/d2');
}
