export type UiStatusType = 'success' | 'error' | 'info';

export type UiStatus = {
  type: UiStatusType;
  message: string;
} | null;

export function successStatus(message: string): UiStatus {
  return { type: 'success', message };
}

export function errorStatus(message: string): UiStatus {
  return { type: 'error', message };
}

export function infoStatus(message: string): UiStatus {
  return { type: 'info', message };
}