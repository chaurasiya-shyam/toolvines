export const jsonFormatWorkerCode = `
  self.onmessage = (e) => {
    const { input, indentation, sortKeys } = e.data;
    try {
      if (!input.trim()) {
        self.postMessage({ success: true, value: "" });
        return;
      }
      const parsed = JSON.parse(input);
      
      function sortRecursively(value) {
        if (Array.isArray(value)) {
          return value.map(sortRecursively);
        }
        if (value && typeof value === 'object') {
          const record = value;
          const sortedKeys = Object.keys(record).sort((a, b) => a.localeCompare(b));
          return sortedKeys.reduce((acc, key) => {
            acc[key] = sortRecursively(record[key]);
            return acc;
          }, {});
        }
        return value;
      }
      
      const indent = indentation === 'tab' ? '\\t' : indentation || 2;
      const sortedValue = sortKeys ? sortRecursively(parsed) : parsed;
      const formatted = JSON.stringify(sortedValue, null, indent);
      self.postMessage({ success: true, value: formatted });
    } catch (err) {
      self.postMessage({ success: false, error: err.message });
    }
  };
`;
