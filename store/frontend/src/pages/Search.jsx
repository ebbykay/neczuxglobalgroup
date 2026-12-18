import React from 'react';
import { useSearchParams } from 'react-router-dom';
import { products } from '../api.js';
import { useRequest } from '../useRequest.js';
import ProductGrid from '../components/ProductGrid.jsx';

export default function Search() {
  const [params, setParams] = useSearchParams();
  const q = params.get('q') || '';
  const catalogue = useRequest(signal => products({ q, signal }), [q]);
  return <section><h1>Shop products</h1><label className="field">Search catalogue<input type="search" value={q} onChange={event => setParams({ q: event.target.value }, { replace: true })}/></label><ProductGrid state={catalogue}/></section>;
}
