// Traditional Mallorcan life: farming, crafts, clothing, food and the everyday, a tab beside the festivals. The pictures
// come from Wikimedia Commons with their licences, from this model, or are drawn; each says which.
const $ = id => document.getElementById(id);

export class Life {
    constructor(data, base) {
        this.data = data;
        this.base = base;
        this.part = data.parts[0].id;
        $('l-parts').onclick = e => { const p = e.target.closest('button')?.dataset.part; if (p) { this.part = p; this.words(this.lang); $('festivals').scrollTop = 0; } };
    }

    word(k) { return this.data.words[k][this.lang]; }

    credit({ credit, own }) {
        if (own) return this.word(own);
        const page = `https://commons.wikimedia.org/wiki/File:${encodeURIComponent(credit.file.replace(/ /g, '_'))}`;
        const [, kind, version] = credit.licence.match(/^CC (BY-SA) (.+)$/) || [];
        const deed = kind ? `<a href="https://creativecommons.org/licenses/by-sa/${version}/" target="_blank" rel="noopener">${credit.licence}</a>` : credit.licence;
        return `${this.word('photo')}: <a href="${page}" target="_blank" rel="noopener">${credit.by}</a>, ${deed}${credit.cut ? `, ${this.word('cut')}` : ''}`;
    }

    words(lang) {
        this.lang = lang;
        const { parts } = this.data, part = parts.find(p => p.id === this.part);
        $('l-parts').innerHTML = parts.map(p => `<button data-part="${p.id}" class="${p === part ? 'on' : ''}" aria-pressed="${p === part}">${p.name[lang]}</button>`).join('');
        $('l-intro').textContent = part.intro[lang];
        $('l-list').innerHTML = part.items.map((it, i) => `<li><figure><img src="${this.base}life/${it.pic}.jpg" alt="${it.name[lang]}" width="720" height="450" loading="lazy"><figcaption>${this.credit(it)}</figcaption></figure>`
            + `<h3>${it.name[lang]}</h3><p>${it.text[lang]}</p>${it.at || it.shop || it.place !== undefined ? `<button data-item="${i}">${this.word('go')}</button>` : ''}</li>`).join('');
    }

    item(i) { return this.data.parts.find(p => p.id === this.part).items[i]; }
}
