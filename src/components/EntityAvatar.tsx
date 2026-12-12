import React, { useEffect, useState } from 'react';
import { Building2, User } from 'lucide-react';
import { resolveAssetUrl } from '../utils/assets';

export interface EntityAvatarProps {
  nameFa: string;
  name?: string;
  imageUrl?: string | null;
  entityType?: string;
  size?: 'xs' | 'sm' | 'md' | 'lg' | 'xl';
  shape?: 'circle' | 'rounded';
  className?: string;
}

const SIZE_CLASSES: Record<NonNullable<EntityAvatarProps['size']>, string> = {
  xs: 'w-6 h-6 text-[10px]',
  sm: 'w-9 h-9 text-xs',
  md: 'w-11 h-11 text-sm',
  lg: 'w-14 h-14 text-base',
  xl: 'w-20 h-20 text-xl',
};

const ICON_SIZES: Record<NonNullable<EntityAvatarProps['size']>, string> = {
  xs: 'w-3 h-3',
  sm: 'w-4 h-4',
  md: 'w-5 h-5',
  lg: 'w-6 h-6',
  xl: 'w-8 h-8',
};

export const EntityAvatar: React.FC<EntityAvatarProps> = ({
  nameFa,
  name,
  imageUrl,
  entityType = 'person',
  size = 'md',
  shape,
  className = '',
}) => {
  const [imgError, setImgError] = useState(false);

  useEffect(() => {
    setImgError(false);
  }, [imageUrl]);

  const effectiveShape = shape ?? (entityType === 'person' ? 'circle' : 'rounded');
  const radiusClass = effectiveShape === 'circle' ? 'rounded-full' : 'rounded-xl';
  const sizeClass = SIZE_CLASSES[size];
  const resolvedSrc = imageUrl && !imgError ? resolveAssetUrl(imageUrl) : '';

  const isOrg = entityType !== 'person';
  const isFund = entityType === 'investment_firm' || entityType === 'fund';
  const toneClass = isFund
    ? 'bg-emerald-50 text-emerald-800 border-emerald-200 dark:bg-emerald-950/50 dark:text-emerald-300 dark:border-emerald-900'
    : isOrg
      ? 'bg-amber-50 text-amber-800 border-amber-200 dark:bg-amber-950/50 dark:text-amber-300 dark:border-amber-900'
      : 'bg-blue-50 text-blue-800 border-blue-200 dark:bg-blue-950/50 dark:text-blue-300 dark:border-blue-900';

  const initial = (nameFa || name || '؟').trim().charAt(0);

  if (resolvedSrc) {
    return (
      <span
        className={`relative inline-flex items-center justify-center shrink-0 overflow-hidden border border-stone-200 dark:border-slate-700 bg-stone-100 dark:bg-slate-800 ${radiusClass} ${sizeClass} ${className}`}
      >
        <img
          src={resolvedSrc}
          alt={nameFa || name || 'تصویر پروفایل'}
          loading="eager"
          referrerPolicy="no-referrer"
          onError={() => setImgError(true)}
          className="w-full h-full object-cover"
        />
      </span>
    );
  }

  return (
    <span
      aria-label={nameFa || name || 'نمایه'}
      className={`inline-flex items-center justify-center shrink-0 border font-semibold select-none ${toneClass} ${radiusClass} ${sizeClass} ${className}`}
    >
      {size === 'xs' ? (
        isOrg ? (
          <Building2 className={ICON_SIZES[size]} />
        ) : initial ? (
          <span>{initial}</span>
        ) : (
          <User className={ICON_SIZES[size]} />
        )
      ) : (
        <span>{initial}</span>
      )}
    </span>
  );
};
