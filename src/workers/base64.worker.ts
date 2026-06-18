export const base64WorkerCode = `
  self.onmessage = async (e) => {
    const { action, payload } = e.data;
    try {
      if (action === 'encode') {
        const { buffer, type } = payload;
        const bytes = new Uint8Array(buffer);
        let binary = '';
        const len = bytes.byteLength;
        const chunkSize = 65536;
        for (let i = 0; i < len; i += chunkSize) {
          const end = Math.min(i + chunkSize, len);
          const chunk = bytes.subarray(i, end);
          // Convert typed array chunk to regular array to avoid call stack limits in some JS engines
          const chunkArray = Array.from(chunk);
          binary += String.fromCharCode.apply(null, chunkArray);
        }
        const base64 = btoa(binary);
        const dataUrl = \`data:\${type};base64,\${base64}\`;
        self.postMessage({ success: true, value: dataUrl });
      } else if (action === 'decode') {
        const { base64String } = payload;
        let cleanBase64 = base64String.trim();
        let mimeType = 'application/octet-stream';

        const match = cleanBase64.match(/^data:(.*?);base64,(.*)$/);
        if (match) {
          mimeType = match[1];
          cleanBase64 = match[2];
        }

        const binaryString = atob(cleanBase64);
        const len = binaryString.length;
        const bytes = new Uint8Array(len);
        for (let i = 0; i < len; i++) {
          bytes[i] = binaryString.charCodeAt(i);
        }

        self.postMessage({ success: true, buffer: bytes.buffer, mimeType }, [bytes.buffer]);
      }
    } catch (err) {
      self.postMessage({ success: false, error: err.message });
    }
  };
`;
