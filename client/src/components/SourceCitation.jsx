function formatCategory(category) {
  return String(category || '').replace(/-/g, ' ');
}

export default function SourceCitation({ sources }) {
  if (!sources?.length) return null;
  return (
    <div className="sources">
      <h4>Approved sources</h4>
      <ul>
        {sources.map((source) => (
          <li key={source.instructionId}>
            <dl className="citation-meta">
              <div>
                <dt>Source document</dt>
                <dd>{source.sourceDocument}</dd>
              </div>
              <div>
                <dt>Instruction ID</dt>
                <dd>
                  <code>{source.instructionId}</code>
                </dd>
              </div>
              <div>
                <dt>Revision</dt>
                <dd>{source.revision}</dd>
              </div>
              <div>
                <dt>Category</dt>
                <dd>{formatCategory(source.category)}</dd>
              </div>
            </dl>
            {source.heading ? <p className="citation-heading">{source.heading}</p> : null}
            {source.snippet ? <p className="citation-snippet">{source.snippet}</p> : null}
          </li>
        ))}
      </ul>
    </div>
  );
}
