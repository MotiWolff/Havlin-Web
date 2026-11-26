import React, { useCallback, useEffect, useRef, useState } from 'react';
import galleryData from '../data/galleryData.json';
import { PageHeader } from '../components/ui';
import UploadForm from '../components/UploadForm';
import { GALLERY_CATEGORIES as CATEGORIES } from '../constants';
import '../styles/gallery.css';

const ARCHIVE_LINKS = [
  { href: 'https://drive.google.com/drive/folders/1UagYzlXKQ6M5hlZmnSxXn4QTbs4TpshY?usp=drive_link', icon: 'fa-book', title: 'תשורות', text: 'חוברות התשורה מהשמחות המשפחתיות' },
  { href: 'https://drive.google.com/drive/folders/1S67KRneR65ACao_Pibv1J4UJUjdSNbEr?usp=drive_link', icon: 'fa-gift', title: 'ספרים לסבא', text: 'הספרים שהוכנו לכבוד סבא' },
  { href: 'https://drive.google.com/drive/folders/1-YY2ESiyYGPb6J2QkXfroLitzHdLoTar?usp=drive_link', icon: 'fa-microphone-lines', title: 'ראיונות', text: 'הקלטות ותיעודים מפי בני המשפחה' },
];

const markLoaded = (e) => e.currentTarget.closest('.g-item')?.classList.add('loaded');
const markBroken = (e) => e.currentTarget.closest('.g-item')?.classList.add('broken');

/* ---------- Lightbox ---------- */

const Lightbox = ({ items, index, onClose, onIndex }) => {
  const item = items[index];
  const touch = useRef(null);
  const closeRef = useRef(null);
  const many = items.length > 1;

  const go = useCallback((dir) => onIndex((index + dir + items.length) % items.length), [index, items.length, onIndex]);

  useEffect(() => {
    closeRef.current?.focus();
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = '';
    };
  }, []);

  useEffect(() => {
    const onKey = (e) => {
      if (e.key === 'Escape') onClose();
      // RTL: left arrow moves forward
      if (e.key === 'ArrowLeft') go(1);
      if (e.key === 'ArrowRight') go(-1);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [go, onClose]);

  const onTouchStart = (e) => (touch.current = e.touches[0].clientX);
  const onTouchEnd = (e) => {
    if (touch.current == null) return;
    const dx = e.changedTouches[0].clientX - touch.current;
    if (Math.abs(dx) > 50) go(dx > 0 ? 1 : -1);
    touch.current = null;
  };

  return (
    <div className="lightbox" role="dialog" aria-modal="true" aria-label={item.title} onClick={onClose}>
      <div className="lb-top" onClick={(e) => e.stopPropagation()}>
        <span className="lb-counter">{index + 1} / {items.length}</span>
        <button ref={closeRef} type="button" className="icon-btn" onClick={onClose} aria-label="סגירה">
          <i className="fas fa-xmark" aria-hidden="true"></i>
        </button>
      </div>

      <figure className="lb-stage" onClick={(e) => e.stopPropagation()} onTouchStart={onTouchStart} onTouchEnd={onTouchEnd}>
        <div className="lb-media" key={item.url}>
          {item.type === 'video' ? (
            <video controls autoPlay playsInline src={item.url.replace('&dl=0', '&dl=1')} />
          ) : (
            <img src={item.url} alt={item.title} />
          )}
        </div>
        <figcaption>
          <h3>{item.title}</h3>
          {item.description && <p>{item.description}</p>}
        </figcaption>
      </figure>

      {many && (
        <>
          <button type="button" className="lb-nav prev" onClick={(e) => { e.stopPropagation(); go(-1); }} aria-label="הקודם">
            <i className="fas fa-chevron-right" aria-hidden="true"></i>
          </button>
          <button type="button" className="lb-nav next" onClick={(e) => { e.stopPropagation(); go(1); }} aria-label="הבא">
            <i className="fas fa-chevron-left" aria-hidden="true"></i>
          </button>
        </>
      )}
    </div>
  );
};

/* ---------- Page ---------- */

const Gallery = () => {
  const [active, setActive] = useState('family-events');
  const [lightbox, setLightbox] = useState(null);
  const items = galleryData[active] || [];
  const meta = CATEGORIES.find((c) => c.id === active);

  const scrollToUpload = () => document.getElementById('upload')?.scrollIntoView({ behavior: 'smooth', block: 'start' });

  return (
    <>
      <PageHeader eyebrow="ארכיון משפחתי" title="הגלריה" gold="המשפחתית" lede="שמחות, ביקורים ורגעים קטנים שהפכו לזיכרונות גדולים." />

      <section className="container">
        <div className="g-tabs" role="tablist" aria-label="קטגוריות">
          {CATEGORIES.map((c) => {
            const count = (galleryData[c.id] || []).length;
            return (
              <button
                key={c.id}
                type="button"
                role="tab"
                aria-selected={active === c.id}
                className={`g-tab ${active === c.id ? 'active' : ''}`}
                onClick={() => setActive(c.id)}
              >
                <i className={`fas ${c.icon}`} aria-hidden="true"></i>
                {c.label}
                <span className="g-count">{count}</span>
              </button>
            );
          })}
        </div>

        {items.length ? (
          <div className="g-grid" key={active}>
            {items.map((item, i) => (
              <button
                key={item.url}
                type="button"
                className={`g-item ${item.type}`}
                style={{ '--i': i }}
                onClick={() => setLightbox(i)}
                aria-label={`פתיחת ${item.title}`}
              >
                <span className="g-skeleton" aria-hidden="true" />
                {item.type === 'video' ? (
                  <>
                    <video src={`${item.url}#t=0.5`} preload="metadata" muted playsInline onLoadedData={markLoaded} />
                    <span className="g-play" aria-hidden="true"><i className="fas fa-play"></i></span>
                  </>
                ) : (
                  <img src={item.url} alt={item.title} loading="lazy" onLoad={markLoaded} onError={markBroken} />
                )}
                <span className="g-caption">
                  <strong>{item.title}</strong>
                  {item.description && <small>{item.description}</small>}
                </span>
              </button>
            ))}
          </div>
        ) : (
          <div className="empty-state" key={active}>
            <i className={`fas ${meta?.icon || 'fa-images'}`} aria-hidden="true"></i>
            <h3>האלבום „{meta?.label}״ עדיין ריק</h3>
            <p>יש לכם תמונות מהזמן ההוא? זה המקום להתחיל.</p>
            <button type="button" className="btn btn-primary" onClick={scrollToUpload}>
              <i className="fas fa-cloud-arrow-up" aria-hidden="true"></i> הוספת פריט ראשון
            </button>
          </div>
        )}
      </section>

      {/* ---------- Archive ---------- */}
      <section className="container archive">
        <div className="archive-head">
          <span className="eyebrow reveal">מהארכיון</span>
          <h2 className="reveal" style={{ '--i': 1 }}>חוברות, קבצים <span className="text-gold">ותיעודים</span></h2>
        </div>
        <div className="archive-grid">
          {ARCHIVE_LINKS.map((l, i) => (
            <a key={l.href} href={l.href} target="_blank" rel="noreferrer" className="archive-card reveal" style={{ '--i': i }}>
              <span className="archive-icon"><i className={`fas ${l.icon}`} aria-hidden="true"></i></span>
              <span className="archive-text">
                <strong>{l.title}</strong>
                <small>{l.text}</small>
              </span>
              <i className="fas fa-arrow-up-left-from-circle archive-ext" aria-hidden="true"></i>
              <span className="sr-only">(נפתח בחלון חדש)</span>
            </a>
          ))}
        </div>
      </section>

      <section id="upload" className="container container-narrow">
        <UploadForm defaultCategory={active} />
      </section>

      {lightbox !== null && items[lightbox] && (
        <Lightbox items={items} index={lightbox} onIndex={setLightbox} onClose={() => setLightbox(null)} />
      )}
    </>
  );
};

export default Gallery;
