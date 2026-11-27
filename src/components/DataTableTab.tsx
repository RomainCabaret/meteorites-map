import { MeteoriteEntity } from '../types/lod';
import { enforceHttpsUrl, truncateAbstract } from '../utils/sparql';

interface DataTableTabProps {
  meteorites: MeteoriteEntity[];
  selectedId: string | null;
  onLocateMeteorite: (meteorite: MeteoriteEntity) => void;
}

export function DataTableTab({
  meteorites,
  selectedId,
  onLocateMeteorite,
}: DataTableTabProps) {
  if (meteorites.length === 0) {
    return (
      <div className="text-muted small py-3" data-testid="tab-panel-table">
        Aucune météorite à afficher.
      </div>
    );
  }

  return (
    <div className="table-responsive" data-testid="tab-panel-table">
      <table className="table table-striped table-sm table-bordered mb-0">
        <thead className="thead-light">
          <tr>
            <th scope="col">Météorite</th>
            <th scope="col">Coordonnées GPS</th>
            <th scope="col">Année</th>
            <th scope="col">Masse</th>
            <th scope="col">Extrait DBpedia / Description</th>
            <th scope="col">Liens URI</th>
            <th scope="col" className="text-right">Carte</th>
          </tr>
        </thead>
        <tbody>
          {meteorites.map((item) => {
            const isSelected = item.id === selectedId;
            const wdHref = enforceHttpsUrl(item.itemUri) || item.itemUri;
            const dbpHref = item.dbpLink ? enforceHttpsUrl(item.dbpLink) : null;

            return (
              <tr key={item.itemUri} className={isSelected ? 'table-primary' : undefined}>
                <td>
                  <strong>{item.itemLabel}</strong>
                  <div className="text-muted small">{item.countryLabel}</div>
                </td>
                <td className="text-nowrap small">
                  <code>
                    {item.lat.toFixed(4)}, {item.long.toFixed(4)}
                  </code>
                </td>
                <td className="text-nowrap">{item.year ?? '—'}</td>
                <td className="text-nowrap">{item.massDisplay ?? '—'}</td>
                <td className="small text-muted" style={{ maxWidth: '300px' }}>
                  {item.abstractFr ? truncateAbstract(item.abstractFr, 130) : '—'}
                </td>
                <td className="text-nowrap small">
                  <a
                    href={wdHref}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="mr-2"
                  >
                    wd:{item.id}
                  </a>
                  {dbpHref && (
                    <a
                      href={dbpHref}
                      target="_blank"
                      rel="noopener noreferrer"
                    >
                      DBpedia
                    </a>
                  )}
                </td>
                <td className="text-right text-nowrap">
                  <button
                    type="button"
                    onClick={() => onLocateMeteorite(item)}
                    aria-label={`Localiser ${item.itemLabel} sur la carte`}
                    className="btn btn-outline-primary btn-sm py-0 px-2"
                  >
                    Localiser
                  </button>
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}
