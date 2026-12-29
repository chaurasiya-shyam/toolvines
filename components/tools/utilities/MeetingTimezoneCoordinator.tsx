'use client';

/* eslint-disable react-hooks/set-state-in-effect */

import { dayString } from '@/lib/today';
import { useEffect, useMemo, useState } from 'react';
import { CopyBtn } from '@/components/tools/shared/CopyBtn';

interface TeamMember {
  id: string;
  name: string;
  tz: string;
  flag: string;
}

const DEFAULT_MEMBERS: TeamMember[] = [
  { id: '1', name: 'My Time', tz: 'America/New_York', flag: '🇺🇸' },
  { id: '2', name: 'London Office', tz: 'Europe/London', flag: '🇬🇧' },
  { id: '3', name: 'Mumbai Team', tz: 'Asia/Kolkata', flag: '🇮🇳' },
  { id: '4', name: 'Tokyo Partner', tz: 'Asia/Tokyo', flag: '🇯🇵' },
];

function getFlag(tz: string): string {
  const MAP: Record<string, string> = {
    'America/New_York': '🇺🇸', 'America/Chicago': '🇺🇸', 'America/Denver': '🇺🇸',
    'America/Los_Angeles': '🇺🇸', 'America/Phoenix': '🇺🇸', 'America/Anchorage': '🇺🇸',
    'America/Honolulu': '🇺🇸', 'America/Toronto': '🇨🇦', 'America/Vancouver': '🇨🇦',
    'America/Montreal': '🇨🇦', 'America/Mexico_City': '🇲🇽', 'America/Bogota': '🇨🇴',
    'America/Lima': '🇵🇪', 'America/Santiago': '🇨🇱', 'America/Sao_Paulo': '🇧🇷',
    'America/Argentina/Buenos_Aires': '🇦🇷', 'America/Caracas': '🇻🇪',
    'Europe/London': '🇬🇧', 'Europe/Paris': '🇫🇷', 'Europe/Berlin': '🇩🇪',
    'Europe/Madrid': '🇪🇸', 'Europe/Rome': '🇮🇹', 'Europe/Amsterdam': '🇳🇱',
    'Europe/Brussels': '🇧🇪', 'Europe/Vienna': '🇦🇹', 'Europe/Zurich': '🇨🇭',
    'Europe/Stockholm': '🇸🇪', 'Europe/Oslo': '🇳🇴', 'Europe/Copenhagen': '🇩🇰',
    'Europe/Helsinki': '🇫🇮', 'Europe/Warsaw': '🇵🇱', 'Europe/Prague': '🇨🇿',
    'Europe/Budapest': '🇭🇺', 'Europe/Athens': '🇬🇷', 'Europe/Moscow': '🇷🇺',
    'Europe/Istanbul': '🇹🇷', 'Europe/Kyiv': '🇺🇦',
    'Asia/Dubai': '🇦🇪', 'Asia/Riyadh': '🇸🇦', 'Asia/Kuwait': '🇰🇼',
    'Asia/Karachi': '🇵🇰', 'Asia/Kolkata': '🇮🇳', 'Asia/Colombo': '🇱🇰',
    'Asia/Dhaka': '🇧🇩', 'Asia/Bangkok': '🇹🇭', 'Asia/Ho_Chi_Minh': '🇻🇳',
    'Asia/Jakarta': '🇮🇩', 'Asia/Singapore': '🇸🇬', 'Asia/Kuala_Lumpur': '🇲🇾',
    'Asia/Manila': '🇵🇭', 'Asia/Tokyo': '🇯🇵', 'Asia/Seoul': '🇰🇷',
    'Asia/Shanghai': '🇨🇳', 'Asia/Hong_Kong': '🇭🇰',
    'Australia/Sydney': '🇦🇺', 'Australia/Melbourne': '🇦🇺', 'Australia/Brisbane': '🇦🇺',
    'Australia/Perth': '🇦🇺', 'Pacific/Auckland': '🇳🇿',
    'Africa/Cairo': '🇪🇬', 'Africa/Lagos': '🇳🇬', 'Africa/Johannesburg': '🇿🇦',
    'Africa/Nairobi': '🇰🇪', 'UTC': '🌐',
  };
  if (MAP[tz]) return MAP[tz];
  if (tz.startsWith('America/')) return '🇺🇸';
  if (tz.startsWith('Europe/')) return '🇪🇺';
  if (tz.startsWith('Asia/')) return '🌏';
  if (tz.startsWith('Africa/')) return '🌍';
  if (tz.startsWith('Pacific/')) return '🌊';
  if (tz.startsWith('Australia/')) return '🇦🇺';
  return '🌐';
}

const formatterCache = new Map<string, Intl.DateTimeFormat>();

function getFormatter(tz: string, options: Intl.DateTimeFormatOptions): Intl.DateTimeFormat {
  const keys = Object.keys(options).sort();
  const optionsKey = keys.map((k) => `${k}:${(options as any)[k]}`).join(',');
  const cacheKey = `${tz}|${optionsKey}`;
  
  let formatter = formatterCache.get(cacheKey);
  if (!formatter) {
    formatter = new Intl.DateTimeFormat('en-US', {
      timeZone: tz,
      ...options,
    });
    formatterCache.set(cacheKey, formatter);
  }
  return formatter;
}

// Helper to get offset of a timezone in minutes on a specific UTC date
function getTimezoneOffset(tz: string, date: Date): number {
  try {
    const formatter = getFormatter(tz, {
      year: 'numeric',
      month: 'numeric',
      day: 'numeric',
      hour: 'numeric',
      minute: 'numeric',
      second: 'numeric',
      hour12: false,
    });
    
    const parts = formatter.formatToParts(date);
    const getVal = (type: string) => parseInt(parts.find((p) => p.type === type)?.value || '0', 10);
    
    const year = getVal('year');
    const month = getVal('month');
    const day = getVal('day');
    let hour = getVal('hour');
    const minute = getVal('minute');
    
    if (hour === 24) hour = 0;
    
    const localUtc = Date.UTC(year, month - 1, day, hour, minute);
    const actualUtc = Date.UTC(
      date.getUTCFullYear(),
      date.getUTCMonth(),
      date.getUTCDate(),
      date.getUTCHours(),
      date.getUTCMinutes()
    );
    
    return Math.round((localUtc - actualUtc) / 60000);
  } catch {
    return 0;
  }
}

const WEEKDAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const offsetCache = new Map<string, number>();

function getTimezoneOffsetCached(tz: string, date: Date): number {
  const cacheKey = `${tz}|${date.getUTCFullYear()}-${date.getUTCMonth()}-${date.getUTCDate()}`;
  let offset = offsetCache.get(cacheKey);
  if (offset === undefined) {
    offset = getTimezoneOffset(tz, date);
    offsetCache.set(cacheKey, offset);
  }
  return offset;
}

const baseDatePartsCache = new Map<string, { year: number; month: number; day: number }>();

function getBaseDateParts(baseTz: string, now: Date): { year: number; month: number; day: number } {
  const cacheKey = `${baseTz}|${now.toDateString()}`;
  let parts = baseDatePartsCache.get(cacheKey);
  if (!parts) {
    try {
      const formatter = getFormatter(baseTz, {
        year: 'numeric',
        month: 'numeric',
        day: 'numeric',
      });
      const formatParts = formatter.formatToParts(now);
      const year = parseInt(formatParts.find((p) => p.type === 'year')?.value || '0', 10);
      const month = parseInt(formatParts.find((p) => p.type === 'month')?.value || '0', 10);
      const day = parseInt(formatParts.find((p) => p.type === 'day')?.value || '0', 10);
      parts = { year, month, day };
    } catch {
      parts = { year: now.getFullYear(), month: now.getMonth() + 1, day: now.getDate() };
    }
    baseDatePartsCache.set(cacheKey, parts);
  }
  return parts;
}

// Convert a base timezone's hour (0-23) to a target timezone's local hour and time labels
function getTargetTimeForBaseHour(baseTz: string, targetTz: string, baseHour: number, selectedDate?: string): {
  hour: number;
  label: string;
  dateLabel: string;
} {
  let now = new Date();
  if (selectedDate) {
    const [y, m, d] = selectedDate.split('-').map(Number);
    now = new Date(y, m - 1, d, 12, 0, 0);
  }
  try {
    const { year, month, day } = getBaseDateParts(baseTz, now);
    const tempDate = new Date(Date.UTC(year, month - 1, day, baseHour, 0));
    const baseOffset = getTimezoneOffsetCached(baseTz, tempDate);
    const targetOffset = getTimezoneOffsetCached(targetTz, tempDate);
    const targetUtc = new Date(tempDate.getTime() - baseOffset * 60000 + targetOffset * 60000);
    const targetHour = targetUtc.getUTCHours();
    
    // Time label: e.g. "07:00 PM"
    const ampm = targetHour >= 12 ? 'PM' : 'AM';
    const displayHour = targetHour % 12 === 0 ? 12 : targetHour % 12;
    const targetTimeLabel = `${String(displayHour).padStart(2, '0')}:00 ${ampm}`;
    
    // Date label: e.g. "Thu, Jun 18"
    const weekday = WEEKDAYS[targetUtc.getUTCDay()];
    const monthLabel = MONTHS[targetUtc.getUTCMonth()];
    const dayVal = targetUtc.getUTCDate();
    const targetDateLabel = `${weekday}, ${monthLabel} ${dayVal}`;
    
    return {
      hour: targetHour,
      label: targetTimeLabel,
      dateLabel: targetDateLabel,
    };
  } catch {
    return { hour: baseHour, label: `${baseHour}:00`, dateLabel: '' };
  }
}


function getHourStatus(hour: number): 'work' | 'awake' | 'sleep' {
  if (hour >= 8 && hour < 17) return 'work'; // 8 AM - 5 PM
  if (hour >= 6 && hour < 22) return 'awake'; // 6 AM - 10 PM
  return 'sleep';
}

function getStatusColorClass(status: 'work' | 'awake' | 'sleep', isSelected: boolean) {
  if (status === 'work') {
    return isSelected ? 'bg-emerald-500 text-white font-bold' : 'bg-emerald-100 text-emerald-800 hover:bg-emerald-200 dark:text-emerald-300 dark:bg-emerald-950/40';
  }
  if (status === 'awake') {
    return isSelected ? 'bg-amber-500 text-white font-bold' : 'bg-amber-100 text-amber-800 hover:bg-amber-200 dark:text-amber-200 dark:bg-amber-950/40';
  }
  return isSelected ? 'bg-rose-500 text-white font-bold' : 'bg-rose-100 text-rose-800 hover:bg-rose-200 dark:bg-rose-950/40 dark:text-rose-300';
}

function getNextId(): string {
  return `member-${Date.now()}-${Math.random().toString(36).substring(2, 9)}`;
}

export default function MeetingTimezoneCoordinator() {
  const [baseTz, setBaseTz] = useState('America/New_York');
  const [selectedHour, setSelectedHour] = useState(14); // Default to 2 PM
  const [selectedDate, setSelectedDate] = useState<string>(() => dayString());
  const [members, setMembers] = useState<TeamMember[]>(DEFAULT_MEMBERS);
  const [newMemberName, setNewMemberName] = useState('');
  const [newMemberTz, setNewMemberTz] = useState('Europe/London');
  const [searchQuery, setSearchQuery] = useState('');
  const [showAddMenu, setShowAddMenu] = useState(false);
  const [activeIndex, setActiveIndex] = useState(-1);

  // Safely load preferences on mount
  useEffect(() => {
    // 1. Base Timezone
    const savedBase = localStorage.getItem('tv_meeting_tz_base');
    if (savedBase) {
      setBaseTz(savedBase);
    } else {
      try {
        const localTz = Intl.DateTimeFormat().resolvedOptions().timeZone;
        if (localTz) setBaseTz(localTz);
      } catch {}
    }

    // 2. Members List
    const savedMembers = localStorage.getItem('tv_meeting_tz_members');
    if (savedMembers) {
      try {
        setMembers(JSON.parse(savedMembers));
      } catch {}
    } else {
      try {
        const localTz = Intl.DateTimeFormat().resolvedOptions().timeZone;
        if (localTz) {
          const list = [
            { id: 'local', name: 'My Time (Local)', tz: localTz, flag: getFlag(localTz) },
            ...DEFAULT_MEMBERS.filter((m) => m.tz !== localTz).slice(0, 3),
          ].map((m, idx) => ({ ...m, id: String(idx + 1) }));
          setMembers(list);
        }
      } catch {}
    }
  }, []);

  const saveMembers = (updated: TeamMember[]) => {
    setMembers(updated);
    localStorage.setItem('tv_meeting_tz_members', JSON.stringify(updated));
  };

  const handleBaseTzChange = (tz: string) => {
    setBaseTz(tz);
    localStorage.setItem('tv_meeting_tz_base', tz);
  };

  // Supported timezones list
  const allTimezones = useMemo(() => {
    let zones: string[] = [];
    try {
      zones = Intl.supportedValuesOf('timeZone');
    } catch {
      zones = [
        'UTC', 'America/New_York', 'America/Los_Angeles', 'America/Chicago', 
        'Europe/London', 'Europe/Paris', 'Europe/Berlin', 
        'Asia/Tokyo', 'Asia/Kolkata', 'Asia/Singapore', 'Asia/Dubai',
        'Australia/Sydney', 'Pacific/Auckland'
      ];
    }
    
    const popular = [
      'America/New_York',
      'America/Chicago',
      'America/Denver',
      'America/Los_Angeles',
      'America/Phoenix',
      'UTC',
      'Europe/London',
      'Europe/Paris',
      'Asia/Kolkata',
      'Asia/Tokyo',
      'Singapore',
      'Australia/Sydney'
    ];
    
    const filteredPopular = popular.filter(z => zones.includes(z));
    const rest = zones.filter(z => !popular.includes(z));
    return [...filteredPopular, ...rest];
  }, []);

  const filteredTimezones = useMemo(() => {
    if (!searchQuery.trim()) return [];
    const lower = searchQuery.toLowerCase();
    return allTimezones.filter((tz) => tz.toLowerCase().includes(lower)).slice(0, 8);
  }, [searchQuery, allTimezones]);

  const handleAddMember = (tz: string) => {
    const label = tz.split('/').pop()?.replace(/_/g, ' ') || tz;
    const name = newMemberName.trim() || label;
    const updated = [
      ...members,
      {
        id: getNextId(),
        name,
        tz,
        flag: getFlag(tz),
      },
    ];
    saveMembers(updated);
    setNewMemberName('');
    setSearchQuery('');
    setShowAddMenu(false);
    setActiveIndex(-1);
  };

  const handleRemoveMember = (id: string) => {
    const updated = members.filter((m) => m.id !== id);
    saveMembers(updated);
  };

  // Build the copy text summary of the proposed meeting
  const copyText = useMemo(() => {
    const baseDetails = getTargetTimeForBaseHour(baseTz, baseTz, selectedHour, selectedDate);
    let summary = `Proposed Meeting Schedule\n---------------------------------\n`;
    summary += `Organizer Zone (${baseTz}):\n  ${baseDetails.label} (${baseDetails.dateLabel})\n\n`;
    summary += `Participant Times:\n`;
    
    members.forEach((m) => {
      const target = getTargetTimeForBaseHour(baseTz, m.tz, selectedHour, selectedDate);
      summary += `  • ${m.name} (${m.tz}): ${target.label} (${target.dateLabel})\n`;
    });
    
    return summary;
  }, [baseTz, selectedHour, selectedDate, members]);

  const goldenHours = useMemo(() => {
    if (members.length === 0) return [];
    
    const scores = Array.from({ length: 24 }).map((_, hourIndex) => {
      let score = 0;
      let hasSleep = false;
      
      const baseDetails = getTargetTimeForBaseHour(baseTz, baseTz, hourIndex, selectedDate);
      const baseStatus = getHourStatus(baseDetails.hour);
      if (baseStatus === 'work') score += 2;
      else if (baseStatus === 'awake') score += 1;
      else {
        score -= 10;
        hasSleep = true;
      }
      
      members.forEach((m) => {
        const target = getTargetTimeForBaseHour(baseTz, m.tz, hourIndex, selectedDate);
        const status = getHourStatus(target.hour);
        if (status === 'work') score += 2;
        else if (status === 'awake') score += 1;
        else {
          score -= 10;
          hasSleep = true;
        }
      });
      
      return { hour: hourIndex, score, hasSleep };
    });
    
    const acceptableHours = scores.filter((s) => !s.hasSleep);
    if (acceptableHours.length === 0) return [];
    
    const maxScore = Math.max(...acceptableHours.map((s) => s.score));
    return acceptableHours.filter((s) => s.score === maxScore).map((s) => s.hour);
  }, [baseTz, selectedDate, members]);

  return (
    <div className="space-y-4">
      <div className="rounded-2xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
        
        {/* Top Coordinator Config */}
        <div className="grid gap-4 sm:grid-cols-3 border-b border-slate-100 pb-5 dark:border-slate-800">
          <div>
            <label className="tv-label" htmlFor="meeting-base-tz">Your Base Timezone</label>
            <select
              id="meeting-base-tz"
              value={baseTz}
              onChange={(e) => handleBaseTzChange(e.target.value)}
              className="tv-input"
            >
              {allTimezones.map((tz) => (
                <option key={tz} value={tz}>{tz}</option>
              ))}
            </select>
          </div>

          <div>
            <label className="tv-label" htmlFor="meeting-date-picker">Meeting Date</label>
            <input
              id="meeting-date-picker"
              type="date"
              value={selectedDate}
              onChange={(e) => setSelectedDate(e.target.value)}
              className="tv-input"
            />
          </div>
          
          <div className="flex flex-col justify-end">
            <div className="flex items-center justify-between mb-1">
              <label className="tv-label mb-0" htmlFor="meeting-time-slider">
                Meeting Time: <span className="font-mono text-indigo-600 font-bold dark:text-indigo-400">
                  {selectedHour === 0 ? '12:00 AM' : selectedHour === 12 ? '12:00 PM' : selectedHour > 12 ? `${selectedHour - 12}:00 PM` : `${selectedHour}:00 AM`}
                </span>
              </label>
            </div>
            <input
              id="meeting-time-slider"
              type="range"
              min="0"
              max="23"
              value={selectedHour}
              onChange={(e) => setSelectedHour(parseInt(e.target.value, 10))}
              className="h-2 w-full cursor-pointer appearance-none rounded-lg bg-slate-200 accent-indigo-600"
            />
            <div className="mt-1 flex justify-between text-[10px] text-slate-400 font-mono">
              <span>Mid</span>
              <span>6 AM</span>
              <span>Noon</span>
              <span>6 PM</span>
              <span>11 PM</span>
            </div>
          </div>
        </div>

        {/* Add Team Member Section */}
        <div className="my-5 rounded-xl border border-slate-100 bg-slate-50 p-4 dark:border-slate-800 dark:bg-slate-950/40">
          <p className="mb-2 text-xs font-semibold text-slate-700 dark:text-slate-300">Add Team Member / Location</p>
          <div className="flex flex-wrap gap-2">
            <input aria-label="Team member name"
              type="text"
              placeholder="Member Name (e.g. London Office)"
              value={newMemberName}
              onChange={(e) => setNewMemberName(e.target.value)}
              className="tv-input max-w-xs bg-white dark:bg-slate-900"
            />
            <div className="relative flex-1 min-w-[200px]">
              <input aria-label="Search time zones"
                type="text"
                placeholder="Search timezone (e.g. Tokyo, London)..."
                value={searchQuery}
                onChange={(e) => {
                  setSearchQuery(e.target.value);
                  setShowAddMenu(true);
                  setActiveIndex(-1);
                }}
                onFocus={() => setShowAddMenu(true)}
                onKeyDown={(e) => {
                  if (!showAddMenu || filteredTimezones.length === 0) return;
                  if (e.key === 'ArrowDown') {
                    e.preventDefault();
                    setActiveIndex((prev) => (prev + 1) % filteredTimezones.length);
                  } else if (e.key === 'ArrowUp') {
                    e.preventDefault();
                    setActiveIndex((prev) => (prev - 1 + filteredTimezones.length) % filteredTimezones.length);
                  } else if (e.key === 'Enter') {
                    if (activeIndex >= 0 && activeIndex < filteredTimezones.length) {
                      e.preventDefault();
                      handleAddMember(filteredTimezones[activeIndex]);
                    }
                  } else if (e.key === 'Escape') {
                    setShowAddMenu(false);
                    setActiveIndex(-1);
                  }
                }}
                className="tv-input bg-white dark:bg-slate-900"
                role="combobox"
                aria-expanded={showAddMenu && filteredTimezones.length > 0}
                aria-autocomplete="list"
                aria-controls="timezone-listbox"
                aria-activedescendant={activeIndex >= 0 ? `timezone-option-${activeIndex}` : undefined}
              />
              {showAddMenu && filteredTimezones.length > 0 && (
                <div
                  id="timezone-listbox"
                  role="listbox"
                  aria-label="Timezone suggestions"
                  className="absolute left-0 right-0 z-20 mt-1 max-h-40 overflow-y-auto rounded-lg border border-slate-200 bg-white shadow-lg dark:border-slate-800 dark:bg-slate-900"
                >
                  {filteredTimezones.map((tz, index) => (
                    <button
                      key={tz}
                      id={`timezone-option-${index}`}
                      role="option"
                      aria-selected={index === activeIndex}
                      type="button"
                      onClick={() => handleAddMember(tz)}
                      className={`w-full px-3 py-2 text-left text-xs transition-colors focus:bg-indigo-50 focus:text-indigo-600 focus:outline-none focus:ring-2 focus:ring-indigo-500 ${
                        index === activeIndex
                          ? 'bg-indigo-50 text-indigo-600 ring-2 ring-indigo-500 dark:bg-indigo-950/40 dark:text-indigo-400'
                          : 'hover:bg-indigo-50 hover:text-indigo-600 dark:hover:bg-indigo-950/40 dark:hover:text-indigo-400'
                      }`}
                    >
                      {tz}
                    </button>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Time Coordinator Matrix View */}
        <div className="space-y-4 overflow-x-auto">
          <div className="min-w-[760px] space-y-4">
            
            {/* Header Timeline */}
            <div className="flex items-center gap-3 border-b border-slate-100 pb-2 text-[10px] font-bold text-slate-400 font-mono dark:border-slate-800">
              <div className="w-48 text-left">TEAM MEMBER / LOCATION</div>
              <div className="flex-1 grid grid-cols-24 gap-0.5 text-center">
                {Array.from({ length: 24 }).map((_, i) => (
                  <span
                    key={i}
                    className={`py-0.5 rounded ${i === selectedHour ? 'bg-indigo-100 text-indigo-700 font-bold dark:text-indigo-300 dark:bg-indigo-950/40' : ''}`}
                  >
                    {String(i).padStart(2, '0')}
                  </span>
                ))}
              </div>
              <div className="w-32 text-right">LOCAL TIME</div>
            </div>

            {/* List Rows */}
            {members.length === 0 ? (
              <div className="py-8 text-center text-slate-400">
                No team members added.
              </div>
            ) : (
              members.map((member) => {
                const currentMeeting = getTargetTimeForBaseHour(baseTz, member.tz, selectedHour, selectedDate);
                return (
                  <div key={member.id} className="group flex items-center gap-3 py-1.5 transition-all">
                    
                    {/* Member Details */}
                    <div className="w-48 flex items-center justify-between pr-2">
                      <div className="truncate">
                        <p className="text-xs font-semibold text-slate-700 truncate dark:text-slate-300" title={member.name}>
                          {member.flag} {member.name}
                        </p>
                        <p className="text-[10px] text-slate-400 truncate" title={member.tz}>
                          {member.tz.split('/').pop()?.replace(/_/g, ' ')}
                        </p>
                      </div>
                      <button
                        onClick={() => handleRemoveMember(member.id)}
                        className="opacity-100 md:opacity-0 md:group-hover:opacity-100 focus-visible:opacity-100 text-slate-300 hover:text-red-500 text-xs px-1"
                        title="Remove member"
                        aria-label={`Remove ${member.name}`}
                      >
                        ✕
                      </button>
                    </div>
 
                    {/* 24h block list */}
                    <div className="flex-1 grid grid-cols-24 gap-0.5 h-6">
                      {Array.from({ length: 24 }).map((_, i) => {
                        const cellInfo = getTargetTimeForBaseHour(baseTz, member.tz, i, selectedDate);
                        const status = getHourStatus(cellInfo.hour);
                        return (
                          <div
                            key={i}
                            className={`rounded-sm flex items-center justify-center text-[9px] transition-all cursor-pointer ${getStatusColorClass(
                              status,
                              i === selectedHour
                            )}`}
                            title={`Local time: ${cellInfo.label} (${status.toUpperCase()})`}
                            onClick={() => setSelectedHour(i)}
                          />
                        );
                      })}
                    </div>

                    {/* Exact Proposed local meeting time */}
                    <div className="w-32 text-right font-mono">
                      <span className="text-xs font-bold text-slate-700 block dark:text-slate-300">
                        {currentMeeting.label}
                      </span>
                      <span className="text-[9px] text-slate-400 block truncate">
                        {currentMeeting.dateLabel}
                      </span>
                    </div>

                  </div>
                );
              })
            )}

          </div>
        </div>

        {/* Copy/Export meeting props */}
        {members.length > 0 && (
          <div className="mt-5 border-t border-slate-100 pt-4 space-y-4 dark:border-slate-800">
            <div className="flex justify-between items-center flex-wrap gap-2">
              <span className="text-xs text-slate-500 dark:text-slate-400">
                Select any time slot directly in the matrix to compare offsets.
              </span>
              <div className="flex gap-2 flex-wrap">
                <button
                  type="button"
                  onClick={() => {
                    const [y, m, d] = selectedDate.split('-').map(Number);
                    const dtStart = new Date(Date.UTC(y, m - 1, d, selectedHour, 0, 0));
                    const dtEnd = new Date(dtStart.getTime() + 60 * 60 * 1000);
                    const fmt = (dt: Date) => dt.toISOString().replace(/[-:]/g, '').split('.')[0] + 'Z';
                    const desc = members.map(me => {
                      const t = getTargetTimeForBaseHour(baseTz, me.tz, selectedHour, selectedDate);
                      return `${me.flag} ${me.name}: ${t.label} (${t.dateLabel})`;
                    }).join('\\n');
                    const ics = [
                      'BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//ToolVines//MeetingCoordinator//EN',
                      'BEGIN:VEVENT',
                      `DTSTART:${fmt(dtStart)}`,
                      `DTEND:${fmt(dtEnd)}`,
                      `SUMMARY:Team Meeting`,
                      `DESCRIPTION:${desc}`,
                      'END:VEVENT', 'END:VCALENDAR'
                    ].join('\r\n');
                    const blob = new Blob([ics], { type: 'text/calendar' });
                    const url = URL.createObjectURL(blob);
                    const a = document.createElement('a');
                    a.href = url; a.download = 'meeting.ics'; a.click();
                    URL.revokeObjectURL(url);
                  }}
                  className="rounded-xl border border-indigo-200 bg-indigo-50 px-3 py-1.5 text-xs font-semibold text-indigo-700 hover:bg-indigo-100 transition-colors dark:border-indigo-800 dark:bg-indigo-950/40 dark:text-indigo-300 dark:hover:bg-indigo-950/60"
                >
                  Export .ics
                </button>
                <CopyBtn value={copyText} />
              </div>
            </div>

            {goldenHours.length > 0 && (
              <div className="rounded-xl border border-emerald-100 bg-emerald-50 p-4 text-xs text-emerald-800 dark:bg-emerald-950/40 dark:text-emerald-300 dark:border-emerald-900">
                <strong>Recommended Overlap Hours (Your Zone):</strong>{' '}
                {goldenHours.map((h) => {
                  return h === 0 ? '12:00 AM' : h === 12 ? '12:00 PM' : h > 12 ? `${h - 12}:00 PM` : `${h}:00 AM`;
                }).join(', ')} — Best compatibility for all {members.length} participants.
              </div>
            )}
          </div>
        )}

      </div>

      {/* Legend & Guide */}
      <div className="grid gap-3 sm:grid-cols-2">
        <div className="rounded-xl border border-slate-200 bg-slate-50 p-4 dark:border-slate-800 dark:bg-slate-950/40">
          <h4 className="text-xs font-bold text-slate-700 mb-2 dark:text-slate-300">Color Guide</h4>
          <div className="space-y-2 text-xs">
            <div className="flex items-center gap-2">
              <span className="inline-block h-3.5 w-7 rounded bg-emerald-100 border border-emerald-200 dark:border-emerald-900 dark:bg-emerald-950/40" />
              <span className="text-slate-600 dark:text-slate-400"><strong>Work Hours</strong> (8 AM – 5 PM local)</span>
            </div>
            <div className="flex items-center gap-2">
              <span className="inline-block h-3.5 w-7 rounded bg-amber-100 border border-amber-200 dark:border-amber-900 dark:bg-amber-950/40" />
              <span className="text-slate-600 dark:text-slate-400"><strong>Personal/Awake</strong> (6 AM – 8 AM, 5 PM – 10 PM)</span>
            </div>
            <div className="flex items-center gap-2">
              <span className="inline-block h-3.5 w-7 rounded bg-rose-100 border border-rose-200 dark:border-rose-900 dark:bg-rose-950/40" />
              <span className="text-slate-600 dark:text-slate-400"><strong>Sleep Time</strong> (10 PM – 6 AM local)</span>
            </div>
          </div>
        </div>

        <div className="rounded-xl border border-slate-200 bg-slate-50 p-4 text-xs text-slate-500 flex flex-col justify-center dark:border-slate-800 dark:bg-slate-950/40 dark:text-slate-400">
          <p className="font-semibold text-slate-600 mb-1 dark:text-slate-400">How it works:</p>
          <ul className="list-disc pl-4 space-y-1">
            <li>Choose your baseline timezone and drag the slider to your desired meeting hour.</li>
            <li>Look vertically down the highlighted column to see your team members&apos; status.</li>
            <li>Copy the schedule proposal to email or Slack invites.</li>
          </ul>
        </div>
      </div>
    </div>
  );
}
