/* Codex AoE IV — Mode entraînement : les étapes viennent de la fiche existante.
   Pas de copie des données de jeu, pas de dépendance ni de modification du stockage. */
'use strict';
const buildUrl = (slug, id, training = false) => `#/bo/${encodeURIComponent(slug)}/build/${encodeURIComponent(id)}${training ? '/entrainement' : ''}`;
const canTrainBuild = b => !!(b?.detail && Array.isArray(b.etapes) && b.etapes.length);
let boTraining = null;
/* session en cours : { slug, id, i, finished, elapsed, started }. Elle survit au passage par le tableau du build,
   aux autres pages et au rechargement ; elle s'efface avec l'onglet, ou quand un autre build démarre. */
const TRAIN_KEY = 'codex.entrainement', TRAIN_MAX = 3 * 3600e3; // au-delà de 3 h, un chronomètre oublié est arrêté
let boSession = (() => { try { return JSON.parse(sessionStorage.getItem(TRAIN_KEY) || 'null'); } catch { return null; } })();
const sessionActive = s => !!(s && (s.i > 0 || s.finished || s.elapsed || s.started !== null));
const sessionOf = (slug, id) => boSession?.slug === slug && boSession.id === id && sessionActive(boSession) ? boSession : null;
const sessionMs = s => s.elapsed + (s.started === null ? 0 : Date.now() - s.started);
const chrono = ms => { const n = Math.max(0, Math.floor(ms / 1000)); return String(Math.floor(n / 60)).padStart(2, '0') + ':' + String(n % 60).padStart(2, '0'); };
function saveTraining() {
  const s = boTraining; if (!s) return;
  boSession = { slug: s.slug, id: s.b.id, i: s.i, finished: s.finished, elapsed: s.elapsed, started: s.started };
  try { sessionStorage.setItem(TRAIN_KEY, JSON.stringify(boSession)); } catch { /* stockage indisponible */ }
}
/* dans le tableau : l'étape où l'entraînement en est, et le bouton pour le reprendre */
const trainingStep = (slug, id) => { const s = sessionOf(slug, id); return s && !s.finished ? s.i : -1; };
function trainingBadge(slug, b) {
  const s = sessionOf(slug, b.id); if (!s) return '';
  return `<span class="bo-train-live">${icon('clock')}<span>${s.finished ? 'Entraînement terminé' : `Étape ${s.i + 1} sur ${b.etapes.length}`} · <b data-bo-live>${chrono(sessionMs(s))}</b>${s.started === null ? ' en pause' : ''}</span></span>`;
}
let liveClock = null;
function mountLiveClock() {
  if (liveClock != null) clearInterval(liveClock); liveClock = null;
  const el = $('[data-bo-live]'); if (!el || !boSession || boSession.started === null) return;
  liveClock = setInterval(() => { if (!el.isConnected || !boSession) { clearInterval(liveClock); liveClock = null; } else el.textContent = chrono(sessionMs(boSession)); }, 500);
}

function viewBuildTraining(c, b) {
  return `<div class="bo-train" data-bo-train data-bo-civ="${esc(c.slug)}" data-bo-id="${esc(b.id)}">
    <header class="bo-train-head">
      <div class="bo-train-title">${badge(c, 'lg')}<div><div class="muted bo-train-kicker">${esc(c.nom)} · Build order</div><h1>${esc(b.nom)}</h1>
        <div class="bo-train-tags">${butTag(b)}${lvl(b.niveau)}${boFresh(b)}</div></div></div>
      <nav class="bo-train-modes" aria-label="Mode de consultation"><a class="btn" href="${buildUrl(c.slug, b.id)}">${icon('bo')}Tableau</a><span class="btn primary" aria-current="page">${icon('play')}Entraînement</span></nav>
    </header>
    <div class="bo-train-grid">
      <section class="card bo-train-main" aria-label="Étapes du build">
        <div class="bo-train-top"><span data-bo-count class="muted"></span><span class="pill acc" data-bo-age></span></div>
        <progress class="bo-train-progress" data-bo-progress max="${b.etapes.length}" value="1" aria-label="Progression des étapes"></progress>
        <div class="bo-train-step" data-bo-step aria-live="polite"></div>
        <div class="bo-train-controls"><button type="button" class="btn" data-bo-action="prev">${icon('back')} Précédent</button><button type="button" class="btn primary" data-bo-action="next">Étape suivante →</button></div>
        <p class="muted bo-train-key">Raccourcis : ← / → pour changer d'étape</p>
      </section>
      <aside class="bo-train-side">
        <section class="card bo-train-timer"><h2>${icon('clock')} Chronomètre de partie</h2><div class="bo-train-clock" data-bo-clock>00:00</div>
          <div class="bo-train-controls"><button type="button" class="btn primary" data-bo-action="timer">Démarrer</button><button type="button" class="btn" data-bo-action="reset" aria-label="Réinitialiser le chronomètre">↻</button></div>
          <p class="muted bo-train-hint">Démarre en même temps que ta partie. Le chronomètre n'avance pas automatiquement les étapes.</p>
        </section>
        <section class="card bo-train-next"><h2>Étape suivante</h2><div data-bo-next></div></section>
        <section class="callout bo-train-advice"><b>À retenir</b><p>${esc(b.quand || "Adapte le build à la situation et garde ton forum actif.")}</p></section>
      </aside>
    </div>
    ${b.notesPatch?.notes?.length ? `<details class="card bo-train-more"><summary>Notes du patch ${esc(b.notesPatch.patch)}</summary><ul>${b.notesPatch.notes.map(n => `<li>${esc(n)}</li>`).join('')}</ul></details>` : ''}
    ${b.conseils?.length ? `<details class="card bo-train-more"><summary>Conseils du build</summary><ul>${b.conseils.map(n => `<li>${esc(n)}</li>`).join('')}</ul></details>` : ''}
    <p class="muted bo-train-hint">Timings indicatifs · Répartition des villageois par ressource telle qu'indiquée dans le build. Tu peux revenir au tableau : l’étape et le chronomètre sont gardés.</p>
  </div>`;
}

function clearBuildTraining() {
  saveTraining();
  if (boTraining?.interval != null) clearInterval(boTraining.interval);
  boTraining = null;
}
function mountBuildTraining() {
  clearBuildTraining();
  mountLiveClock();
  const root = $('[data-bo-train]');
  if (!root) return;
  const slug = root.dataset.boCiv;
  const b = D.fiches[slug]?.bo.find(x => x.id === root.dataset.boId);
  if (!canTrainBuild(b)) return;
  const old = sessionOf(slug, b.id);
  boTraining = { root, slug, b, i: old ? Math.min(old.i, b.etapes.length - 1) : 0, finished: !!old?.finished, elapsed: old?.elapsed || 0, started: old?.started ?? null, interval: null };
  renderBuildTraining();
  if (!old) return;
  if (boTraining.started !== null && trainingElapsed() < TRAIN_MAX) runTrainingTimer();
  else { if (boTraining.started !== null) { boTraining.started = null; boTraining.elapsed = 0; } pauseTrainingTimer(); }
}
const trainingField = key => boTraining?.root.querySelector('[data-bo-' + key + ']');
function renderBuildTraining() {
  const state = boTraining;
  if (!state) return;
  const { b, i, slug, finished } = state, s = b.etapes[i], next = b.etapes[i + 1];
  trainingField('count').textContent = finished ? 'Build terminé' : `Étape ${i + 1} sur ${b.etapes.length}`;
  trainingField('age').textContent = AGES[s.age] || AGE_SHORT[s.age] || '';
  trainingField('progress').value = finished ? b.etapes.length : i + 1;
  trainingField('step').innerHTML = finished
    ? `<div class="bo-train-complete">${icon('check')}<h2>Build terminé !</h2><p>Tu as parcouru les ${b.etapes.length} étapes. Tu peux reprendre le tableau ou recommencer l'entraînement.</p></div>`
    : `<div class="bo-train-timing"><div><span class="muted">Timing indicatif</span><strong>${esc(s.t || '—')}</strong></div><div class="bo-train-pop"><strong>${esc(s.pop ?? '—')}</strong><span>Population</span></div></div>
        <h2 class="bo-train-instruction">${esc(s.txt)}</h2>
        ${(icons => icons ? `<div class="sics bo-train-icons">${icons}</div>` : '')(gameIcons(slug, s.txt, 3))}
        <div class="bo-train-res" aria-label="Villageois par ressource">${RES.map(([key, name], j) => `<div class="bo-train-resource ${key}"><span class="bo-train-dot" aria-hidden="true"></span><strong>${esc(s.vils?.[j] ?? '—')}</strong><span>${name}</span></div>`).join('')}</div>`;
  trainingField('next').innerHTML = next && !finished ? `<b class="bo-train-next-time">${esc(next.t || AGES[next.age])}</b><p>${esc(next.txt)}</p>` : '<p>Fin du build : adapte la suite à la partie.</p>';
  const prev = state.root.querySelector('[data-bo-action="prev"]');
  prev.disabled = i === 0 && !finished;
  state.root.querySelector('[data-bo-action="next"]').textContent = finished ? 'Recommencer ↻' : next ? 'Étape suivante →' : 'Terminer ✓';
}
function trainingElapsed() {
  const s = boTraining;
  return s ? s.elapsed + (s.started === null ? 0 : Date.now() - s.started) : 0;
}
function renderTrainingClock() {
  if (!boTraining) return;
  trainingField('clock').textContent = chrono(trainingElapsed());
}
function runTrainingTimer() {
  const s = boTraining;
  s.root.querySelector('[data-bo-action="timer"]').textContent = 'Pause';
  s.interval = setInterval(renderTrainingClock, 200); renderTrainingClock();
}
function pauseTrainingTimer() {
  const s = boTraining;
  if (!s) return;
  s.elapsed = trainingElapsed(); s.started = null;
  if (s.interval != null) clearInterval(s.interval);
  s.interval = null;
  s.root.querySelector('[data-bo-action="timer"]').textContent = s.elapsed ? 'Reprendre' : 'Démarrer';
  renderTrainingClock();
}
function resetTrainingTimer() {
  if (!boTraining) return;
  pauseTrainingTimer(); boTraining.elapsed = 0;
  boTraining.root.querySelector('[data-bo-action="timer"]').textContent = 'Démarrer';
  renderTrainingClock();
}
function buildTrainingAction(action) {
  const s = boTraining;
  if (!s) return;
  if (action === 'timer') {
    if (s.started !== null) pauseTrainingTimer();
    else { s.started = Date.now(); runTrainingTimer(); }
    saveTraining(); return;
  }
  if (action === 'reset') { resetTrainingTimer(); saveTraining(); return; }
  if (action === 'next') {
    if (s.finished) { s.i = 0; s.finished = false; resetTrainingTimer(); }
    else if (s.i === s.b.etapes.length - 1) { s.finished = true; pauseTrainingTimer(); }
    else s.i++;
  } else if (action === 'prev') {
    if (s.finished) s.finished = false;
    else s.i = Math.max(0, s.i - 1);
  } else return;
  renderBuildTraining();
  saveTraining();
}
document.addEventListener('click', e => {
  const btn = e.target.closest('[data-bo-action]');
  if (btn && boTraining?.root.contains(btn)) buildTrainingAction(btn.dataset.boAction);
});
document.addEventListener('keydown', e => {
  if (!boTraining || $('[data-modal]') || e.altKey || e.ctrlKey || e.metaKey || e.shiftKey || e.target.closest('input, textarea, select, [contenteditable], [data-dbi], a')) return;
  if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') { e.preventDefault(); buildTrainingAction(e.key === 'ArrowLeft' ? 'prev' : 'next'); }
});
