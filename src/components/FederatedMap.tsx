import { useEffect, useRef } from 'react';
import { MeteoriteEntity, QueryStatus } from '../types/lod';
import { WIKIDATA_SPARQL_ENDPOINT } from '../utils/sparql';

declare global {
  interface Window {
    L?: any;
  }
}

interface FederatedMapProps {
  meteorites: MeteoriteEntity[];
  sgvizlerQuery: string;
  status: QueryStatus;
  errorMessage: string | null;
  selectedId: string | null;
  onSelectMeteorite: (meteorite: MeteoriteEntity) => void;
  onRetryLive: () => void;
  onLoadFallback: () => void;
}

export function FederatedMap({
  meteorites,
  sgvizlerQuery,
  status,
  errorMessage,
  selectedId,
  onSelectMeteorite,
  onRetryLive,
  onLoadFallback,
}: FederatedMapProps) {
  const mapContainerRef = useRef<HTMLDivElement | null>(null);
  const mapInstanceRef = useRef<any>(null);
  const markersLayerRef = useRef<any>(null);
  const markerByIdRef = useRef<Map<string, any>>(new Map());

  useEffect(() => {
    const L = window.L;
    const container = mapContainerRef.current;
    if (!L || !container || mapInstanceRef.current) return;

    const map = L.map(container, {
      center: [46.7, 2.5],
      zoom: 6,
      zoomControl: true,
      scrollWheelZoom: true,
    });

    L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', {
      attribution:
        '&copy; <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener noreferrer">OpenStreetMap</a> contributors',
      maxZoom: 18,
    }).addTo(map);

    const layerGroup = L.layerGroup().addTo(map);
    mapInstanceRef.current = map;
    markersLayerRef.current = layerGroup;

    const timer = window.setTimeout(() => {
      map.invalidateSize();
    }, 150);

    return () => {
      window.clearTimeout(timer);
      map.remove();
      mapInstanceRef.current = null;
      markersLayerRef.current = null;
      markerByIdRef.current.clear();
    };
  }, []);

  useEffect(() => {
    const L = window.L;
    const map = mapInstanceRef.current;
    const layer = markersLayerRef.current;
    if (!L || !map || !layer) return;

    layer.clearLayers();
    markerByIdRef.current.clear();

    const bounds: Array<[number, number]> = [];

    meteorites.forEach((item) => {
      const marker = L.marker([item.lat, item.long], {
        title: `${item.itemLabel} (${item.countryLabel})`,
      });

      marker.bindPopup(item.popupHtml, {
        maxWidth: 320,
        minWidth: 220,
        autoPan: true,
        autoPanPaddingTopLeft: [20, 44],
        autoPanPaddingBottomRight: [20, 20],
      });

      marker.on('click', () => {
        onSelectMeteorite(item);
      });

      marker.addTo(layer);
      markerByIdRef.current.set(item.id, marker);
      bounds.push([item.lat, item.long]);
    });

    if (bounds.length > 0 && !selectedId) {
      const europeBounds = bounds.filter(
        ([lat, lng]) => lat >= 35 && lat <= 60 && lng >= -11 && lng <= 20
      );
      const fitPoints = europeBounds.length >= 2 ? europeBounds : bounds;
      if (fitPoints.length === 1) {
        map.setView(fitPoints[0], 8);
      } else {
        map.fitBounds(fitPoints, { padding: [30, 30], maxZoom: 7 });
      }
    }
  }, [meteorites, selectedId, onSelectMeteorite]);

  useEffect(() => {
    if (!selectedId) return;
    const map = mapInstanceRef.current;
    const marker = markerByIdRef.current.get(selectedId);
    if (!map || !marker) return;

    const latLng = marker.getLatLng();
    const targetZoom = Math.max(map.getZoom(), 8);
    const projected = map.project(latLng, targetZoom);
    const offsetCenter = map.unproject([projected.x, projected.y - 65], targetZoom);
    map.setView(offsetCenter, targetZoom, { animate: false });
    marker.openPopup();
  }, [selectedId]);

  return (
    <div id="carte" className="position-relative border rounded overflow-hidden bg-light">
      <div
        id="sgvizler-map"
        ref={mapContainerRef}
        data-sgvizler-endpoint={WIKIDATA_SPARQL_ENDPOINT}
        data-sgvizler-chart="leaflet.visualization.Map"
        data-sgvizler-chart-options="width=100%|height=520px"
        data-sgvizler-query={sgvizlerQuery}
        className="w-100 h-[520px]"
        data-testid="leaflet-sync-surface"
        aria-label="Carte des météorites répertoriées en France et pays limitrophes"
      />

      {status === 'loading' && (
        <div
          role="status"
          aria-live="polite"
          className="position-absolute inset-0 d-flex flex-column align-items-center justify-content-center bg-white/85 text-center p-3"
          style={{ zIndex: 1000 }}
        >
          <div className="spinner-border spinner-border-sm text-primary mb-2" role="presentation" />
          <div className="small text-dark font-weight-bold">
            Exécution de la requête SPARQL fédérée…
          </div>
          <div className="small text-muted">
            query.wikidata.org/sparql × dbpedia.org/sparql
          </div>
        </div>
      )}

      {status === 'error' && meteorites.length === 0 && (
        <div
          role="alert"
          className="position-absolute inset-0 d-flex flex-column align-items-center justify-content-center bg-white/95 text-center p-4"
          style={{ zIndex: 1000 }}
        >
          <div className="alert alert-warning mb-3 text-left" style={{ maxWidth: '460px' }}>
            <strong>Endpoint SPARQL indisponible</strong>
            <p className="mb-0 mt-1 small">
              {errorMessage ||
                'Le serveur Wikidata n’a pas répondu à temps.'}
            </p>
          </div>
          <div>
            <button
              type="button"
              onClick={onRetryLive}
              className="btn btn-primary btn-sm mr-2"
            >
              Réessayer
            </button>
            <button
              type="button"
              onClick={onLoadFallback}
              className="btn btn-outline-secondary btn-sm"
            >
              Charger les données de secours
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
