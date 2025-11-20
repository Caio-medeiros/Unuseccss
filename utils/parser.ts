/**
 * CSS Purge AI - Parser Utils
 * Implements robust CSS parsing and cleaning logic similar to PurifyCSS/PurgeCSS.
 */

/**
 * Extracts all potential class tokens from HTML content.
 * Scans for any string that looks like a CSS class name.
 * This includes Tailwind syntax like 'w-1/2', 'hover:bg-red', etc.
 */
export const extractHtmlClasses = (content: string): Set<string> => {
  const classes = new Set<string>();
  // Regex explanation:
  // Matches sequences of characters valid in class names (including escapes in CSS, but raw here)
  // We include : / % . etc to cover utility frameworks.
  const matches = content.match(/[a-zA-Z0-9-_:/%.]+/g);
  if (matches) {
    matches.forEach(word => classes.add(word));
  }
  return classes;
};

/**
 * Extracts all class selectors defined in the CSS.
 * Used for the "Analysis" view to identify available classes.
 * Handles CSS escapes (e.g. .w-1\/2 -> w-1/2)
 */
export const extractCssClasses = (css: string): { classNames: Set<string>, rawContent: string } => {
  const classNames = new Set<string>();
  // Strip comments
  const cleanCss = css.replace(/\/\*[\s\S]*?\*\//g, '');
  
  // Regex to capture class names, handling escapes
  // matches .classname
  const cssClassRegex = /\.((?:\\.|[\w-])+)/g;
  
  let match;
  while ((match = cssClassRegex.exec(cleanCss)) !== null) {
    // Remove backslashes to normalize (e.g. "hover\:bg-red" -> "hover:bg-red")
    const normalized = match[1].replace(/\\/g, '');
    classNames.add(normalized);
  }

  return { classNames, rawContent: cleanCss };
};

/**
 * Helper: Splits a selector string by comma, respecting quotes and parentheses (e.g. :not(.a, .b))
 */
const splitSelectors = (selectorStr: string): string[] => {
  const parts: string[] = [];
  let current = '';
  let parenDepth = 0;
  let inString: string | null = null;

  for (let i = 0; i < selectorStr.length; i++) {
    const char = selectorStr[i];
    
    if (inString) {
      current += char;
      if (char === inString && selectorStr[i-1] !== '\\') {
        inString = null;
      }
      continue;
    }

    if (char === '"' || char === "'") {
      inString = char;
      current += char;
      continue;
    }

    if (char === '(') parenDepth++;
    if (char === ')') parenDepth--;

    if (char === ',' && parenDepth === 0) {
      parts.push(current.trim());
      current = '';
    } else {
      current += char;
    }
  }
  if (current.trim()) parts.push(current.trim());
  return parts;
};

/**
 * Helper: Checks if a single selector is "used" based on HTML tokens.
 * Returns true if the selector has NO classes, or if ALL classes in it are present in HTML.
 */
const isSelectorUsed = (selector: string, contentWords: Set<string>): boolean => {
  // Extract classes from this selector
  const classesInSelector: string[] = [];
  const cssClassRegex = /\.((?:\\.|[\w-])+)/g;
  
  let match;
  while ((match = cssClassRegex.exec(selector)) !== null) {
    classesInSelector.push(match[1].replace(/\\/g, ''));
  }

  // Keep selectors like "body", "div", "[type='text']"
  if (classesInSelector.length === 0) return true;

  // If any class in the selector is missing from HTML, we consider it unused.
  // (Strict mode: requires all classes to be present)
  for (const cls of classesInSelector) {
    if (!contentWords.has(cls)) {
      return false;
    }
  }

  return true;
};

/**
 * Helper: Finds the index of the matching closing brace '}', handling nested braces and strings.
 */
const findClosingBrace = (str: string, startIndex: number): number => {
  let depth = 1;
  let inString: string | null = null;

  for (let i = startIndex; i < str.length; i++) {
    const char = str[i];

    if (inString) {
      if (char === inString && str[i-1] !== '\\') {
        inString = null;
      }
      continue;
    }

    if (char === '"' || char === "'") {
      inString = char;
      continue;
    }

    if (char === '{') depth++;
    else if (char === '}') depth--;

    if (depth === 0) return i;
  }
  return -1;
};

/**
 * Main Parser Engine
 * Recursively processes CSS blocks to filter unused rules.
 */
const processCssBlock = (cssBlock: string, htmlWords: Set<string>): string => {
  let result = '';
  let cursor = 0;

  while (cursor < cssBlock.length) {
    // Find next interesting character: { or ; (for at-rules without body)
    // We need to skip strings when searching
    let nextBrace = -1;
    let nextSemi = -1;
    let inString: string | null = null;

    // Scan for delimiters
    for (let i = cursor; i < cssBlock.length; i++) {
      const char = cssBlock[i];
      if (inString) {
        if (char === inString && cssBlock[i-1] !== '\\') inString = null;
        continue;
      }
      if (char === '"' || char === "'") {
        inString = char;
        continue;
      }
      if (char === '{') { nextBrace = i; break; }
      if (char === ';') { 
        if (nextSemi === -1) nextSemi = i; 
        // We keep scanning for brace to see which comes first, 
        // but actually we just need the first significant delimiter
        break; 
      }
    }

    // If we found a semicolon before a brace (or no brace), it's likely an import or charset
    // However, we must be careful about properties inside a block? 
    // This function assumes it is processing a list of RULES (top level or inside media).
    // It should not be called on a property block (inside a style rule).

    if (nextBrace === -1) {
      if (nextSemi !== -1) {
        // Trailing at-rule?
        result += cssBlock.slice(cursor, nextSemi + 1);
        cursor = nextSemi + 1;
        continue;
      }
      // No more structure
      result += cssBlock.slice(cursor);
      break;
    }

    const isStatement = (nextSemi !== -1 && nextSemi < nextBrace);

    if (isStatement) {
      // e.g. @import "foo.css";
      result += cssBlock.slice(cursor, nextSemi + 1);
      cursor = nextSemi + 1;
      continue;
    }

    // We have a block: prelude { ... }
    const prelude = cssBlock.slice(cursor, nextBrace).trim();
    const blockStart = nextBrace + 1;
    const blockEnd = findClosingBrace(cssBlock, blockStart);

    if (blockEnd === -1) {
      // Syntax error, just keep rest
      result += cssBlock.slice(cursor);
      break;
    }

    const bodyContent = cssBlock.slice(blockStart, blockEnd);
    
    // Analyze the block type
    if (prelude.startsWith('@')) {
      const lower = prelude.toLowerCase();
      // Recursive blocks
      if (lower.startsWith('@media') || lower.startsWith('@supports') || lower.startsWith('@layer') || lower.startsWith('@container')) {
        const cleanedBody = processCssBlock(bodyContent, htmlWords);
        // Only keep if body is not empty (or mostly whitespace)
        if (cleanedBody.replace(/\s/g, '').length > 0) {
          result += `${prelude} {${cleanedBody}}\n`;
        }
      } 
      // Preserve blocks (keyframes, font-face)
      else {
        // For keyframes, we keep the whole body intact as identifying usage of animation names is complex
        // For font-face, always keep
        result += `${prelude} {${bodyContent}}\n`;
      }
    } else {
      // Standard Style Rule
      const selectors = splitSelectors(prelude);
      const validSelectors = selectors.filter(sel => isSelectorUsed(sel, htmlWords));
      
      if (validSelectors.length > 0) {
        result += `${validSelectors.join(', ')} {${bodyContent}}\n`;
      }
    }

    cursor = blockEnd + 1;
  }

  return result;
};

export const generateCleanCss = (css: string, htmlContent: string): string => {
  const htmlWords = extractHtmlClasses(htmlContent);
  // Strip comments before processing
  const cleanCss = css.replace(/\/\*[\s\S]*?\*\//g, '');
  
  const processed = processCssBlock(cleanCss, htmlWords);
  
  // Cosmetic cleanup: remove double newlines
  return `/* CSS Purge AI - Clean Build */\n` + processed.replace(/\n\s*\n/g, '\n').trim();
};
