// Chercheur de communes, bascule des tarifs, entrées de section.
export const $ = (s, e = document) => e.querySelector(s), $$ = (s, e = document) => [...e.querySelectorAll(s)];
export const euro = n => new Intl.NumberFormat('fr-FR', { style: 'currency', currency: 'EUR', maximumFractionDigits: 0 }).format(n);
document.documentElement.classList.add('js');
export const DEMO = window.TIMINOV, RACINE = new URL('../', import.meta.url).href;
export const aller = u => DEMO ? DEMO.aller(u) : (location.href = u);
export async function demande(m, c, corps) { if (DEMO) return DEMO.api(m, c, corps); const r = await fetch(c, { method: m, headers: corps ? { 'Content-Type': 'application/json' } : {}, body: corps && JSON.stringify(corps) }), x = await r.json().catch(() => ({})); if (!r.ok) throw new Error(x.erreur || 'Pas de réponse. Réessaie.'); return x; }

/** Champ commune : liste de propositions, clavier compris. `choisi(commune)` à chaque choix. */
export function champCommune(input, { cherche, choisi }) {
  const boite = input.closest('form,.zone') || input.parentNode, L = document.createElement('div'); L.className = 'communes'; L.id = 'c' + Math.random().toString(36).slice(2, 8); L.role = 'listbox'; L.hidden = true; boite.append(L);
  Object.assign(input, { role: 'combobox', ariaExpanded: 'false', ariaAutoComplete: 'list' }); input.setAttribute('aria-controls', L.id); let R = [], k = -1, t, jeton = 0;
  const ferme = () => { L.hidden = true; input.ariaExpanded = 'false'; k = -1; }, prend = c => { input.value = c.nom; input.commune = c; ferme(); choisi?.(c); }, marque = () => $$('button', L).forEach((b, i) => b.setAttribute('aria-selected', i === k));
  const montre = () => { L.replaceChildren(...R.map(c => { const b = document.createElement('button'), s = document.createElement('span'); b.type = 'button'; b.role = 'option'; b.tabIndex = -1; s.textContent = [c.cp, c.dep].filter(Boolean).join(', '); b.append(c.nom, s); b.addEventListener('pointerdown', e => { e.preventDefault(); prend(c); }); return b; })); const r = input.getBoundingClientRect(), q = boite.getBoundingClientRect(); L.style.left = r.left - q.left + 'px'; L.style.top = r.bottom - q.top + 'px'; L.style.width = r.width + 'px'; L.hidden = !R.length; input.ariaExpanded = String(!!R.length); };
  const va = async () => { const q = input.value.trim(), j = ++jeton; if (q.length < 2) { R = []; ferme(); return; } try { const x = await cherche(q); if (j !== jeton) return; R = x; montre(); } catch { R = []; ferme(); } };
  input.addEventListener('input', () => { input.commune = null; clearTimeout(t); t = setTimeout(va, 170); }); input.addEventListener('blur', () => setTimeout(ferme, 120));
  input.addEventListener('keydown', e => { if (L.hidden) return; if (e.key === 'ArrowDown' || e.key === 'ArrowUp') { e.preventDefault(); k = (k + (e.key === 'ArrowDown' ? 1 : -1) + R.length) % R.length; marque(); } else if (e.key === 'Enter' && (k >= 0 || R.length)) { e.preventDefault(); prend(R[Math.max(0, k)]); } else if (e.key === 'Escape') ferme(); });
  /** La commune choisie, ou la première qui correspond au texte tapé. */
  return async () => input.commune || (input.value.trim().length > 1 ? (input.commune = (await cherche(input.value.trim()))[0] || null) : null);
}
export const cherche = q => demande('GET', '/api/communes?q=' + encodeURIComponent(q));

export function pages() {
  $$('[data-chercheur]').forEach(f => { const v = $('[name=ville]', f), d = f.dataset; if (d.ville) v.value = d.ville; if (d.metier) $('[name=metier]', f).value = d.metier; const lis = champCommune(v, { cherche }); if (d.code) v.commune = { nom: d.ville, code: d.code };
    if (!('ici' in d)) f.addEventListener('submit', async e => { e.preventDefault(); let c = null; try { c = await lis(); } catch { } aller(`/explorateur?ville=${encodeURIComponent(c?.nom || v.value)}${c ? '&code=' + c.code : ''}&metier=${$('[name=metier]', f).value}`); }); });
  $$('.bascule').forEach(b => b.addEventListener('click', e => { const p = e.target.dataset.p; if (!p) return; $$('button', b).forEach(x => x.classList.toggle('la', x === e.target)); $$('.tarifs [data-mois]').forEach(x => { x.textContent = euro(+x.dataset[p]); const s = x.nextElementSibling; if (s) s.textContent = p === 'an' ? ' par an' : ' par mois'; }); $$('.tarifs a[href*="offre="]').forEach(a => { const u = new URL(a.getAttribute('href'), 'http://x'); u.searchParams.set('periode', p); a.setAttribute('href', u.pathname + u.search); }); }));
  $$('.menu a').forEach(a => a.addEventListener('click', () => { a.closest('details').open = false; }));
  $$('.galerie [data-images]').forEach(i => { let t, k; const a = i.closest('a'), suite = matchMedia('(max-aspect-ratio: 43/50)').matches ? 'p' : 'l', d = i.src; a.addEventListener('pointerenter', () => { k = 0; t = setInterval(() => { i.src = `${i.dataset.images}f${k++ % 5}-${suite}.webp`; }, 480); }); a.addEventListener('pointerleave', () => { clearInterval(t); i.src = d; }); });
  if (matchMedia('(prefers-reduced-motion:reduce)').matches) return;
  const oh = new IntersectionObserver(L => L.forEach(e => { if (e.isIntersecting) { e.target.classList.add('lu'); oh.unobserve(e.target); } }), { rootMargin: '0px 0px -10% 0px' });
  $$('main h2').forEach(t => { if (t.children.length || t.closest('.lecture,.corps')) return; const mots = t.textContent.trim().split(/\s+/); t.setAttribute('aria-label', t.textContent.trim()); t.textContent = ''; mots.forEach((m, k) => { const a = document.createElement('span'), b = document.createElement('i'); a.className = 'mot'; a.setAttribute('aria-hidden', 'true'); b.textContent = m; b.style.setProperty('--k', k); a.append(b); t.append(a, ' '); }); t.classList.add('mots-h'); oh.observe(t); });
  const o = new IntersectionObserver(L => L.forEach(e => { if (e.isIntersecting) { e.target.classList.add('vu'); o.unobserve(e.target); } }), { rootMargin: '0px 0px -7% 0px' });
  $$('main>section:not(.ouvre,.fabrique,.titre,.explorateur)').forEach(s => { if (s.getBoundingClientRect().top < innerHeight) return; $$(':scope>h2,:scope>div:not(.plan)>*,:scope>ul>li,:scope>ol>li,:scope>a,figure>img', s).slice(0, 16).forEach((e, k) => { e.classList.add('entre'); e.style.setProperty('--d', Math.min(k, 8) * 60 + 'ms'); o.observe(e); }); });
}
