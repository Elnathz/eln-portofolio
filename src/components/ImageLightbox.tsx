"use client";

import { useState, useEffect, useCallback, useRef } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { ChevronLeft, ChevronRight, X } from "lucide-react";

export interface LightboxImage {
  src: string;
  caption?: string;
  alt?: string;
}

interface ImageLightboxProps {
  isOpen: boolean;
  images: LightboxImage[];
  currentIndex: number;
  onClose: () => void;
  onIndexChange?: (newIndex: number) => void;
}

export default function ImageLightbox({
  isOpen,
  images,
  currentIndex,
  onClose,
  onIndexChange,
}: ImageLightboxProps) {
  const [active, setActive] = useState(currentIndex);
  const touchStartX = useRef<number | null>(null);

  useEffect(() => {
    setActive(currentIndex);
  }, [currentIndex]);

  const updateIndex = useCallback(
    (newIndex: number) => {
      setActive(newIndex);
      if (onIndexChange) {
        onIndexChange(newIndex);
      }
    },
    [onIndexChange]
  );

  const prev = useCallback(() => {
    if (images.length <= 1) return;
    updateIndex((active - 1 + images.length) % images.length);
  }, [active, images.length, updateIndex]);

  const next = useCallback(() => {
    if (images.length <= 1) return;
    updateIndex((active + 1) % images.length);
  }, [active, images.length, updateIndex]);

  // Keyboard navigation with stopPropagation
  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        e.stopPropagation();
        onClose();
      } else if (e.key === "ArrowLeft") {
        e.stopPropagation();
        prev();
      } else if (e.key === "ArrowRight") {
        e.stopPropagation();
        next();
      }
    };

    window.addEventListener("keydown", handleKeyDown, true);
    return () => window.removeEventListener("keydown", handleKeyDown, true);
  }, [isOpen, onClose, prev, next]);

  // Touch gesture handlers for mobile
  const handleTouchStart = (e: React.TouchEvent) => {
    touchStartX.current = e.touches[0].clientX;
  };

  const handleTouchEnd = (e: React.TouchEvent) => {
    if (touchStartX.current === null) return;
    const diff = e.changedTouches[0].clientX - touchStartX.current;
    if (Math.abs(diff) > 50) {
      if (diff < 0) {
        next();
      } else {
        prev();
      }
    }
    touchStartX.current = null;
  };

  if (!isOpen || images.length === 0) return null;

  const currentImg = images[active] || images[0];

  return (
    <AnimatePresence>
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        transition={{ duration: 0.2 }}
        className="fixed inset-0 z-[120] flex flex-col items-center justify-between bg-dark/95 backdrop-blur-md select-none"
        onClick={onClose}
        onTouchStart={handleTouchStart}
        onTouchEnd={handleTouchEnd}
      >
        {/* Top Control Bar */}
        <div
          className="relative z-10 flex w-full items-center justify-between px-4 py-4 sm:px-8 sm:py-6"
          onClick={(e) => e.stopPropagation()}
        >
          {/* Slide counter */}
          <div className="flex items-center gap-2 rounded-full bg-dark-card/80 px-3.5 py-1.5 ring-1 ring-sage/30 backdrop-blur-sm">
            <span className="font-mono text-xs font-semibold text-sage">
              {active + 1} / {images.length}
            </span>
          </div>

          {/* Close button with min 44x44px touch target */}
          <button
            onClick={onClose}
            className="flex h-11 w-11 items-center justify-center rounded-full bg-dark-card/80 text-cream/80 ring-1 ring-dark-border transition-all hover:bg-sage/20 hover:text-sage active:scale-95"
            aria-label="Tutup tampilan penuh"
          >
            <X size={20} />
          </button>
        </div>

        {/* Center Image Display */}
        <div
          className="relative flex flex-1 w-full items-center justify-center px-2 sm:px-6 overflow-hidden"
          onClick={(e) => e.stopPropagation()}
        >
          <AnimatePresence mode="wait">
            <motion.div
              key={active}
              initial={{ opacity: 0, scale: 0.96 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.96 }}
              transition={{ duration: 0.25 }}
              className="flex h-full w-full items-center justify-center"
            >
              <img
                src={currentImg.src}
                alt={currentImg.alt || currentImg.caption || "Fullscreen preview"}
                className="max-h-[78dvh] max-w-[95vw] sm:max-w-[90vw] object-contain rounded-lg shadow-2xl"
              />
            </motion.div>
          </AnimatePresence>

          {/* Nav Arrows */}
          {images.length > 1 && (
            <>
              <button
                onClick={(e) => {
                  e.stopPropagation();
                  prev();
                }}
                className="absolute left-2 sm:left-6 top-1/2 -translate-y-1/2 flex h-11 w-11 items-center justify-center rounded-full bg-dark-card/80 text-cream/80 ring-1 ring-dark-border backdrop-blur-sm transition-all hover:bg-dark-card hover:text-sage active:scale-95"
                aria-label="Foto sebelumnya"
              >
                <ChevronLeft size={22} />
              </button>
              <button
                onClick={(e) => {
                  e.stopPropagation();
                  next();
                }}
                className="absolute right-2 sm:right-6 top-1/2 -translate-y-1/2 flex h-11 w-11 items-center justify-center rounded-full bg-dark-card/80 text-cream/80 ring-1 ring-dark-border backdrop-blur-sm transition-all hover:bg-dark-card hover:text-sage active:scale-95"
                aria-label="Foto selanjutnya"
              >
                <ChevronRight size={22} />
              </button>
            </>
          )}
        </div>

        {/* Bottom Caption Bar */}
        <div
          className="relative z-10 w-full px-4 py-4 sm:px-8 sm:py-6"
          onClick={(e) => e.stopPropagation()}
        >
          {currentImg.caption && (
            <div className="mx-auto max-w-3xl rounded-xl bg-dark-card/80 px-4 py-2.5 text-center ring-1 ring-dark-border backdrop-blur-sm">
              <p className="text-xs sm:text-sm text-cream/90 leading-relaxed line-clamp-2">
                {currentImg.caption}
              </p>
            </div>
          )}
        </div>
      </motion.div>
    </AnimatePresence>
  );
}
