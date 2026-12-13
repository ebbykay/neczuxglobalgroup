export const catalogue = Object.freeze([
Object.freeze({id:'demo-1',name:'Everyday essentials',category:'Lifestyle',price:8500}),
Object.freeze({id:'demo-2',name:'Workspace accessories',category:'Technology',price:12000}),
Object.freeze({id:'demo-3',name:'Digital productivity kit',category:'Digital',price:4500}),
Object.freeze({id:'demo-4',name:'Inventory planner',category:'Software',price:6000})
]);
export function searchProducts(query=''){const q=query.trim().toLowerCase();return catalogue.filter(p=>(p.name+' '+p.category).toLowerCase().includes(q));}
export function changeQuantity(cart,id,delta){if(!catalogue.some(p=>p.id===id)||!Number.isSafeInteger(delta))return {...cart};const next={...cart};const qty=Math.max(0,Math.min(99,(next[id]||0)+delta));if(qty)next[id]=qty;else delete next[id];return next;}
export function total(cart){return catalogue.reduce((sum,p)=>sum+p.price*(cart[p.id]||0),0);}
export const money = amount=>new Intl.NumberFormat('en-GH',{style:'currency',currency:'GHS'}).format(amount/100);
