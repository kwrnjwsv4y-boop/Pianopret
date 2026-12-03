# 🎹 Pianopret

Een piano-oefenapp voor kinderen. De app luistert via de microfoon naar een echt keyboard en laat de noten naar beneden vallen, zoals in een spel. Er wordt niets verstuurd: instellingen en favorieten blijven op het apparaat zelf.

Het is een statische website (HTML, CSS en JavaScript) zonder bouwstap. Hij werkt op elke host met https, zoals Vercel, Netlify, Cloudflare Pages of GitHub Pages. De microfoon heeft https nodig.

## Liedjes: bronnen en licenties

De ingebouwde liedjes in `js/songs.js` zijn traditionele of klassieke melodieën.

Het pakket `liedjes/pakket.json` is automatisch omgezet uit:

| Bron | Licentie |
|---|---|
| Project Gutenberg-liedboeken: *The Baby's Opera* (#25418), *The Baby's Bouquet* (#25432), *Little Songs of Long Ago* (#55107), *Our Old Nursery Rhymes* (#61009), *Christmas Carols* (#72492) | Publiek domein |
| Wikipedia, bladmuziek (`<score>`) op de liedpagina's | [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/) |
| Wikimedia Commons, MIDI-bestanden van Nederlandse liedjes | CC0 en [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/) |

Elk liedje uit het pakket heeft een `url` naar de oorspronkelijke bron. Bron en licentie staan ook onderaan elke liedkaart in de app.

De melodieën zijn bewerkt: omgezet naar één stem, getransponeerd en opgedeeld in stukjes. Die bewerkingen vallen onder dezelfde licentie als de bron (CC BY-SA, "gelijk delen").
