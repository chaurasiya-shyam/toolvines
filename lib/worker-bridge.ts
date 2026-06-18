'use client';

export interface WorkerBridgeConfig {
  workerCode: string;
  timeout?: number;
}

export class WorkerBridge<TInput, TOutput> {
  private code: string;
  private timeout: number;
  private worker: Worker | null = null;
  private timerId: any = null;
  private objectUrl: string | null = null;
  private progressCallback: ((val: number) => void) | null = null;

  constructor(config: WorkerBridgeConfig) {
    this.code = config.workerCode;
    this.timeout = config.timeout ?? 30000; // default 30s timeout
  }

  onProgress(callback: (val: number) => void): this {
    this.progressCallback = callback;
    return this;
  }

  run(payload: TInput, transferables?: Transferable[]): Promise<TOutput> {
    this.cancel(); // terminate any active runs

    return new Promise<TOutput>((resolve, reject) => {
      try {
        if (typeof Worker === 'undefined') {
          reject(new Error('Worker is not supported in this environment.'));
          return;
        }

        const blob = new Blob([this.code], { type: 'application/javascript' });
        this.objectUrl = URL.createObjectURL(blob);
        this.worker = new Worker(this.objectUrl);

        if (this.timeout > 0) {
          this.timerId = setTimeout(() => {
            this.cancel();
            reject(new Error('Worker execution timed out.'));
          }, this.timeout);
        }

        this.worker.onmessage = (e) => {
          const data = e.data;
          if (data && data.type === 'progress') {
            if (this.progressCallback) {
              this.progressCallback(data.value);
            }
          } else if (data && data.success !== undefined) {
            this.clearTimer();
            if (data.success) {
              resolve(data);
            } else {
              reject(new Error(data.error || 'Worker execution failed.'));
            }
            this.cleanup();
          }
        };

        this.worker.onerror = (err) => {
          this.clearTimer();
          reject(new Error(err.message || 'Worker runtime error.'));
          this.cleanup();
        };

        this.worker.postMessage(payload, transferables || []);
      } catch (err: any) {
        this.clearTimer();
        reject(err);
        this.cleanup();
      }
    });
  }

  cancel() {
    this.clearTimer();
    if (this.worker) {
      this.worker.terminate();
      this.worker = null;
    }
    this.cleanup();
  }

  private clearTimer() {
    if (this.timerId) {
      clearTimeout(this.timerId);
      this.timerId = null;
    }
  }

  private cleanup() {
    if (this.objectUrl) {
      URL.revokeObjectURL(this.objectUrl);
      this.objectUrl = null;
    }
  }
}

export function createWorkerBridge<TInput, TOutput>(config: WorkerBridgeConfig) {
  return new WorkerBridge<TInput, TOutput>(config);
}
