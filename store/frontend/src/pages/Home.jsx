import React from 'react';
import { Link } from 'react-router-dom';
import { products, request } from '../api.js';
import { useRequest } from '../useRequest.js';
import ProductGrid from '../components/ProductGrid.jsx';

export default function Home() {
  const catalogue = useRequest(signal => products({ signal }), []);
  const categories = useRequest(signal => request('/categories', { signal }), []);
  return <>
    <section className="hero"><div><p className="eyebrow">VISION MEETS VENTURE</p><h1>Discover your next essential.</h1><p>Explore the Neczux commerce experience.</p><Link className="button" to="/search">Explore catalogue</Link></div></section>
    <section><div className="section-heading"><h2>Shop by category</h2></div>
      {categories.error ? <p role="alert">Categories unavailable.</p> : <div className="category-grid">{categories.data?.map(category => <Link key={category} to={'/category/' + encodeURIComponent(category)}>{category}</Link>)}</div>}
    </section>
    <section><div className="section-heading"><h2>Discover products</h2><Link to="/search">View all</Link></div><ProductGrid state={catalogue}/></section>
  </>;
}
