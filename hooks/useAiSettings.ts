'use client';

import { useState, useEffect } from 'react';
import { checkServerAiStatus } from '@/lib/ai-service';

export function useAiSettings(options?: { lazy?: boolean }) {
  const [apiKey, setApiKey] = useState('');
  const [model, setModel] = useState('gpt-4o-mini');
  const [temperature, setTemperature] = useState(0.7);
  const [isServerActive, setIsServerActive] = useState(false);
  const [hasCheckedStatus, setHasCheckedStatus] = useState(false);
  const [showApiKeyInput, setShowApiKeyInput] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [isMounted, setIsMounted] = useState(false);

  const triggerServerCheck = async () => {
    if (hasCheckedStatus) return isServerActive;
    try {
      const active = await checkServerAiStatus();
      setIsServerActive(active);
      setHasCheckedStatus(true);
      return active;
    } catch {
      return false;
    }
  };

  useEffect(() => {
    const timer = setTimeout(() => {
      setIsMounted(true);
      setApiKey(localStorage.getItem('toolvines_openai_api_key') ?? '');
      setModel(localStorage.getItem('toolvines_openai_model') ?? 'gpt-4o-mini');
      
      const savedTemp = localStorage.getItem('toolvines_openai_temperature');
      if (savedTemp) {
        const parsed = parseFloat(savedTemp);
        if (!isNaN(parsed)) {
          setTemperature(parsed);
        }
      }
    }, 0);

    if (!options?.lazy) {
      checkServerAiStatus().then((active) => {
        setIsServerActive(active);
        setHasCheckedStatus(true);
      });
    }

    return () => clearTimeout(timer);
  }, []);

  const saveApiKey = (key: string) => {
    setApiKey(key);
    if (typeof window !== 'undefined') {
      localStorage.setItem('toolvines_openai_api_key', key);
    }
  };

  const saveModel = (selectedModel: string) => {
    setModel(selectedModel);
    if (typeof window !== 'undefined') {
      localStorage.setItem('toolvines_openai_model', selectedModel);
    }
  };

  const saveTemperature = (temp: number) => {
    setTemperature(temp);
    if (typeof window !== 'undefined') {
      localStorage.setItem('toolvines_openai_temperature', temp.toString());
    }
  };

  const clearApiKey = () => {
    setApiKey('');
    if (typeof window !== 'undefined') {
      localStorage.removeItem('toolvines_openai_api_key');
    }
  };

  const effectiveApiKey = apiKey || process.env.NEXT_PUBLIC_OPENAI_API_KEY || '';
  const hasAiSupport = Boolean(effectiveApiKey || isServerActive);

  return {
    apiKey,
    model,
    temperature,
    isServerActive,
    hasCheckedStatus,
    showApiKeyInput,
    setShowApiKeyInput,
    showPassword,
    setShowPassword,
    isMounted,
    saveApiKey,
    saveModel,
    saveTemperature,
    clearApiKey,
    effectiveApiKey,
    hasAiSupport,
    triggerServerCheck,
  };
}
