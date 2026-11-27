import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import { PageHeader } from '../components/ui';
import { grandparents, families } from '../data/familyData';
import '../styles/map.css';

const splitNames = (str) => (str ? str.split(/\s*,\s*/).filter(Boolean) : []);

const PRECISION = {
  exact: { zoom: 17, note: null },
  street: { zoom: 16, note: 'מיקום ברמת הרחוב' },
  area: { zoom: 14, note: 'מיקום ברמת השכונה' },
  city: { zoom: 14, note: 'מיקום במרכז היישוב' },
  country: { zoom: 7, note: 'מיקום ברמת המדינה' },
};

// Pin labels sit to the right of each dot, so leave extra room on that side.
const FIT_ALL = { paddingTopLeft: [40, 50], paddingBottomRight: [150, 50], maxZoom: 7 };

const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);

/** Turns a location entry into the household it describes. */
function resolveHousehold(entry) {
  if (entry.familyId === 'grandparents') {
    return {
      title: grandparents.title,
      parents: grandparents.names,
      short: grandparents.title,
      childrenLabel: 'בנים ובנות',
      children: families.map((f) => f.parents),
      subs: [],
    };
  }
  const fam = families.find((f) => f.id === entry.familyId);
  if (!fam) return null;
  if (entry.subParents) {
    const sub = (fam.subFamilies || []).find((s) => s.parents === entry.subParents);
    if (!sub) return null;
    return {
      title: `נכדי ${fam.title}`,
      parents: sub.parents,
      short: sub.parents,
      childrenLabel: 'ילדים',
      children: splitNames(sub.childrenNames.replace(/ ו(?=\S+$)/, ', ')),
      subs: [],
      upcoming: sub.upcoming,
    };
  }
  return {
    title: fam.title,
    parents: fam.parents,
    short: fam.parents,
    childrenLabel: 'ילדים',
    children: splitNames(fam.children),
    subs: fam.subFamilies || [],
  };
}

const mapsUrl = (entry) =>
  `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(entry.mapsQuery || `${entry.address}, ${entry.city}`)}`;

const Household = ({ h, entry }) => {
  const note = PRECISION[entry.precision]?.note;
  return (
    <div className="hh">
      <span className="hh-title">{h.title}</span>
      <h4>{h.parents}</h4>
      {h.upcoming && (
        <span className="hh-upcoming"><i className="fas fa-ring" aria-hidden="true"></i> בקרוב: {h.upcoming}</span>
      )}
      {entry.address && (
        <a className="hh-address" href={mapsUrl(entry)} target="_blank" rel="noreferrer">
          <i className="fas fa-location-dot" aria-hidden="true"></i>
          <bdi>{entry.address}</bdi>
          <small>ניווט <i className="fas fa-arrow-up-left-from-circle" aria-hidden="true"></i></small>
          <span className="sr-only">(נפתח ב-Google Maps)</span>
        </a>
      )}
      {note && <span className="hh-precision"><i className="fas fa-crosshairs" aria-hidden="true"></i> {note}</span>}
      {h.children.length > 0 && (
        <>
          <span className="hh-label">{h.childrenLabel}</span>
          <ul className="name-chips">
            {h.children.map((c) => <li key={c}>{c}</li>)}
          </ul>
        </>
      )}
      {h.subs.length > 0 && (
        <>
          <span className="hh-label">משפחות הנכדים</span>
          <ul className="hh-subs">
            {h.subs.map((s) => (
              <li key={s.parents}>
                <strong>{s.parents}</strong>
                {s.childrenNames && <span>{s.childrenNames}</span>}
              </li>
            ))}
          </ul>
        </>
      )}
    </div>
  );
};

const FamilyMap = () => {
  const mapEl = useRef(null);
  const mapRef = useRef(null);
  const markersRef = useRef([]);
  const selectedRef = useRef(null);
  const [selected, setSelected] = useState(null);
  // Addresses are served (decrypted) only to logged-in visitors — never bundled.
  const [locations, setLocations] = useState(null);
  const [loadError, setLoadError] = useState(null);

  useEffect(() => {
    let alive = true;
    fetch('/.netlify/functions/family-locations', { credentials: 'include' })
      .then(async (res) => {
        const data = await res.json().catch(() => ({}));
        if (!res.ok || !Array.isArray(data.locations)) throw new Error(data.details || data.error || `HTTP ${res.status}`);
        if (alive) setLocations(data.locations);
      })
      .catch((err) => {
        console.error('Failed to load family locations:', err.message);
        if (alive) setLoadError(err.message);
      });
    return () => {
      alive = false;
    };
  }, []);

  const households = useMemo(
    () => (locations || []).map((entry) => ({ entry, h: resolveHousehold(entry) })).filter((x) => x.h),
    [locations]
  );

  // Side list: grouped by city, in file order.
  const cities = useMemo(() => {
    const byCity = new Map();
    households.forEach((x) => {
      const key = `${x.entry.city}|${x.entry.country}`;
      if (!byCity.has(key)) byCity.set(key, { key, city: x.entry.city, country: x.entry.country, items: [] });
      byCity.get(key).items.push(x);
    });
    return [...byCity.values()];
  }, [households]);

  // Map pins: households at identical coordinates share a pin.
  const spots = useMemo(() => {
    const bySpot = new Map();
    households.forEach((x) => {
      const key = `${x.entry.lat},${x.entry.lng}`;
      if (!bySpot.has(key)) bySpot.set(key, { lat: x.entry.lat, lng: x.entry.lng, cityKey: `${x.entry.city}|${x.entry.country}`, items: [] });
      bySpot.get(key).items.push(x);
    });
    return [...bySpot.values()];
  }, [households]);

  const unplaced = useMemo(() => {
    if (!locations) return [];
    const has = (familyId, sub) => locations.some((e) => e.familyId === familyId && (e.subParents || null) === sub);
    const out = [];
    families.forEach((f) => {
      if (!has(f.id, null)) out.push({ key: f.id, title: f.title, parents: f.parents });
      (f.subFamilies || []).forEach((s) => {
        if (!has(f.id, s.parents)) out.push({ key: `${f.id}-${s.parents}`, title: `נכדי ${f.title}`, parents: s.parents });
      });
    });
    return out;
  }, [locations]);

  const countries = new Set(cities.map((c) => c.country)).size;

  // Build the map once.
  useEffect(() => {
    if (!mapEl.current || mapRef.current || !spots.length) return;
    const map = L.map(mapEl.current, { zoomControl: false, scrollWheelZoom: false, worldCopyJump: true });
    L.control.zoom({ position: 'topleft' }).addTo(map);
    // Standard OSM tiles (no API key); darkened to the site's palette in map.css.
    L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', {
      maxZoom: 19,
      attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>',
    }).addTo(map);

    const layer = L.layerGroup().addTo(map);
    const pinIcon = (count, label, extra = '') =>
      L.divIcon({
        className: `fm-pin-wrap ${extra}`,
        html: `<span class="fm-pin"><span class="fm-dot">${count}</span><span class="fm-city">${esc(label)}</span></span>`,
        iconSize: [0, 0],
      });

    // Pins that would overlap at the current zoom merge into one marker;
    // clicking it zooms in until they separate.
    const render = () => {
      layer.clearLayers();
      markersRef.current = [];
      // Each pin occupies its dot plus the label to its right; merge any whose boxes collide.
      const groups = [];
      const hit = (a, c) => a.x1 < c.x2 && c.x1 < a.x2 && a.y1 < c.y2 && c.y1 < a.y2;
      spots.forEach((s) => {
        const pt = map.latLngToLayerPoint([s.lat, s.lng]);
        const label = s.items.length === 1 ? s.items[0].h.short : `${s.items[0].entry.city} · ${s.items.length} בתים`;
        const box = { x1: pt.x - 28, x2: pt.x + 34 + label.length * 8, y1: pt.y - 28, y2: pt.y + 28 };
        const near = groups.find((g) => hit(g.box, box));
        if (near) {
          near.spots.push(s);
          near.box = { x1: Math.min(near.box.x1, box.x1), x2: Math.max(near.box.x2, box.x2), y1: Math.min(near.box.y1, box.y1), y2: Math.max(near.box.y2, box.y2) };
        } else {
          groups.push({ box, spots: [s] });
        }
      });

      groups.forEach((g) => {
        const items = g.spots.flatMap((s) => s.items);
        const cityKeys = new Set(g.spots.map((s) => s.cityKey));
        const active = cityKeys.has(selectedRef.current) ? 'is-active' : '';

        if (g.spots.length === 1) {
          const s = g.spots[0];
          const label = items.length === 1 ? items[0].h.short : `${items[0].entry.city} · ${items.length} בתים`;
          const marker = L.marker([s.lat, s.lng], { icon: pinIcon(items.length, label, active), keyboard: true, title: label })
            .on('click', () => setSelected(s.cityKey));
          layer.addLayer(marker);
          markersRef.current.push({ marker, cityKeys });
          return;
        }

        const bounds = L.latLngBounds(g.spots.map((s) => [s.lat, s.lng]));
        const citySet = new Set(items.map((x) => x.entry.city));
        const countrySet = new Set(items.map((x) => x.entry.country));
        const label = citySet.size === 1 ? [...citySet][0] : countrySet.size === 1 ? [...countrySet][0] : `${citySet.size} מקומות`;
        const marker = L.marker(bounds.getCenter(), { icon: pinIcon(items.length, label, `is-cluster ${active}`), keyboard: true, title: label })
          .on('click', () => map.flyToBounds(bounds, { padding: [90, 90], maxZoom: 17, duration: 1 }));
        layer.addLayer(marker);
        markersRef.current.push({ marker, cityKeys });
      });
    };
    map.on('zoomend', render);

    map.fitBounds(spots.map((s) => [s.lat, s.lng]), FIT_ALL);
    render();

    // Scroll-zoom only after the user engages with the map.
    map.on('focus click', () => map.scrollWheelZoom.enable());
    map.on('blur', () => map.scrollWheelZoom.disable());

    mapRef.current = map;
    return () => {
      map.remove();
      mapRef.current = null;
      markersRef.current = [];
    };
  }, [spots]);

  // Reflect selection on the map.
  useEffect(() => {
    selectedRef.current = selected;
    markersRef.current.forEach(({ marker, cityKeys }) => {
      marker.getElement()?.classList.toggle('is-active', cityKeys.has(selected));
    });
    const city = cities.find((c) => c.key === selected);
    const map = mapRef.current;
    if (city && map) {
      const pts = city.items.map((x) => [x.entry.lat, x.entry.lng]);
      const maxZoom = Math.min(...city.items.map((x) => PRECISION[x.entry.precision]?.zoom ?? 14));
      if (new Set(pts.map(String)).size === 1) map.flyTo(pts[0], maxZoom, { duration: 1.2 });
      else map.flyToBounds(pts, { padding: [70, 70], maxZoom, duration: 1.2 });
    }
    if (city) document.getElementById(`city-${city.key}`)?.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
  }, [selected, cities]);

  const showAll = () => {
    setSelected(null);
    mapRef.current?.flyToBounds(spots.map((s) => [s.lat, s.lng]), { ...FIT_ALL, duration: 1.2 });
  };

  return (
    <>
      <PageHeader
        eyebrow="מפת המשפחה"
        title="הממלכה"
        gold="על המפה"
        lede="מירושלים ועד קצוות תבל — איפה גרים בני המשפחה, ומי גר בכל בית."
      >
        <div className="family-stats reveal" style={{ '--i': 3 }}>
          {locations && (
            <>
              <span className="chip"><i className="fas fa-location-dot" aria-hidden="true"></i> {cities.length} מקומות</span>
              <span className="chip"><i className="fas fa-earth-europe" aria-hidden="true"></i> {countries} מדינות</span>
              <span className="chip"><i className="fas fa-house" aria-hidden="true"></i> {households.length} בתים</span>
            </>
          )}
        </div>
      </PageHeader>

      <section className="container">
        <div className="fm-shell reveal">
          <aside className="fm-list" aria-label="מקומות">
            {cities.map((c) => {
              const open = selected === c.key;
              return (
                <div key={c.key} id={`city-${c.key}`} className={`fm-place ${open ? 'open' : ''}`}>
                  <button type="button" className="fm-place-head" onClick={() => setSelected(open ? null : c.key)} aria-expanded={open}>
                    <span className="fm-place-pin">{c.items.length}</span>
                    <span className="fm-place-name">
                      <strong>{c.city}</strong>
                      <small>{c.city === c.country ? '' : `${c.country} · `}{c.items.length === 1 ? c.items[0].h.short : `${c.items.length} בתים`}</small>
                    </span>
                    <i className="fas fa-chevron-down fm-chev" aria-hidden="true"></i>
                  </button>
                  <div className="fm-place-body">
                    <div className="fm-place-inner">
                      {c.items.map(({ entry, h }) => (
                        <Household key={`${entry.familyId}-${entry.subParents || ''}`} h={h} entry={entry} />
                      ))}
                    </div>
                  </div>
                </div>
              );
            })}
          </aside>

          <div className="fm-map-wrap">
            <div className="fm-map" dir="ltr" ref={mapEl} role="region" aria-label="מפת מקומות המגורים של המשפחה" />
            {!locations && (
              <div className="fm-status" role="status">
                {loadError ? (
                  <>
                    <i className="fas fa-triangle-exclamation" aria-hidden="true"></i>
                    <strong>לא הצלחנו לטעון את המפה</strong>
                    <span>נסו לרענן את הדף בעוד רגע.</span>
                  </>
                ) : (
                  <>
                    <span className="brand-mark"><i className="fas fa-map-location-dot" aria-hidden="true"></i></span>
                    <span>טוען את מיקומי המשפחה…</span>
                  </>
                )}
              </div>
            )}
            {selected && (
              <button type="button" className="fm-reset" onClick={showAll}>
                <i className="fas fa-earth-europe" aria-hidden="true"></i> כל המפה
              </button>
            )}
          </div>
        </div>
      </section>

      {unplaced.length > 0 && (
        <section className="container fm-unplaced">
          <div className="fm-unplaced-head">
            <span className="eyebrow reveal">עוד לא על המפה</span>
            <h2 className="reveal" style={{ '--i': 1 }}>משפחות שמחכות <span className="text-gold">לסיכה</span></h2>
            <p className="lede reveal" style={{ '--i': 2 }}>גרים באחת מהמשפחות האלה? ספרו לנו איפה, ונוסיף אתכם למפה.</p>
          </div>
          <div className="fm-unplaced-grid">
            {unplaced.map((f, i) => (
              <Link key={f.key} to="/family" className="fm-unplaced-card reveal" style={{ '--i': i % 3 }}>
                <span className="fm-q"><i className="fas fa-map-pin" aria-hidden="true"></i></span>
                <span>
                  <small>{f.title}</small>
                  <strong>{f.parents}</strong>
                </span>
              </Link>
            ))}
          </div>
        </section>
      )}
    </>
  );
};

export default FamilyMap;
