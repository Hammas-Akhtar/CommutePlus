import { ArrowRight, ArrowUpRight, BusFront, MapPin, TrainFront, Waypoints } from 'lucide-react';
import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import { Planner } from '../components/Planner';
import { TransitIllustration, TransitLines } from '../components/Illustrations';
import { data, formatDuration, locationName, searchJourneys } from '../data/service';
import { resultsUrl } from './Local';

export function Home() {
  return <>
    <section className="home-hero">
      <div className="hero-copy"><TransitLines/>
        <div className="hero-text"><div className="location-pill"><MapPin size={14}/> KARACHI</div>
          <h1>Welcome, traveller</h1><p className="hero-tagline">Smarter Routes, Easier Journeys</p>
          <p className="hero-description">Compare local journeys and discover intercity connections.</p>
        </div>
      </div>
      <Planner/>
    </section>
    <section className="home-section">
      <div className="section-title"><div><span className="eyebrow">EXPLORE</span><h2>Travel services</h2></div></div>
      <div className="service-grid">
        <Link className="service-card local-service" to="/local">
          <div className="service-content"><span className="service-icon"><BusFront size={23}/></span>
            <h3>Local Travel</h3><p>Explore buses, BRT and neighbourhood routes.</p>
            <span className="text-action">Plan a local journey <ArrowRight size={16}/></span></div>
          <TransitIllustration type="bus"/><ArrowUpRight className="service-arrow" size={20}/>
        </Link>
        <Link className="service-card intercity-service" to="/intercity">
          <div className="service-content"><span className="service-icon"><TrainFront size={23}/></span>
            <h3>Intercity Travel</h3><p>Explore trips between Pakistani cities.</p>
            <span className="text-action">Explore intercity <ArrowRight size={16}/></span></div>
          <TransitIllustration type="train"/><ArrowUpRight className="service-arrow" size={20}/>
        </Link>
      </div>
    </section>
    <section className="home-section">
      <div className="section-title"><div><span className="eyebrow">QUICK START</span><h2>Suggested journeys</h2></div>
        <Link to="/local#directory">Route directory <ArrowRight size={16}/></Link></div>
      <div className="featured-grid">{data.featuredPairs.map((p, i) => {
        const options = searchJourneys(p.from, p.to);
        return <motion.div key={p.from + p.to} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }}
          transition={{ duration: .25, delay: i * .05 }}>
          <Link className="feature-card" to={resultsUrl(p.from, p.to)}>
            <span className="tag"><Waypoints size={14}/> Journey</span>
            <h3>{locationName(p.from)} <ArrowRight size={16}/> {locationName(p.to)}</h3>
            <p>{options.length} options{options[0] ? ' · From ' + formatDuration(options[0].minutes) : ''}</p>
            <span className="text-action">Compare journeys <ArrowRight size={15}/></span>
          </Link>
        </motion.div>;
      })}</div>
    </section>
    <section className="home-section popular-section">
      <div className="section-title"><h2>Explore locations</h2></div>
      <div className="destination-chips">{data.locations.map(l =>
        <Link key={l.id} to={'/local?to=' + l.id}><MapPin size={16}/>{l.name}<ArrowRight size={14}/></Link>)}</div>
    </section>
  </>;
}
