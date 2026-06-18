export const cocoValidateWorkerCode = `
  self.onmessage = (e) => {
    const { input } = e.data;
    try {
      const trimmed = input.trim();
      if (!trimmed) {
        self.postMessage({ success: true, ok: false, issues: [{ severity: 'error', message: 'Input is empty.' }] });
        return;
      }

      let i = 0;
      const len = trimmed.length;

      function skipWhitespace() {
        while (i < len && /\\s/.test(trimmed[i])) {
          i++;
        }
      }

      function readString() {
        i++; // skip opening "
        let start = i;
        while (i < len) {
          if (trimmed[i] === '\\\\') {
            i += 2;
          } else if (trimmed[i] === '"') {
            let str = trimmed.slice(start, i);
            i++; // skip closing "
            return str;
          } else {
            i++;
          }
        }
        return "";
      }

      const imageIds = new Set();
      const categoryIds = new Set();
      const annoRefs = [];
      const keysSeen = new Set();

      while (i < len) {
        skipWhitespace();
        if (i >= len) break;

        const char = trimmed[i];
        if (char === '"') {
          const key = readString();
          keysSeen.add(key);
          skipWhitespace();
          if (trimmed[i] === ':') {
            i++; // skip :
            skipWhitespace();
            if (trimmed[i] === '[') {
              i++; // skip [
              while (i < len) {
                skipWhitespace();
                if (trimmed[i] === ']') {
                  i++; // skip ]
                  break;
                }
                if (trimmed[i] === ',') {
                  i++; // skip comma
                  continue;
                }
                if (trimmed[i] === '{') {
                  let startIdx = i;
                  let braceDepth = 0;
                  let inString = false;
                  while (i < len) {
                    const c = trimmed[i];
                    if (inString) {
                      if (c === '\\\\') {
                        i += 2;
                      } else if (c === '"') {
                        inString = false;
                        i++;
                      } else {
                        i++;
                      }
                    } else {
                      if (c === '"') {
                        inString = true;
                        i++;
                      } else if (c === '{') {
                        braceDepth++;
                        i++;
                      } else if (c === '}') {
                        braceDepth--;
                        i++;
                        if (braceDepth === 0) {
                          const objStr = trimmed.slice(startIdx, i);
                          try {
                            const parsedObj = JSON.parse(objStr);
                            if (key === 'images' && parsedObj && typeof parsedObj.id === 'number') {
                              imageIds.add(parsedObj.id);
                            } else if (key === 'categories' && parsedObj && typeof parsedObj.id === 'number') {
                              categoryIds.add(parsedObj.id);
                            } else if (key === 'annotations' && parsedObj && typeof parsedObj.id === 'number') {
                              annoRefs.push({
                                id: parsedObj.id,
                                image_id: parsedObj.image_id,
                                category_id: parsedObj.category_id,
                                hasBbox: Array.isArray(parsedObj.bbox),
                                bboxLength: Array.isArray(parsedObj.bbox) ? parsedObj.bbox.length : 0
                              });
                            }
                          } catch (e) {
                            // Ignore malformed individual objects in the stream
                          }
                          break;
                        }
                      } else {
                        i++;
                      }
                    }
                  }
                } else {
                  i++;
                }
              }
            }
          }
        } else {
          i++;
        }
      }

      const issues = [];
      if (!keysSeen.has('images')) {
        issues.push({ severity: 'error', message: 'Missing images array.' });
      }
      if (!keysSeen.has('categories')) {
        issues.push({ severity: 'error', message: 'Missing categories array.' });
      }
      if (!keysSeen.has('annotations')) {
        issues.push({ severity: 'error', message: 'Missing annotations array.' });
      }

      for (let j = 0; j < annoRefs.length; j++) {
        const annotation = annoRefs[j];
        if (!imageIds.has(annotation.image_id)) {
          issues.push({ severity: 'error', message: 'Annotation ' + annotation.id + ' references missing image_id ' + annotation.image_id + '.' });
        }
        if (!categoryIds.has(annotation.category_id)) {
          issues.push({ severity: 'error', message: 'Annotation ' + annotation.id + ' references missing category_id ' + annotation.category_id + '.' });
        }
        if (annotation.hasBbox && annotation.bboxLength !== 4) {
          issues.push({ severity: 'warning', message: 'Annotation ' + annotation.id + ' bbox should contain 4 numbers.' });
        }
      }

      const ok = issues.every(issue => issue.severity !== 'error');
      self.postMessage({ success: true, ok, issues });
    } catch (err) {
      self.postMessage({ success: false, error: err.message });
    }
  };
`;
