// Only verified Apple server state may produce an entitlement. The caller supplies
// values decoded by Apple's SignedDataVerifier, not raw client fields or decoded JWTs.
export const products: Readonly<Record<string, string>> = Object.freeze({
  'com.ravnsouth.jack.monthly': 'jack',
  'com.ravnsouth.jill.monthly': 'jill',
  'com.ravnsouth.both.monthly': 'both',
  'com.ravnsouth.programmes.monthly': 'programmes',
  'com.ravnsouth.premium.monthly': 'premium',
});
export const bundle = 'com.ravnsouth.repbook';
export const appleId = 6849974393;
export const uuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const transactionId = /^\d{1,40}$/;
export type VerifiedApple = { bundleId?: string; environment?: string; productId?: string; originalTransactionId?: string; transactionId?: string; appAccountToken?: string; purchaseDate?: number; expiresDate?: number; signedDate?: number; revocationDate?: number; type?: string; isUpgraded?: boolean; inAppOwnershipType?: string };
export function entitlement(tx: VerifiedApple, expected: { member: string; original: string; environment: 'Production' | 'Sandbox'; status: number; observed: number }) {
  const {member,original,environment,status,observed}=expected;
  const tier=tx.productId && products[tx.productId];
  const starts=tx.purchaseDate, ends=tx.expiresDate, signed=tx.signedDate;
  if (!uuid.test(member) || tx.appAccountToken?.toLowerCase()!==member.toLowerCase() || tx.bundleId!==bundle || tx.environment!==environment || !tier || !transactionId.test(original) || tx.originalTransactionId!==original || !tx.transactionId || !transactionId.test(tx.transactionId) || tx.type!=='Auto-Renewable Subscription' || tx.inAppOwnershipType!=='PURCHASED') throw Error('Invalid signed transaction binding');
  if (typeof starts!=='number' || typeof ends!=='number' || typeof signed!=='number' || ![starts,ends,signed,observed].every(Number.isSafeInteger) || starts>observed+300000 || signed>observed+300000 || ends<=starts || ends-starts>32*86400000 || ![1,2,3,4,5].includes(status)) throw Error('Invalid signed subscription period');
  // No free grace period or billing-retry access until this policy is explicitly enabled.
  const active=status===1 && starts<=observed && ends>observed && tx.revocationDate===undefined && tx.isUpgraded!==true;
  return { p_provider:'apple', p_environment:environment==='Production'?'production':'sandbox', p_member:member, p_original:original, p_transaction:tx.transactionId, p_tier:tier, p_starts:new Date(starts).toISOString(), p_ends:new Date(ends).toISOString(), p_active:active, p_observed:new Date(observed).toISOString() };
}
