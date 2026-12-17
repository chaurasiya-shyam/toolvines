'use client';

import { useState, useEffect } from 'react';
import { fetchServerAiStatus, type ServerAiStatus } from '@/lib/ai-service';

export function useAiSettings(options?: { lazy?: boolean }) {
  const [apiKey, setApiKey] = useState('');
  const [model, setModel] = useState('gpt-4o-mini');
  const [temperature, setTemperature] = useState(0.7);
  const [isServerActive, setIsServerActive] = useState(false);
  const [serverStatus, setServerStatus] = useState<ServerAiStatus | null>(null);
  const [hasCheckedStatus, setHasCheckedStatus] = useState(false);
  const [showApiKeyInput, setShowApiKeyInput] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [isMounted, setIsMounted] = useState(false);

  const triggerServerCheck = async () => {
    if (hasCheckedStatus) return isServerActive;
    try {
      const status = await fetchServerAiStatus();
      const active = Boolean(status?.ok && status.configured);
      setServerStatus(status);
      setIsServerActive(active);
      setHasCheckedStatus(true);
      return active;
    } catch {
      return false;
    }
  };

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setIsMounted(true);
    try {
      // eslint-disable-next-line react-hooks/set-state-in-effect
      setApiKey(localStorage.getItem('toolvines_openai_api_key') ?? '');
      // eslint-disable-next-line react-hooks/set-state-in-effect
      setModel(localStorage.getItem('toolvines_openai_model') ?? 'gpt-4o-mini');

      const savedTemp = localStorage.getItem('toolvines_openai_temperature');
      if (savedTemp) {
        const parsed = parseFloat(savedTemp);
        if (!isNaN(parsed)) {
          // eslint-disable-next-line react-hooks/set-state-in-effect
          setTemperature(parsed);
        }
      }
    } catch { /* ignore */ }

    const isTest = typeof process !== 'undefined' && process.env.NODE_ENV === 'test';
    if (!options?.lazy && !isTest) {
      fetchServerAiStatus()
        .then((status) => {
          setServerStatus(status);
          setIsServerActive(Boolean(status?.ok && status.configured));
          setHasCheckedStatus(true);
        })
        .catch(() => {});
    }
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

  const updateQuotaRemaining = (
    remaining?: number,
    limit?: number,
    budgetShieldActive?: boolean,
  ) => {
    setServerStatus((prev) => {
      if (!prev) return prev;
      const nextQuota =
        typeof remaining === 'number' && prev.quota
          ? {
              ...prev.quota,
              remaining,
              limit: typeof limit === 'number' ? limit : prev.quota.limit,
              allowed: remaining > 0,
            }
          : prev.quota;
      return {
        ...prev,
        quota: nextQuota,
        ...(typeof budgetShieldActive === 'boolean'
          ? {
              budgetShieldActive,
              configured: budgetShieldActive ? false : prev.configured,
            }
          : {}),
      };
    });
  };

  const effectiveApiKey = apiKey || process.env.NEXT_PUBLIC_OPENAI_API_KEY || '';
  const hasAiSupport = Boolean(effectiveApiKey || isServerActive);

  return {
    apiKey,
    model,
    temperature,
    isServerActive,
    serverStatus,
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
    triggerServerCheck,
    updateQuotaRemaining,
    effectiveApiKey,
    hasAiSupport,
  };
}
