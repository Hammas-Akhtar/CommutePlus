import { useEffect, useRef, useState } from 'react';
import { NavLink, Link, Outlet, useLocation, useNavigate } from 'react-router-dom';
import { ArrowLeft, Bell, BusFront, House, Menu, TrainFront, UserRound, X } from 'lucide-react';
import { motion, MotionConfig } from 'framer-motion';
import { ErrorBoundary } from './ErrorBoundary';
import { getPreferences } from '../data/preferences';
import { useAuth } from '../hooks/useAuth';

const navItems = [
  { to: '/', label: 'Home', Icon: House },
  { to: '/local', label: 'Local Travel', Icon: BusFront },
  { to: '/intercity', label: 'Intercity', Icon: TrainFront },
  { to: '/profile', label: 'Profile', Icon: UserRound },
];

export function Shell() {
  const location = useLocation();
  const { user } = useAuth();
  const [preferences, setPreferences] = useState(getPreferences);
  const [menuOpen, setMenuOpen] = useState(false);
  const header = useRef<HTMLElement>(null);
  const menuButton = useRef<HTMLButtonElement>(null);
  const navigation = useRef<HTMLElement>(null);
  useEffect(() => { setMenuOpen(false); }, [location.pathname, location.search, location.hash]);
  useEffect(() => {
    if (!menuOpen) return;
    const nav = navigation.current;
    (nav?.querySelector<HTMLElement>('.active') ?? nav?.querySelector<HTMLElement>('a'))?.focus();
    const pointer = (e: PointerEvent) => { if (!header.current?.contains(e.target as Node)) setMenuOpen(false); };
    const key = (e: KeyboardEvent) => {
      if (e.key === 'Escape') { setMenuOpen(false); menuButton.current?.focus(); }
    };
    const wide = window.matchMedia('(min-width: 901px)');
    const resize = () => { if (wide.matches) setMenuOpen(false); };
    document.addEventListener('pointerdown', pointer);
    document.addEventListener('keydown', key);
    wide.addEventListener('change', resize);
    return () => {
      document.removeEventListener('pointerdown', pointer);
      document.removeEventListener('keydown', key);
      wide.removeEventListener('change', resize);
    };
  }, [menuOpen]);
  useEffect(() => {
    const update = () => setPreferences(getPreferences());
    window.addEventListener('cp-preferences', update);
    return () => window.removeEventListener('cp-preferences', update);
  }, []);
  useEffect(() => {
    if (location.hash) {
      const frame = requestAnimationFrame(() => document.getElementById(location.hash.slice(1))?.scrollIntoView());
      return () => cancelAnimationFrame(frame);
    }
    window.scrollTo(0, 0);
  }, [location.pathname, location.search, location.hash]);
  const localActive = /^\/(local|local-travel|routes|journey|active)(\/|$)/.test(location.pathname);
  const intercityActive = /^\/(intercity|booking)(\/|$)/.test(location.pathname);
  const profileActive = /^\/(profile|bookings|settings|history|help|about|welcome)(\/|$)/.test(location.pathname);
  return <MotionConfig reducedMotion={preferences.motion ? 'user' : 'always'}>
    <header className="site-header" ref={header}>
      <div className="header-inner">
        <Link to="/" className="brand" aria-label="CommutePlus home" onClick={() => setMenuOpen(false)}><img src={import.meta.env.BASE_URL + 'brand/commuteplus-horizontal.svg'} alt="CommutePlus"/></Link>
        <nav ref={navigation} id="primary-navigation" className={'primary-nav ' + (menuOpen ? 'menu-open' : '')} aria-label="Main navigation">
          {navItems.map(({ to, label, Icon }) => {
            const active = to === '/local' ? localActive : to === '/intercity' ? intercityActive :
              to === '/profile' ? profileActive : location.pathname === '/';
            const shownLabel = to === '/profile' && user ? user.name.trim().split(/\s+/)[0] : label;
            return <NavLink key={to} to={to} end className={'nav-link ' + (active ? 'active' : '')}
              aria-current={active ? 'page' : undefined} onClick={() => setMenuOpen(false)}>
              <Icon size={20} strokeWidth={1.9}/><span>{shownLabel}</span>
            </NavLink>;
          })}
        </nav>
        <div className="header-actions">
          <NavLink to="/updates" className={'icon-button notification-button ' + (location.pathname === '/updates' ? 'active' : '')}
            aria-current={location.pathname === '/updates' ? 'page' : undefined} aria-label="In-app updates" onClick={() => setMenuOpen(false)}>
            <Bell size={21}/>{preferences.updates && <span className="notification-dot"/>}</NavLink>
          <button ref={menuButton} type="button" className="icon-button menu-toggle" aria-label={menuOpen ? 'Close menu' : 'Open menu'}
            aria-expanded={menuOpen} aria-controls="primary-navigation" onClick={() => setMenuOpen(v => !v)}>
            {menuOpen ? <X size={22}/> : <Menu size={22}/>}</button>
        </div>
      </div>
    </header>
    <motion.main id="main-content" className="main-content" key={location.pathname}
      initial={{ opacity: .8 }} animate={{ opacity: 1 }} transition={{ duration: .2 }}>
      <ErrorBoundary key={location.pathname + location.search}><Outlet/></ErrorBoundary>
    </motion.main>
    <footer className="site-footer"><span>CommutePlus · Smarter Routes, Easier Journeys</span><Link to="/about">About CommutePlus</Link></footer>
  </MotionConfig>;
}

export function PageHeading({ title, subtitle }: { title: string; subtitle?: string }) {
  const navigate = useNavigate();
  return <div className="page-heading">
    <button className="icon-button back-button" aria-label="Go back" onClick={() => {
      if (window.history.state?.idx > 0) navigate(-1); else navigate('/');
    }}><ArrowLeft size={21}/></button>
    <div><h1>{title}</h1>{subtitle && <p>{subtitle}</p>}</div>
  </div>;
}
