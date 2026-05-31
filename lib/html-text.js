function htmlToPlainText(html) {
  const input = String(html || '');
  let output = '';
  let inTag = false;

  for (let i = 0; i < input.length; i++) {
    const ch = input[i];
    if (ch === '<') {
      inTag = true;
      continue;
    }
    if (ch === '>') {
      inTag = false;
      continue;
    }
    if (!inTag) output += ch;
  }

  return output.trim();
}

module.exports = { htmlToPlainText };
