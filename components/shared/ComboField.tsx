"use client";

import { useEffect, useId, useRef, useState } from "react";

/**
 * A text input with a filtered suggestion list.
 *
 * This replaces the native <datalist>, whose popup is rendered by the browser
 * and therefore cannot be sized or styled — long options such as "Information
 * Technology" were being clipped. Here the list is a real DOM element that
 * matches the input width, keeps every option readable, and scrolls once it
 * outgrows the box. The field still accepts any custom value.
 */
export default function ComboField({
  label,
  listId,
  value,
  options,
  error,
  onChange,
  className = "",
}: {
  label: string;
  listId: string;
  value: string;
  options: string[];
  error?: string;
  onChange: (value: string) => void;
  className?: string;
}) {
  const fallbackId = useId();
  const inputId = listId || fallbackId;
  const [open, setOpen] = useState(false);
  const [activeIndex, setActiveIndex] = useState(-1);
  const containerRef = useRef<HTMLDivElement>(null);
  const listRef = useRef<HTMLUListElement>(null);

  // Show every option until the user starts narrowing, then filter as they type.
  const query = value.trim().toLowerCase();
  const matches = query
    ? options.filter((option) => option.toLowerCase().includes(query))
    : options;

  useEffect(() => {
    if (!open) return;
    const handlePointerDown = (event: MouseEvent) => {
      if (!containerRef.current?.contains(event.target as Node)) {
        setOpen(false);
      }
    };
    document.addEventListener("mousedown", handlePointerDown);
    return () => document.removeEventListener("mousedown", handlePointerDown);
  }, [open]);

  // Reset the highlight whenever the filtered list changes underneath it.
  useEffect(() => {
    setActiveIndex(-1);
  }, [value, options]);

  // Keep the keyboard-highlighted option visible in the scrolling list.
  useEffect(() => {
    if (activeIndex < 0) return;
    listRef.current
      ?.querySelector(`#${CSS.escape(`${inputId}-option-${activeIndex}`)}`)
      ?.scrollIntoView({ block: "nearest" });
  }, [activeIndex, inputId]);

  const commit = (option: string) => {
    onChange(option);
    setOpen(false);
    setActiveIndex(-1);
  };

  return (
    <div ref={containerRef} className={`relative ${className}`}>
      <input
        id={inputId}
        role="combobox"
        aria-expanded={open}
        aria-controls={`${inputId}-listbox`}
        aria-autocomplete="list"
        aria-activedescendant={
          open && activeIndex >= 0 ? `${inputId}-option-${activeIndex}` : undefined
        }
        autoComplete="off"
        className={`w-full rounded-2xl border bg-white/80 px-4 py-3 text-sm text-slate-700 outline-none transition focus:border-brand-300 dark:bg-white/5 dark:text-white ${
          error ? "border-red-300" : "border-slate-200 dark:border-white/10"
        }`}
        placeholder={label}
        aria-label={label}
        value={value}
        onChange={(event) => {
          onChange(event.target.value);
          setOpen(true);
        }}
        onFocus={() => setOpen(true)}
        onKeyDown={(event) => {
          if (event.key === "ArrowDown" || event.key === "ArrowUp") {
            event.preventDefault();
            if (!open) {
              setOpen(true);
              return;
            }
            if (matches.length === 0) return;
            const step = event.key === "ArrowDown" ? 1 : -1;
            setActiveIndex((current) => {
              const next = current + step;
              if (next < 0) return matches.length - 1;
              if (next >= matches.length) return 0;
              return next;
            });
            return;
          }

          if (event.key === "Enter" && open && activeIndex >= 0) {
            event.preventDefault();
            commit(matches[activeIndex]);
            return;
          }

          if (event.key === "Escape") {
            setOpen(false);
            setActiveIndex(-1);
          }
        }}
      />

      {open && matches.length > 0 && (
        <div className="absolute z-30 mt-1 w-full overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-lg dark:border-white/10 dark:bg-slate-900">
          <ul
            ref={listRef}
            id={`${inputId}-listbox`}
            role="listbox"
            aria-label={label}
            className="max-h-60 overflow-y-auto overscroll-contain py-1"
          >
            {matches.map((option, index) => (
              <li
                key={option}
                id={`${inputId}-option-${index}`}
                role="option"
                aria-selected={index === activeIndex}
                onMouseDown={(event) => event.preventDefault()}
                onMouseEnter={() => setActiveIndex(index)}
                onClick={() => commit(option)}
                className={`cursor-pointer px-4 py-2.5 text-left text-sm transition ${
                  index === activeIndex
                    ? "bg-brand-50 font-medium text-brand-700 dark:bg-white/10 dark:text-brand-200"
                    : "text-slate-700 hover:bg-slate-50 dark:text-slate-200 dark:hover:bg-white/5"
                }`}
              >
                {/* min-w-0 + break-words keeps long options fully readable
                    instead of being clipped by the popup width. */}
                <span className="block min-w-0 break-words">{option}</span>
              </li>
            ))}
          </ul>
          {/* Reminder so it is obvious the list closes without a selection. */}
          <p className="flex items-center justify-end gap-1.5 border-t border-slate-200 bg-slate-50/80 px-4 py-1.5 text-[11px] text-slate-400 dark:border-white/10 dark:bg-white/[0.03] dark:text-slate-500">
            <kbd className="rounded border border-slate-300 bg-white px-1.5 py-0.5 font-sans text-[10px] font-medium text-slate-500 dark:border-white/15 dark:bg-white/5 dark:text-slate-400">
              Esc
            </kbd>
            to close
          </p>
        </div>
      )}

      {error && <p className="mt-1 text-sm text-red-500">{error}</p>}
    </div>
  );
}