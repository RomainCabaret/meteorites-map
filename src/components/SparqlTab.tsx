import { useState } from 'react';

interface SparqlTabProps {
  sparqlQuery: string;
}

export function SparqlTab({ sparqlQuery }: SparqlTabProps) {
  const [copied, setCopied] = useState(false);

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(sparqlQuery);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      const textarea = document.createElement('textarea');
      textarea.value = sparqlQuery;
      document.body.appendChild(textarea);
      textarea.select();
      document.execCommand('copy');
      document.body.removeChild(textarea);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    }
  };

  return (
    <div data-testid="tab-panel-sparql">
      <div className="d-flex flex-wrap justify-content-between align-items-center mb-2">
        <span className="small text-muted">
          Endpoint : <code>https://query.wikidata.org/sparql</code> (fédération{' '}
          <code>SERVICE SILENT &lt;https://dbpedia.org/sparql&gt;</code>)
        </span>
        <div>
          <button
            type="button"
            onClick={handleCopy}
            className="btn btn-outline-secondary btn-sm"
          >
            {copied ? 'Copié' : 'Copier'}
          </button>
        </div>
      </div>

      <pre className="sparql-code" data-testid="sparql-code-block">
        <code>{sparqlQuery}</code>
      </pre>
    </div>
  );
}
