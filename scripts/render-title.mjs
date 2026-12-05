import katex from 'katex'

const escapeHtml = text => text
  .replace(/&/g, '&amp;')
  .replace(/</g, '&lt;')
  .replace(/>/g, '&gt;')
  .replace(/"/g, '&quot;')

// Turn a publication title into safe HTML at build time: plain text is escaped and each
// inline $...$ expression is rendered with KaTeX, so the site ships only KaTeX's stylesheet.
// A lone or unclosed $ stays as text.
export function renderTitleHtml(title) {
  const text = String(title || '')
  let html = ''
  let index = 0
  const math = /(?<!\\)\$(?!\s)([^$\n]+?)(?<![\s\\])\$/g
  for (const match of text.matchAll(math)) {
    html += escapeHtml(text.slice(index, match.index).replace(/\\\$/g, '$'))
    html += katex.renderToString(match[1], { displayMode: false, throwOnError: false })
    index = match.index + match[0].length
  }
  return html + escapeHtml(text.slice(index).replace(/\\\$/g, '$'))
}
