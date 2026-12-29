// All scheduling is per card. A round is a transient view of persistent review records.
export const kinds = ['Grundidee', 'Formel', 'Vorgehen'];
export const grades = ['Falsch', 'Unsicher', 'Richtig'];
export const day = 86400000;

export function initialState() {
  return {
    version: 1, active: 3,
    semesters: [{number: 3, courses: [
      {id:'mechanik', name:'Mechanik', art:'mechanik'},
      {id:'funktionentheorie', name:'Funktionentheorie', art:'funktion'},
      {id:'physik-iii', name:'Physik III', art:'physik'},
      {id:'mikrooekonomie', name:'Mikroökonomie', art:'mikro'},
    ]}],
    cards: [], progress: {}, history: [],
    settings: {theme: 'light', layout: 'grid', reduceMotion: false, roundSize: 10}
  };
}

export function createSemester(state, number) {
  if (!Number.isInteger(number) || number < 1 || number > 99) throw new Error('Wähle eine Zahl von 1 bis 99.');
  if (state.semesters.some(s => s.number === number)) throw new Error('Dieses Semester gibt es schon.');
  state.semesters.push({number, courses: []});
  state.semesters.sort((a,b) => a.number - b.number);
  state.active = number;
}

export function activeSemester(state) {
  return state.semesters.find(s => s.number === state.active);
}

export function saveCourse(state, name, art, id) {
  const semester = activeSemester(state);
  const all = state.semesters.flatMap(s => s.courses);
  name = name.trim();
  if (!name || name.length > 65) throw new Error('Gib einen Namen mit höchstens 65 Zeichen ein.');
  if (semester.courses.some(c => c.id !== id && c.name.toLowerCase() === name.toLowerCase())) {
    throw new Error('Diese Vorlesung gibt es in diesem Semester schon.');
  }
  if (id) {
    const course = semester.courses.find(c => c.id === id);
    course.name = name;
    course.art = art;
    return course;
  }
  const slug = name.toLowerCase().replaceAll('ä','ae').replaceAll('ö','oe').replaceAll('ü','ue')
    .replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g,'') || 'modul';
  const base = 's' + semester.number + '-' + slug;
  let key = base, i = 1;
  while (all.some(c => c.id === key)) key = base + '-' + (++i);
  const course = {id: key, name, art};
  semester.courses.push(course);
  return course;
}

export function validateCard(card, courses) {
  if (!courses.some(c => c.id === card.course)) throw new Error('Unbekannte Vorlesung.');
  if (!kinds.includes(card.kind)) throw new Error('Unbekannter Kartentyp.');
  for (const [key, max] of [['question', 1200], ['answer', 4000], ['chapter', 90]]) {
    if (typeof card[key] !== 'string' || card[key].length > max || (key !== 'chapter' && !card[key].trim())) {
      throw new Error('Prüfe die Felder für Frage, Lösung und Kapitel.');
    }
  }
  return card;
}

export function selectedCards(state, {course, chapter, kind} = {}) {
  const ids = new Set(activeSemester(state).courses.map(c => c.id));
  return state.cards.filter(c => ids.has(c.course) && (!course || c.course === course) &&
    (!chapter || c.chapter === chapter) && (!kind || c.kind === kind));
}

export function overview(cards, progress, at = Date.now()) {
  let due = 0, fresh = 0;
  for (const card of cards) {
    const record = progress[card.id];
    if (!record) fresh++;
    else if (record.due <= at) due++;
  }
  return {total: cards.length, due, fresh, available: due+fresh};
}

export function schedule(previous, grade, at = Date.now()) {
  if (!grades.includes(grade)) throw new Error('Ungültige Bewertung');
  const streak = grade === 'Richtig' ? (previous?.streak || 0)+1 : 0;
  const delay = grade === 'Falsch' ? 300000 : grade === 'Unsicher' ? day : Math.min(60, 2 ** streak) * day;
  return {grade, streak, at, due: at + delay};
}

export function makeQueue(cards, progress, {all=false, limit=10, at=Date.now(), random=Math.random} = {}) {
  // Mix cards within each priority. Due mistakes come before other reviews, then new cards.
  return cards.map(card => {
    const r = progress[card.id];
    const priority = !r ? 3 : r.due > at ? 4 : grades.indexOf(r.grade);
    return {card, priority, tie: random()};
  }).filter(item => all || item.priority !== 4)
    .sort((a,b) => a.priority-b.priority || a.tie-b.tie)
    .slice(0,limit).map(item=>item.card);
}

export function makeSession(queue, demo = false) {
  return {queue: queue.slice(), demo, shown:false, results:[], retried:new Set(), total:queue.length};
}

export function rate(state, session, grade, at=Date.now()) {
  const card = session.queue[0];
  if (!card || !session.shown || !grades.includes(grade)) return false;
  session.shown = false;
  session.queue.shift();
  session.results.push({id: card.id, grade});
  if (session.demo) return true;
  state.progress[card.id] = schedule(state.progress[card.id], grade, at);
  state.history.push({id:globalThis.crypto?.randomUUID?.() || String(at)+Math.random(), card:card.id, record:{...state.progress[card.id]}, course:card.course, grade, at});
  // One additional attempt at most, and only if two different questions can intervene.
  if (grade === 'Falsch' && session.queue.length >= 2 && !session.retried.has(card.id)) {
    session.queue.splice(2,0,card);
    session.retried.add(card.id);
  }
  return true;
}

export function weekSummary(history, courses, at=Date.now()) {
  const ids = new Set(courses.map(c=>c.id));
  const days = Array.from({length:7}, (_,i)=>{
    const date = new Date(at);
    date.setHours(0,0,0,0);
    date.setDate(date.getDate()+i-6);
    return {date, values:[0,0,0]};
  });
  const tomorrow = new Date(days[6].date);
  tomorrow.setDate(tomorrow.getDate()+1);
  for (const review of history) {
    if (!ids.has(review.course) || review.at < days[0].date || review.at >= tomorrow) continue;
    const index=days.findLastIndex(d=>d.date.getTime()<=review.at);
    days[index].values[grades.indexOf(review.grade)]++;
  }
  return days;
}
