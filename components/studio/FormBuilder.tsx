import React, { useState } from 'react';
import { Sparkles, ChevronDown, ChevronUp, Plus, ArrowUp, ArrowDown, Trash2 } from 'lucide-react';
import { FormSection, FormField } from '@/lib/studio/types';
import PhotoCropper from './PhotoCropper';

interface FormBuilderProps {
  formSchema: FormSection[];
  formData: Record<string, any>;
  onChange: (key: string, value: any) => void;
  lang?: 'en' | 'hi' | 'bilingual';
  onLangChange?: (lang: 'en' | 'hi' | 'bilingual') => void;
  toolId: string;
  onAiGenerate?: (fieldId: string, label: string) => void;
  onTranslate?: (fieldId: string, value: string) => void;
  translatingKeys?: Record<string, boolean>;
  onAddField?: (sectionId: string) => void;
  onAddSection?: () => void;
  onMoveSection?: (sectionId: string, direction: 'up' | 'down') => void;
  onDeleteSection?: (sectionId: string) => void;
}

export default function FormBuilder({
  formSchema,
  formData,
  onChange,
  lang = 'en',
  onLangChange,
  toolId,
  onAiGenerate,
  onTranslate,
  translatingKeys = {},
  onAddField,
  onAddSection,
  onMoveSection,
  onDeleteSection
}: FormBuilderProps) {
  const [expandedSections, setExpandedSections] = useState<Record<string, boolean>>(() => {
    // Default expand the first section
    const initial: Record<string, boolean> = {};
    formSchema.forEach((sec, idx) => {
      initial[sec.id] = idx === 0;
    });
    return initial;
  });

  const toggleSection = (sectionId: string) => {
    setExpandedSections(prev => ({
      ...prev,
      [sectionId]: !prev[sectionId]
    }));
  };

  const isBiodata = toolId === 'biodata-maker';

  return (
    <div className="space-y-4">
      {/* Language Toggle for Biodata Maker */}
      {isBiodata && onLangChange && (
        <div className="p-4 bg-indigo-50/50 border border-indigo-100 rounded-2xl">
          <label className="text-xs font-bold text-slate-500 uppercase tracking-wider block mb-2">
            Output Language Format
          </label>
          <div className="grid grid-cols-3 gap-2">
            {(['en', 'hi', 'bilingual'] as const).map(l => (
              <button
                key={l}
                type="button"
                onClick={() => onLangChange(l)}
                className={`py-1.5 px-3 rounded-xl text-xs font-bold border transition ${
                  lang === l
                     ? 'bg-white text-indigo-700 border-indigo-200 shadow-xs'
                     : 'bg-transparent text-slate-600 border-transparent hover:bg-slate-100'
                }`}
              >
                {l === 'en' ? 'English' : l === 'hi' ? 'Hindi / हिंदी' : 'Hindi + English'}
              </button>
            ))}
          </div>
        </div>
      )}

      {/* Dynamic Sections */}
      {formSchema.map((section) => {
        const isExpanded = expandedSections[section.id];
        
        // Hide sidebar fields if we are single-column in resume builder
        if (toolId === 'resume-builder' && section.id === 'sidebar') {
          // We can show it because even if single-column layout doesn't use it,
          // the user might change template and we want to keep data.
        }

        return (
          <div
            key={section.id}
            className="border border-slate-200 dark:border-slate-800 rounded-2xl overflow-hidden bg-white dark:bg-slate-900 shadow-2xs transition"
          >
            {/* Header */}
            <div
              className="w-full flex items-center justify-between p-4 bg-slate-50/50 dark:bg-slate-900/50 border-b border-slate-100 dark:border-slate-850 hover:bg-slate-100/30 dark:hover:bg-slate-850/30 transition text-left"
            >
              <button
                type="button"
                onClick={() => toggleSection(section.id)}
                className="flex-grow text-xs font-black uppercase tracking-wider text-slate-700 dark:text-slate-300 text-left outline-none cursor-pointer"
              >
                {section.title}
              </button>
                            <div className="flex items-center gap-2 pl-2">
                {onMoveSection && (
                  <div className="flex items-center gap-0.5 border-r border-slate-200 dark:border-slate-800 pr-1.5 mr-0.5">
                    <button
                      type="button"
                      onClick={() => onMoveSection(section.id, 'up')}
                      disabled={formSchema.indexOf(section) === 0}
                      className="p-1 rounded-lg text-slate-400 hover:text-slate-650 dark:hover:text-slate-200 disabled:opacity-30 disabled:hover:text-slate-400 transition cursor-pointer"
                      title="Move Section Up"
                      aria-label="Move Section Up"
                    >
                      <ArrowUp className="h-3.5 w-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => onMoveSection(section.id, 'down')}
                      disabled={formSchema.indexOf(section) === formSchema.length - 1}
                      className="p-1 rounded-lg text-slate-400 hover:text-slate-650 dark:hover:text-slate-200 disabled:opacity-30 disabled:hover:text-slate-400 transition cursor-pointer"
                      title="Move Section Down"
                      aria-label="Move Section Down"
                    >
                      <ArrowDown className="h-3.5 w-3.5" />
                    </button>
                  </div>
                )}

                {onDeleteSection && (
                  <button
                    type="button"
                    onClick={() => onDeleteSection(section.id)}
                    className="p-1 rounded-lg text-slate-400 hover:text-rose-500 transition cursor-pointer mr-0.5"
                    title="Delete Section"
                    aria-label="Delete Section"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                )}

                {onAddField && (
                  <button
                    type="button"
                    onClick={() => onAddField(section.id)}
                    className="p-1 rounded-lg hover:bg-slate-200 dark:hover:bg-slate-800 text-slate-500 hover:text-indigo-650 dark:hover:text-indigo-400 transition cursor-pointer"
                    title="Add Custom Field"
                    aria-label="Add Custom Field"
                  >
                    <Plus className="h-3.5 w-3.5" />
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => toggleSection(section.id)}
                  className="p-1 rounded-lg hover:bg-slate-200 dark:hover:bg-slate-800 text-slate-500 transition cursor-pointer"
                  aria-label={isExpanded ? "Collapse Section" : "Expand Section"}
                >
                  {isExpanded ? (
                    <ChevronUp className="h-4 w-4" />
                  ) : (
                    <ChevronDown className="h-4 w-4" />
                  )}
                </button>
              </div>
            </div>

            {/* Fields List */}
            {isExpanded && (
              <div className="p-4 space-y-4">
                {section.fields.map((field) => {
                  const val = formData[field.bindKey] ?? '';
                  const isTranslating = translatingKeys[field.bindKey] ?? false;

                  return (
                    <div key={field.id} className="space-y-1">
                      <div className="flex items-center justify-between">
                        <label className="text-xs font-bold text-slate-700 dark:text-slate-350">
                          {field.label}
                        </label>
                        
                        <div className="flex items-center gap-2">
                          {/* Render Translation button for biodata-maker */}
                          {toolId === 'biodata-maker' && field.type !== 'image' && val && typeof val === 'string' && !val.includes(' / ') && (
                            <button
                              type="button"
                              onClick={() => onTranslate?.(field.bindKey, val)}
                              disabled={isTranslating}
                              className="inline-flex items-center gap-1 text-[10px] font-black text-emerald-650 dark:text-emerald-400 hover:text-emerald-800 dark:hover:text-emerald-350 transition cursor-pointer disabled:opacity-50"
                            >
                              {isTranslating ? 'Translating...' : 'Translate / अनुवाद'}
                            </button>
                          )}

                          {/* Render AI button for specific fields */}
                          {onAiGenerate && (
                            (toolId === 'biodata-maker' && field.id === 'aboutMe') ||
                            (toolId === 'resume-builder' && (field.id === 'text' || field.id === 'details'))
                          ) && (
                            <button
                              type="button"
                              onClick={() => onAiGenerate(field.bindKey, field.label)}
                              className="inline-flex items-center gap-1 text-[10px] font-bold text-indigo-650 dark:text-indigo-400 hover:text-indigo-800 dark:hover:text-indigo-300 transition"
                            >
                              <Sparkles className="h-3 w-3" />
                              AI Write
                            </button>
                          )}
                        </div>
                      </div>

                      {field.type === 'image' ? (
                        <PhotoCropper
                          value={val}
                          onChange={(newVal) => onChange(field.bindKey, newVal)}
                          label={field.label}
                        />
                      ) : field.type === 'textarea' ? (
                        <textarea
                          rows={4}
                          value={val}
                          onChange={(e) => onChange(field.bindKey, e.target.value)}
                          placeholder={field.placeholder}
                          className="w-full text-xs font-sans rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-900/50 px-3.5 py-2.5 outline-hidden focus:border-indigo-500 focus:bg-white dark:focus:bg-slate-950 transition"
                        />
                      ) : field.type === 'select' ? (
                        <select
                          value={val}
                          onChange={(e) => onChange(field.bindKey, e.target.value)}
                          className="w-full text-xs rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-900/50 px-3.5 py-2.5 outline-hidden focus:border-indigo-500 focus:bg-white dark:focus:bg-slate-950 transition"
                        >
                          {field.options?.map((opt) => (
                            <option key={opt} value={opt}>
                              {opt}
                            </option>
                          ))}
                        </select>
                      ) : (
                        <input
                          type={field.type}
                          value={val}
                          onChange={(e) => onChange(field.bindKey, e.target.value)}
                          placeholder={field.placeholder}
                          className="w-full text-xs rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-900/50 px-3.5 py-2.5 outline-hidden focus:border-indigo-500 focus:bg-white dark:focus:bg-slate-950 transition"
                        />
                      )}
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        );
      })}

      {onAddSection && (
        <button
          type="button"
          onClick={onAddSection}
          className="w-full py-2.5 bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 border border-dashed border-slate-300 dark:border-slate-700 text-slate-650 dark:text-slate-350 hover:text-slate-900 dark:hover:text-white rounded-2xl text-xs font-bold transition flex items-center justify-center gap-1.5 cursor-pointer mt-2"
        >
          <Plus className="h-4 w-4 text-slate-500" />
          Add Custom Section
        </button>
      )}
    </div>
  );
}
