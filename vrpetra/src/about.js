// The page about Petra itself: what it is, where its name comes from and what happened here. It is the first tab of the
// traditions, and opens with the key I. The texts, with the pages every fact comes from, are in data/about.json.
const $ = id => document.getElementById(id);

export class About {
    constructor(data, routes) {
        this.data = data;
        $('a-routes').onclick = routes;
    }

    words(l) {
        const { words, intro, facts, items } = this.data, say = k => words[k][l];
        $('a-routes').textContent = say('routes');
        $('a-intro').textContent = intro[l];
        $('a-caption').textContent = $('f-petra').querySelector('img').alt = say('caption');
        $('a-more').firstChild.textContent = `${say('more')} `;
        $('a-facts').innerHTML = facts.map(f => `<div><dd>${f.value[l]}</dd><dt>${f.name[l]}</dt></div>`).join('');
        $('a-list').innerHTML = items.map(i => `<li><h3>${i.name[l]}</h3><p>${i.text[l]}</p></li>`).join('');
    }
}
