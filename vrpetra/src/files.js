// The files in data/ that every visit needs carry a mark of their content too, like the scripts (tools/stamp.py). An address
// with a mark always means the same file, so the copy on the phone can be used without asking the network, see sw.js.
const list = document.getElementById('marks'), MARKS = list ? JSON.parse(list.textContent) : {};

export const marked = url => { const k = url.replace(/^\.\//, ''); return MARKS[k] ? `${url}?v=${MARKS[k]}` : url; };
export const json = url => fetch(marked(url)).then(r => r.json());
