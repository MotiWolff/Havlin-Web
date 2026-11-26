import React from 'react';
import { PageHeader } from '../components/ui';
import '../styles/trivia.css';

const KAHOOT_URL =
  'https://kahoot.it/challenge/02316472?challenge-id=4decb033-ff4b-419a-bb3a-2d17a2f697ed_1735556275268';
const QR_SRC =
  'https://www.dropbox.com/scl/fi/078o94mc987qrhkovmxfs/assignment-qr-code.png?rlkey=iqz4s8l34zd5n2e7utsl8anz4&raw=1';

const STEPS = [
  { icon: 'fa-camera', text: 'פותחים את מצלמת הטלפון או אפליקציית סריקת QR.' },
  { icon: 'fa-qrcode', text: 'מכוונים אל הקוד שבצד.' },
  { icon: 'fa-hand-pointer', text: 'או לוחצים על הכפתור כדי להצטרף ישירות.' },
];

const Trivia = () => (
  <>
    <PageHeader
      eyebrow="משחק משפחתי"
      title="טריוויה"
      gold="משפחתית"
      lede="בואו לבדוק כמה אתם באמת מכירים את ממלכת הבלין."
    />

    <section className="container">
      <div className="trivia-card reveal">
        <div className="trivia-info">
          <h2>איך <span className="text-gold">מצטרפים?</span></h2>
          <ol className="trivia-steps">
            {STEPS.map((s, i) => (
              <li key={s.text}>
                <span className="step-num">{i + 1}</span>
                <span className="step-text">{s.text}</span>
                <i className={`fas ${s.icon} step-icon`} aria-hidden="true"></i>
              </li>
            ))}
          </ol>

          <a href={KAHOOT_URL} target="_blank" rel="noreferrer" className="btn btn-primary trivia-cta">
            <i className="fas fa-gamepad" aria-hidden="true"></i> הצטרפו למשחק
          </a>

          <p className="trivia-tip">
            <i className="fas fa-lightbulb" aria-hidden="true"></i>
            טיפ: מומלץ להציג את השאלות על מסך גדול, ולענות מהטלפון.
          </p>
        </div>

        <div className="trivia-qr">
          <div className="qr-frame">
            <span className="qr-corner tl" />
            <span className="qr-corner tr" />
            <span className="qr-corner bl" />
            <span className="qr-corner br" />
            <img
              src={QR_SRC}
              alt="קוד QR להצטרפות למשחק"
              onError={(e) => {
                e.currentTarget.onerror = null;
                e.currentTarget.src = 'https://placehold.co/240x240?text=QR';
              }}
            />
            <span className="qr-scan" aria-hidden="true" />
          </div>
          <span className="qr-caption">סרקו להצטרפות</span>
        </div>
      </div>
    </section>
  </>
);

export default Trivia;
