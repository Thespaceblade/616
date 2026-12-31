# Badge and sign fonts

These fonts are all under the SIL Open Font License 1.1 (https://openfontlicense.org). The files are in `vendor/fonts/`, with the licence
and each font's copyright line in `OFL.txt` there. `tools/fonts.mjs` downloads them from Google Fonts, with basic Latin only (Caveat just
a few letters).

| Font | Designer | Licence | Used for |
| --- | --- | --- | --- |
| Jost 400, 500 | indestructible type | OFL 1.1 | Film badges without a wordmark (`pages/ui.js`) |
| Roboto Condensed 700 | Christian Robertson | OFL 1.1 | The year tag on every badge (already loaded by the pages) |
| Archivo Expanded 900 | Omnibus-Type | OFL 1.1 | Shop signs in Inglewood (`districts/inglewood.js`) |
| Bangers | Vernon Adams | OFL 1.1 | Shop signs in Inglewood |
| Caveat 600 | Impallari Type | OFL 1.1 | Shop signs in Inglewood |

The film wordmarks are not type but outlines, with their own sources and terms: [`assets/films/SOURCES.md`](../films/SOURCES.md).
