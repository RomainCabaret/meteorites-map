import {
  DbpediaEnrichment,
  LimitOption,
  MeteoriteEntity,
  SparqlJsonResponse,
  ZoneConfig,
  ZoneKey,
} from '../types/lod';

export const WIKIDATA_SPARQL_ENDPOINT = 'https://query.wikidata.org/sparql';
export const DBPEDIA_SPARQL_ENDPOINT = 'https://dbpedia.org/sparql';

export const ZONE_CONFIGS: Record<ZoneKey, ZoneConfig> = {
  france: {
    key: 'france',
    label: 'France uniquement (wd:Q142)',
    countryValues: ['wd:Q142'],
  },
  europe: {
    key: 'europe',
    label: 'Europe occidentale (France et pays limitrophes)',
    countryValues: [
      'wd:Q142', // France
      'wd:Q31',  // Belgique
      'wd:Q32',  // Luxembourg
      'wd:Q39',  // Suisse
      'wd:Q183', // Allemagne
      'wd:Q38',  // Italie
      'wd:Q29',  // Espagne
      'wd:Q145', // Royaume-Uni
      'wd:Q55',  // Pays-Bas
    ],
  },
};

export const ZONE_LIST: ZoneConfig[] = [
  ZONE_CONFIGS.france,
  ZONE_CONFIGS.europe,
];

export const LIMIT_OPTIONS: LimitOption[] = [20, 40, 60];

/**
 * Forces Wikimedia Commons / external URLs to HTTPS to prevent mixed-content blocks.
 */
export function enforceHttpsUrl(url: string | null | undefined): string | null {
  if (!url) return null;
  const trimmed = url.trim();
  if (!trimmed) return null;
  return trimmed.replace(/^http:\/\//i, 'https://');
}

/**
 * Extracts a Wikidata Q-identifier from a full entity URI.
 */
export function extractWikidataId(uri: string): string {
  const match = uri.match(/Q\d+$/);
  return match ? match[0] : uri;
}

/**
 * Escapes HTML special characters to prevent XSS in dynamically rendered Leaflet popups.
 */
export function escapeHtml(raw: string): string {
  return raw
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

/**
 * Formats meteorite mass in grams or kilograms cleanly for French display.
 */
export function formatMass(massGrams: number | null): string | null {
  if (massGrams === null || !Number.isFinite(massGrams) || massGrams <= 0) {
    return null;
  }
  if (massGrams >= 1000) {
    const kg = massGrams / 1000;
    const formatted =
      kg >= 100 ? Math.round(kg).toLocaleString('fr-FR') : Number(kg.toFixed(2)).toLocaleString('fr-FR');
    return `${formatted} kg`;
  }
  const formatted = Number(massGrams.toFixed(1)).toLocaleString('fr-FR');
  return `${formatted} g`;
}

/**
 * Truncates long abstracts cleanly at word boundaries.
 */
export function truncateAbstract(text: string, maxLength = 180): string {
  const cleaned = text.replace(/\s+/g, ' ').trim();
  if (cleaned.length <= maxLength) return cleaned;
  return `${cleaned.slice(0, maxLength).trimEnd()}…`;
}

/**
 * Builds the exact 3-column (?lat, ?long, ?label) federated SPARQL 1.1 reference query
 * compliant with Sgvizler2 leaflet.visualization.Map (Wikidata × DBpedia).
 */
export function buildMeteoriteSgvizlerQuery(
  zone: ZoneKey,
  limit: LimitOption
): string {
  const countryClause =
    zone === 'france'
      ? `          ?item wdt:P31/wdt:P279* wd:Q60186 ;
                wdt:P17 wd:Q142 ;
                p:P625 ?coord .`
      : `          VALUES ?country { ${ZONE_CONFIGS.europe.countryValues.join(' ')} }
          ?item wdt:P31/wdt:P279* wd:Q60186 ;
                wdt:P17 ?country ;
                p:P625 ?coord .`;

  return `PREFIX wd: <http://www.wikidata.org/entity/>
PREFIX wdt: <http://www.wikidata.org/prop/direct/>
PREFIX p: <http://www.wikidata.org/prop/>
PREFIX psv: <http://www.wikidata.org/prop/statement/value/>
PREFIX wikibase: <http://wikiba.se/ontology#>
PREFIX bd: <http://www.bigdata.com/rdf#>
PREFIX owl: <http://www.w3.org/2002/07/owl#>
PREFIX dbo: <http://dbpedia.org/ontology/>

SELECT ?lat ?long
  (CONCAT(
    '<strong>', STR(?itemLabel), '</strong>',
    IF(BOUND(?year), CONCAT('<br/>Année : ', STR(?year)), ''),
    IF(BOUND(?mass), CONCAT('<br/>Masse : ', STR(?mass), ' g'), ''),
    IF(BOUND(?abstractFr), CONCAT('<br/><small>', SUBSTR(STR(?abstractFr), 1, 180), '...</small>'), ''),
    IF(BOUND(?img), CONCAT('<br/><img src="', REPLACE(STR(?img), '^http://', 'https://'), '" width="130" style="margin-top:6px;"/>'), ''),
    '<br/><a href="', STR(?item), '" target="_blank">Wikidata</a>',
    IF(BOUND(?dbpLink), CONCAT(' | <a href="', STR(?dbpLink), '" target="_blank">DBpedia</a>'), '')
  ) AS ?label)
WHERE {
  {
    SELECT ?item ?itemLabel ?lat ?long ?year ?mass ?img
           (SAMPLE(?dbpUri) AS ?dbpLink)
           (SAMPLE(?abs) AS ?abstractFr)
    WHERE {
      {
        SELECT ?item ?itemLabel
               (SAMPLE(?latVal) AS ?lat)
               (SAMPLE(?longVal) AS ?long)
               (SAMPLE(YEAR(?date)) AS ?year)
               (SAMPLE(?m) AS ?mass)
               (SAMPLE(?pic) AS ?img)
        WHERE {
${countryClause}
          ?coord psv:P625 ?coordVal .
          ?coordVal a wikibase:GlobecoordinateValue ;
                    wikibase:geoLatitude ?latVal ;
                    wikibase:geoLongitude ?longVal .
          OPTIONAL { ?item wdt:P571 ?date . }
          OPTIONAL { ?item wdt:P2067 ?m . }
          OPTIONAL { ?item wdt:P18 ?pic . }
          SERVICE wikibase:label { bd:serviceParam wikibase:language "fr,en". }
        }
        GROUP BY ?item ?itemLabel
        LIMIT ${limit}
      }

      OPTIONAL {
        SERVICE SILENT <${DBPEDIA_SPARQL_ENDPOINT}> {
          ?dbpUri owl:sameAs ?item .
          OPTIONAL {
            ?dbpUri dbo:abstract ?abs .
            FILTER(LANG(?abs) = "fr")
          }
        }
      }
    }
    GROUP BY ?item ?itemLabel ?lat ?long ?year ?mass ?img
  }
}`;
}

/**
 * Builds the structured Wikidata SPARQL query for fast, accurate client-side Leaflet synchronization.
 * Extracts normalized mass in kg via psn:P2067 (fallback to raw wdt:P2067) and discovery/fall dates (P571|P575|P585).
 */
export function buildMeteoriteWikidataQuery(
  zone: ZoneKey,
  limit: LimitOption
): string {
  const countryValues = ZONE_CONFIGS[zone].countryValues.join(' ');

  return `PREFIX wd: <http://www.wikidata.org/entity/>
PREFIX wdt: <http://www.wikidata.org/prop/direct/>
PREFIX p: <http://www.wikidata.org/prop/>
PREFIX psv: <http://www.wikidata.org/prop/statement/value/>
PREFIX psn: <http://www.wikidata.org/prop/statement/value-normalized/>
PREFIX wikibase: <http://wikiba.se/ontology#>
PREFIX bd: <http://www.bigdata.com/rdf#>
PREFIX schema: <http://schema.org/>

SELECT ?item ?itemLabel ?countryLabel
       (SAMPLE(?latVal) AS ?lat)
       (SAMPLE(?longVal) AS ?long)
       (SAMPLE(YEAR(?date)) AS ?year)
       (SAMPLE(?massKg) AS ?massKg)
       (SAMPLE(?rawMass) AS ?rawMass)
       (SAMPLE(?pic) AS ?img)
       (SAMPLE(?descFr) AS ?descFr)
WHERE {
  VALUES ?country { ${countryValues} }
  ?item wdt:P31/wdt:P279* wd:Q60186 ;
        wdt:P17 ?country ;
        p:P625 ?coord .
  ?coord psv:P625 ?coordVal .
  ?coordVal a wikibase:GlobecoordinateValue ;
            wikibase:geoLatitude ?latVal ;
            wikibase:geoLongitude ?longVal .
  OPTIONAL { ?item wdt:P571|wdt:P575|wdt:P585 ?date . }
  OPTIONAL {
    ?item p:P2067/psn:P2067 ?massNode .
    ?massNode wikibase:quantityAmount ?massKg .
  }
  OPTIONAL { ?item wdt:P2067 ?rawMass . }
  OPTIONAL { ?item wdt:P18 ?pic . }
  OPTIONAL {
    ?item schema:description ?descFr .
    FILTER(LANG(?descFr) = "fr")
  }
  SERVICE wikibase:label { bd:serviceParam wikibase:language "fr,en". }
}
GROUP BY ?item ?itemLabel ?countryLabel
LIMIT ${limit}`;
}

/**
 * Builds the live DBpedia SPARQL enrichment query (HTTPS CORS) aligning Wikidata URIs via owl:sameAs.
 */
export function buildDbpediaEnrichmentQuery(itemUris: string[]): string {
  const values = itemUris
    .filter((uri) => /^https?:\/\/www\.wikidata\.org\/entity\/Q\d+$/.test(uri))
    .map((uri) => `<${uri.replace(/^https:\/\//, 'http://')}>`)
    .join('\n    ');

  return `PREFIX owl: <http://www.w3.org/2002/07/owl#>
PREFIX dbo: <http://dbpedia.org/ontology/>
PREFIX rdfs: <http://www.w3.org/2000/01/rdf-schema#>

SELECT ?item
       (SAMPLE(?dbpUri) AS ?dbpLink)
       (SAMPLE(?absFr) AS ?abstractFr)
       (SAMPLE(?comFr) AS ?commentFr)
       (SAMPLE(?absEn) AS ?abstractEn)
WHERE {
  VALUES ?item {
    ${values}
  }
  ?dbpUri owl:sameAs ?item .
  OPTIONAL {
    ?dbpUri dbo:abstract ?absFr .
    FILTER(LANG(?absFr) = "fr")
  }
  OPTIONAL {
    ?dbpUri rdfs:comment ?comFr .
    FILTER(LANG(?comFr) = "fr")
  }
  OPTIONAL {
    ?dbpUri dbo:abstract ?absEn .
    FILTER(LANG(?absEn) = "en")
  }
}
GROUP BY ?item`;
}

/**
 * Safely constructs rich HTML popup markup for a meteorite Leaflet marker.
 */
export function buildMeteoritePopupHtml(meteorite: MeteoriteEntity): string {
  const safeName = escapeHtml(meteorite.itemLabel);
  const safeCountry = escapeHtml(meteorite.countryLabel);
  const safeImg = meteorite.img ? escapeHtml(enforceHttpsUrl(meteorite.img) ?? '') : null;
  const wikidataUrl = escapeHtml(enforceHttpsUrl(meteorite.itemUri) ?? meteorite.itemUri);
  const dbpediaUrl = meteorite.dbpLink
    ? escapeHtml(enforceHttpsUrl(meteorite.dbpLink) ?? meteorite.dbpLink)
    : null;
  const safeAbstract = meteorite.abstractFr
    ? escapeHtml(truncateAbstract(meteorite.abstractFr, 180))
    : null;

  return `<div class="lod-popup-card">
  <div class="lod-popup-body">
    ${
      safeImg
        ? `<img src="${safeImg}" alt="Photo de ${safeName}" referrerpolicy="no-referrer" loading="lazy" width="76" height="76" class="lod-popup-portrait" onerror="this.style.display='none'" />`
        : ''
    }
    <div class="lod-popup-info">
      <strong class="lod-author-name">${safeName}</strong>
      <div class="lod-popup-meta">Pays : ${safeCountry}</div>
      ${meteorite.year !== null ? `<div class="lod-popup-meta">Année : ${meteorite.year}</div>` : ''}
      ${meteorite.massDisplay ? `<div class="lod-popup-meta">Masse : ${escapeHtml(meteorite.massDisplay)}</div>` : ''}
    </div>
  </div>
  ${safeAbstract ? `<div class="lod-popup-alt">${safeAbstract}</div>` : ''}
  <div class="lod-popup-links">
    <a href="${wikidataUrl}" target="_blank" rel="noopener noreferrer">Wikidata (${escapeHtml(meteorite.id)})</a>
    ${
      dbpediaUrl
        ? `<a href="${dbpediaUrl}" target="_blank" rel="noopener noreferrer">DBpedia</a>`
        : ''
    }
  </div>
</div>`;
}

/**
 * Parses a W3C SPARQL 1.1 JSON response from Wikidata into deduplicated MeteoriteEntity records.
 */
export function parseMeteoriteBindings(response: SparqlJsonResponse): MeteoriteEntity[] {
  const bindings = response?.results?.bindings ?? [];
  const seen = new Set<string>();
  const meteorites: MeteoriteEntity[] = [];

  for (const row of bindings) {
    const itemUri = row.item?.value;
    const latRaw = row.lat?.value;
    const longRaw = row.long?.value;

    if (!itemUri || !latRaw || !longRaw) continue;
    if (seen.has(itemUri)) continue;

    const lat = Number.parseFloat(latRaw);
    const long = Number.parseFloat(longRaw);
    if (!Number.isFinite(lat) || !Number.isFinite(long)) continue;
    if (lat < -90 || lat > 90 || long < -180 || long > 180) continue;

    seen.add(itemUri);

    const id = extractWikidataId(itemUri);
    const itemLabel = row.itemLabel?.value?.trim() || id;
    const countryLabel = row.countryLabel?.value?.trim() || 'France';

    const yearParsed = row.year?.value ? Number.parseInt(row.year.value, 10) : Number.NaN;
    const year = Number.isFinite(yearParsed) ? yearParsed : null;

    let massGrams: number | null = null;
    if (row.massKg?.value) {
      const kg = Number.parseFloat(row.massKg.value);
      if (Number.isFinite(kg) && kg > 0) {
        massGrams = kg * 1000;
      }
    } else if (row.rawMass?.value) {
      const raw = Number.parseFloat(row.rawMass.value);
      if (Number.isFinite(raw) && raw > 0) {
        massGrams = raw;
      }
    }

    const massDisplay = formatMass(massGrams);
    const img = enforceHttpsUrl(row.img?.value);
    const dbpLink = row.dbpLink?.value ? enforceHttpsUrl(row.dbpLink.value) : null;
    const dbpAbs = row.abstractFr?.value?.trim() || null;
    const wdDesc = row.descFr?.value?.trim() || null;
    const abstractFr = dbpAbs || wdDesc;
    const abstractSource = dbpAbs ? 'dbpedia' : wdDesc ? 'wikidata' : null;

    const entity: MeteoriteEntity = {
      id,
      itemUri,
      itemLabel,
      countryLabel,
      lat,
      long,
      year,
      massGrams,
      massDisplay,
      img,
      dbpLink,
      abstractFr,
      abstractSource,
      popupHtml: '',
    };
    entity.popupHtml = buildMeteoritePopupHtml(entity);
    meteorites.push(entity);
  }

  return meteorites;
}

/**
 * Parses DBpedia SPARQL enrichment JSON into a map keyed by canonical Wikidata HTTP URI.
 */
export function parseDbpediaEnrichment(
  response: SparqlJsonResponse
): Map<string, DbpediaEnrichment> {
  const map = new Map<string, DbpediaEnrichment>();
  const bindings = response?.results?.bindings ?? [];

  for (const row of bindings) {
    const itemUri = row.item?.value;
    if (!itemUri) continue;
    const canonicalKey = itemUri.replace(/^https:\/\//, 'http://');
    const dbpLink = row.dbpLink?.value ? enforceHttpsUrl(row.dbpLink.value) : null;
    const abstractFr =
      row.abstractFr?.value?.trim() ||
      row.commentFr?.value?.trim() ||
      row.abstractEn?.value?.trim() ||
      null;

    map.set(canonicalKey, { dbpLink, abstractFr });
  }

  return map;
}

/**
 * Merges DBpedia owl:sameAs links and abstracts into parsed Wikidata meteorites.
 */
export function mergeDbpediaEnrichment(
  meteorites: MeteoriteEntity[],
  enrichmentMap: Map<string, DbpediaEnrichment>
): MeteoriteEntity[] {
  return meteorites.map((m) => {
    const key = m.itemUri.replace(/^https:\/\//, 'http://');
    const match = enrichmentMap.get(key);
    if (!match) return m;

    const updated: MeteoriteEntity = {
      ...m,
      dbpLink: match.dbpLink || m.dbpLink,
      abstractFr: match.abstractFr || m.abstractFr,
      abstractSource: match.abstractFr ? 'dbpedia' : m.abstractSource,
    };
    updated.popupHtml = buildMeteoritePopupHtml(updated);
    return updated;
  });
}

/**
 * Builds a Wikidata Query Service shareable URL for the given SPARQL query.
 */
export function buildWdqsUrl(sparqlQuery: string): string {
  return `https://query.wikidata.org/#${encodeURIComponent(sparqlQuery)}`;
}
