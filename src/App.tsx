import { FormEvent, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { FederatedMap } from './components/FederatedMap';
import { SparqlTab } from './components/SparqlTab';
import { RdfGraphTab } from './components/RdfGraphTab';
import { DataTableTab } from './components/DataTableTab';
import {
  ActiveTab,
  LimitOption,
  MeteoriteEntity,
  QueryStatus,
  SparqlJsonResponse,
  ZoneKey,
} from './types/lod';
import {
  DBPEDIA_SPARQL_ENDPOINT,
  LIMIT_OPTIONS,
  WIKIDATA_SPARQL_ENDPOINT,
  ZONE_LIST,
  buildDbpediaEnrichmentQuery,
  buildMeteoriteSgvizlerQuery,
  buildMeteoriteWikidataQuery,
  mergeDbpediaEnrichment,
  parseDbpediaEnrichment,
  parseMeteoriteBindings,
} from './utils/sparql';
import { getFallbackMeteorites } from './data/fallbackMeteorites';

const WIKIDATA_TIMEOUT_MS = 12000;
const DBPEDIA_TIMEOUT_MS = 6000;

export default function App() {
  const [zone, setZone] = useState<ZoneKey>('france');
  const [limit, setLimit] = useState<LimitOption>(40);
  const [activeTab, setActiveTab] = useState<ActiveTab>('table');

  const [meteorites, setMeteorites] = useState<MeteoriteEntity[]>([]);
  const [status, setStatus] = useState<QueryStatus>('loading');
  const [sourceNote, setSourceNote] = useState<string | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [durationMs, setDurationMs] = useState<number | null>(null);
  const [selectedId, setSelectedId] = useState<string | null>(null);

  const abortControllerRef = useRef<AbortController | null>(null);

  const sgvizlerQuery = useMemo(
    () => buildMeteoriteSgvizlerQuery(zone, limit),
    [zone, limit]
  );

  const fetchSparqlWithTimeout = useCallback(
    async (
      endpoint: string,
      query: string,
      timeoutMs: number,
      parentSignal: AbortSignal
    ): Promise<SparqlJsonResponse> => {
      const localController = new AbortController();
      const onParentAbort = () => localController.abort();
      parentSignal.addEventListener('abort', onParentAbort, { once: true });

      const timer = window.setTimeout(() => {
        localController.abort();
      }, timeoutMs);

      try {
        const url = `${endpoint}?query=${encodeURIComponent(query)}`;
        const response = await fetch(url, {
          method: 'GET',
          headers: {
            Accept: 'application/sparql-results+json',
          },
          signal: localController.signal,
        });

        if (!response.ok) {
          throw new Error(`HTTP ${response.status} sur ${endpoint}`);
        }
        return (await response.json()) as SparqlJsonResponse;
      } finally {
        window.clearTimeout(timer);
        parentSignal.removeEventListener('abort', onParentAbort);
      }
    },
    []
  );

  const executeLiveQuery = useCallback(
    async (targetZone: ZoneKey, targetLimit: LimitOption) => {
      if (abortControllerRef.current) {
        abortControllerRef.current.abort();
      }
      const controller = new AbortController();
      abortControllerRef.current = controller;

      setStatus('loading');
      setErrorMessage(null);
      setSourceNote(null);
      setSelectedId(null);

      const startedAt = performance.now();

      try {
        const wdQuery = buildMeteoriteWikidataQuery(targetZone, targetLimit);
        const wdJson = await fetchSparqlWithTimeout(
          WIKIDATA_SPARQL_ENDPOINT,
          wdQuery,
          WIKIDATA_TIMEOUT_MS,
          controller.signal
        );
        if (controller.signal.aborted) return;

        let items = parseMeteoriteBindings(wdJson);
        let note = 'Wikidata';

        if (items.length > 0) {
          try {
            const dbpQuery = buildDbpediaEnrichmentQuery(items.map((m) => m.itemUri));
            const dbpJson = await fetchSparqlWithTimeout(
              DBPEDIA_SPARQL_ENDPOINT,
              dbpQuery,
              DBPEDIA_TIMEOUT_MS,
              controller.signal
            );
            if (!controller.signal.aborted) {
              const enrichmentMap = parseDbpediaEnrichment(dbpJson);
              items = mergeDbpediaEnrichment(items, enrichmentMap);
              note = 'Wikidata × DBpedia';
            }
          } catch {
            note = 'Wikidata (DBpedia indisponible)';
          }
        }

        if (controller.signal.aborted) return;

        setMeteorites(items);
        setDurationMs(Math.round(performance.now() - startedAt));
        setSourceNote(note);
        setStatus('success');
      } catch (err) {
        if (controller.signal.aborted) return;
        setDurationMs(Math.round(performance.now() - startedAt));
        const msg =
          err instanceof DOMException && err.name === 'AbortError'
            ? 'Délai dépassé lors de l’interrogation de query.wikidata.org.'
            : err instanceof Error
              ? err.message
              : 'Impossible de joindre l’endpoint SPARQL Wikidata.';
        setErrorMessage(msg);
        setMeteorites([]);
        setStatus('error');
      }
    },
    [fetchSparqlWithTimeout]
  );

  useEffect(() => {
    executeLiveQuery(zone, limit);
    return () => {
      if (abortControllerRef.current) {
        abortControllerRef.current.abort();
      }
    };
  }, [zone, limit, executeLiveQuery]);

  const handleLoadFallbackSnapshot = useCallback(() => {
    if (abortControllerRef.current) {
      abortControllerRef.current.abort();
    }
    const snapshot = getFallbackMeteorites(zone, limit);
    setMeteorites(snapshot);
    setErrorMessage(null);
    setDurationMs(null);
    setSourceNote('Données de secours locales');
    setStatus('fallback');
  }, [zone, limit]);

  const handleSelectMeteorite = useCallback((item: MeteoriteEntity) => {
    setSelectedId(item.id);
  }, []);

  const handleLocateMeteorite = useCallback((item: MeteoriteEntity) => {
    setSelectedId(item.id);
    const mapEl = document.getElementById('carte');
    if (mapEl) {
      mapEl.scrollIntoView({ behavior: 'smooth', block: 'center' });
    }
  }, []);

  const handleToolbarSubmit = (e: FormEvent) => {
    e.preventDefault();
    executeLiveQuery(zone, limit);
  };

  const selectedMeteorite = useMemo(
    () => meteorites.find((m) => m.id === selectedId) || null,
    [meteorites, selectedId]
  );

  const dbpediaAlignedCount = useMemo(
    () => meteorites.filter((m) => Boolean(m.dbpLink)).length,
    [meteorites]
  );

  const renderStatusBadge = () => {
    if (status === 'loading') {
      return <span className="badge badge-warning">Chargement…</span>;
    }
    if (status === 'success') {
      return <span className="badge badge-success">Succès</span>;
    }
    if (status === 'fallback') {
      return <span className="badge badge-warning">Mode secours</span>;
    }
    return <span className="badge badge-danger">Erreur</span>;
  };

  return (
    <div className="container py-4">
      <h1 className="h3 mb-1">
        Cartographie des météorites répertoriées en France et pays limitrophes (Wikidata × DBpedia)
      </h1>

      <p
        className="text-muted small mb-3"
        role="status"
        aria-live="polite"
        data-testid="query-status-bar"
      >
        {renderStatusBadge()}{' '}
        <span data-testid="entity-counter">
          {meteorites.length} météorite{meteorites.length > 1 ? 's' : ''}
        </span>
        {dbpediaAlignedCount > 0 && ` · ${dbpediaAlignedCount} alignées DBpedia (owl:sameAs)`}
        {sourceNote && ` · ${sourceNote}`}
        {durationMs !== null && ` (${(durationMs / 1000).toFixed(2)} s)`}
      </p>

      <form
        className="form-inline mb-3"
        onSubmit={handleToolbarSubmit}
        aria-label="Filtres de la requête SPARQL"
      >
        <label htmlFor="zone-select" className="mr-2 mb-2 small text-muted">
          Zone :
        </label>
        <select
          id="zone-select"
          value={zone}
          onChange={(e) => setZone(e.target.value as ZoneKey)}
          className="form-control form-control-sm mr-3 mb-2"
        >
          {ZONE_LIST.map((item) => (
            <option key={item.key} value={item.key}>
              {item.label}
            </option>
          ))}
        </select>

        <label htmlFor="limit-select" className="mr-2 mb-2 small text-muted">
          Limite :
        </label>
        <select
          id="limit-select"
          value={limit}
          onChange={(e) => setLimit(Number(e.target.value) as LimitOption)}
          className="form-control form-control-sm mr-3 mb-2"
        >
          {LIMIT_OPTIONS.map((opt) => (
            <option key={opt} value={opt}>
              LIMIT {opt}
            </option>
          ))}
        </select>

        <button
          type="submit"
          disabled={status === 'loading'}
          className="btn btn-primary btn-sm mb-2"
        >
          Exécuter
        </button>
      </form>

      <FederatedMap
        meteorites={meteorites}
        sgvizlerQuery={sgvizlerQuery}
        status={status}
        errorMessage={errorMessage}
        selectedId={selectedId}
        onSelectMeteorite={handleSelectMeteorite}
        onRetryLive={() => executeLiveQuery(zone, limit)}
        onLoadFallback={handleLoadFallbackSnapshot}
      />

      <div className="mt-4">
        <ul className="nav nav-tabs" role="tablist">
          <li className="nav-item">
            <button
              type="button"
              role="tab"
              id="tab-table"
              aria-selected={activeTab === 'table'}
              aria-controls="panel-table"
              onClick={() => setActiveTab('table')}
              className={`nav-link ${activeTab === 'table' ? 'active' : ''}`}
            >
              Données extraites ({meteorites.length})
            </button>
          </li>
          <li className="nav-item">
            <button
              type="button"
              role="tab"
              id="tab-sparql"
              aria-selected={activeTab === 'sparql'}
              aria-controls="panel-sparql"
              onClick={() => setActiveTab('sparql')}
              className={`nav-link ${activeTab === 'sparql' ? 'active' : ''}`}
            >
              Requête SPARQL fédérée
            </button>
          </li>
          <li className="nav-item">
            <button
              type="button"
              role="tab"
              id="tab-rdf-graph"
              aria-selected={activeTab === 'rdf-graph'}
              aria-controls="panel-rdf-graph"
              onClick={() => setActiveTab('rdf-graph')}
              className={`nav-link ${activeTab === 'rdf-graph' ? 'active' : ''}`}
            >
              Schéma RDF
            </button>
          </li>
        </ul>

        <div
          className="border border-top-0 rounded-bottom p-3 bg-white"
          role="tabpanel"
          id={`panel-${activeTab}`}
          aria-labelledby={`tab-${activeTab}`}
        >
          {activeTab === 'table' && (
            <DataTableTab
              meteorites={meteorites}
              selectedId={selectedId}
              onLocateMeteorite={handleLocateMeteorite}
            />
          )}
          {activeTab === 'sparql' && <SparqlTab sparqlQuery={sgvizlerQuery} />}
          {activeTab === 'rdf-graph' && (
            <RdfGraphTab selectedMeteorite={selectedMeteorite} />
          )}
        </div>
      </div>
    </div>
  );
}
