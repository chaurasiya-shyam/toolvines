'use client';

import React, { useState, useEffect, useMemo, useRef } from 'react';
import { Calendar as CalendarIcon, X, AlertCircle } from 'lucide-react';

interface LocalDateInputProps {
  value: string; // YYYY-MM-DD format
  onChange: (value: string) => void;
  label?: string;
  max?: string;
  min?: string;
  id?: string;
  className?: string;
  /** Use on dark panels, where the normal label colour cannot be read. */
  onDark?: boolean;
  onError?: (error: string) => void;
}

export function getLocalDateFormat(): 'DD/MM/YYYY' | 'MM/DD/YYYY' | 'YYYY-MM-DD' {
  if (typeof window === 'undefined') {
    return 'DD/MM/YYYY';
  }
  try {
    const locale = navigator.language || 'en-US';
    const formatter = new Intl.DateTimeFormat(locale);
    const parts = formatter.formatToParts(new Date(2020, 11, 25)); // 25 Dec 2020
    const firstPart = parts.find(p => p.type === 'month' || p.type === 'day' || p.type === 'year');
    if (firstPart?.type === 'month') {
      return 'MM/DD/YYYY';
    } else if (firstPart?.type === 'year') {
      return 'YYYY-MM-DD';
    }
  } catch (e) {
    // Fallback
  }
  return 'DD/MM/YYYY';
}

function isValidDate(year: number, month: number, day: number): boolean {
  if (year < 1000 || year > 3000) return false;
  if (month < 1 || month > 12) return false;
  const daysInMonth = new Date(year, month, 0).getDate();
  return day >= 1 && day <= daysInMonth;
}

export function parseLocalDateStr(str: string, format: 'DD/MM/YYYY' | 'MM/DD/YYYY' | 'YYYY-MM-DD'): string {
  const clean = str.replace(/[^\d]/g, '');
  if (clean.length < 8) return '';
  
  if (format === 'YYYY-MM-DD') {
    const y = clean.slice(0, 4);
    const m = clean.slice(4, 6);
    const d = clean.slice(6, 8);
    return `${y}-${m}-${d}`;
  } else if (format === 'MM/DD/YYYY') {
    const m = clean.slice(0, 2);
    const d = clean.slice(2, 4);
    const y = clean.slice(4, 8);
    return `${y}-${m}-${d}`;
  } else { // DD/MM/YYYY
    const d = clean.slice(0, 2);
    const m = clean.slice(2, 4);
    const y = clean.slice(4, 8);
    return `${y}-${m}-${d}`;
  }
}

export function formatToLocalDateStr(isoDate: string, format: 'DD/MM/YYYY' | 'MM/DD/YYYY' | 'YYYY-MM-DD'): string {
  if (!isoDate) return '';
  const parts = isoDate.split('-');
  if (parts.length !== 3) return isoDate;
  const [y, m, d] = parts;
  if (format === 'YYYY-MM-DD') {
    return `${y}-${m}-${d}`;
  } else if (format === 'MM/DD/YYYY') {
    return `${m}/${d}/${y}`;
  } else {
    return `${d}/${m}/${y}`;
  }
}

export function LocalDateInput({ value, onChange, label, max, min, id, className = '', onDark = false, onError }: LocalDateInputProps) {
  const [format, setFormat] = useState<'DD/MM/YYYY' | 'MM/DD/YYYY' | 'YYYY-MM-DD'>('DD/MM/YYYY');
  
  const placeholder = useMemo(() => {
    if (format === 'YYYY-MM-DD') return 'YYYY-MM-DD';
    if (format === 'MM/DD/YYYY') return 'MM/DD/YYYY';
    return 'DD/MM/YYYY';
  }, [format]);

  const [textValue, setTextValue] = useState(() => value ? formatToLocalDateStr(value, 'DD/MM/YYYY') : '');
  const [localError, setLocalError] = useState('');
  const [isFocused, setIsFocused] = useState(false);
  const hiddenInputRef = useRef<HTMLInputElement>(null);
  const [isInternal, setIsInternal] = useState(false);
  const [prevValue, setPrevValue] = useState(value);

  useEffect(() => {
    onError?.(localError);
  }, [localError, onError]);

  // Sync format and textValue on mount or value changes
  useEffect(() => {
    const detectedFormat = getLocalDateFormat();
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setFormat(detectedFormat);
    if (value) {
      // eslint-disable-next-line react-hooks/set-state-in-effect
      setTextValue(formatToLocalDateStr(value, detectedFormat));
    } else {
      // eslint-disable-next-line react-hooks/set-state-in-effect
      setTextValue('');
    }
  }, [value]);

  // Sync state during render when value prop changes from outside (e.g., preset or date picker)
  if (value !== prevValue) {
    setPrevValue(value);
    if (!isInternal) {
      if (value) {
        const formatted = formatToLocalDateStr(value, format);
        setTextValue(formatted);
        setLocalError('');
      } else {
        setTextValue('');
        setLocalError('');
      }
    }
    setIsInternal(false);
  } else if (isInternal) {
    setIsInternal(false);
  }

  const handleTextChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setIsInternal(true);
    let val = e.target.value;
    
    // Check if it's a standard YYYY-MM-DD ISO string
    if (/^\d{4}-\d{2}-\d{2}$/.test(val)) {
      const [y, m, d] = val.split('-').map(Number);
      if (isValidDate(y, m, d)) {
        if (max && val > max) {
          const formattedMax = formatToLocalDateStr(max, format);
          setLocalError(`Date cannot be after ${formattedMax}.`);
          onChange('');
          return;
        }
        if (min && val < min) {
          const formattedMin = formatToLocalDateStr(min, format);
          setLocalError(`Date cannot be before ${formattedMin}.`);
          onChange('');
          return;
        }
        setLocalError('');
        setTextValue(formatToLocalDateStr(val, format));
        onChange(val);
        return;
      }
    }

    const digits = val.replace(/\D/g, '').slice(0, 8);
    
    let formatted = '';
    if (format === 'YYYY-MM-DD') {
      if (digits.length > 0) formatted += digits.slice(0, 4);
      if (digits.length > 4) formatted += '-' + digits.slice(4, 6);
      if (digits.length > 6) formatted += '-' + digits.slice(6, 8);
    } else {
      if (digits.length > 0) formatted += digits.slice(0, 2);
      if (digits.length > 2) formatted += '/' + digits.slice(2, 4);
      if (digits.length > 4) formatted += '/' + digits.slice(4, 8);
    }
    
    setTextValue(formatted);
    
    if (digits.length === 8) {
      let d = 0, m = 0, y = 0;
      if (format === 'YYYY-MM-DD') {
        y = Number(digits.slice(0, 4));
        m = Number(digits.slice(4, 6));
        d = Number(digits.slice(6, 8));
      } else if (format === 'MM/DD/YYYY') {
        m = Number(digits.slice(0, 2));
        d = Number(digits.slice(2, 4));
        y = Number(digits.slice(4, 8));
      } else { // DD/MM/YYYY
        d = Number(digits.slice(0, 2));
        m = Number(digits.slice(2, 4));
        y = Number(digits.slice(4, 8));
      }

      if (isValidDate(y, m, d)) {
        const isoDate = `${y}-${String(m).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
        if (max && isoDate > max) {
          const formattedMax = formatToLocalDateStr(max, format);
          setLocalError(`Date cannot be after ${formattedMax}.`);
          onChange('');
        } else if (min && isoDate < min) {
          const formattedMin = formatToLocalDateStr(min, format);
          setLocalError(`Date cannot be before ${formattedMin}.`);
          onChange('');
        } else {
          setLocalError('');
          onChange(isoDate);
        }
      } else {
        setLocalError('Invalid calendar date.');
        onChange('');
      }
    } else {
      setLocalError(''); // clear error while typing incomplete date
      onChange(''); // parent receives empty until valid
    }
  };

  const handleBlur = () => {
    setIsFocused(false);
    const digits = textValue.replace(/\D/g, '');
    if (digits.length > 0 && digits.length < 8) {
      setLocalError(`Incomplete date. Use ${placeholder}`);
    }
  };

  const handleFocus = () => {
    setIsFocused(true);
  };

  const handleCalendarClick = () => {
    if (hiddenInputRef.current) {
      try {
        hiddenInputRef.current.showPicker();
      } catch (err) {
        hiddenInputRef.current.click();
      }
    }
  };

  const handleHiddenInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const val = e.target.value; // YYYY-MM-DD
    setIsInternal(true);
    if (val) {
      if (max && val > max) {
        const formattedMax = formatToLocalDateStr(max, format);
        setLocalError(`Date cannot be after ${formattedMax}.`);
        onChange('');
        return;
      }
      if (min && val < min) {
        const formattedMin = formatToLocalDateStr(min, format);
        setLocalError(`Date cannot be before ${formattedMin}.`);
        onChange('');
        return;
      }
      setTextValue(formatToLocalDateStr(val, format));
      onChange(val);
      setLocalError('');
    } else {
      setTextValue('');
      onChange('');
      setLocalError('');
    }
  };

  const handleClear = () => {
    setIsInternal(true);
    setTextValue('');
    setLocalError('');
    onChange('');
  };

  return (
    <div className={`relative ${className}`}>
      {label && (
        <label htmlFor={id} className={`tv-label font-medium ${onDark ? 'text-slate-300' : 'text-slate-700 dark:text-slate-300'}`}>
          {label} <span className={`text-[10px] font-normal ${onDark ? 'text-slate-300' : 'text-slate-500 dark:text-slate-400'}`}>({placeholder})</span>
        </label>
      )}
      
      <div className="relative mt-1.5 flex items-center">
        <input
          type="text"
          id={id}
          value={textValue}
          onChange={handleTextChange}
          onFocus={handleFocus}
          onBlur={handleBlur}
          placeholder={placeholder}
          className={`tv-input pr-20 ${localError ? 'border-red-500 focus:border-red-500 focus:ring-red-200' : ''}`}
        />
        
        {/* Helper Action Buttons */}
        <div className="absolute right-2 flex items-center gap-1">
          {textValue && (
            <button
              type="button"
              onClick={handleClear}
              className="p-1.5 text-slate-400 hover:text-slate-650 rounded-lg hover:bg-slate-150 transition-colors"
              title="Clear date"
              aria-label="Clear date"
            >
              <X className="h-4 w-4" />
            </button>
          )}
          <button
            type="button"
            onClick={handleCalendarClick}
            className="p-1.5 text-slate-500 hover:text-indigo-600 rounded-lg hover:bg-indigo-50 transition-colors dark:text-slate-400 dark:hover:bg-indigo-950/40 dark:hover:text-indigo-400"
            title="Open calendar"
            aria-label="Open calendar"
          >
            <CalendarIcon className="h-4 w-4" />
          </button>
        </div>

        {/* Hidden native input to leverage browser's native date picker UI */}
        <input aria-label="Pick a date"
          type="date"
          ref={hiddenInputRef}
          value={value || ''}
          max={max}
          min={min}
          onChange={handleHiddenInputChange}
          className="absolute opacity-0 pointer-events-none w-0 h-0 right-0"
          tabIndex={-1}
        />
      </div>

      {localError && (
        <span className="mt-1 flex items-center gap-1 text-[11px] text-red-650 font-medium animate-fade-in dark:text-red-400">
          <AlertCircle className="h-3.5 w-3.5" />
          {localError}
        </span>
      )}
    </div>
  );
}
