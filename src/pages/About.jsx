import React, { useEffect, useRef } from 'react';
import { Link } from 'react-router-dom';
import { PageHeader, Ornament } from '../components/ui';
import '../styles/about.css';

const CHAPTERS = [
  {
    era: 'תרל״ז',
    icon: 'fa-star',
    title: 'הרב שלמה זלמן',
    tagline: 'תחילת השושלת',
    text: 'הרב שלמה זלמן הבלין היה מחסידי אדמו״ר הרש״ב מליובאוויטש. בשנת תרע״א (1911) עלה לארץ ישראל בשליחות הרבי והיה מראשוני החסידים בירושלים.',
  },
  {
    era: 'תשמ״ח',
    icon: 'fa-book-open-reader',
    title: 'הרב יוסף יצחק הבלין',
    tagline: 'ממשיך הדרך',
    text: 'ראש מכון היכל מנחם בירושלים ומחשובי רבני חב״ד. הקים את המכון, מנהל את סמינר שושנת ירושלים, וערך ספרי חסידות רבים.',
    list: ['הקמת היכל מנחם', 'ניהול סמינר שושנת ירושלים', 'הקמת 770 רמת שלמה'],
  },
  {
    era: 'היום',
    icon: 'fa-people-roof',
    title: 'הדור הבא',
    tagline: 'ממשיכים את המסורת',
    text: 'משפחת הבלין ממשיכה להפיץ את המעיינות בכל רחבי העולם. שליחות, חינוך, הפצת יהדות והקמת בתים חסידיים.',
  },
];

const About = () => {
  const lineRef = useRef(null);

  // Gold line fills as you scroll through the timeline.
  useEffect(() => {
    const el = lineRef.current;
    if (!el) return;
    let raf = 0;
    const update = () => {
      const rect = el.parentElement.getBoundingClientRect();
      const vh = window.innerHeight;
      const progress = Math.min(1, Math.max(0, (vh * 0.6 - rect.top) / rect.height));
      el.style.setProperty('--progress', progress.toFixed(3));
    };
    const onScroll = () => {
      cancelAnimationFrame(raf);
      raf = requestAnimationFrame(update);
    };
    update();
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onScroll);
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('resize', onScroll);
    };
  }, []);

  return (
    <>
      <PageHeader
        eyebrow="שלשלת הדורות"
        title="ההיסטוריה"
        gold="שלנו"
        lede="מסע בזמן: מקמניץ ועד ליובאוויטש, ומירושלים אל כל קצוות תבל."
      />

      <section className="container timeline">
        <div className="timeline-line" ref={lineRef} aria-hidden="true" />

        {CHAPTERS.map((c, i) => (
          <article key={c.title} className="chapter">
            <div className="chapter-node reveal" aria-hidden="true">
              <i className={`fas ${c.icon}`}></i>
            </div>

            <div className="chapter-era reveal" aria-hidden="true">{c.era}</div>

            <div className="chapter-card reveal" style={{ '--i': 1 }}>
              <span className="chapter-index">פרק {['א׳', 'ב׳', 'ג׳'][i]} · {c.era}</span>
              <h2>{c.title}</h2>
              <p className="chapter-tagline">{c.tagline}</p>
              <p>{c.text}</p>
              {c.list && (
                <ul className="chapter-list">
                  {c.list.map((li) => (
                    <li key={li}><i className="fas fa-check" aria-hidden="true"></i>{li}</li>
                  ))}
                </ul>
              )}
            </div>
          </article>
        ))}
      </section>

      <section className="container about-cta reveal">
        <Ornament />
        <h2>הסיפור ממשיך <span className="text-gold">איתכם</span></h2>
        <p className="lede">כל ענף בעץ הוא פרק חדש. הכירו את בני המשפחה של היום.</p>
        <Link to="/family" className="btn btn-primary">
          לעץ המשפחה <i className="fas fa-arrow-left" aria-hidden="true"></i>
        </Link>
      </section>
    </>
  );
};

export default About;
