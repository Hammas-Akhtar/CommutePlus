import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Bell, BookOpen, ChevronRight, CircleHelp, Compass, History, Info, LogOut, Settings, Ticket, UserRound } from 'lucide-react';
import { PageHeading } from '../components/Shell';
import { cityName, data, locationName } from '../data/service';
import { getHistory, getPreferences, isPersistent, updatePreferences, type Preferences } from '../data/preferences';
import { resultsUrl } from './Local';
import { useAuth } from '../hooks/useAuth';
import { logout } from '../data/auth';
import { useNavigate } from 'react-router-dom';

export function Profile() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const items = [
    { to: '/bookings', title: 'My bookings', text: 'View or cancel saved tickets', Icon: Ticket },
    { to: '/history', title: 'Journey history', text: 'Review completed journeys', Icon: History },
    { to: '/settings', title: 'Settings', text: 'Playback and update preferences', Icon: Settings },
    { to: '/help', title: 'Help and support', text: 'Answers to common questions', Icon: CircleHelp },
    { to: '/about', title: 'About CommutePlus', text: 'Learn about CommutePlus', Icon: Info },
    { to: '/welcome', title: 'Getting started', text: 'Open the welcome screen', Icon: Compass },
  ];
  return <><PageHeading title="Profile" subtitle="Your travel preferences and saved activity."/>
    <div className="profile-grid">
      <section className="panel guest-card"><div className="avatar"><UserRound size={28}/></div>
        <div><h2>{user?.name ?? data.profile.name}</h2>
          <p>{user?.email ?? cityName(data.profile.cityId)}</p></div>
        <button type="button" className="secondary-button profile-logout" onClick={() => {
          if (!window.confirm('Log out of your CommutePlus account?')) return;
          logout();
          navigate('/login', { replace: true });
        }}>
          <LogOut size={16}/> Log out
        </button></section>
      <section className="panel menu-panel">{items.map(({ to, title, text, Icon }) =>
        <Link className="menu-row" key={to} to={to}><span className="menu-icon"><Icon size={20}/></span>
          <span><strong>{title}</strong><small>{text}</small></span><ChevronRight size={18}/></Link>)}</section>
    </div></>;
}

export function SettingsPage() {
  const [prefs, setPrefs] = useState(getPreferences());
  const [saved, setSaved] = useState('');
  const update = (patch: Partial<Preferences>) => {
    const persisted = updatePreferences(patch);
    setPrefs(getPreferences()); setSaved(persisted ? 'Preferences saved on this device.' : 'Preferences apply for this session only.');
  };
  return <><PageHeading title="Settings" subtitle="Adjust your app preferences."/>
    <section className="panel settings-panel">
      <label className="setting-row"><span><strong>In-app updates indicator</strong><small>Show the indicator in the header.</small></span>
        <input type="checkbox" checked={prefs.updates} onChange={e => update({ updates: e.target.checked })}/></label>
      <label className="setting-row"><span><strong>Playback speed</strong><small>Set the automatic journey playback speed.</small></span>
        <select value={prefs.speed} onChange={e => update({ speed: e.target.value === '2' ? 2 : 1 })}>
          <option value={1}>Normal</option><option value={2}>2×</option></select></label>
      <label className="setting-row"><span><strong>Interface motion</strong><small>System reduced-motion preferences are always respected.</small></span>
        <input type="checkbox" checked={prefs.motion} onChange={e => update({ motion: e.target.checked })}/></label>
      <p className="fine-print" role="status">{saved || (isPersistent() ? 'Preferences are stored on this device.' : 'Local storage is unavailable.')}</p>
    </section></>;
}

export function HistoryPage() {
  const history = getHistory();
  return <><PageHeading title="Journey history" subtitle="Completed journeys stored on this device."/>
    {history.length ? <div className="directory-grid">{history.map(h => <Link className="route-listing" key={h.id}
      to={resultsUrl(h.from, h.to)}><span className="tag"><History size={14}/> Journey history</span>
      <h3>{locationName(h.from)} → {locationName(h.to)}</h3>
      <p>{new Date(h.date).toLocaleDateString(undefined, { year: 'numeric', month: 'short', day: 'numeric' })}</p>
      <span className="text-action">Compare again <ChevronRight size={16}/></span></Link>)}</div>
      : <div className="empty-state"><History size={26}/><h3>No completed journeys yet</h3>
        <Link className="primary-button" to="/local">Plan a journey</Link></div>}</>;
}

export function Updates() {
  return <><PageHeading title="In-app updates"/>
    <section className="panel"><span className="tag"><Bell size={14}/> Journey tools</span>
      <h2>Explore journey playback</h2><p className="muted">Explore the route map and control each step of a journey.</p>
      <Link className="secondary-button" to="/local">Open local planner <ChevronRight size={16}/></Link></section></>;
}

export function About() {
  return <><PageHeading title="About CommutePlus"/>
    <section className="panel"><h2>CommutePlus</h2>
      <p className="muted">Plan local journeys, explore intercity connections and compare routes in one place.</p>
      <p className="muted">Use journey playback to explore each route step. Bookings, preferences and completed journeys are saved in this browser when local storage is available.</p>
    </section></>;
}

export function Help() {
  const answers = [
    ['How do I plan a local journey?', 'Choose two locations, then select Find Journey. Compare direct and one-transfer options.'],
    ['How does journey playback work?', 'Start Journey opens the route map. Pause, resume, or move between steps at any time.'],
    ['Where can I compare fares and times?', 'Each journey result shows its estimated time and fare.'],
    ['How do I save a ticket?', 'Select seats for an intercity trip and complete the booking form. Find saved tickets under My bookings.'],
    ['Where is my history stored?', 'Completed journeys and preferences are kept in this browser when storage is available.'],
  ];
  return <><PageHeading title="Help and support"/><section className="panel faq">
    {answers.map(([q, a]) => <details key={q}><summary><BookOpen size={17}/> {q}</summary><p>{a}</p></details>)}
  </section></>;
}

export function Welcome() {
  return <><PageHeading title="Welcome to CommutePlus"/>
    <section className="panel welcome-panel"><img src={import.meta.env.BASE_URL + 'brand/symbol-simple-colour.svg'} alt="CommutePlus symbol"/>
      <h2>Smarter Routes, Easier Journeys</h2><p className="muted">Explore local journeys and intercity connections across Pakistan.</p>
      <Link className="primary-button" to="/">Get started <ChevronRight size={17}/></Link></section></>;
}
