import { useCallback, useEffect, useMemo, useState } from 'react';
import { api } from '../../api/client';
import '../../styles/targets.css';

/** Formats an ISO time the way people read it ("24 Nov 2026, 10:45"). */
export function when(value) {
  if (!value) return '—';
  const d = new Date(value);
  return Number.isNaN(d.getTime()) ? '—' : d.toLocaleString('en-GB', { day: '2-digit', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' });
}

/** Loads a list from the portal and lets the page refresh it. */
function useList(path) {
  const [rows, setRows] = useState(null);
  const [error, setError] = useState('');
  const load = useCallback(() => {
    setError('');
    api.get(path).then(setRows).catch((e) => { setError(e.message || 'Could not load.'); setRows([]); });
  }, [path]);
  useEffect(() => { load(); }, [load]);
  return { rows, error, load };
}

function stateClass(state) {
  const s = (state || '').toLowerCase();
  if (['resolved', 'closed', 'enabled'].includes(s)) return 'good';
  if (['disabled', 'failed'].includes(s)) return 'bad';
  if (['waiting', 'skipped'].includes(s)) return 'idle';
  return 'busy';
}

function Pill({ state }) {
  return <span className={`target-pill target-pill-${stateClass(state)}`}>{state}</span>;
}

function Frame({ brand, title, intro, icon, count, onRefresh, error, filters, children }) {
  return (
    <div className={`target-page target-${brand}`}>
      <div className="target-bar">
        <div className="target-logo"><i className={`fa-solid ${icon}`}></i></div>
        <div className="target-bar-text">
          <h2>{title}</h2>
          <span>{intro}</span>
        </div>
        <button type="button" className="btn btn-secondary btn-sm" onClick={onRefresh}><i className="fa-solid fa-rotate"></i> Refresh</button>
      </div>
      <div className="target-toolbar">
        {filters}
        <span className="target-count">{count}</span>
      </div>
      {error && <div className="target-error">{error}</div>}
      <div className="target-table-wrap">{children}</div>
    </div>
  );
}

export function ServiceNowPage() {
  const { rows, error, load } = useList('/target-systems/servicenow');
  const [type, setType] = useState('All');
  const [search, setSearch] = useState('');
  const [open, setOpen] = useState(null);

  const shown = useMemo(() => {
    const q = search.trim().toLowerCase();
    return (rows || []).filter((r) => (type === 'All' || r.type === type)
      && (!q || `${r.number} ${r.summary} ${r.caller}`.toLowerCase().includes(q)));
  }, [rows, type, search]);

  return (
    <Frame
      brand="sn" icon="fa-headset" title="ServiceNow" intro="Requests and tickets the demos have raised"
      count={rows ? `${shown.length} of ${rows.length} tickets` : 'Loading…'} onRefresh={load} error={error}
      filters={(
        <>
          <select className="form-control target-select" value={type} onChange={(e) => setType(e.target.value)} aria-label="Ticket type">
            {['All', 'Request', 'Requested item', 'Incident'].map((t) => <option key={t}>{t}</option>)}
          </select>
          <input className="form-control target-search" placeholder="Search number, summary or person" value={search} onChange={(e) => setSearch(e.target.value)} />
        </>
      )}
    >
      <table className="target-table">
        <thead>
          <tr><th>Number</th><th>Type</th><th>Short description</th><th>Caller</th><th>State</th><th>From</th><th>Opened</th></tr>
        </thead>
        <tbody>
          {shown.map((r) => (
            <FragmentRow key={`${r.number}-${r.source}-${r.caller}`} row={r} open={open === r.number + r.caller} onToggle={() => setOpen(open === r.number + r.caller ? null : r.number + r.caller)} />
          ))}
          {rows && shown.length === 0 && <tr><td colSpan={7} className="target-empty">No tickets yet. Run a demo and they appear here.</td></tr>}
        </tbody>
      </table>
    </Frame>
  );
}

function FragmentRow({ row, open, onToggle }) {
  return (
    <>
      <tr className="target-row" onClick={onToggle}>
        <td className="target-num">{row.number}</td>
        <td>{row.type}</td>
        <td>{row.summary}</td>
        <td>{row.caller}</td>
        <td><Pill state={row.state} /></td>
        <td>{row.source}</td>
        <td>{when(row.opened)}</td>
      </tr>
      {open && (
        <tr className="target-detail">
          <td colSpan={7}>
            <div><strong>About:</strong> {row.detail || '—'}</div>
            {row.stage && <div><strong>Stage:</strong> {row.stage}</div>}
            {row.notes.map((n) => <div key={n}>{n}</div>)}
          </td>
        </tr>
      )}
    </>
  );
}

export function Office365Page() {
  const { rows, error, load } = useList('/target-systems/office365');
  const [state, setState] = useState('All');
  const [search, setSearch] = useState('');

  const shown = useMemo(() => {
    const q = search.trim().toLowerCase();
    return (rows || []).filter((r) => (state === 'All' || r.state === state)
      && (!q || `${r.name} ${r.upn} ${r.department}`.toLowerCase().includes(q)));
  }, [rows, state, search]);

  return (
    <Frame
      brand="o365" icon="fa-envelope" title="Microsoft 365" intro="Mailbox accounts created and blocked by the demos"
      count={rows ? `${shown.length} of ${rows.length} accounts` : 'Loading…'} onRefresh={load} error={error}
      filters={(
        <>
          <select className="form-control target-select" value={state} onChange={(e) => setState(e.target.value)} aria-label="Account state">
            {['All', 'Enabled', 'Disabled', 'Waiting', 'Failed', 'Skipped'].map((t) => <option key={t}>{t}</option>)}
          </select>
          <input className="form-control target-search" placeholder="Search name, e-mail or department" value={search} onChange={(e) => setSearch(e.target.value)} />
        </>
      )}
    >
      <table className="target-table">
        <thead>
          <tr><th>Display name</th><th>User principal name</th><th>Department</th><th>Job title</th><th>Account</th><th>Created</th><th>Sign-in blocked</th></tr>
        </thead>
        <tbody>
          {shown.map((r) => (
            <tr key={r.id} title={r.message}>
              <td><strong>{r.name}</strong><div className="target-sub">{r.id}</div></td>
              <td>{r.upn}</td>
              <td>{r.department}</td>
              <td>{r.title}</td>
              <td><Pill state={r.state} /></td>
              <td>{when(r.createdOn)}</td>
              <td>{when(r.disabledOn)}</td>
            </tr>
          ))}
          {rows && shown.length === 0 && <tr><td colSpan={7} className="target-empty">No accounts yet. Run the onboarding demo and they appear here.</td></tr>}
        </tbody>
      </table>
    </Frame>
  );
}

export function ActiveDirectoryPage() {
  const { rows, error, load } = useList('/target-systems/active-directory');
  const [state, setState] = useState('All');
  const [search, setSearch] = useState('');

  const shown = useMemo(() => {
    const q = search.trim().toLowerCase();
    return (rows || []).filter((r) => (state === 'All' || r.state === state)
      && (!q || `${r.name} ${r.logon} ${r.department}`.toLowerCase().includes(q)));
  }, [rows, state, search]);

  return (
    <Frame
      brand="ad" icon="fa-users-gear" title="Active Directory" intro="User accounts created and switched off by the demos"
      count={rows ? `${shown.length} of ${rows.length} accounts` : 'Loading…'} onRefresh={load} error={error}
      filters={(
        <>
          <select className="form-control target-select" value={state} onChange={(e) => setState(e.target.value)} aria-label="Account state">
            {['All', 'Enabled', 'Disabled', 'Waiting', 'Failed', 'Skipped'].map((t) => <option key={t}>{t}</option>)}
          </select>
          <input className="form-control target-search" placeholder="Search name, sign-in or department" value={search} onChange={(e) => setSearch(e.target.value)} />
        </>
      )}
    >
      <table className="target-table">
        <thead>
          <tr><th>Display name</th><th>Sign-in name</th><th>Department</th><th>Job title</th><th>Manager</th><th>Account</th><th>Created</th><th>Disabled</th></tr>
        </thead>
        <tbody>
          {shown.map((r) => (
            <tr key={r.id} title={r.message}>
              <td><strong>{r.name}</strong><div className="target-sub">{r.id}</div></td>
              <td>{r.logon}</td>
              <td>{r.department}</td>
              <td>{r.title}</td>
              <td>{r.manager || '—'}</td>
              <td><Pill state={r.state} /></td>
              <td>{when(r.createdOn)}</td>
              <td>{when(r.disabledOn)}</td>
            </tr>
          ))}
          {rows && shown.length === 0 && <tr><td colSpan={8} className="target-empty">No accounts yet. Run the onboarding demo and they appear here.</td></tr>}
        </tbody>
      </table>
    </Frame>
  );
}
