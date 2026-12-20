"use client";

import { useEffect, useRef, useState } from "react";
import type React from "react";

interface MagneticButtonProps {
  children: React.ReactNode;
  className?: string;
  onClick?: () => void;
  type?: "button" | "submit" | "reset";
  disabled?: boolean;
  strength?: number;
}

/**
 * Magnetic Button: container leans toward the cursor and the inner label leans further.
 */
export function MagneticButton({
  children,
  className = "",
  onClick,
  type = "button",
  disabled = false,
  strength = 0.25
}: MagneticButtonProps) {
  const ref = useRef<HTMLButtonElement>(null);
  const [offset, setOffset] = useState({ x: 0, y: 0 });

  function handleMove(e: React.MouseEvent<HTMLButtonElement>) {
    if (disabled || !ref.current) return;
    const rect = ref.current.getBoundingClientRect();
    const dx = (e.clientX - (rect.left + rect.width / 2)) * strength;
    const dy = (e.clientY - (rect.top + rect.height / 2)) * strength;
    setOffset({ x: dx, y: dy });
  }

  function handleLeave() {
    setOffset({ x: 0, y: 0 });
  }

  return (
    <button
      ref={ref}
      type={type}
      disabled={disabled}
      onClick={onClick}
      onMouseMove={handleMove}
      onMouseLeave={handleLeave}
      style={{
        transform: `translate3d(${offset.x}px, ${offset.y}px, 0)`,
        transition: offset.x === 0 && offset.y === 0 ? "transform 280ms cubic-bezier(0.22, 1, 0.36, 1)" : "transform 60ms linear"
      }}
      className={className}
    >
      <span
        className="inline-flex items-center justify-center gap-1.5"
        style={{
          transform: `translate3d(${offset.x * 0.45}px, ${offset.y * 0.45}px, 0)`,
          transition: offset.x === 0 && offset.y === 0 ? "transform 320ms cubic-bezier(0.22, 1, 0.36, 1)" : "transform 60ms linear"
        }}
      >
        {children}
      </span>
    </button>
  );
}

interface HoldToConfirmButtonProps {
  onConfirm: () => void;
  children: React.ReactNode;
  holdingLabel?: string;
  durationMs?: number;
  className?: string;
  disabled?: boolean;
}

/**
 * Hold to Confirm: fills while held; releasing early drains back smoothly for safer deletes.
 */
export function HoldToConfirmButton({
  onConfirm,
  children,
  holdingLabel = "Hold...",
  durationMs = 850,
  className = "",
  disabled = false
}: HoldToConfirmButtonProps) {
  const [holding, setHolding] = useState(false);
  const [progress, setProgress] = useState(0);
  const rafRef = useRef<number | null>(null);
  const startRef = useRef<number>(0);

  useEffect(() => {
    return () => {
      if (rafRef.current) cancelAnimationFrame(rafRef.current);
    };
  }, []);

  function startHold() {
    if (disabled) return;
    setHolding(true);
    startRef.current = performance.now();

    const tick = (now: number) => {
      const elapsed = now - startRef.current;
      const pct = Math.min(1, elapsed / durationMs);
      setProgress(pct);
      if (pct >= 1) {
        setHolding(false);
        setProgress(0);
        onConfirm();
        return;
      }
      rafRef.current = requestAnimationFrame(tick);
    };
    rafRef.current = requestAnimationFrame(tick);
  }

  function cancelHold() {
    if (rafRef.current) cancelAnimationFrame(rafRef.current);
    setHolding(false);
    setProgress(0);
  }

  return (
    <button
      type="button"
      disabled={disabled}
      onPointerDown={startHold}
      onPointerUp={cancelHold}
      onPointerLeave={cancelHold}
      onPointerCancel={cancelHold}
      className={`relative overflow-hidden select-none ${className}`}
    >
      <span
        aria-hidden="true"
        className="pointer-events-none absolute inset-y-0 left-0 bg-red-500/25 dark:bg-red-500/35"
        style={{
          width: `${Math.round(progress * 100)}%`,
          transition: holding ? "none" : "width 240ms cubic-bezier(0.22, 1, 0.36, 1)"
        }}
      />
      <span className="relative z-10 inline-flex items-center gap-1.5">
        {holding ? holdingLabel : children}
      </span>
    </button>
  );
}

interface ProgressButtonProps {
  loading: boolean;
  children: React.ReactNode;
  loadingLabel?: string;
  type?: "button" | "submit" | "reset";
  onClick?: () => void;
  className?: string;
  disabled?: boolean;
}

/**
 * Button to Progress: morphs the button into a sleek progress bar while loading, then back.
 */
export function ProgressButton({
  loading,
  children,
  loadingLabel = "Working...",
  type = "button",
  onClick,
  className = "",
  disabled = false
}: ProgressButtonProps) {
  return (
    <button
      type={type}
      disabled={disabled || loading}
      onClick={onClick}
      className={`relative overflow-hidden transition-all duration-300 ${
        loading ? "h-9 px-6 opacity-90" : ""
      } ${className}`}
    >
      {loading ? (
        <span className="flex w-full flex-col items-center justify-center gap-1">
          <span className="text-[11px] font-medium tracking-wide">{loadingLabel}</span>
          <span className="relative h-1 w-24 overflow-hidden rounded-full bg-white/25">
            <span
              className="absolute inset-y-0 left-0 w-10 rounded-full bg-white"
              style={{ animation: "tc-progress-indeterminate 1s ease-in-out infinite" }}
            />
          </span>
        </span>
      ) : (
        children
      )}
    </button>
  );
}
