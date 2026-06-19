import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { WorkerBridge } from './worker-bridge';

describe('WorkerBridge Framework', () => {
  let mockWorkerInstance: any;

  beforeEach(() => {
    mockWorkerInstance = {
      postMessage: vi.fn(),
      terminate: vi.fn(),
      onmessage: null,
      onerror: null,
    };

    // Mock global Worker
    vi.stubGlobal('Worker', vi.fn().mockImplementation(function (this: any) {
      return mockWorkerInstance;
    }));
    // Mock global URL
    vi.stubGlobal('URL', {
      createObjectURL: vi.fn().mockReturnValue('blob:mock-url'),
      revokeObjectURL: vi.fn(),
    });
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('should create worker and post payload message', async () => {
    const bridge = new WorkerBridge<any, any>({ workerCode: 'console.log("hi");' });
    const runPromise = bridge.run({ data: 123 });

    expect(window.Worker).toHaveBeenCalledWith('blob:mock-url');
    expect(mockWorkerInstance.postMessage).toHaveBeenCalledWith({ data: 123 }, []);

    // Simulate successful worker message response
    if (mockWorkerInstance.onmessage) {
      mockWorkerInstance.onmessage({ data: { success: true, value: 'output' } });
    }

    const result = await runPromise;
    expect(result).toEqual({ success: true, value: 'output' });
  });

  it('should capture progress events', async () => {
    const bridge = new WorkerBridge<any, any>({ workerCode: 'console.log("hi");' });
    const progressCallback = vi.fn();
    bridge.onProgress(progressCallback);

    const runPromise = bridge.run({ data: 123 });

    if (mockWorkerInstance.onmessage) {
      mockWorkerInstance.onmessage({ data: { type: 'progress', value: 45 } });
      mockWorkerInstance.onmessage({ data: { success: true, value: 'output' } });
    }

    await runPromise;
    expect(progressCallback).toHaveBeenCalledWith(45);
  });

  it('should terminate worker on cancellation', () => {
    const bridge = new WorkerBridge<any, any>({ workerCode: 'console.log("hi");' });
    bridge.run({ data: 123 });
    bridge.cancel();

    expect(mockWorkerInstance.terminate).toHaveBeenCalled();
  });
});
