// Faux services pour les essais : communes, carte OpenStreetMap, Stripe, Claude. Rien ne sort sur internet.
import { createServer } from 'node:http';
export const COM = [{ code: '81099', nom: 'Gaillac', codesPostaux: ['81600'], centre: { type: 'Point', coordinates: [1.8990, 43.9015] }, population: 15300, departement: { code: '81', nom: 'Tarn' } }, { code: '31206', nom: 'Gailhac', codesPostaux: ['31550'], centre: { type: 'Point', coordinates: [1.48, 43.25] }, population: 1200, departement: { code: '31', nom: 'Haute-Garonne' } }];
export const NOEUDS = [['Barbier Essai', { shop: 'hairdresser', phone: '+33 5 36 49 00 11', opening_hours: 'Tu-Sa 09:00-19:00', 'addr:street': 'Rue Inventée', 'addr:housenumber': '14' }], ['Coiffure Essai', { shop: 'hairdresser' }], ['Salon Relié', { shop: 'hairdresser', website: 'https://salon.example' }], ['Le Comptoir Essai', { amenity: 'restaurant', phone: '0536490012', 'addr:street': 'Place Inventée', 'addr:housenumber': '3' }], ['Pizza Essai', { amenity: 'restaurant', cuisine: 'pizza' }], ['Garage Essai', { shop: 'car_repair', phone: '0536490013' }], ['Chaîne Nationale', { amenity: 'fast_food', 'brand:wikidata': 'Q1' }], ['Fleurs Essai', { shop: 'florist', email: 'contact@fleurs.example', 'contact:facebook': 'fleursessai' }], ['Élec Essai', { craft: 'electrician', phone: '0639980014' }], ['Mairie', { amenity: 'townhall' }]];
export const demarre = (port = 0) => new Promise(ok => {
  const s = createServer((q, r) => { let b = ''; q.on('data', d => b += d); q.on('end', () => {
    const u = new URL(q.url, 'http://x'); r.setHeader('content-type', 'application/json'); s.appels.push([q.method, u.pathname, b]);
    if (u.pathname === '/communes') { const n = (u.searchParams.get('nom') || '-').toLowerCase(); return r.end(JSON.stringify(u.searchParams.get('lat') ? [COM[0]] : COM.filter(c => c.nom.toLowerCase().startsWith(n) || c.codesPostaux.includes(u.searchParams.get('codePostal'))))); }
    if (u.pathname === '/interpreter') { if (s.panne) { r.statusCode = 504; return r.end('{}'); } return r.end(JSON.stringify({ elements: NOEUDS.map(([name, t], i) => ({ type: 'node', id: 100 + i, lat: 43.9015 + (i % 5 - 2) * .0014, lon: 1.899 + (i % 4 - 1.5) * .0021, tags: { name, ...t } })) })); }
    if (u.pathname.startsWith('/stripe/')) return r.end(JSON.stringify(u.pathname.endsWith('/products') ? { id: 'prod_1' } : u.pathname.includes('/subscriptions/') ? { id: 'sub_1', items: { data: [{ id: 'si_1' }] } } : { id: 'cs_1', url: 'https://checkout.stripe.com/essai' }));
    if (u.pathname === '/claude') {   // faux Claude : refuse une mauvaise clé, vérifie la forme de la demande, répond dans le format demandé
      const d = JSON.parse(b || '{}'), P = d.output_config?.format?.schema?.properties || {}, dit = (st, type, message) => { r.statusCode = st; r.end(JSON.stringify({ type: 'error', error: { type, message } })); };
      if (q.headers['x-api-key'] !== 'cle-d-essai') return dit(401, 'authentication_error', 'invalid x-api-key');
      if (!q.headers['anthropic-version'] || !d.model || !d.max_tokens || !d.messages?.[0]?.content || d.output_config?.format?.type !== 'json_schema' || ['temperature', 'top_p', 'top_k'].some(k => k in d)) return dit(400, 'invalid_request_error', 'demande mal formée');
      return r.end(JSON.stringify({ type: 'message', role: 'assistant', stop_reason: 'end_turn', content: [{ type: 'text', text: JSON.stringify(P.ok ? { ok: true } : s.jets.length > 1 ? s.jets.shift() : s.jets[0] || {}) }] }));
    }
    r.statusCode = 404; r.end('{}');
  }); });
  s.appels = []; s.jets = []; s.listen(port, '127.0.0.1', () => ok(s));
});
if (process.argv[1] === import.meta.filename) demarre(8130).then(() => console.log('faux services sur 8130'));
