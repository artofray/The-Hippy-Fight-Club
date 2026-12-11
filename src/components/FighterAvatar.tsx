import { useState } from 'react';
import type { Character, FighterDivision } from '../types/studio';

interface FighterAvatarProps {
  fighter: Character;
  imageUrl?: string;
  size?: 'sm' | 'md' | 'lg' | 'full';
  className?: string;
}

const DIVISION_FALLBACK_STYLES: Record<FighterDivision, string> = {
  greenbacks: 'from-[#17271E] via-[#181A1F] to-[#111317] text-[#4ADE80]',
  legends: 'from-[#2A1F12] via-[#181A1F] to-[#111317] text-[#FBBF24]',
  rivals: 'from-[#2B1517] via-[#181A1F] to-[#111317] text-[#F87171]',
  minted: 'from-[#1F1C2C] via-[#181A1F] to-[#111317] text-[#F59E0B]',
};

function getInitials(name: string): string {
  return name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() || '')
    .join('');
}

export default function FighterAvatar({
  fighter,
  imageUrl,
  size = 'md',
  className = '',
}: FighterAvatarProps) {
  const [failedSrc, setFailedSrc] = useState<string | null>(null);
  const resolvedSrc = imageUrl || fighter.defaultPortrait;
  const showImage = Boolean(resolvedSrc) && failedSrc !== resolvedSrc;

  const sizeClass =
    size === 'sm'
      ? 'w-10 h-10 text-base'
      : size === 'md'
        ? 'w-14 h-14 text-xl'
        : size === 'lg'
          ? 'w-24 h-24 text-3xl'
          : 'w-full h-full text-4xl';

  if (showImage && resolvedSrc) {
    return (
      <div className={`relative overflow-hidden bg-[#14161A] shrink-0 ${sizeClass} ${className}`}>
        <img
          src={resolvedSrc}
          alt={`${fighter.name} claymation sculpt`}
          referrerPolicy="no-referrer"
          onError={() => setFailedSrc(resolvedSrc)}
          className="w-full h-full object-cover"
        />
      </div>
    );
  }

  return (
    <div
      className={`relative overflow-hidden bg-gradient-to-br ${DIVISION_FALLBACK_STYLES[fighter.division]} flex flex-col items-center justify-center shrink-0 select-none ${sizeClass} ${className}`}
      aria-label={`${fighter.name} emblem`}
    >
      <span className="font-display font-extrabold tracking-wider leading-none">
        {getInitials(fighter.name)}
      </span>
      {size === 'full' && (
        <span className="mt-2 text-xs font-sans text-neutral-400 px-3 text-center">
          {fighter.subtitle}
        </span>
      )}
    </div>
  );
}
