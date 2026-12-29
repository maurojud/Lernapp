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
    `);
}

export function cardDetail(c){
  dialog('Karteikarte',`<div class="detail">
    <p class="small">${esc(c.kind)}${c.chapter?' · '+esc(c.chapter):''}</p>
    <h3>${richText(c.question)}</h3><span class="small">Lösung</span>
    <div class="answer">${richText(c.answer)}</div>
    <div class="btn-row right">${btn('close','Schliessen','','secondary')}</div></div>`);
}

export function settings(state, installed) {
  dialog('Einstellungen',`
    <label class="setting">Karten pro Lernrunde<select name="limit" data-setting="roundSize">${[5,10,15,20].map(n=>opt(n,n,state.settings.roundSize)).join('')}</select></label>
    <label class="setting">Dunkelmodus<input type="checkbox" role="switch" data-setting="dark" ${state.settings.theme==='dark'?'checked':''}></label>
    <label class="setting">Animationen reduzieren<input type="checkbox" role="switch" data-setting="reduceMotion" ${state.settings.reduceMotion?'checked':''}></label>
    <div class="options">
      <button type="button" class="pick" data-action="source">${icon('database')}<span>Jetzt synchronisieren<small id="sync-status">${esc(state.cloudStatus)}</small></span></button>
      <button type="button" class="pick" data-action="how">${icon('repeat')}<span>Wiederholungen<small>So werden Karten eingeplant</small></span></button>
      <button type="button" class="pick" data-action="demo">${icon('learn')}<span>Testlauf<small>Selbstkontrolle ausprobieren</small></span></button>
      ${installed?'':`<button type="button" class="pick" data-action="install">${icon('phone')}<span>App installieren<small>Zum Startbildschirm hinzufügen</small></span></button>`}
    </div>
    <p class="small">Angemeldet als <b>${esc(state.cloud.session.user.email)}</b></p>
    ${btn('logout','Abmelden','','secondary wide')}`);
}

