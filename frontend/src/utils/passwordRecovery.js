export function readRecoveryCallback({ hash, search }) {
  const params = new URLSearchParams(search);
  for (const [key, value] of new URLSearchParams(hash.slice(1))) {
    params.set(key, value);
  }

  const isRecovery = params.get('type') === 'recovery';
  if (params.get('error_code') === 'otp_expired' || (isRecovery && params.has('error'))) {
    return 'invalid';
  }
  return isRecovery && params.has('access_token') ? 'pending' : null;
}
