import React from 'react';

export const BrandLogo: React.FC<{ className?: string }> = ({
  className = 'w-11 h-11',
}) => (
  <svg
    viewBox="0 0 64 64"
    fill="none"
    xmlns="http://www.w3.org/2000/svg"
    className={className}
    aria-hidden="true"
  >
    <rect width="64" height="64" rx="16" fill="#0F172A" />
    <path d="M12 42L32 52L52 42V32L32 42L12 32V42Z" fill="#0EA5E9" />
    <path d="M12 32L32 42L52 32L32 22L12 32Z" fill="#22C55E" />
    <path d="M22 25L32 30L42 25V15L32 20L22 15V25Z" fill="#F59E0B" />
    <path d="M22 15L32 20L42 15L32 10L22 15Z" fill="#FDE68A" />
    <rect x="27" y="18" width="4" height="3" rx="1" fill="#0F172A" />
    <rect x="33" y="18" width="4" height="3" rx="1" fill="#0F172A" />
  </svg>
);
