/** One search field used above every admin table. `value` is the text typed, `onChange` gets the new text. */
export default function SearchBox({ id, value, onChange, placeholder = 'Search…' }) {
  return (
    <div className="admin-search">
      <i className="fa-solid fa-magnifying-glass" aria-hidden="true"></i>
      <input
        id={id}
        type="search"
        className="form-control"
        value={value}
        placeholder={placeholder}
        aria-label={placeholder}
        autoComplete="off"
        onChange={(e) => onChange(e.target.value)}
      />
      {value && (
        <button type="button" className="admin-search-clear" aria-label="Clear search" onClick={() => onChange('')}>
          <i className="fa-solid fa-xmark"></i>
        </button>
      )}
    </div>
  );
}

/** True when every word typed appears somewhere in the given text pieces (case-insensitive). */
export function matches(query, ...pieces) {
  const words = query.trim().toLowerCase().split(/\s+/).filter(Boolean);
  if (!words.length) return true;
  const hay = pieces.filter((p) => p != null).join(' ').toLowerCase();
  return words.every((w) => hay.includes(w));
}
