import React, { lazy, Suspense } from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import Login from './pages/Login';
import Home from './pages/Home';
import About from './pages/About';
import Family from './pages/Family';
import Gallery from './pages/Gallery';
import Calendar from './pages/Calendar';
import Trivia from './pages/Trivia';
import ProtectedRoute from './components/ProtectedRoute';
import MainLayout from './layouts/MainLayout';
import { ToastProvider } from './components/ui';

// Leaflet is only downloaded when someone opens the map.
const FamilyMap = lazy(() => import('./pages/FamilyMap'));
const MapLoader = (
  <div className="route-loader" role="status" style={{ minHeight: '60vh' }}>
    <span className="brand-mark"><i className="fas fa-map-location-dot" aria-hidden="true"></i></span>
    <span>טוען את המפה…</span>
  </div>
);

const LEGACY = ['home', 'about', 'family', 'gallery', 'calendar', 'trivia'];

function App() {
  return (
    <ToastProvider>
      <Router>
        <Routes>
          <Route path="/" element={<Login />} />

          {/* Backwards-compatible legacy HTML routes */}
          <Route path="/index.html" element={<Navigate to="/" replace />} />
          {LEGACY.map((p) => (
            <Route key={p} path={`/${p}.html`} element={<Navigate to={`/${p}`} replace />} />
          ))}

          {/* Authenticated area — one auth check, one persistent layout */}
          <Route
            element={
              <ProtectedRoute>
                <MainLayout />
              </ProtectedRoute>
            }
          >
            <Route path="/home" element={<Home />} />
            <Route path="/about" element={<About />} />
            <Route path="/family" element={<Family />} />
            <Route path="/map" element={<Suspense fallback={MapLoader}><FamilyMap /></Suspense>} />
            <Route path="/gallery" element={<Gallery />} />
            <Route path="/calendar" element={<Calendar />} />
            <Route path="/trivia" element={<Trivia />} />
          </Route>

          <Route path="*" element={<Navigate to="/home" replace />} />
        </Routes>
      </Router>
    </ToastProvider>
  );
}

export default App;
