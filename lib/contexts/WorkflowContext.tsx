'use client';

import React, { createContext, useContext, useState, ReactNode } from 'react';

export interface WorkflowPayload {
  file: File;
  sourceToolId: string;
}

interface WorkflowContextType {
  payload: WorkflowPayload | null;
  setPayload: (file: File, sourceToolId: string) => void;
  consumePayload: () => WorkflowPayload | null;
}

const WorkflowContext = createContext<WorkflowContextType | undefined>(undefined);

export function WorkflowProvider({ children }: { children: ReactNode }) {
  const [payload, setPayloadState] = useState<WorkflowPayload | null>(null);

  const setPayload = (file: File, sourceToolId: string) => {
    setPayloadState({ file, sourceToolId });
  };

  const consumePayload = () => {
    const current = payload;
    if (payload) {
      setPayloadState(null);
    }
    return current;
  };

  return (
    <WorkflowContext.Provider value={{ payload, setPayload, consumePayload }}>
      {children}
    </WorkflowContext.Provider>
  );
}

export function useWorkflow() {
  const context = useContext(WorkflowContext);
  if (!context) {
    throw new Error('useWorkflow must be used within a WorkflowProvider');
  }
  return context;
}
