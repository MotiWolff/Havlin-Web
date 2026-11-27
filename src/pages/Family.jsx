import React, { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { PageHeader, Highlight } from '../components/ui';
import { grandparents, families } from '../data/familyData';
import { gematria } from '../utils/hebrewDate';
import '../styles/family.css';

const splitNames = (str) => (str ? str.split(/\s*,\s*/).filter(Boolean) : []);

const familyText = (f) =>
  [f.title, f.parents, f.children, ...(f.subFamilies || []).flatMap((s) => [s.parents, s.childrenNames])].join(' ');

const FamilyCard = ({ fam, index, query, forceOpen }) => {
  const [open, setOpen] = useState(false);
  const subs = fam.subFamilies || [];
  const isOpen = open || (forceOpen && subs.some((s) => `${s.parents} ${s.childrenNames}`.includes(query)));
  const panelId = `subs-${fam.id}`;

  return (
    <article className="fam-card reveal" style={{ '--i': index % 3 }}>
      <header className="fam-head">
        <span className="fam-index" aria-hidden="true">{gematria(index + 1)}</span>
        <div>
          <span className="fam-title"><Highlight text={fam.title} query={query} /></span>
          <h3><Highlight text={fam.parents} query={query} /></h3>
        </div>
      </header>

      <div className="fam-children">
        <span className="fam-label">ילדים</span>
        <ul className="name-chips">
          {splitNames(fam.children).map((name) => (
            <li key={name} className={query && name.includes(query) ? 'match' : ''}>
              <Highlight text={name} query={query} />
            </li>
          ))}
        </ul>
      </div>

      {subs.length > 0 && (
        <div className={`fam-subs ${isOpen ? 'open' : ''}`}>
          <button
            type="button"
            className="fam-toggle"
            onClick={() => setOpen((o) => !o)}
            aria-expanded={isOpen}
            aria-controls={panelId}
          >
            <span>
              <i className="fas fa-code-branch" aria-hidden="true"></i>
              משפחות הנכדים
              <span className="count">{subs.length}</span>
            </span>
            <i className="fas fa-chevron-down chev" aria-hidden="true"></i>
          </button>
          <div id={panelId} className="fam-subs-panel" role="region">
            <div className="fam-subs-inner">
              {subs.map((s) => (
                <div key={s.parents} className="sub-fam">
                  <h4><Highlight text={s.parents} query={query} /></h4>
                  {s.upcoming && (
                    <span className="sub-upcoming"><i className="fas fa-ring" aria-hidden="true"></i> {s.upcoming}</span>
                  )}
                  {s.childrenNames && <p><Highlight text={s.childrenNames} query={query} /></p>}
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </article>
  );
};

const Family = () => {
  const [query, setQuery] = useState('');
  const q = query.trim();

  const visible = useMemo(
    () => families.map((f, i) => ({ f, i })).filter(({ f }) => !q || familyText(f).includes(q)),
    [q]
  );

  const grandCount = families.reduce((n, f) => n + (f.subFamilies?.length || 0), 0);

  return (
    <>
      <PageHeader eyebrow="עץ המשפחה" title="בני ובנות" gold="האצולה" lede="עץ המשפחה המפואר שלנו — מסבא וסבתא ועד הדור הרביעי.">
        <div className="family-tools reveal" style={{ '--i': 3 }}>
          <label className="search-field">
            <span className="sr-only">חיפוש בעץ המשפחה</span>
            <i className="fas fa-magnifying-glass" aria-hidden="true"></i>
            <input
              className="input"
              type="search"
              placeholder="חפשו שם במשפחה…"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
            />
          </label>
          <div className="family-stats">
            <span className="chip"><i className="fas fa-house" aria-hidden="true"></i> {families.length} משפחות</span>
            <span className="chip"><i className="fas fa-code-branch" aria-hidden="true"></i> {grandCount} משפחות נכדים</span>
            <Link to="/map" className="chip chip-link"><i className="fas fa-map-location-dot" aria-hidden="true"></i> איפה כולם גרים? למפה</Link>
          </div>
        </div>
      </PageHeader>

      <section className="container">
        {/* Root */}
        <div className="tree-root reveal">
          <div className="root-card">
            <span className="root-crown"><i className="fas fa-crown" aria-hidden="true"></i></span>
            <span className="eyebrow">{grandparents.title}</span>
            <h2>{grandparents.names}</h2>
          </div>
          <div className="tree-trunk" aria-hidden="true" />
        </div>

        {visible.length ? (
          <div className="fam-grid">
            {visible.map(({ f, i }) => (
              <FamilyCard key={f.id} fam={f} index={i} query={q} forceOpen={!!q} />
            ))}
          </div>
        ) : (
          <div className="empty-state">
            <i className="fas fa-user-slash" aria-hidden="true"></i>
            <h3>לא מצאנו את „{q}״</h3>
            <p>נסו איות אחר או חלק מהשם.</p>
            <button type="button" className="btn btn-ghost" onClick={() => setQuery('')}>ניקוי חיפוש</button>
          </div>
        )}
      </section>
    </>
  );
};

export default Family;
