import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { Ornament } from '../components/ui';
import { families } from '../data/familyData';
import { birthdays } from '../data/calendarData';
import galleryData from '../data/galleryData.json';
import { toHebrew, formatHebrew, gematria, getUpcoming, relativeDays } from '../utils/hebrewDate';
import '../styles/homepage.css';

const TYPE_META = {
  birthday: { icon: 'fa-cake-candles', label: 'יום הולדת' },
  anniversary: { icon: 'fa-ring', label: 'יום נישואין' },
  wedding: { icon: 'fa-champagne-glasses', label: 'חתונה! מזל טוב' },
  event: { icon: 'fa-star', label: 'אירוע משפחתי' },
};

/** Counts up to `to` once scrolled into view. */
const CountUp = ({ to, duration = 1600 }) => {
  const ref = useRef(null);
  const [val, setVal] = useState(0);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const io = new IntersectionObserver(([entry]) => {
      if (!entry.isIntersecting) return;
      io.disconnect();
      const start = performance.now();
      const tick = (now) => {
        const p = Math.min(1, (now - start) / duration);
        setVal(Math.round(to * (1 - Math.pow(1 - p, 3))));
        if (p < 1) requestAnimationFrame(tick);
      };
      requestAnimationFrame(tick);
    });
    io.observe(el);
    return () => io.disconnect();
  }, [to, duration]);
  return <span ref={ref}>{val}</span>;
};

const EXPLORE = [
  { to: '/about', icon: 'fa-scroll', title: 'ההיסטוריה שלנו', text: 'מסע בזמן — מחסידי ליובאוויטש ועד ירושלים של היום.', className: 'tile-history' },
  { to: '/family', icon: 'fa-sitemap', title: 'עץ המשפחה', text: 'כל הענפים, כל הדורות, במקום אחד.', className: 'tile-family' },
  { to: '/gallery', icon: 'fa-images', title: 'הגלריה', text: 'שמחות, ביקורים ורגעים שלא נשכח.', className: 'tile-gallery' },
  { to: '/calendar', icon: 'fa-calendar-days', title: 'לוח השנה', text: 'ימי הולדת, ימי נישואין ואירועים.', className: 'tile-calendar' },
  { to: '/trivia', icon: 'fa-chess-queen', title: 'טריוויה', text: 'חושבים שאתם מכירים את המשפחה?', className: 'tile-trivia' },
];

// Deterministic scatter for the floating gold dust.
const DUST = Array.from({ length: 22 }, (_, i) => ({
  '--x': `${(i * 37 + 11) % 97}%`,
  '--s': `${2 + ((i * 7) % 4)}px`,
  '--t': `${11 + ((i * 5) % 9)}s`,
  '--delay': `${-((i * 13) % 19)}s`,
}));

const STATS = [
  { value: families.length, label: 'משפחות בנים ובנות' },
  { value: families.reduce((n, f) => n + (f.subFamilies?.length || 0), 0), label: 'משפחות נכדים' },
  { value: Object.values(birthdays).reduce((n, list) => n + list.length, 0), label: 'ימי הולדת בלוח' },
  { value: 4, label: 'דורות' },
];

const Home = () => {
  const today = useMemo(() => toHebrew(new Date()), []);
  const upcoming = useMemo(() => getUpcoming(60).slice(0, 6), []);
  const photos = (galleryData['family-events'] || []).slice(0, 3);


  return (
    <>
      {/* ---------- Hero ---------- */}
      <section className="hero">
        <div className="hero-glow" aria-hidden="true" />
        <svg className="hero-star" viewBox="0 0 200 200" aria-hidden="true">
          <g fill="none" stroke="currentColor" strokeWidth="0.35">
            <rect x="40" y="40" width="120" height="120" />
            <rect x="40" y="40" width="120" height="120" transform="rotate(45 100 100)" />
            <circle cx="100" cy="100" r="85" />
            <circle cx="100" cy="100" r="60" />
            <circle cx="100" cy="100" r="98" strokeDasharray="1 3" />
          </g>
        </svg>
        <div className="hero-dust" aria-hidden="true">
          {DUST.map((d, i) => <span key={i} style={d} />)}
        </div>

        <div className="container hero-content">
          <span className="hero-date">
            <i className="fas fa-moon" aria-hidden="true"></i>
            היום, {formatHebrew(today)}
          </span>

          <h1 className="hero-title">
            <span className="hero-title-small">ממלכת</span>
            <span className="hero-title-big text-gold">הבלין</span>
          </h1>

          <Ornament />

          <p className="hero-subtitle">המורשת. המשפחה. העתיד.</p>

          <div className="hero-actions">
            <Link to="/family" className="btn btn-primary">
              המשפחה שלנו <i className="fas fa-arrow-left" aria-hidden="true"></i>
            </Link>
            <Link to="/gallery" className="btn btn-ghost">
              <i className="fas fa-images" aria-hidden="true"></i> לגלריה
            </Link>
          </div>
        </div>

        <a href="#upcoming" className="scroll-cue" aria-label="גלילה לתוכן">
          <span />
        </a>
      </section>

      {/* ---------- Upcoming celebrations ---------- */}
      <section id="upcoming" className="section container">
        <div className="section-head">
          <div>
            <span className="eyebrow reveal">חוגגים בקרוב</span>
            <h2 className="section-title reveal" style={{ '--i': 1 }}>
              השמחות <span className="text-gold">הקרובות</span>
            </h2>
          </div>
          <Link to="/calendar" className="btn btn-ghost reveal" style={{ '--i': 2 }}>
            ללוח המלא <i className="fas fa-arrow-left" aria-hidden="true"></i>
          </Link>
        </div>

        {upcoming.length ? (
          <div className="upcoming-grid">
            {upcoming.map((e, i) => {
              const meta = TYPE_META[e.type];
              return (
                <article key={`${e.name}-${i}`} className={`upcoming-card reveal ${e.inDays === 0 ? 'is-today' : ''}`} style={{ '--i': i }}>
                  <div className="upcoming-date">
                    <span className="upcoming-day">{gematria(e.hebrew.day)}</span>
                    <span className="upcoming-month">{e.hebrew.month}</span>
                  </div>
                  <div className="upcoming-body">
                    <span className="upcoming-type"><i className={`fas ${meta.icon}`} aria-hidden="true"></i> {meta.label}</span>
                    <h3>{e.name}</h3>
                    <span className="upcoming-when">
                      {relativeDays(e.inDays)}
                      <span className="upcoming-greg">
                        · {e.date.toLocaleDateString('he-IL', { day: 'numeric', month: 'short' })}
                      </span>
                    </span>
                  </div>
                  {e.inDays === 0 && <span className="mazal-tov">מזל טוב!</span>}
                </article>
              );
            })}
          </div>
        ) : (
          <div className="empty-state">
            <i className="fas fa-calendar-check" aria-hidden="true"></i>
            <h3>שקט בממלכה</h3>
            <p>אין שמחות בחודשיים הקרובים — זה הזמן לתכנן כנס משפחתי.</p>
          </div>
        )}
      </section>

      {/* ---------- Stats ---------- */}
      <section className="stats-band">
        <div className="container stats-grid">
          {STATS.map((s, i) => (
            <div key={s.label} className="stat reveal" style={{ '--i': i }}>
              <span className="stat-value text-gold"><CountUp to={s.value} /></span>
              <span className="stat-label">{s.label}</span>
            </div>
          ))}
        </div>
      </section>

      {/* ---------- Explore ---------- */}
      <section className="section container">
        <div className="section-head centered">
          <span className="eyebrow reveal">גלו את הממלכה</span>
          <h2 className="section-title reveal" style={{ '--i': 1 }}>
            כל מה שמשפחתי, <span className="text-gold">במקום אחד</span>
          </h2>
        </div>

        <div className="bento">
          {EXPLORE.map((t, i) => (
            <Link key={t.to} to={t.to} className={`tile reveal ${t.className}`} style={{ '--i': i }}>
              {t.to === '/gallery' && photos.length > 0 && (
                <div className="tile-photos" aria-hidden="true">
                  {photos.map((p) => <img key={p.url} src={p.url} alt="" loading="lazy" onError={(e) => e.currentTarget.classList.add('broken')} />)}
                </div>
              )}
              <span className="tile-num">{String(i + 1).padStart(2, '0')}</span>
              <span className="tile-icon"><i className={`fas ${t.icon}`} aria-hidden="true"></i></span>
              <div className="tile-text">
                <h3>{t.title}</h3>
                <p>{t.text}</p>
              </div>
              <span className="tile-arrow"><i className="fas fa-arrow-left" aria-hidden="true"></i></span>
            </Link>
          ))}
        </div>
      </section>

      {/* ---------- Quote ---------- */}
      <section className="quote container">
        <figure className="reveal">
          <span className="quote-mark" aria-hidden="true">״</span>
          <blockquote>
            מסורת משפחתית היא לא רק זיכרונות העבר, אלא גם <span className="text-gold">המורשת שאנו בונים היום</span>.
          </blockquote>
          <Ornament />
        </figure>
      </section>
    </>
  );
};

export default Home;
