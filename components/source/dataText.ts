export function layOutJson(packed: string): string {
  let out = '';
  let depth = 0;
  let i = 0;
  const n = packed.length;
  const indent = (): string => '\n' + '  '.repeat(depth);
  while (i < n) {
    const c = packed.charCodeAt(i);
    if (c === 34 ) {
      let j = i + 1;
      while (j < n && packed.charCodeAt(j) !== 34) j += packed.charCodeAt(j) === 92 ? 2 : 1;
      out += packed.slice(i, j + 1);
      i = j + 1;
      continue;
    }
    if (c === 123 || c === 91 ) {
      const close = c === 123 ? 125 : 93;
      if (packed.charCodeAt(i + 1) === close) { out += packed.slice(i, i + 2); i += 2; continue; }
      depth++;
      out += packed[i] + indent();
      i++;
      continue;
    }
    if (c === 125 || c === 93 ) { depth--; out += indent() + packed[i]; i++; continue; }
    if (c === 44 ) { out += ',' + indent(); i++; continue; }
    if (c === 58 ) { out += ': '; i++; continue; }
    let j = i + 1;
    while (j < n) { const d = packed.charCodeAt(j); if (d === 44 || d === 125 || d === 93 || d === 58) break; j++; }
    out += packed.slice(i, j);
    i = j;
  }
  return out;
}

export function packJson(text: string): string {
  return text.replace(/("(?:[^"\\]|\\[^])*")|[ \t\n\r]+/g, '$1');
}

export function dataFileText(packed: string, endsWithLineBreak: boolean): string {
  return layOutJson(packed) + (endsWithLineBreak ? '\n' : '');
}
