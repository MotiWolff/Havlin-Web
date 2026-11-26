import React, { useState, useRef, useEffect } from 'react';
import { Link, NavLink, Outlet, useNavigate, useLocation } from 'react-router-dom';
import { Ornament } from '../components/ui';
import { NAV_ITEMS } from '../constants';
import useReveal from '../hooks/useReveal';

const MUSIC_SRC =
  'https://www.dropbox.com/scl/fi/l46x0rdb562ynt06odmqw/niggun.mp3?rlkey=yx7hgfa9fyllrmpc4i7892n8v&dl=1';

const MainLayout = () => {
  const [scrolled, setScrolled] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const [musicPlaying, setMusicPlaying] = useState(false);
  const audioRef = useRef(null);
  const navigate = useNavigate();
  const { pathname } = useLocation();

  useReveal(pathname);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 24);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  // Fresh page → top of page.
  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'instant' });
  }, [pathname]);

  // Lock scroll + Escape to close while the mobile menu is open.
  useEffect(() => {
    document.body.style.overflow = menuOpen ? 'hidden' : '';
    const onKey = (e) => e.key === 'Escape' && setMenuOpen(false);
    window.addEventListener('keydown', onKey);
    return () => {
      document.body.style.overflow = '';
      window.removeEventListener('keydown', onKey);
    };
  }, [menuOpen]);

  const toggleMusic = () => {
    const audio = audioRef.current;
    if (!audio) return;
    if (musicPlaying) {
      audio.pause();
      setMusicPlaying(false);
    } else {
      audio.play().then(() => setMusicPlaying(true)).catch(() => setMusicPlaying(false));
    }
  };

  const handleLogout = () => {
    fetch('/.netlify/functions/logout', { method: 'POST', credentials: 'include' })
      .catch(() => {})
      .finally(() => navigate('/'));
  };

  const musicButton = (
    <button
      type="button"
      className={`icon-btn ${musicPlaying ? 'playing' : ''}`}
      onClick={toggleMusic}
      aria-pressed={musicPlaying}
      aria-label={musicPlaying ? 'עצירת הניגון' : 'השמעת ניגון'}
      title={musicPlaying ? 'עצירת הניגון' : 'השמעת ניגון'}
    >
      {musicPlaying ? (
        <span className="eq" aria-hidden="true"><span /><span /><span /><span /></span>
      ) : (
        <i className="fas fa-music" aria-hidden="true"></i>
      )}
    </button>
  );

  return (
    <>
      <a href="#main" className="skip-link">דילוג לתוכן</a>
      <audio ref={audioRef} loop preload="none" src={MUSIC_SRC} />

      <header className={`nav ${scrolled || menuOpen ? 'scrolled' : ''}`}>
        <div className="container nav-inner">
          <Link to="/home" className="brand" aria-label="משפחת הבלין — דף הבית">
            <span className="brand-mark"><i className="fas fa-crown" aria-hidden="true"></i></span>
            <span className="brand-text">
              <strong>משפחת הבלין</strong>
              <small>HAVLIN FAMILY</small>
            </span>
          </Link>

          <nav className="nav-links" aria-label="ניווט ראשי">
            {NAV_ITEMS.map((item) => (
              <NavLink key={item.to} to={item.to} className={({ isActive }) => `nav-link ${isActive ? 'active' : ''}`}>
                {item.label}
              </NavLink>
            ))}
          </nav>

          <div className="nav-actions">
            {musicButton}
            <button type="button" className="icon-btn logout desktop-only" onClick={handleLogout} aria-label="יציאה" title="יציאה">
              <i className="fas fa-arrow-right-from-bracket" aria-hidden="true"></i>
            </button>
            <button
              type="button"
              className={`icon-btn menu-toggle ${menuOpen ? 'open' : ''}`}
              onClick={() => setMenuOpen((o) => !o)}
              aria-expanded={menuOpen}
              aria-controls="mobile-menu"
              aria-label={menuOpen ? 'סגירת תפריט' : 'פתיחת תפריט'}
            >
              <span /><span /><span />
            </button>
          </div>
        </div>
      </header>

      <div id="mobile-menu" className={`mobile-menu ${menuOpen ? 'open' : ''}`} aria-hidden={!menuOpen}>
        <nav aria-label="ניווט נייד">
          {NAV_ITEMS.map((item, i) => (
            <NavLink
              key={item.to}
              to={item.to}
              style={{ '--i': i }}
              tabIndex={menuOpen ? 0 : -1}
              onClick={() => setMenuOpen(false)}
              className={({ isActive }) => (isActive ? 'active' : '')}
            >
              {item.label}
              <small>{String(i + 1).padStart(2, '0')}</small>
            </NavLink>
          ))}
        </nav>
        <div className="mobile-menu-footer">
          <button type="button" className="btn btn-ghost" onClick={handleLogout} tabIndex={menuOpen ? 0 : -1}>
            <i className="fas fa-arrow-right-from-bracket" aria-hidden="true"></i> יציאה
          </button>
        </div>
      </div>

      <main id="main" className="main-content">
        <div key={pathname} className="page-enter">
          <Outlet />
        </div>
      </main>

      <footer className="footer">
        <div className="container">
          <div className="footer-grid">
            <div className="footer-brand">
              <Link to="/home" className="brand">
                <span className="brand-mark"><i className="fas fa-crown" aria-hidden="true"></i></span>
                <span className="brand-text">
                  <strong>משפחת הבלין</strong>
                  <small>HAVLIN FAMILY</small>
                </span>
              </Link>
              <p>מורשת של תורה, חסידות ומסירות — מירושלים ועד קצוות תבל.</p>
            </div>
            <nav className="footer-links" aria-label="ניווט תחתון">
              {NAV_ITEMS.map((item) => (
                <Link key={item.to} to={item.to}>{item.label}</Link>
              ))}
            </nav>
            <button
              type="button"
              className="icon-btn"
              onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
              aria-label="חזרה למעלה"
              title="חזרה למעלה"
            >
              <i className="fas fa-arrow-up" aria-hidden="true"></i>
            </button>
          </div>
          <Ornament className="footer-ornament" />
          <div className="footer-bottom">
            <span>© {new Date().getFullYear()} משפחת הבלין</span>
            <span>נבנה באהבה <span className="heart">♥</span> ע״י מוטי וואלף</span>
          </div>
        </div>
      </footer>
    </>
  );
};

export default MainLayout;
