import React from 'react';
import type { SkinId } from '../types/game';

export const BrandLogo: React.FC<{ className?: string }> = ({
  className = 'w-12 h-12',
}) => (
  <svg
    viewBox="0 0 64 64"
    fill="none"
    xmlns="http://www.w3.org/2000/svg"
    className={className}
    aria-hidden="true"
  >
    <rect
      x="2"
      y="2"
      width="60"
      height="60"
      rx="10"
      fill="#FAE8C8"
      stroke="#1A1715"
      strokeWidth="4"
    />
    {/* Canal water strip */}
    <path d="M8 46L32 55L56 46V39L32 48L8 39V46Z" fill="#3EA4DC" />
    {/* Grass & Kiez ground */}
    <path
      d="M8 39L32 48L56 39L32 30L8 39Z"
      fill="#76B958"
      stroke="#1A1715"
      strokeWidth="2.5"
      strokeLinejoin="round"
    />
    {/* Späti Kiosk ochre body */}
    <path
      d="M19 25L32 31L45 25V36L32 42L19 36V25Z"
      fill="#D99B43"
      stroke="#1A1715"
      strokeWidth="2.5"
      strokeLinejoin="round"
    />
    {/* Späti red roof */}
    <path
      d="M17 22L32 15L47 22L32 29L17 22Z"
      fill="#DC2626"
      stroke="#1A1715"
      strokeWidth="2.5"
      strokeLinejoin="round"
    />
    {/* Tree crown voxel */}
    <rect
      x="40"
      y="25"
      width="10"
      height="10"
      fill="#3E8E41"
      stroke="#1A1715"
      strokeWidth="2.5"
    />
  </svg>
);

export const PralineIcon: React.FC<{ className?: string }> = ({
  className = 'w-6 h-6',
}) => (
  <svg
    viewBox="0 0 24 24"
    fill="none"
    xmlns="http://www.w3.org/2000/svg"
    className={className}
    aria-hidden="true"
  >
    {/* Golden foil wrapper base */}
    <rect
      x="4"
      y="14"
      width="16"
      height="6"
      fill="#F6C945"
      stroke="#1A1715"
      strokeWidth="2"
    />
    {/* Dark chocolate praline center */}
    <rect
      x="6"
      y="8"
      width="12"
      height="7"
      fill="#6B3419"
      stroke="#1A1715"
      strokeWidth="2"
    />
    {/* Cherry liqueur glaze top */}
    <rect
      x="8"
      y="5"
      width="8"
      height="4"
      fill="#DC2626"
      stroke="#1A1715"
      strokeWidth="2"
    />
    {/* Cream dot */}
    <rect
      x="10.5"
      y="3"
      width="3"
      height="3"
      fill="#FFFBEB"
      stroke="#1A1715"
      strokeWidth="1.5"
    />
  </svg>
);

export const VoxelCharacterBadge: React.FC<{ skinId: SkinId; className?: string }> = ({
  skinId,
  className = 'w-10 h-10',
}) => {
  if (skinId === 'kip') {
    return (
      <svg
        viewBox="0 0 32 32"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        className={className}
        aria-hidden="true"
      >
        <rect
          x="1.5"
          y="1.5"
          width="29"
          height="29"
          rx="5"
          fill="#F4DEC0"
          stroke="#1A1715"
          strokeWidth="2.5"
        />
        {/* Ears */}
        <rect
          x="7"
          y="4"
          width="5"
          height="6"
          fill="#B07850"
          stroke="#1A1715"
          strokeWidth="1.5"
        />
        <rect
          x="20"
          y="4"
          width="5"
          height="6"
          fill="#B07850"
          stroke="#1A1715"
          strokeWidth="1.5"
        />
        <rect x="8.5" y="5.5" width="2" height="3" fill="#F4979C" />
        <rect x="21.5" y="5.5" width="2" height="3" fill="#F4979C" />
        {/* Head */}
        <rect
          x="8"
          y="9"
          width="16"
          height="10"
          fill="#B07850"
          stroke="#1A1715"
          strokeWidth="1.5"
        />
        <rect x="10.5" y="12" width="2.5" height="2.5" fill="#1A1715" />
        <rect x="19" y="12" width="2.5" height="2.5" fill="#1A1715" />
        <rect x="13" y="15.5" width="6" height="2.5" fill="#7C4828" />
        {/* Red scarf */}
        <rect
          x="7"
          y="19"
          width="18"
          height="4"
          fill="#DC2626"
          stroke="#1A1715"
          strokeWidth="1.5"
        />
        {/* Body & red boxing gloves */}
        <rect
          x="10"
          y="23"
          width="12"
          height="5"
          fill="#B07850"
          stroke="#1A1715"
          strokeWidth="1.5"
        />
        <rect
          x="4"
          y="20"
          width="5"
          height="5"
          fill="#DC2626"
          stroke="#1A1715"
          strokeWidth="1.5"
        />
        <rect
          x="23"
          y="20"
          width="5"
          height="5"
          fill="#DC2626"
          stroke="#1A1715"
          strokeWidth="1.5"
        />
      </svg>
    );
  }

  return (
    <svg
      viewBox="0 0 32 32"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      aria-hidden="true"
    >
      <rect
        x="1.5"
        y="1.5"
        width="29"
        height="29"
        rx="5"
        fill="#F4DEC0"
        stroke="#1A1715"
        strokeWidth="2.5"
      />
      {/* Teal beanie */}
      <rect
        x="8"
        y="4"
        width="16"
        height="6"
        fill="#278283"
        stroke="#1A1715"
        strokeWidth="1.5"
      />
      {/* Face & beard */}
      <rect
        x="8"
        y="10"
        width="16"
        height="7"
        fill="#F7C9A3"
        stroke="#1A1715"
        strokeWidth="1.5"
      />
      <rect
        x="8"
        y="16"
        width="16"
        height="4"
        fill="#6C4627"
        stroke="#1A1715"
        strokeWidth="1.5"
      />
      {/* Dark glasses */}
      <rect x="9.5" y="11.5" width="5" height="3" fill="#181C24" />
      <rect x="17.5" y="11.5" width="5" height="3" fill="#181C24" />
      <rect x="14.5" y="12.5" width="3" height="1" fill="#181C24" />
      {/* Dark shirt + tote + mic */}
      <rect
        x="8"
        y="20"
        width="16"
        height="8"
        fill="#1F2937"
        stroke="#1A1715"
        strokeWidth="1.5"
      />
      <rect
        x="22"
        y="22"
        width="5"
        height="6"
        fill="#D4AA5D"
        stroke="#1A1715"
        strokeWidth="1.5"
      />
      <rect
        x="4"
        y="17"
        width="3"
        height="4"
        fill="#CBD5E1"
        stroke="#1A1715"
        strokeWidth="1.2"
      />
    </svg>
  );
};
