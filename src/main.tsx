import React from 'react';
import { createRoot } from 'react-dom/client';
import { BrowserRouter, Route, Routes } from 'react-router-dom';
import '@fontsource/manrope/latin-400.css';
import '@fontsource/manrope/latin-500.css';
import '@fontsource/manrope/latin-600.css';
import '@fontsource/manrope/latin-700.css';
import '@fontsource/manrope/latin-800.css';
import { Shell } from './components/Shell';
import { AuthLayout } from './components/AuthLayout';
import { Home } from './pages/Home';
import { Local, Results, RouteDirectoryDetail, MissingJourney } from './pages/Local';
import { ActiveJourney } from './pages/Journey';
import { CityDirectory, Intercity, IntercityDetail, IntercityResults, OperatorDirectory, OperatorDetail } from './pages/Intercity';
import { JourneyDetails } from './pages/Local';
import { About, Help, Profile, SettingsPage, Updates, Welcome, HistoryPage } from './pages/Profile';
import { BookingFlow, BookingProvider, BookingsPage, BookingTicket, TicketPreviewPage } from './pages/Booking';
import { AuthGate, GuestGate } from './components/AuthGate';
import { LoginPage, SignupPage } from './pages/Auth';
import './styles.css';
import './upgrade.css';
import './navigation.css';
import './ticket.css';
import './auth.css';

function App() {
  return <BrowserRouter basename={import.meta.env.BASE_URL}><BookingProvider><Routes>
    <Route element={<GuestGate/>}>
      <Route element={<AuthLayout/>}>
        <Route path="login" element={<LoginPage/>}/>
        <Route path="signup" element={<SignupPage/>}/>
      </Route>
    </Route>
    <Route element={<AuthGate/>}>
      <Route element={<Shell/>}>
        <Route index element={<Home/>}/>
        <Route path="local" element={<Local/>}/>
        <Route path="local-travel" element={<Local/>}/>
        <Route path="local/results" element={<Results/>}/>
        <Route path="routes/:id" element={<RouteDirectoryDetail/>}/>
        <Route path="journey/:key" element={<JourneyDetails/>}/>
        <Route path="active/:key" element={<ActiveJourney/>}/>
        <Route path="intercity" element={<Intercity/>}/>
        <Route path="intercity/results" element={<IntercityResults/>}/>
        <Route path="intercity/route/:id" element={<IntercityDetail/>}/>
        <Route path="intercity/cities" element={<CityDirectory/>}/>
        <Route path="intercity/operators" element={<OperatorDirectory/>}/>
        <Route path="intercity/operators/:id" element={<OperatorDetail/>}/>
        <Route path="booking/:tripId/:step" element={<BookingFlow/>}/>
        <Route path="bookings" element={<BookingsPage/>}/>
        <Route path="bookings/:reference" element={<BookingTicket/>}/>
        <Route path="bookings/:reference/ticket" element={<TicketPreviewPage/>}/>
        <Route path="profile" element={<Profile/>}/>
        <Route path="settings" element={<SettingsPage/>}/>
        <Route path="history" element={<HistoryPage/>}/>
        <Route path="updates" element={<Updates/>}/>
        <Route path="about" element={<About/>}/>
        <Route path="help" element={<Help/>}/>
        <Route path="welcome" element={<Welcome/>}/>
        <Route path="*" element={<MissingJourney/>}/>
      </Route>
    </Route>
  </Routes></BookingProvider></BrowserRouter>;
}

const root = import.meta.hot?.data.root ?? createRoot(document.getElementById('root')!);
if (import.meta.hot) {
  import.meta.hot.data.root = root;
  import.meta.hot.accept();
}
root.render(<React.StrictMode><App/></React.StrictMode>);
