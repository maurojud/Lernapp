import {richText} from './math.js';
import {activeSemester, grades, selectedCards, overview, kinds, weekSummary, schedule, day} from './core.js';
import {icon, art, badge, btn, tool, opt, count, esc} from './ui.js';

const semesterTitle = num => `<h1><button class="semester-choice" data-action="semesters" aria-haspopup="dialog">${num}. Semester ${icon('down',29)}</button></h1>`;
const semesterLink = num => `<div class="path"><a href="#/">${icon('cap',19)}${num}. Semester</a></div>`;
const primary = () => btn('start','Lernrunde starten','play');
function info({total,due},courses) {
  return `<div class="info">${courses!==undefined?`<span>${icon('book',19)}${count(courses,'Vorlesung','Vorlesungen')}</span>`:''}
    <span>${icon('learn',19)}${count(total)}</span><span>${icon('clock',18)}${due} fällig</span></div>`;
}
function courseTile(c, numbers) {
  return `<a class="course-tile ${c.art}" href="#/vorlesung/${c.id}">
    <div class="tile-figure">${art(c.art)}</div>
    ${badge(c.art)}
    <div class="tile-text"><h3>${esc(c.name)}</h3>${info(numbers)}</div>
  </a>`;
}

export function home(state) {
  const {number,courses} = activeSemester(state);
  const cards = selectedCards(state);
  const layout=state.settings.layout;
  return `<section class="hero">
    <div class="hero-grid"></div>
    <img class="surface" src="assets/surface.svg" alt="" fetchpriority="high" draggable="false">
    <div class="hero-content">
      ${semesterTitle(number)}
      ${info(overview(cards,state.progress),courses.length)}
      ${courses.length ? primary() : btn('new-course','Vorlesung hinzufügen','plus')}
    </div>
  </section>
  <section aria-labelledby="courses-title">
    <div class="section-head">
      <h2 id="courses-title">Meine Vorlesungen</h2>
      ${courses.length ? `<div class="section-actions">
        <div class="view-switch" role="group" aria-label="Darstellung">
          ${tool('grid','grid','Rasteransicht',`aria-pressed="${layout==='grid'}"`)}
          ${tool('list','list','Listenansicht',`aria-pressed="${layout==='list'}"`)}
        </div>
        ${btn('new-course','<span>Vorlesung hinzufügen</span>','plus','secondary add-course','aria-label="Vorlesung hinzufügen"')}
      </div>`:''}
    </div>
    ${courses.length ? `<div class="courses ${layout}">${courses.map(c=>courseTile(c,overview(cards.filter(card=>card.course===c.id),state.progress))).join('')}</div>`:
      empty('book','Noch keine Vorlesungen', 'Lege die erste Vorlesung für das '+number+'. Semester an.')}
  </section>`;
}

export function empty(glyph, title, explanation, actions='') {
  return `<div class="empty panel"><div class="empty-icon">${icon(glyph,29)}</div><h3>${title}</h3>
    <p>${explanation}</p>${actions?`<div class="btn-row">${actions}</div>`:''}</div>`;
}

function cardRow(c,records) {
  const record=records[c.id];
  const status=!record?'Neu': record.due<=Date.now()?'Fällig':
    new Intl.DateTimeFormat('de-CH',{day:'numeric',month:'short',hour:'2-digit',minute:'2-digit'}).format(record.due);
  return `<button class="card-row" data-action="card-detail" data-id="${esc(c.id)}">
    <span class="card-info"><span class="small">${esc(c.kind)}${c.chapter?' · '+esc(c.chapter):''}</span>
    <span class="q-snippet">${esc(c.question)}</span></span><span class="due-label">${status}</span></button>`;
}

export function courseView(state, course, filter) {
  const cards = selectedCards(state,{course:course.id});
  const shown = selectedCards(state,filter);
  const numbers = overview(cards,state.progress);
  const hasCards=cards.length>0;
  return `${semesterLink(state.active)}
  <section class="panel course-banner ${course.art}">
    <div class="tile-figure">${art(course.art)}</div>
    <div class="course-lead">
      <div class="course-title">${badge(course.art)}<h1>${esc(course.name)}</h1>
      ${tool('edit-course','edit','Vorlesung bearbeiten')}</div>
      ${info(numbers)}
      <div class="btn-row">${hasCards?btn('course-start','Lernrunde starten','play'):btn('new-card','Karte erstellen','plus')}
      ${hasCards?btn('new-card','Karte erstellen','plus','secondary'):''}</div>
    </div>
  </section>
  <div class="section-head removable"><h2>Karteikarten</h2>
    ${hasCards ? filters(state,filter,true): ''}</div>
  ${hasCards ? shown.length ? `<div class="panel rows">${shown.map(c=>cardRow(c,state.progress)).join('')}</div>` :
    empty('learn','Keine passenden Karten','Wähle einen anderen Filter.',btn('clear-filter','Filter zurücksetzen','','secondary')):
    empty('learn','Noch keine Karten','Hier sammelst du einzelne Fragen zu Grundideen, Formeln und Lösungswegen.',btn('source','Aus Supabase importieren','database','quiet'))}`;
}

function filters(state,filter,fixedCourse=false){
  const {courses}=activeSemester(state);
  const chapters=[...new Set(selectedCards(state,{course:filter.course}).map(c=>c.chapter).filter(Boolean))].sort((a,b)=>a.localeCompare(b,'de',{numeric:true}));
  return `<div class="filters">${!fixedCourse ? `<select aria-label="Vorlesung" data-filter="course">${opt('','Alle Vorlesungen',filter.course)}${courses.map(c=>opt(c.id,c.name,filter.course)).join('')}</select>`:''}
    ${chapters.length ? `<select aria-label="Kapitel" data-filter="chapter">${opt('','Alle Kapitel',filter.chapter)}${chapters.map(c=>opt(c,c,filter.chapter)).join('')}</select>`:''}
    <select aria-label="Kartentyp" data-filter="kind">${opt('','Alle Kartentypen',filter.kind)}${kinds.map(k=>opt(k,k,filter.kind)).join('')}</select></div>`;
}

export function learning(state,filter) {
  const total=selectedCards(state).length;
  const summary=overview(selectedCards(state,filter),state.progress);
  const haveCourses = activeSemester(state).courses.length>0;
  return `${semesterLink(state.active)}
    <div class="view-title"><h1>Lernen</h1>${haveCourses?btn('new-card','Karte erstellen','plus','secondary'):''}</div>
    ${total?`<section class="panel plan">
      <div class="plan-header"><h2>Deine Lernrunde</h2>${tool('how','info','Wie funktionieren die Wiederholungen?')}</div>
      ${filters(state,filter)}
      <div class="plan-stats">
         <div><strong>${summary.due}</strong>Fällig</div>
         <div><strong>${summary.fresh}</strong>Neu</div>
         <div><strong>${summary.total}</strong>Gesamt</div>
      </div>
      ${summary.total?
      `<div class="btn-row">
      ${summary.available ? primary() : '<strong>Du bist auf dem neuesten Stand.</strong>'}
      ${btn('free','Frei üben','learn','secondary')}</div>
      <p class="small">Eine Runde enthält bis zu ${state.settings.roundSize} Karten. Beim freien Üben können auch Karten drankommen, die erst später fällig sind.</p>`:
      `<p>Keine Karten für diese Auswahl.</p>${btn('clear-filter','Filter zurücksetzen','','secondary')}`}
    </section>`:empty('learn','Noch keine Karten','Probiere die Selbstkontrolle im Testlauf aus. Deine Lernstatistik bleibt dabei unverändert.',
       btn('demo','Testlauf starten','play')+(haveCourses?btn('source','Aus Supabase importieren','database','secondary'):btn('new-course','Vorlesung hinzufügen','plus','secondary')))}
    <div class="section-head"><h2>Wiederholungen</h2></div>
    ${rules()}
  `;
}

export function rules(){
  return `<div class="panel rules">${grades.map((grade,i)=>`<div class="level l${i}">
  <span class="level-mark">${icon(['close','unsure','check'][i],18)}</span>
  <div><strong>${grade}</strong><p>${['Nach 5 Minuten. Wenn möglich, schon nach zwei anderen Fragen in derselben Runde.','Nach einem Tag.','Nach 2 Tagen. Bei weiteren richtigen Antworten verdoppelt sich der Abstand bis auf 60 Tage.'][i]}</p></div></div>`).join('')}</div>`;
}

export function stats(state) {
  const {courses}=activeSemester(state);
  const week=weekSummary(state.history,courses);
  const totals=grades.map((_,i)=>week.reduce((n,d)=>n+d.values[i],0));
  const sum=totals.reduce((a,b)=>a+b,0);
  const max=Math.max(1,...week.map(d=>d.values.reduce((a,b)=>a+b,0)));
  const chart=week.map((d,i)=>{
    const n=d.values.reduce((a,b)=>a+b,0);
    const label=i===6?'Heute':new Intl.DateTimeFormat('de-CH',{weekday:'short'}).format(d.date).replace('.','');
    return `<div class="day" aria-label="${label}, ${n} Bewertungen">
      <span class="bar-count">${n||''}</span>
      <div class="bar">${d.values.map((v,j)=>`<span class="l${j}" style="height:${100*v/max}%"></span>`).join('')}</div>
      <span>${label}</span></div>`;
  }).join('');
  return `${semesterLink(state.active)}<div class="view-title"><h1>Statistik</h1></div>
  <div class="stats-grid"><section class="panel chart"><h2>Letzte 7 Tage</h2>
    <p>${count(sum,'Bewertung','Bewertungen')}</p>
    <div class="bars">${chart}</div>
  </section>
  <section class="panel breakdown"><h2>Selbstkontrolle</h2><p>Letzte 7 Tage</p>
    ${[2,1,0].map(i=>`<div class="level l${i}"><span class="level-mark">${icon(['close','unsure','check'][i],18)}</span>${grades[i]}<strong>${totals[i]}</strong></div>`).join('')}
  </section></div>
  <div class="section-head"><h2>Stand pro Vorlesung</h2></div>
  ${courses.length ? `<div class="panel rows">${courses.map(c=>{
    const numbers=overview(selectedCards(state,{course:c.id}),state.progress);
    return `<a class="stats-row" href="#/vorlesung/${c.id}">${badge(c.art)}<strong>${esc(c.name)}</strong><span>${numbers.total-numbers.fresh} von ${count(numbers.total)} geübt</span></a>`;
  }).join('')}</div>`:empty('chart','Noch keine Vorlesungen','Lege deine erste Vorlesung in der Übersicht an.')}`;
}

export function roundView(state,session) {
  const card = session.queue[0];
  const demo = session.demo;
  const num = session.results.length;
  const total = num + session.queue.length;
  const course = activeSemester(state).courses.find(c=>c.id===card?.course);
  const title = demo?'Testlauf':'Lernrunde';
  if(!card) {
    const last = [...new Map(session.results.map(r=>[r.id,r.grade])).values()];
    return `<div class="round"><section class="panel finished">
      <span class="empty-icon">${icon('check',30)}</span><h1>${title} abgeschlossen</h1>
      <p>${demo?'Der Testlauf wurde nicht gespeichert.':count(last.length)+' geübt · Letzte Bewertung je Karte'}</p>
      <div class="result-grid">${grades.map((g,i)=>`<div class="l${i}"><strong>${last.filter(s=>s===g).length}</strong>${g}</div>`).join('')}</div>
      <div class="btn-row">${btn('exit','Fertig','check')}${demo?btn('demo','Neuer Testlauf','repeat','secondary'):''}</div>
    </section></div>`;
  }
  const gradeButtons = grades.map((g,i)=>{
    const delay = (schedule(demo?null:state.progress[card.id],g,0).due/day);
    const early = i===0 && !demo && session.queue.length>2 && !session.retried.has(card.id);
    const interval = early?'In dieser Runde':(delay<1?'5 Min.':count(delay,'Tag','Tage'));
    return `<button data-action="rate" data-grade="${g}" class="grade l${i}">
      <span>${icon(['close','unsure','check'][i],19)}${g}</span><small>${interval}</small></button>`;
  }).join('');
  return `<div class="round">
    <div class="round-head"><strong>${demo?'Testlauf · ohne Speicherung':esc(course?.name)}</strong>
    <span>${num+1} von ${total}</span>${tool('exit','close','Runde beenden')}</div>
    <progress aria-label="Lernfortschritt" max="${total}" value="${num}"></progress>
    <section class="panel flash ${session.shown?'revealed':''}" aria-live="polite">
      <div class="flash-top">${esc(card.kind)}${card.chapter?' · '+esc(card.chapter):''}</div>
      <div class="flash-body"><h1 id="question" tabindex="-1">${richText(card.question)}</h1>
      ${session.shown?`<div class="solution" tabindex="-1"><strong>Lösung</strong>
      <div class="answer">${richText(card.answer)}</div></div>`:''}</div>
      <div class="flash-bottom">${session.shown?
        `<p>Wie gut wusstest du es?</p><div class="grades">${gradeButtons}</div>`:
        btn('reveal','Lösung anzeigen','eye')}</div>
    </section>
    </div>`;
}
