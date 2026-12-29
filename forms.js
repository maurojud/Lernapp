import {richText} from './math.js';
import {activeSemester, kinds, selectedCards} from './core.js';
import {artStyles, btn, esc, icon, opt, tool, badge, count} from './ui.js';

export const sheet=document.getElementById('sheet');
export const formAction = (label) => `<div class="btn-row right">
  ${btn('close','Abbrechen','','secondary')}<button type="submit" class="btn primary">${label}</button></div>`;

export function dialog(title, contents, mode='', extra='') {
  sheet.className=extra;
  sheet.innerHTML=`<div class="modal-head"><h2 id="sheet-title">${esc(title)}</h2>${tool('close','close','Schliessen')}</div>
    <form data-mode="${mode}">${contents}<div class="error" role="alert"></div></form>`;
  if(!sheet.open) sheet.showModal();
  sheet.scrollTop=0;
  sheet.querySelector('[autofocus]')?.focus();
}
export function semesters(state) {
  const current=state.active;
  dialog('Semester wählen',`<div class="options">${state.semesters.map(s=>`<button type="button" class="pick ${current===s.number?'selected':''}" data-action="semester" data-value="${s.number}">
    ${icon('cap')}<span>${s.number}. Semester<small>${count(s.courses.length,'Vorlesung','Vorlesungen')}</small></span>
    ${s.number===current?icon('check'):''}</button>`).join('')}</div>
    <div class="foot">${btn('new-semester','Semester hinzufügen','plus','secondary wide')}
    ${!activeSemester(state).courses.length && state.semesters.length>1?btn('remove-semester','Leeres Semester löschen','trash','quiet danger'):''}</div>`);
}

export function semesterForm(state) {
  const next=Math.max(...state.semesters.map(s=>s.number))+1;
  dialog('Semester hinzufügen',`<label>Semesternummer
    <input name="number" type="number" inputmode="numeric" min="1" max="99" value="${next>99?'':next}" required autofocus></label>
    <p class="small">Du kannst die Vorlesungen anschliessend einzeln hinzufügen.</p>${formAction('Hinzufügen')}`,'semester');
}

export function courseForm(state,c) {
  const art=c?.art || 'book';
  dialog(c?'Vorlesung bearbeiten':'Vorlesung hinzufügen',`<p class="small">${state.active}. Semester</p>
    <label>Name der Vorlesung<input type="text" name="name" value="${esc(c?.name)}" placeholder="Name eingeben" maxlength="65" required autofocus></label>
    <fieldset><legend>Symbol und Grafik</legend><div class="art-choices">${Object.keys(artStyles).map(k=>`<label title="${artStyles[k]}"><input type="radio" name="art" value="${k}" aria-label="${artStyles[k]}" ${art===k?'checked':''}>${badge(k)}</label>`).join('')}</div></fieldset>
    ${c&&!selectedCards(state,{course:c.id}).length?btn('remove-course','Leere Vorlesung löschen','trash','quiet danger'):''}
    ${formAction(c?'Speichern':'Hinzufügen')}`,c?'edit-course':'new-course');
}

export function cardForm(state, filter, card=null) {
  const courses=activeSemester(state).courses;
  const chapterList=[...new Set(selectedCards(state).map(c=>c.chapter).filter(Boolean))];
  dialog(card?'Karte bearbeiten':'Karte erstellen',`<div class="form-pair">
      <label>Vorlesung<select name="course" required>${courses.map(c=>opt(c.id,c.name,card?.course || filter.course)).join('')}</select></label>
      <label>Art der Frage<select name="kind">${kinds.map(k=>opt(k,k,card?.kind || filter.kind)).join('')}</select></label>
    </div>
    <label>Kapitel <span class="optional">(optional)</span><input maxlength="90" name="chapter" list="chapters" placeholder="Kapitel wählen oder eingeben" value="${esc(card?.chapter ?? filter.chapter)}" autocomplete="off"></label>
    <datalist id="chapters">${chapterList.map(c=>opt(c,c)).join('')}</datalist>
    <label>Frage<textarea name="question" placeholder="Eine eigenständige Frage" required maxlength="1200" rows="2">${esc(card?.question)}</textarea></label>
    <label>Lösung<textarea name="answer" placeholder="Kurze Erklärung, Formel oder Vorgehen" required maxlength="4000" rows="4">${esc(card?.answer)}</textarea></label>
    <p class="small">Einfache Formeln kannst du zwischen zwei Dollarzeichen setzen. Brüche, Wurzeln, Indizes und griechische Buchstaben werden unterstützt.</p>
    <input type="hidden" name="id" value="${esc(card?.id)}">
    ${formAction('Karte speichern')}`,'card','large');
}

export function cardDetail(c){
  dialog('Karteikarte',`<div class="detail">
    <p class="small">${esc(c.kind)}${c.chapter?' · '+esc(c.chapter):''}</p>
    <h3>${richText(c.question)}</h3><span class="small">Lösung</span>
    <div class="answer">${richText(c.answer)}</div>
    ${c.id.startsWith('sb:')?'<p class="small">Ein erneuter Import überschreibt lokale Änderungen an dieser Karte.</p>':''}
    <div class="btn-row spread">${btn('remove-card','Löschen','trash','quiet danger')}${btn('edit-card','Bearbeiten','edit','secondary')}</div></div>`);
}

export function settings(state, installed) {
  dialog('Einstellungen',`
    <label class="setting">Karten pro Lernrunde<select name="limit" data-setting="roundSize">${[5,10,15,20].map(n=>opt(n,n,state.settings.roundSize)).join('')}</select></label>
    <label class="setting">Dunkelmodus<input type="checkbox" role="switch" data-setting="dark" ${state.settings.theme==='dark'?'checked':''}></label>
    <label class="setting">Animationen reduzieren<input type="checkbox" role="switch" data-setting="reduceMotion" ${state.settings.reduceMotion?'checked':''}></label>
    <div class="options">
      <button type="button" class="pick" data-action="source">${icon('database')}<span>Aus Supabase importieren<small>Karteikarten einlesen</small></span></button>
      <button type="button" class="pick" data-action="how">${icon('repeat')}<span>Wiederholungen<small>So werden Karten eingeplant</small></span></button>
      <button type="button" class="pick" data-action="demo">${icon('learn')}<span>Testlauf<small>Selbstkontrolle ausprobieren</small></span></button>
      ${installed?'':`<button type="button" class="pick" data-action="install">${icon('phone')}<span>App installieren<small>Zum Startbildschirm hinzufügen</small></span></button>`}
    </div>
    <p class="small">Vorlesungen, Karten und Lernstand bleiben lokal in diesem Browser. Wenn du die Websitedaten löschst, gehen sie verloren.</p>`);
}

export function sourceForm(state) {
  dialog('Aus Supabase importieren',`<p>Der Import liest Karten aus der Tabelle <code>cards</code>. Der Lernstand bleibt auf diesem Gerät.</p>
    <details><summary>Spalten und Vorlesungs-IDs</summary>
      <p>Benötigt werden <code>id</code> (eindeutig), <code>course_id</code>, <code>chapter</code> (darf leer sein), <code>kind</code>, <code>question</code> und <code>answer</code>.</p>
      <p>Für <code>kind</code> wählst du Grundidee, Formel oder Vorgehen.</p>
      <p>Im mitgelieferten SQL-Schema gibt <code>is_public = true</code> die Karte zum öffentlichen Lesen frei. Lasse private Karten auf <code>false</code>.</p>
      ${state.semesters.map(s=>`<strong>${s.number}. Semester</strong>${s.courses.map(c=>`<div class="mapping"><span>${esc(c.name)}</span><code>${esc(c.id)}</code></div>`).join('')}`).join('')}
    </details>
    <label>Projekt-URL<input type="url" inputmode="url" autocomplete="off" name="project" placeholder="https://….supabase.co" required></label>
    <label>Publishable Key<input type="password" name="key" spellcheck="false" placeholder="sb_publishable_…" autocomplete="off" required></label>
    <p class="small">Nur Karten mit Leserechten für die Rolle <code>anon</code> sind erreichbar. Der Schlüssel wird nicht gespeichert. Bei gleicher ID wird die lokale Karte aktualisiert. Andere Karten bleiben erhalten.</p>
    ${formAction('Importieren')}`,'import','large');
}
