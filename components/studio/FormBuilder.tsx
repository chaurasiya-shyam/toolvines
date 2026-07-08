import React, { useState } from 'react';
import { 
  Sparkles, ChevronDown, ChevronUp, ChevronRight, Plus, ArrowUp, ArrowDown, Trash2,
  User, Briefcase, GraduationCap, Calendar, Clock, MapPin, Compass,
  Users, Phone, Mail, Heart, FileText, Languages, Code, DollarSign, Info
} from 'lucide-react';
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
  expandedSections?: Record<string, boolean>;
  onToggleSection?: (sectionId: string) => void;
}

function getFieldIcon(bindKey: string) {
  const key = bindKey.toLowerCase();
  if (key.includes('name')) return <User className="h-3.5 w-3.5 text-indigo-400 shrink-0" />;
  if (key.includes('dob') || key.includes('date')) return <Calendar className="h-3.5 w-3.5 text-indigo-400 shrink-0" />;
  if (key.includes('tob') || key.includes('time')) return <Clock className="h-3.5 w-3.5 text-indigo-400 shrink-0" />;
  if (key.includes('pob') || key.includes('place') || key.includes('address') || key.includes('native')) return <MapPin className="h-3.5 w-3.5 text-indigo-400 shrink-0" />;
  if (key.includes('height')) return <Compass className="h-3.5 w-3.5 text-indigo-400 shrink-0" />;
  if (key.includes('complexion')) return <User className="h-3.5 w-3.5 text-indigo-400 shrink-0" />;
  
  if (key.includes('rashi') || key.includes('gothra') || key.includes('nakshatra') || key.includes('gan') || key.includes('nadi')) return <Compass className="h-3.5 w-3.5 text-indigo-400 shrink-0" />;
  if (key.includes('manglik')) return <Heart className="h-3.5 w-3.5 text-indigo-400 shrink-0" />;
  if (key.includes('religious') || key.includes('header')) return <Sparkles className="h-3.5 w-3.5 text-indigo-400 shrink-0" />;
  
  if (key.includes('education')) return <GraduationCap className="h-3.5 w-3.5 text-indigo-400 shrink-0" />;
  if (key.includes('occupation') || key.includes('job') || key.includes('work') || key.includes('experience')) return <Briefcase className="h-3.5 w-3.5 text-indigo-400 shrink-0" />;
  if (key.includes('income')) return <DollarSign className="h-3.5 w-3.5 text-indigo-400 shrink-0" />;
  
  if (key.includes('relation') || key.includes('family')) return <Users className="h-3.5 w-3.5 text-indigo-400 shrink-0" />;
  if (key.includes('phone') || key.includes('mobile')) return <Phone className="h-3.5 w-3.5 text-indigo-400 shrink-0" />;
  if (key.includes('email')) return <Mail className="h-3.5 w-3.5 text-indigo-400 shrink-0" />;
  
  if (key.includes('summary') || key.includes('profile')) return <FileText className="h-3.5 w-3.5 text-indigo-400 shrink-0" />;
  if (key.includes('skills')) return <Code className="h-3.5 w-3.5 text-indigo-400 shrink-0" />;
  if (key.includes('languages')) return <Languages className="h-3.5 w-3.5 text-indigo-400 shrink-0" />;
  
  return <Info className="h-3.5 w-3.5 text-indigo-400 shrink-0" />;
}

function getSectionIcon(sectionId: string) {
  const id = sectionId.toLowerCase();
  if (id.includes('personal')) return <User className="h-4 w-4 text-indigo-400 shrink-0" />;
  if (id.includes('astro') || id.includes('horoscope')) return <Sparkles className="h-4 w-4 text-indigo-400 shrink-0" />;
  if (id.includes('education') || id.includes('career')) return <GraduationCap className="h-4 w-4 text-indigo-400 shrink-0" />;
  if (id.includes('family')) return <Users className="h-4 w-4 text-indigo-400 shrink-0" />;
  if (id.includes('contact')) return <Phone className="h-4 w-4 text-indigo-400 shrink-0" />;
  if (id.includes('summary')) return <FileText className="h-4 w-4 text-indigo-400 shrink-0" />;
  if (id.includes('experience')) return <Briefcase className="h-4 w-4 text-indigo-400 shrink-0" />;
  if (id.includes('projects')) return <Code className="h-4 w-4 text-indigo-400 shrink-0" />;
  if (id.includes('sidebar')) return <Users className="h-4 w-4 text-indigo-400 shrink-0" />;
  return <Info className="h-4 w-4 text-indigo-400 shrink-0" />;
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
  onDeleteSection,
  expandedSections: externalExpandedSections,
  onToggleSection,
}: FormBuilderProps) {
  // Use internal state if external is not provided
  const [internalExpandedSections, setInternalExpandedSections] = useState<Record<string, boolean>>(() => {
    const initial: Record<string, boolean> = {};
    formSchema.forEach((sec, idx) => {
      initial[sec.id] = idx === 0;
    });
    return initial;
  });

  const expandedSections = externalExpandedSections || internalExpandedSections;

  const toggleSection = (sectionId: string) => {
    if (onToggleSection) {
      onToggleSection(sectionId);
    } else {
      setInternalExpandedSections(prev => ({
        ...prev,
        [sectionId]: !prev[sectionId]
      }));
    }
  };

  const isBiodata = toolId === 'biodata-maker';

  return (
    <div className="space-y-4">
      {/* Language Toggle for Biodata Maker */}
      {isBiodata && onLangChange && (
        <div className="p-4 bg-slate-900 border border-slate-800 rounded-2xl shadow-inner">
          <label className="text-[10px] font-black text-slate-400 uppercase tracking-wider block mb-2">
            Output Language Format
          </label>
          <div className="grid grid-cols-3 gap-2">
            {(['en', 'hi', 'bilingual'] as const).map(l => (
              <button
                key={l}
                type="button"
                onClick={() => onLangChange(l)}
                className={`py-1.5 px-3 rounded-xl text-xs font-bold border transition duration-200 cursor-pointer ${
                  lang === l
                     ? 'bg-indigo-650 text-white border-indigo-500 shadow-sm'
                     : 'bg-transparent text-slate-400 border-slate-850 hover:bg-slate-850 hover:text-slate-200'
                }`}
              >
                {l === 'en' ? 'English' : l === 'hi' ? 'Hindi / हिंदी' : 'Bilingual'}
              </button>
            ))}
          </div>
        </div>
      )}

      {/* Dynamic Sections */}
      {formSchema.map((section) => {
        const isExpanded = expandedSections[section.id];
        
        return (
          <div
            key={section.id}
            className={`border rounded-2xl overflow-hidden bg-slate-900/50 shadow-sm transition-all duration-300 ${
              isExpanded ? 'border-slate-700/80 shadow-md ring-1 ring-slate-800' : 'border-slate-850 hover:border-slate-800'
            }`}
          >
            {/* Header */}
            <div
              className={`w-full flex items-center justify-between p-4 border-b transition text-left select-none ${
                isExpanded ? 'bg-slate-900 border-slate-800' : 'bg-slate-900/30 border-transparent'
              }`}
            >
              <button
                type="button"
                onClick={() => toggleSection(section.id)}
                className="flex-grow flex items-center gap-2.5 text-xs font-black uppercase tracking-wider text-slate-355 hover:text-slate-100 transition text-left outline-none cursor-pointer"
              >
                {isExpanded ? (
                  <ChevronDown className="h-3.5 w-3.5 text-indigo-400 shrink-0" />
                ) : (
                  <ChevronRight className="h-3.5 w-3.5 text-slate-500 shrink-0" />
                )}
                {getSectionIcon(section.id)}
                <span>{section.title}</span>
              </button>
              
              <div className="flex items-center gap-2 pl-2">
                {onMoveSection && (
                  <div className="flex items-center gap-0.5 border-r border-slate-800 pr-1.5 mr-0.5">
                    <button
                      type="button"
                      onClick={() => onMoveSection(section.id, 'up')}
                      disabled={formSchema.indexOf(section) === 0}
                      className="p-1 rounded-lg text-slate-500 hover:text-slate-200 disabled:opacity-30 transition cursor-pointer"
                      title="Move Section Up"
                      aria-label="Move Section Up"
                    >
                      <ArrowUp className="h-3.5 w-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => onMoveSection(section.id, 'down')}
                      disabled={formSchema.indexOf(section) === formSchema.length - 1}
                      className="p-1 rounded-lg text-slate-500 hover:text-slate-200 disabled:opacity-30 transition cursor-pointer"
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
                    className="p-1 rounded-lg text-slate-500 hover:text-rose-450 transition cursor-pointer mr-0.5"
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
                    className="p-1 rounded-lg hover:bg-slate-800 text-slate-440 hover:text-indigo-400 transition cursor-pointer"
                    title="Add Custom Field"
                    aria-label="Add Custom Field"
                  >
                    <Plus className="h-3.5 w-3.5" />
                  </button>
                )}
              </div>
            </div>

            {/* Fields List */}
            {isExpanded && (
              <div className="p-4 space-y-3.5 bg-slate-950/20 border-t border-slate-900">
                {section.fields.map((field) => {
                  const val = formData[field.bindKey] ?? '';
                  const isTranslating = translatingKeys[field.bindKey] ?? false;
                  const inputId = `input-${field.bindKey.replace(/\./g, '_')}`;

                  return (
                    <div key={field.id} className="space-y-1.5">
                      <div className="flex flex-wrap items-center justify-between gap-1">
                        <label className="flex items-center gap-2 text-xs font-semibold text-slate-355 flex-wrap min-w-0">
                          {getFieldIcon(field.bindKey)}
                          <span className="break-words">{field.label}</span>
                        </label>
                        
                        <div className="flex items-center gap-2">
                          {/* Render Translation button for biodata-maker */}
                          {toolId === 'biodata-maker' && field.type !== 'image' && val && typeof val === 'string' && !val.includes(' / ') && (
                            <button
                              type="button"
                              onClick={() => onTranslate?.(field.bindKey, val)}
                              disabled={isTranslating}
                              className="inline-flex items-center gap-1 text-[10px] font-bold text-emerald-450 hover:text-emerald-350 transition cursor-pointer disabled:opacity-50"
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
                              className="inline-flex items-center gap-1 text-[10px] font-bold text-indigo-450 hover:text-indigo-355 transition cursor-pointer"
                            >
                              <Sparkles className="h-3 w-3 text-indigo-400" />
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
                          id={inputId}
                          rows={4}
                          value={val}
                          onChange={(e) => onChange(field.bindKey, e.target.value)}
                          placeholder={field.placeholder}
                          className="w-full text-xs font-sans rounded-xl border border-slate-850 bg-slate-950 px-3.5 py-2.5 outline-hidden focus:border-indigo-500 focus:bg-slate-900 focus:ring-1 focus:ring-indigo-500/25 transition text-slate-200"
                        />
                      ) : field.type === 'select' ? (
                        <select
                          id={inputId}
                          value={val}
                          onChange={(e) => onChange(field.bindKey, e.target.value)}
                          className="w-full text-xs rounded-xl border border-slate-850 bg-slate-950 px-3.5 py-2.5 outline-hidden focus:border-indigo-500 focus:bg-slate-900 focus:ring-1 focus:ring-indigo-500/25 transition text-slate-200 scheme-dark"
                        >
                          {field.options?.map((opt) => (
                            <option className="bg-slate-950 text-slate-200" key={opt} value={opt}>
                              {opt}
                            </option>
                          ))}
                        </select>
                      ) : (
                        <input
                          id={inputId}
                          type={field.type}
                          value={val}
                          onChange={(e) => onChange(field.bindKey, e.target.value)}
                          placeholder={field.placeholder}
                          className="w-full text-xs rounded-xl border border-slate-850 bg-slate-950 px-3.5 py-2.5 outline-hidden focus:border-indigo-500 focus:bg-slate-900 focus:ring-1 focus:ring-indigo-500/25 transition text-slate-200 scheme-dark"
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
          className="w-full py-2.5 bg-slate-900/30 hover:bg-slate-900/60 border border-dashed border-slate-800 text-slate-400 hover:text-slate-200 rounded-2xl text-xs font-bold transition flex items-center justify-center gap-1.5 cursor-pointer mt-2"
        >
          <Plus className="h-4 w-4 text-slate-500" />
          Add Custom Section
        </button>
      )}
    </div>
  );
}
