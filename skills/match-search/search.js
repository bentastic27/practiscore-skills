// PractiScore match search, run inside https://practiscore.com/search/matches.
// Edit P, then run the whole file in the page (top-level await must be allowed).
// The table is written into the page body; read it back with the page-text tool.
// Running it replaces the search UI, so navigate to the search page again before another run.
const P = {
  origin: { lat: null, lng: null, label: '' }, // e.g. { lat: 42.7338, lng: -84.5546, label: 'Lansing, MI' }
  maxDriveMinutes: 120,
  types: [],          // exact Match Type values, e.g. ['USPSA', 'Hit Factor']; [] = every type
  dateFrom: null,     // 'YYYY-MM-DD', inclusive, match-local date; null = today
  dateTo: null,       // 'YYYY-MM-DD', inclusive; null = no end
  weekdays: [],       // 0 = Sun ... 6 = Sat; [] = any day
  dates: [],          // specific 'YYYY-MM-DD' days; [] = any day in the range
};

if (typeof P.origin.lat !== 'number' || typeof P.origin.lng !== 'number') throw new Error('Set P.origin.lat and P.origin.lng (numbers) first.');
const helper = window.search && window.search.helper;
if (!helper) throw new Error('Search widget not loaded: wait for the page (and any Cloudflare check) to finish, then run again.');

const DAY = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
const STATES = { alabama: 'AL', alaska: 'AK', arizona: 'AZ', arkansas: 'AR', california: 'CA', colorado: 'CO', connecticut: 'CT', delaware: 'DE', 'district of columbia': 'DC', florida: 'FL', georgia: 'GA', hawaii: 'HI', idaho: 'ID', illinois: 'IL', indiana: 'IN', iowa: 'IA', kansas: 'KS', kentucky: 'KY', louisiana: 'LA', maine: 'ME', maryland: 'MD', massachusetts: 'MA', michigan: 'MI', minnesota: 'MN', mississippi: 'MS', missouri: 'MO', montana: 'MT', nebraska: 'NE', nevada: 'NV', 'new hampshire': 'NH', 'new jersey': 'NJ', 'new mexico': 'NM', 'new york': 'NY', 'north carolina': 'NC', 'north dakota': 'ND', ohio: 'OH', oklahoma: 'OK', oregon: 'OR', pennsylvania: 'PA', 'rhode island': 'RI', 'south carolina': 'SC', 'south dakota': 'SD', tennessee: 'TN', texas: 'TX', utah: 'UT', vermont: 'VT', virginia: 'VA', washington: 'WA', 'west virginia': 'WV', wisconsin: 'WI', wyoming: 'WY' };
const st = s => { const t = (s || '').trim(); return STATES[t.toLowerCase()] || (t.length === 2 ? t.toUpperCase() : t); };
const ymd = d => new Date(d.getTime() - d.getTimezoneOffset() * 60000).toISOString().slice(0, 10);
const epoch = d => Math.floor(Date.parse(d + 'T00:00:00Z') / 1000);
const dow = d => new Date(d + 'T12:00:00Z').getUTCDay();
const esc = s => String(s == null ? '' : s).replace(/\|/g, '\\|').replace(/\s+/g, ' ').trim();
const sleep = ms => new Promise(r => setTimeout(r, ms));
const base = { query: '', aroundLatLngViaIP: false, aroundLatLng: `${P.origin.lat},${P.origin.lng}`, facetsRefinements: {}, facetsExcludes: {}, disjunctiveFacetsRefinements: {}, numericRefinements: {} };

let result;
// 1. Check the requested types against the facet values PractiScore actually uses.
const facet = await helper.searchOnce({ ...base, aroundLatLngViaIP: true, aroundLatLng: undefined, hitsPerPage: 0, maxValuesPerFacet: 300 });
const known = facet.content.getFacetValues('type', { sortBy: ['count:desc'] }).map(f => f.name);
const unknown = P.types.filter(t => !known.includes(t));
if (unknown.length) {
  const words = unknown.join(' ').toLowerCase().split(/[^a-z0-9]+/).filter(w => w.length > 1);
  const near = known.filter(k => words.some(w => k.toLowerCase().includes(w)));
  result = `UNKNOWN TYPES: ${unknown.join(', ')}. Close matches: ${near.join('; ') || '(none)'}. Full list (${known.length} values) is in window.__psKnownTypes.`;
  window.__psKnownTypes = known;
} else {
  // 2. Candidate matches: straight-line radius generous enough for the drive time, plus the date window.
  const from = P.dateFrom || ymd(new Date());
  const numeric = { '>=': [epoch(from) - 86400] };
  if (P.dateTo) numeric['<'] = [epoch(P.dateTo) + 2 * 86400];
  const radiusMiles = Math.ceil(P.maxDriveMinutes / 60 * 75) + 10;
  let hits = [];
  for (let page = 0, pages = 1; page < pages && page < 10; page++) {
    const { content } = await helper.searchOnce({ ...base, aroundRadius: Math.round(radiusMiles * 1609.34), hitsPerPage: 1000, page, disjunctiveFacetsRefinements: P.types.length ? { type: P.types } : {}, numericRefinements: { timestamp_local_start_date: numeric } });
    hits.push(...content.hits);
    pages = content.nbPages;
  }
  const dateSet = new Set(P.dates);
  hits = hits.filter(h => {
    const d = (h.start_date || '').slice(0, 10);
    if (!d || d < from || (P.dateTo && d > P.dateTo)) return false;
    if (P.weekdays.length && !P.weekdays.includes(dow(d))) return false;
    if (dateSet.size && !dateSet.has(d)) return false;
    return true;
  });

  // 3. Drive times from OSRM (public demo server); straight-line estimate if it fails.
  const key = h => h._geoloc ? `${(+h._geoloc.lng).toFixed(5)},${(+h._geoloc.lat).toFixed(5)}` : null;
  const coords = [...new Set(hits.map(key).filter(Boolean))];
  const mins = {};
  let routed = true;
  for (let i = 0; i < coords.length; i += 90) {
    const chunk = coords.slice(i, i + 90);
    try {
      const j = await (await fetch(`https://router.project-osrm.org/table/v1/driving/${P.origin.lng},${P.origin.lat};${chunk.join(';')}?sources=0&annotations=duration`)).json();
      if (j.code !== 'Ok') throw new Error(j.code);
      chunk.forEach((c, k) => { const s = j.durations[0][k + 1]; if (s != null) mins[c] = { m: Math.round(s / 60), est: false }; });
    } catch (e) { routed = false; }
    if (i + 90 < coords.length) await sleep(1100);
  }
  const hav = (a, b) => { const R = 3958.8, r = x => x * Math.PI / 180, dLat = r(b.lat - a.lat), dLng = r(b.lng - a.lng); return 2 * R * Math.asin(Math.sqrt(Math.sin(dLat / 2) ** 2 + Math.cos(r(a.lat)) * Math.cos(r(b.lat)) * Math.sin(dLng / 2) ** 2)); };
  for (const h of hits) {
    const k = key(h);
    if (k && !mins[k]) mins[k] = { m: Math.round(hav(P.origin, h._geoloc) * 1.25 / 55 * 60), est: true };
    h.__drive = k ? mins[k] : null;
  }
  hits = hits.filter(h => h.__drive && h.__drive.m <= P.maxDriveMinutes);

  // 4. Club names from each club page's <title> ("Club Name | tagline | PractiScore").
  const clubs = {};
  const slugs = [...new Set(hits.map(h => h.club_slug).filter(Boolean))];
  for (let i = 0; i < slugs.length; i += 6) {
    await Promise.all(slugs.slice(i, i + 6).map(async s => {
      try {
        const t = new DOMParser().parseFromString(await (await fetch('/clubs/' + encodeURIComponent(s))).text(), 'text/html').title;
        const name = t.split(' | ')[0].trim();
        if (name && !/^just a moment/i.test(name)) clubs[s] = name;
      } catch (e) { /* fall back to the slug below */ }
    }));
  }
  const clubName = s => clubs[s] || (s ? s.replace(/[_-]+/g, ' ').replace(/\b\w/g, c => c.toUpperCase()) + ' (from slug)' : '(no club listed)');

  // 5. Markdown table, sorted by date then drive time.
  hits.sort((a, b) => a.start_date.localeCompare(b.start_date) || a.__drive.m - b.__drive.m);
  const fmtDrive = d => `${d.est ? '~' : ''}${Math.floor(d.m / 60)}h ${String(d.m % 60).padStart(2, '0')}m`;
  // Registration dates are wall-clock times in the match's own time zone, so compare against "now" there.
  const nowIn = tz => { try { return new Intl.DateTimeFormat('sv-SE', { timeZone: tz || undefined, year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', second: '2-digit', hourCycle: 'h23' }).format(new Date()); } catch (e) { return ymd(new Date()) + ' 00:00:00'; } };
  const fmtTime = t => { const [hh, mm] = t.split(':').map(Number); return `${hh % 12 || 12}:${String(mm).padStart(2, '0')} ${hh < 12 ? 'AM' : 'PM'}`; };
  const reg = h => {
    const now = nowIn(h.timezone);
    if (h.status === 'closed' || (h.reg_close_date && h.reg_close_date < now)) return 'Closed';
    if (h.reg_open_date && h.reg_open_date > now) { const [d, t] = h.reg_open_date.split(' '); return `Opens ${d} ${DAY[dow(d)]} ${fmtTime(t || '00:00')}`; }
    return 'Open';
  };
  const rows = hits.map(h => {
    const s = h.start_date.slice(0, 10), e = (h.end_date || '').slice(0, 10);
    const multi = e && e > s; // some listings have an end date before the start: treat as one day
    const date = multi ? `${s} to ${e}` : s;
    const day = multi ? `${DAY[dow(s)]}-${DAY[dow(e)]}` : DAY[dow(s)];
    const place = [esc(h.city), esc(st(h.state))].filter(Boolean).join(', ');
    return `| ${date} | ${day} | ${esc(clubName(h.club_slug))} | ${esc(h.name)} | ${place} | ${esc(h.type)} | ${fmtDrive(h.__drive)} | ${reg(h)} | [Register](https://practiscore.com/${h.slug}/register) |`;
  });
  const header = '| Date | Day | Club | Match | City, State | Type | Drive | Registration | Link |\n| --- | --- | --- | --- | --- | --- | --- | --- | --- |';
  const meta = `From ${P.origin.label}; max drive ${P.maxDriveMinutes} min; types: ${P.types.join(', ') || 'any'}; dates: ${from} to ${P.dateTo || 'open'}${P.weekdays.length ? '; days: ' + P.weekdays.map(d => DAY[d]).join('/') : ''}${P.dates.length ? '; on: ' + P.dates.join(', ') : ''}. Drive times: OSRM road routing${!routed || hits.some(h => h.__drive.est) ? '; OSRM did not answer for some locations, ~ marks straight-line estimates' : ''}.`;
  const out = `${meta}\n${rows.length} matches.\n\n${header}\n${rows.join('\n')}`;
  document.body.innerHTML = '<article><pre id="ps-out"></pre></article>';
  document.getElementById('ps-out').textContent = out;
  result = `OK: ${rows.length} matches written to the page (${coords.length} locations routed, ${slugs.length} clubs). Read them with the page-text tool.`;
}
result;
