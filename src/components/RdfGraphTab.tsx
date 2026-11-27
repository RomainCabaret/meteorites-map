import { useMemo } from 'react';
import { MeteoriteEntity } from '../types/lod';
import { truncateAbstract } from '../utils/sparql';

interface RdfGraphTabProps {
  selectedMeteorite: MeteoriteEntity | null;
}

export function RdfGraphTab({ selectedMeteorite }: RdfGraphTabProps) {
  const focus = useMemo(() => {
    if (selectedMeteorite) {
      const dbpSlug = selectedMeteorite.dbpLink
        ? selectedMeteorite.dbpLink.split('/resource/')[1] || selectedMeteorite.id
        : `${selectedMeteorite.itemLabel.replace(/\s+/g, '_')}_(meteorite)`;

      return {
        id: selectedMeteorite.id,
        itemLabel: selectedMeteorite.itemLabel,
        countryLabel: selectedMeteorite.countryLabel,
        lat: selectedMeteorite.lat.toFixed(4),
        long: selectedMeteorite.long.toFixed(4),
        year: selectedMeteorite.year ? String(selectedMeteorite.year) : '1815',
        mass: selectedMeteorite.massDisplay || '4 kg',
        massRaw: selectedMeteorite.massGrams
          ? String(Math.round(selectedMeteorite.massGrams))
          : '4000',
        dbpUri:
          selectedMeteorite.dbpLink || `http://dbpedia.org/resource/${dbpSlug}`,
        dbpShort: `dbr:${decodeURIComponent(dbpSlug)}`,
        abstractText: selectedMeteorite.abstractFr
          ? truncateAbstract(selectedMeteorite.abstractFr, 36)
          : 'Météorite répertoriée en Europe…',
      };
    }

    return {
      id: 'Q174066',
      itemLabel: 'Chassigny',
      countryLabel: 'France',
      lat: '47.7167',
      long: '5.3667',
      year: '1815',
      mass: '4 kg',
      massRaw: '4000',
      dbpUri: 'http://dbpedia.org/resource/Chassigny_(meteorite)',
      dbpShort: 'dbr:Chassigny_(meteorite)',
      abstractText: 'Météorite martienne tombée à Chassigny…',
    };
  }, [selectedMeteorite]);

  const turtleSnippet = `@prefix wd:       <http://www.wikidata.org/entity/> .
@prefix wdt:      <http://www.wikidata.org/prop/direct/> .
@prefix p:        <http://www.wikidata.org/prop/> .
@prefix psv:      <http://www.wikidata.org/prop/statement/value/> .
@prefix wikibase: <http://wikiba.se/ontology#> .
@prefix owl:      <http://www.w3.org/2002/07/owl#> .
@prefix dbo:      <http://dbpedia.org/ontology/> .
@prefix dbr:      <http://dbpedia.org/resource/> .

# Graphe Wikidata
wd:${focus.id}
  wdt:P31  wd:Q60186 ;          # nature : météorite
  wdt:P17  wd:Q142 ;            # pays : ${focus.countryLabel}
  wdt:P571 "${focus.year}-01-01" ;
  wdt:P2067 ${focus.massRaw} ;  # masse (${focus.mass})
  p:P625 [ psv:P625 [
    a wikibase:GlobecoordinateValue ;
    wikibase:geoLatitude  ${focus.lat} ;
    wikibase:geoLongitude ${focus.long}
  ] ] .

# Graphe DBpedia (SERVICE SILENT)
<${focus.dbpUri}>
  owl:sameAs   wd:${focus.id} ;
  dbo:abstract "${focus.abstractText}"@fr .`;

  return (
    <div data-testid="tab-panel-rdf-graph">
      <p className="small text-muted mb-2">
        Instance affichée : <strong>{focus.itemLabel}</strong> (<code>wd:{focus.id}</code> ↔{' '}
        <code>{focus.dbpShort}</code>)
      </p>

      <div className="border rounded bg-white p-2 mb-3 overflow-auto">
        <svg
          viewBox="0 0 1000 370"
          className="w-100"
          style={{ minWidth: '720px', height: 'auto' }}
          role="img"
          aria-label={`Schéma RDF reliant Wikidata wd:${focus.id} et DBpedia ${focus.dbpShort}`}
        >
          <defs>
            <marker
              id="met-arrow-blue"
              viewBox="0 0 10 10"
              refX="9"
              refY="5"
              markerWidth="7"
              markerHeight="7"
              orient="auto-start-reverse"
            >
              <path d="M 0 1 L 10 5 L 0 9 z" fill="#0056b3" />
            </marker>
            <marker
              id="met-arrow-green"
              viewBox="0 0 10 10"
              refX="9"
              refY="5"
              markerWidth="7"
              markerHeight="7"
              orient="auto-start-reverse"
            >
              <path d="M 0 1 L 10 5 L 0 9 z" fill="#1e7e34" />
            </marker>
            <marker
              id="met-arrow-gray"
              viewBox="0 0 10 10"
              refX="9"
              refY="5"
              markerWidth="7"
              markerHeight="7"
              orient="auto-start-reverse"
            >
              <path d="M 0 1 L 10 5 L 0 9 z" fill="#6c757d" />
            </marker>
          </defs>

          {/* Wikidata box */}
          <rect
            x="14"
            y="14"
            width="516"
            height="342"
            rx="4"
            fill="#f8f9fa"
            stroke="#dee2e6"
            strokeWidth="1.2"
          />
          <text
            x="28"
            y="36"
            fill="#0056b3"
            fontSize="12"
            fontWeight="700"
            fontFamily="Arial, Helvetica, sans-serif"
          >
            Wikidata (query.wikidata.org/sparql)
          </text>

          {/* DBpedia box */}
          <rect
            x="558"
            y="14"
            width="428"
            height="342"
            rx="4"
            fill="#f8f9fa"
            stroke="#dee2e6"
            strokeWidth="1.2"
          />
          <text
            x="572"
            y="36"
            fill="#1e7e34"
            fontSize="12"
            fontWeight="700"
            fontFamily="Arial, Helvetica, sans-serif"
          >
            DBpedia (SERVICE SILENT https://dbpedia.org/sparql)
          </text>

          {/* Edges */}
          {/* wd:item -> wdt:P31 wd:Q60186 */}
          <line x1="230" y1="146" x2="150" y2="95" stroke="#0056b3" strokeWidth="1.5" markerEnd="url(#met-arrow-blue)" />
          <rect x="148" y="108" width="76" height="18" rx="3" fill="#ffffff" stroke="#dee2e6" />
          <text x="186" y="121" textAnchor="middle" fill="#0056b3" fontSize="10" fontWeight="700" fontFamily="monospace">
            wdt:P31
          </text>

          {/* wd:item -> wdt:P17 country */}
          <line x1="335" y1="148" x2="405" y2="96" stroke="#6c757d" strokeWidth="1.4" markerEnd="url(#met-arrow-gray)" />
          <rect x="346" y="110" width="60" height="18" rx="3" fill="#ffffff" stroke="#dee2e6" />
          <text x="376" y="123" textAnchor="middle" fill="#495057" fontSize="10" fontFamily="monospace">
            wdt:P17
          </text>

          {/* wd:item -> wdt:P2067 mass & P571 year */}
          <line x1="200" y1="194" x2="132" y2="246" stroke="#0056b3" strokeWidth="1.5" markerEnd="url(#met-arrow-blue)" />
          <rect x="116" y="206" width="102" height="18" rx="3" fill="#ffffff" stroke="#dee2e6" />
          <text x="167" y="219" textAnchor="middle" fill="#0056b3" fontSize="10" fontWeight="700" fontFamily="monospace">
            wdt:P2067 / P571
          </text>

          {/* wd:item -> p:P625 / psv:P625 */}
          <line x1="285" y1="208" x2="365" y2="262" stroke="#0056b3" strokeWidth="1.6" markerEnd="url(#met-arrow-blue)" />
          <rect x="278" y="226" width="110" height="18" rx="3" fill="#ffffff" stroke="#dee2e6" />
          <text x="333" y="239" textAnchor="middle" fill="#0056b3" fontSize="10" fontWeight="700" fontFamily="monospace">
            p:P625 / psv:P625
          </text>

          {/* DBpedia -> wd:item via owl:sameAs */}
          <path
            d="M 636 164 C 546 120, 458 120, 372 164"
            fill="none"
            stroke="#1e7e34"
            strokeWidth="2"
            markerEnd="url(#met-arrow-green)"
          />
          <rect x="458" y="114" width="90" height="22" rx="3" fill="#ffffff" stroke="#1e7e34" />
          <text x="503" y="129" textAnchor="middle" fill="#1e7e34" fontSize="11" fontWeight="700" fontFamily="monospace">
            owl:sameAs
          </text>

          {/* DBpedia -> dbo:abstract */}
          <line x1="770" y1="208" x2="770" y2="268" stroke="#1e7e34" strokeWidth="1.6" markerEnd="url(#met-arrow-green)" />
          <rect x="780" y="228" width="98" height="20" rx="3" fill="#ffffff" stroke="#dee2e6" />
          <text x="829" y="242" textAnchor="middle" fill="#1e7e34" fontSize="10.5" fontWeight="700" fontFamily="monospace">
            dbo:abstract
          </text>

          {/* Nodes */}
          {/* wd:Q60186 */}
          <ellipse cx="110" cy="78" rx="74" ry="22" fill="#ffffff" stroke="#0056b3" strokeWidth="1.3" />
          <text x="110" y="75" textAnchor="middle" fill="#0056b3" fontSize="11" fontWeight="700" fontFamily="monospace">
            wd:Q60186
          </text>
          <text x="110" y="90" textAnchor="middle" fill="#6c757d" fontSize="10" fontFamily="Arial, Helvetica, sans-serif">
            météorite
          </text>

          {/* Country */}
          <ellipse cx="436" cy="78" rx="68" ry="22" fill="#ffffff" stroke="#6c757d" strokeWidth="1.2" />
          <text x="436" y="75" textAnchor="middle" fill="#212529" fontSize="10.5" fontWeight="700" fontFamily="monospace">
            wd:Q142
          </text>
          <text x="436" y="90" textAnchor="middle" fill="#6c757d" fontSize="10" fontFamily="Arial, Helvetica, sans-serif">
            {focus.countryLabel}
          </text>

          {/* Central Wikidata Meteorite */}
          <ellipse cx="276" cy="176" rx="96" ry="32" fill="#e7f1ff" stroke="#0056b3" strokeWidth="2" />
          <text x="276" y="172" textAnchor="middle" fill="#0056b3" fontSize="12" fontWeight="700" fontFamily="monospace">
            wd:{focus.id}
          </text>
          <text x="276" y="189" textAnchor="middle" fill="#212529" fontSize="11" fontFamily="Arial, Helvetica, sans-serif">
            {focus.itemLabel.length > 22
              ? `${focus.itemLabel.slice(0, 21)}…`
              : focus.itemLabel}
          </text>

          {/* Mass & Year literal */}
          <rect x="34" y="252" width="160" height="58" rx="3" fill="#ffffff" stroke="#adb5bd" strokeWidth="1.2" />
          <text x="114" y="272" textAnchor="middle" fill="#212529" fontSize="10.5" fontWeight="700" fontFamily="monospace">
            Masse : {focus.mass}
          </text>
          <text x="114" y="288" textAnchor="middle" fill="#212529" fontSize="10.5" fontFamily="monospace">
            Année : {focus.year}
          </text>
          <text x="114" y="302" textAnchor="middle" fill="#6c757d" fontSize="9.5" fontFamily="Arial, Helvetica, sans-serif">
            + Photo Wikimedia
          </text>

          {/* GPS Coordinates Node */}
          <rect x="312" y="266" width="194" height="60" rx="3" fill="#ffffff" stroke="#adb5bd" strokeWidth="1.2" />
          <text x="409" y="283" textAnchor="middle" fill="#6c757d" fontSize="9.5" fontFamily="monospace">
            wikibase:GlobecoordinateValue
          </text>
          <text x="409" y="300" textAnchor="middle" fill="#212529" fontSize="10.5" fontWeight="700" fontFamily="monospace">
            geoLatitude : {focus.lat}
          </text>
          <text x="409" y="316" textAnchor="middle" fill="#212529" fontSize="10.5" fontWeight="700" fontFamily="monospace">
            geoLongitude : {focus.long}
          </text>

          {/* DBpedia Resource Node */}
          <ellipse cx="770" cy="176" rx="134" ry="32" fill="#d4edda" stroke="#1e7e34" strokeWidth="2" />
          <text x="770" y="172" textAnchor="middle" fill="#1e7e34" fontSize="10.5" fontWeight="700" fontFamily="monospace">
            {focus.dbpShort.length > 30 ? `${focus.dbpShort.slice(0, 29)}…` : focus.dbpShort}
          </text>
          <text x="770" y="189" textAnchor="middle" fill="#212529" fontSize="10.5" fontFamily="Arial, Helvetica, sans-serif">
            Ressource DBpedia
          </text>

          {/* DBpedia French Abstract Literal */}
          <rect x="590" y="272" width="360" height="48" rx="3" fill="#ffffff" stroke="#adb5bd" strokeWidth="1.2" />
          <text x="770" y="293" textAnchor="middle" fill="#212529" fontSize="10" fontFamily="monospace">
            "{focus.abstractText}"@fr
          </text>
          <text x="770" y="310" textAnchor="middle" fill="#6c757d" fontSize="9.5" fontFamily="Arial, Helvetica, sans-serif">
            Littéral résumé encyclopédique (LANG = "fr")
          </text>
        </svg>
      </div>

      <h6 className="font-weight-bold mb-2">Sérialisation Turtle</h6>
      <pre className="sparql-code">
        <code>{turtleSnippet}</code>
      </pre>
    </div>
  );
}
