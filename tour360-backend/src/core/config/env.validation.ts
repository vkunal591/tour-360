export function validateRuntimeEnv(): void {
  if (
    process.env.NODE_ENV === 'production' &&
    (!process.env.JWT_ACCESS_SECRET ||
      process.env.JWT_ACCESS_SECRET === 'dev_access_secret')
  ) {
    throw new Error('JWT_ACCESS_SECRET must be set to a strong secret in production');
  }

  if (process.env.NODE_ENV !== 'production') {
    return;
  }

  const requiredR2 = [
    'R2_ACCOUNT_ID',
    'R2_ENDPOINT',
    'R2_BUCKET',
    'R2_ACCESS_KEY_ID',
    'R2_SECRET_ACCESS_KEY',
    'R2_PUBLIC_CDN_URL',
  ];
  const missingR2 = requiredR2.filter((key) => !process.env[key]);
  if (missingR2.length > 0) {
    throw new Error(
      `R2 production configuration is incomplete: missing ${missingR2.join(', ')}`,
    );
  }

  const r2Endpoint = process.env.R2_ENDPOINT ?? '';
  const r2PublicCdnUrl = process.env.R2_PUBLIC_CDN_URL ?? '';
  if (!r2Endpoint.startsWith('https://') || !r2PublicCdnUrl.startsWith('https://')) {
    throw new Error('R2_ENDPOINT and R2_PUBLIC_CDN_URL must use HTTPS in production');
  }
}
