"use client";

import React, { useEffect, useState } from "react";

interface CreatorAvatarProps {
  src?: string | null;
  name: string;
  sizeClass?: string;
  textClass?: string;
  className?: string;
  fallbackClassName?: string;
}

export function getInitials(name: string): string {
  const parts = name
    .trim()
    .split(/\s+/)
    .filter(Boolean);
  if (parts.length === 0) return "C";
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}

export function CreatorAvatar({
  src,
  name,
  sizeClass = "h-12 w-12",
  textClass = "text-sm",
  className = "",
  fallbackClassName = "bg-[#A8541A] text-[#FFFFFF]",
}: CreatorAvatarProps) {
  const [failed, setFailed] = useState(false);

  // Reset error state whenever the image source changes (e.g. after uploading a new photo)
  useEffect(() => {
    setFailed(false);
  }, [src]);

  const cleanSrc = src?.trim() || "";
  const showImage = Boolean(cleanSrc) && !failed;

  if (showImage) {
    return (
      // eslint-disable-next-line @next/next/no-img-element
      <img
        src={cleanSrc}
        alt={name}
        referrerPolicy="no-referrer"
        onError={() => setFailed(true)}
        className={`shrink-0 rounded-full object-cover ${sizeClass} ${className}`}
      />
    );
  }

  return (
    <div
      aria-label={name}
      role="img"
      className={`flex shrink-0 select-none items-center justify-center rounded-full font-extrabold tracking-tight ${sizeClass} ${textClass} ${fallbackClassName} ${className}`}
    >
      {getInitials(name)}
    </div>
  );
}
