import React, { useMemo, useState } from 'react';
import { PageHeader, Highlight } from '../components/ui';
import { birthdays, specialEvents, anniversaries } from '../data/calendarData';
import { HEBREW_MONTHS, toHebrew, formatHebrew, gematria, getUpcoming, relativeDays } from '../utils/hebrewDate';
import '../styles/calendar.css';

const TYPE_ICON = { birthday: 'fa-cake-candles', anniversary: 'fa-ring', wedding: 'fa-champagne-glasses', event: 'fa-star' };
const TYPE_LABEL = { birthday: 'יום הולדת', anniversary: 'יום נישואין', wedding: 'חתונה! מזל טוב', event: 'אירוע משפחתי' };

const splitName = (full) => {
  const [name, ...rest] = full.split(',');
  return { name: name.trim(), place: rest.join(',').trim() };
};

const Calendar = () => {
  const today = useMemo(() => toHebrew(new Date()), []);
  const currentMonth = today.month === 'אדר א׳' ? 'אדר' : today.month;
  const upcoming = useMemo(() => getUpcoming(90), []);
  const [next, ...soon] = upcoming;

  const [filter, setFilter] = useState('all');
  const [query, setQuery] = useState('');
  const q = query.trim();

  // Start the year view from the current month.
  const orderedMonths = useMemo(() => {
    const idx = Math.max(0, HEBREW_MONTHS.indexOf(currentMonth));
    return [...HEBREW_MONTHS.slice(idx), ...HEBREW_MONTHS.slice(0, idx)];
  }, [currentMonth]);

  const months = orderedMonths
    .filter((m) => filter === 'all' || filter === m)
    .map((m) => ({
      month: m,
      people: [...(birthdays[m] || [])]
        .sort((a, b) => a.day - b.day)
        .filter((p) => !q || p.name.includes(q)),
    }))
    .filter((m) => m.people.length);

  return (
    <>
      <PageHeader
        eyebrow="לוח השנה העברי"
        title="לוח השנה"
        gold="ההבליני"
        lede="חוגגים ביחד את הרגעים המיוחדים — כל התאריכים לפי הלוח העברי, מתעדכנים אוטומטית."
      >
        <span className="chip today-chip reveal" style={{ '--i': 3 }}>
          <i className="fas fa-moon" aria-hidden="true"></i> היום: {formatHebrew(today)}
        </span>
      </PageHeader>

      {/* ---------- Spotlight ---------- */}
      {next && (
        <section className="container spotlight-wrap">
          <div className="spotlight reveal">
            <div className="spotlight-date">
              <span className="sd-day">{gematria(next.hebrew.day)}</span>
              <span className="sd-month">{next.hebrew.month}</span>
            </div>
            <div className="spotlight-body">
              <span className="eyebrow">{next.inDays === 0 ? 'חוגגים היום' : 'השמחה הבאה'}</span>
              <h2>{next.name}</h2>
              <p>
                <i className={`fas ${TYPE_ICON[next.type]}`} aria-hidden="true"></i> {TYPE_LABEL[next.type]} ·{' '}
                <strong>{relativeDays(next.inDays)}</strong>
              </p>
            </div>
            {next.inDays > 0 && (
              <div className="countdown" aria-label={`בעוד ${next.inDays} ימים`}>
                <span className="cd-num text-gold">{next.inDays}</span>
                <span className="cd-label">ימים</span>
              </div>
            )}
          </div>

          {soon.length > 0 && (
            <ol className="soon-list">
              {soon.slice(0, 5).map((e, i) => (
                <li key={`${e.name}-${i}`} className="reveal" style={{ '--i': i }}>
                  <span className="soon-date">{gematria(e.hebrew.day)} {e.hebrew.month}</span>
                  <span className="soon-name">
                    <i className={`fas ${TYPE_ICON[e.type]}`} aria-hidden="true"></i> {e.name}
                  </span>
                  <span className="soon-when">{relativeDays(e.inDays)}</span>
                </li>
              ))}
            </ol>
          )}
        </section>
      )}

      {/* ---------- Anniversaries & events ---------- */}
      <section className="container occasions">
        {[
          { title: 'ימי נישואין', icon: 'fa-champagne-glasses', items: anniversaries.map((a) => ({ ...a, label: a.couple })) },
          { title: 'אירועים מיוחדים', icon: 'fa-star', items: specialEvents.map((e) => ({ ...e, label: e.title })) },
        ].map((group, gi) => (
          <div key={group.title} className="occasion-card reveal" style={{ '--i': gi }}>
            <h3>
              <span className="occ-icon"><i className={`fas ${group.icon}`} aria-hidden="true"></i></span>
              {group.title}
            </h3>
            <ul>
              {group.items.map((it) => (
                <li key={it.label}>
                  <span className="occ-item-icon"><i className={`fas ${it.icon}`} aria-hidden="true"></i></span>
                  <span className="occ-label">{it.label}</span>
                  <span className="occ-date">{it.date}</span>
                </li>
              ))}
            </ul>
          </div>
        ))}
      </section>

      {/* ---------- Birthdays ---------- */}
      <section className="container birthdays">
        <div className="birthdays-head">
          <div>
            <span className="eyebrow">שנה של שמחות</span>
            <h2 className="section-title">ימי <span className="text-gold">הולדת</span></h2>
          </div>
          <label className="search-field">
            <span className="sr-only">חיפוש יום הולדת לפי שם</span>
            <i className="fas fa-magnifying-glass" aria-hidden="true"></i>
            <input className="input" type="search" placeholder="מתי יום ההולדת של…" value={query} onChange={(e) => setQuery(e.target.value)} />
          </label>
        </div>

        <div className="month-tabs" role="tablist" aria-label="סינון לפי חודש">
          {['all', ...orderedMonths].map((m) => (
            <button
              key={m}
              type="button"
              role="tab"
              aria-selected={filter === m}
              className={`month-tab ${filter === m ? 'active' : ''}`}
              onClick={() => setFilter(m)}
            >
              {m === 'all' ? 'כל השנה' : m}
              {m === currentMonth && <span className="dot" aria-label="החודש" />}
            </button>
          ))}
        </div>

        {months.length ? (
          <div className="months-grid">
            {months.map(({ month, people }) => {
              const isCurrent = month === currentMonth;
              return (
                <article key={month} className={`month-card ${isCurrent ? 'current' : ''}`}>
                  <header>
                    <h3>{month}</h3>
                    {isCurrent ? <span className="badge">החודש</span> : <span className="count">{people.length}</span>}
                  </header>
                  <ul>
                    {people.map((p, i) => {
                      const { name, place } = splitName(p.name);
                      const state = isCurrent ? (p.day === today.day ? 'today' : p.day < today.day ? 'past' : '') : '';
                      return (
                        <li key={`${p.name}-${i}`} className={state}>
                          <span className="day">{gematria(p.day)}</span>
                          <span className="who">
                            <Highlight text={name} query={q} />
                            {place && <small>{place}</small>}
                          </span>
                          {state === 'today' && <i className="fas fa-cake-candles today-icon" aria-label="היום"></i>}
                        </li>
                      );
                    })}
                  </ul>
                </article>
              );
            })}
          </div>
        ) : (
          <div className="empty-state">
            <i className="fas fa-calendar-xmark" aria-hidden="true"></i>
            <h3>לא נמצאו ימי הולדת</h3>
            <p>נסו שם אחר או בחרו „כל השנה״.</p>
          </div>
        )}
      </section>
    </>
  );
};

export default Calendar;
