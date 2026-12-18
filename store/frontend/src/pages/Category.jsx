import React from 'react';
import { Link, useParams } from 'react-router-dom';
import { products } from '../api.js';
import { useRequest } from '../useRequest.js';
import ProductGrid from '../components/ProductGrid.jsx';
export default function Category() {
  const { category } = useParams();
  const catalogue = useRequest(signal => products({ category, signal }), [category]);
  return <section><Link to="/search">All products</Link><h1>{category}</h1><ProductGrid state={catalogue}/></section>;
}
