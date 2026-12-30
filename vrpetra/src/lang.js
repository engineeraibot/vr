// The language of the whole page: chosen on the first screen, in the tours or in the traditions, and kept in the browser.
// `t` gives a text in it. An element that carries `data-t`, or was filled with `put`, changes by itself.
import { WORDS } from './words.js';

export const LANGUAGES = { en: 'English', de: 'Deutsch', es: 'Español', ca: 'Català' };
const STORE = 'petra-language', ORDER = ['de', 'es', 'ca'];
const followers = [], texts = new Map(), names = new Map();
let lang = 'en';

export const language = () => lang;
export const onLanguage = f => { followers.push(f); };

export function t(text, values) {
    const said = lang === 'en' ? text : WORDS[text]?.[ORDER.indexOf(lang)] ?? text;
    return values ? said.replace(/\{(\w+)\}/g, (_, k) => values[k]) : said;
}

// The words of a button that may also carry a sign
export function label(el, text) { (el.querySelector('.label') || el).textContent = text; }

// Plain text that follows the language
export function put(el, text, values) {
    texts.set(el, { text, values });
    el.textContent = t(text, values);
}

function write() {
    document.documentElement.lang = lang;
    for (const el of document.querySelectorAll('[data-t]')) {
        if (!texts.has(el)) texts.set(el, { text: el.innerHTML.trim(), html: true });
        el.innerHTML = t(texts.get(el).text);
    }
    for (const [el, { text, values, html }] of texts) if (!html) el.textContent = t(text, values);
    for (const el of document.querySelectorAll('[data-ta]')) {         // the names of attributes to translate
        if (!names.has(el)) names.set(el, Object.fromEntries(el.dataset.ta.split(' ').map(a => [a, el.getAttribute(a)])));
        for (const [a, text] of Object.entries(names.get(el))) el.setAttribute(a, t(text));
    }
    for (const b of document.querySelectorAll('.langs button')) { b.classList.toggle('on', b.dataset.lang === lang); b.setAttribute('aria-pressed', b.dataset.lang === lang); }
}

export function setLanguage(l) {
    if (!LANGUAGES[l]) return;
    lang = l;
    try { localStorage.setItem(STORE, l); } catch { /* private mode */ }
    write();
    for (const f of followers) f(l);
}

let kept = null;
try { kept = localStorage.getItem(STORE); } catch { /* private mode */ }
lang = [kept, ...(navigator.languages || [navigator.language])].map(l => (l || '').slice(0, 2)).find(l => LANGUAGES[l]) || 'en';
for (const box of document.querySelectorAll('.langs')) {
    box.innerHTML = Object.entries(LANGUAGES).map(([k, v]) => `<button data-lang="${k}" lang="${k}">${v}</button>`).join('');
    box.onclick = e => { const b = e.target.closest('button'); if (b) setLanguage(b.dataset.lang); };
}
write();
