import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import { PageHeader } from '../components/ui';
import { grandparents, families } from '../data/familyData';
import { familyLocations } from '../data/familyLocations';
import '../styles/map.css';

const splitNames = (str) => (str ? str.split(/\s*,\s*/).filter(Boolean) : []);

/** Turns a location entry into the household it describes. */
function resolveHousehold(entry) {
  if (entry.familyId === 'grandparents') {
    return {
      title: grandparents.title,
      parents: grandparents.names,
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
      childrenLabel: 'ילדים',
      children: splitNames(sub.childrenNames),
      subs: [],
    };
  }
  return {
    title: fam.title,
    parents: fam.parents,
    childrenLabel: 'ילדים',
    children: splitNames(fam.children),
    subs: fam.subFamilies || [],
  };
}

const Household = ({ h, entry }) => (
  <div className="hh">
    <span className="hh-title">{h.title}</span>
    <h4>{h.parents}</h4>
    {entry.note && (
      <p className="hh-note"><i className="fas fa-landmark" aria-hidden="true"></i> {entry.note}</p>
    )}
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

const FamilyMap = () => {
  const mapEl = useRef(null);
  const mapRef = useRef(null);
  const markersRef = useRef({});
  const [selected, setSelected] = useState(null);

  // Group pinned households by place.
  const places = useMemo(() => {
    const byKey = new Map();
    familyLocations.forEach((entry) => {
      const h = resolveHousehold(entry);
      if (!h) return;
      const key = `${entry.lat},${entry.lng}`;
      if (!byKey.has(key)) {
        byKey.set(key, { key, city: entry.city, country: entry.country, lat: entry.lat, lng: entry.lng, items: [] });
      }
      byKey.get(key).items.push({ entry, h });
    });
    return [...byKey.values()];
  }, []);

  const unplaced = useMemo(() => {
    const pinned = new Set(familyLocations.filter((e) => !e.subParents).map((e) => e.familyId));
    return families.filter((f) => !pinned.has(f.id));
  }, []);

  const countries = new Set(places.map((p) => p.country)).size;

  // Build the map once.
  useEffect(() => {
    if (!mapEl.current || mapRef.current) return;
    const map = L.map(mapEl.current, {
      zoomControl: false,
      scrollWheelZoom: false,
      attributionControl: true,
      worldCopyJump: true,
    });
    L.control.zoom({ position: 'topleft' }).addTo(map);
    // Standard OSM tiles (no API key); darkened to the site's palette in map.css.
    L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', {
      maxZoom: 19,
      attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>',
    }).addTo(map);

    places.forEach((p) => {
      const icon = L.divIcon({
        className: 'fm-pin-wrap',
        html: `<span class="fm-pin"><span class="fm-dot">${p.items.length}</span><span class="fm-city">${p.city}</span></span>`,
        iconSize: [0, 0],
      });
      const marker = L.marker([p.lat, p.lng], { icon, keyboard: true, title: p.city })
        .addTo(map)
        .on('click', () => setSelected(p.key));
      markersRef.current[p.key] = marker;
    });

    if (places.length > 1) {
      map.fitBounds(places.map((p) => [p.lat, p.lng]), { padding: [60, 60], maxZoom: 7 });
    } else if (places.length === 1) {
      map.setView([places[0].lat, places[0].lng], 6);
    } else {
      map.setView([42, 20], 4);
    }

    // Scroll-zoom only after the user engages with the map.
    map.on('focus click', () => map.scrollWheelZoom.enable());
    map.on('blur', () => map.scrollWheelZoom.disable());

    mapRef.current = map;
    return () => {
      map.remove();
      mapRef.current = null;
      markersRef.current = {};
    };
  }, [places]);

  // Reflect selection on the map.
  useEffect(() => {
    Object.entries(markersRef.current).forEach(([key, m]) => {
      m.getElement()?.classList.toggle('is-active', key === selected);
    });
    const p = places.find((x) => x.key === selected);
    if (p && mapRef.current) mapRef.current.flyTo([p.lat, p.lng], Math.max(mapRef.current.getZoom(), 7), { duration: 1.2 });
    if (p) document.getElementById(`place-${p.key}`)?.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
  }, [selected, places]);

  return (
    <>
      <PageHeader
        eyebrow="מפת המשפחה"
        title="הממלכה"
        gold="על המפה"
        lede="מירושלים ועד קצוות תבל — איפה גרים בני המשפחה, ומי גר בכל בית."
      >
        <div className="family-stats reveal" style={{ '--i': 3 }}>
          <span className="chip"><i className="fas fa-location-dot" aria-hidden="true"></i> {places.length} מקומות</span>
          <span className="chip"><i className="fas fa-earth-europe" aria-hidden="true"></i> {countries} מדינות</span>
          <span className="chip"><i className="fas fa-house" aria-hidden="true"></i> {familyLocations.length} בתים על המפה</span>
        </div>
      </PageHeader>

      <section className="container">
        <div className="fm-shell reveal">
          <aside className="fm-list" aria-label="מקומות">
            {places.map((p) => {
              const open = selected === p.key;
              return (
                <div key={p.key} id={`place-${p.key}`} className={`fm-place ${open ? 'open' : ''}`}>
                  <button
                    type="button"
                    className="fm-place-head"
                    onClick={() => setSelected(open ? null : p.key)}
                    aria-expanded={open}
                  >
                    <span className="fm-place-pin"><i className="fas fa-location-dot" aria-hidden="true"></i></span>
                    <span className="fm-place-name">
                      <strong>{p.city}</strong>
                      <small>{p.country} · {p.items.length === 1 ? p.items[0].h.parents : `${p.items.length} בתים`}</small>
                    </span>
                    <i className="fas fa-chevron-down fm-chev" aria-hidden="true"></i>
                  </button>
                  <div className="fm-place-body">
                    <div className="fm-place-inner">
                      {p.items.map(({ entry, h }) => (
                        <Household key={`${entry.familyId}-${entry.subParents || ''}`} h={h} entry={entry} />
                      ))}
                    </div>
                  </div>
                </div>
              );
            })}
          </aside>

          <div className="fm-map" dir="ltr" ref={mapEl} role="region" aria-label="מפת מקומות המגורים של המשפחה" />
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
              <Link key={f.id} to="/family" className="fm-unplaced-card reveal" style={{ '--i': i % 3 }}>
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
