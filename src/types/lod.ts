export type ZoneKey = 'france' | 'europe';

export type LimitOption = 20 | 40 | 60;

export type QueryStatus = 'idle' | 'loading' | 'success' | 'error' | 'fallback';

export type ActiveTab = 'table' | 'sparql' | 'rdf-graph';

export interface ZoneConfig {
  key: ZoneKey;
  label: string;
  countryValues: string[];
}

export interface MeteoriteEntity {
  id: string; // e.g., Q174066
  itemUri: string;
  itemLabel: string;
  countryLabel: string;
  lat: number;
  long: number;
  year: number | null;
  massGrams: number | null;
  massDisplay: string | null;
  img: string | null;
  dbpLink: string | null;
  abstractFr: string | null;
  abstractSource: 'dbpedia' | 'wikidata' | null;
  popupHtml: string;
}

export interface DbpediaEnrichment {
  dbpLink: string | null;
  abstractFr: string | null;
}

export interface SparqlJsonBindingValue {
  type: string;
  value: string;
  datatype?: string;
  'xml:lang'?: string;
}

export interface SparqlJsonResponse {
  head: {
    vars: string[];
  };
  results: {
    bindings: Array<Record<string, SparqlJsonBindingValue | undefined>>;
  };
}
