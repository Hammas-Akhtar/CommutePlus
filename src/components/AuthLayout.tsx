import { Outlet } from 'react-router-dom';

export function AuthLayout() {
  return <div className="public-auth-layout">
    <main className="public-auth-main"><Outlet/></main>
    <footer className="public-auth-footer">CommutePlus · Smarter Routes, Easier Journeys</footer>
  </div>;
}
