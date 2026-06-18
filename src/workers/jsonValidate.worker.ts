export const jsonValidateWorkerCode = `
  self.onmessage = (e) => {
    const { input } = e.data;
    try {
      const trimmed = input.trim();
      if (!trimmed) {
        self.postMessage({
          success: true,
          valid: false,
          reason: "Input is empty.",
          suggestions: ['Please paste or upload JSON content.']
        });
        return;
      }
      
      try {
        JSON.parse(trimmed);
        self.postMessage({
          success: true,
          valid: true,
          suggestions: ['JSON is valid and ready to process.']
        });
      } catch (err) {
        const message = err.message || 'Invalid JSON input.';
        
        const lineMatch = message.match(/line\\s+(\\d+)/i);
        const columnMatch = message.match(/column\\s+(\\d+)/i);
        const line = lineMatch ? Number(lineMatch[1]) : undefined;
        const column = columnMatch ? Number(columnMatch[1]) : undefined;
        
        self.postMessage({
          success: true,
          valid: false,
          reason: message,
          line,
          column,
          suggestions: [
            'Check for trailing commas in arrays and objects.',
            'Ensure all keys and string values use double quotes.',
            'Confirm braces and brackets are balanced.',
          ]
        });
      }
    } catch (err) {
      self.postMessage({ success: false, error: err.message });
    }
  };
`;
