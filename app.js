const STORAGE_KEY = 'solgum_pwa_workouts_v1';
const $ = (id) => document.getElementById(id);
let workouts = [];
let draft = [];

const catalog = [
  ['Жим лёжа','Грудь'],['Жим гантелей','Грудь'],['Отжимания','Грудь'],['Жим в наклоной скамье','грудь'],
  ['Тяга верхнего блока','Спина'],['Тяга горизонтального блока','Спина'],
  ['Приседания','Ноги'],['Разгибание ног','Ноги'],['Сгибание ног','Ноги'],
  ['Жим гантелей сидя','Плечи'],['Подъём гантелей в стороны','Плечи'],
  ['Сгибание рук','Бицепс'],['Разгибание рук на блоке','Трицепс'],['молоточки','грудь']
];

function load() {
  try { workouts = JSON.parse(localStorage.getItem(STORAGE_KEY) || '[]'); }
  catch { workouts = []; }
}
function save() {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(workouts));
  renderAll();
}
function toast(message) {
  const el = $('toast'); el.textContent = message; el.classList.add('show');
  setTimeout(() => el.classList.remove('show'), 1900);
}
function go(tab) {
  document.querySelectorAll('.page').forEach(p => p.classList.toggle('active', p.id === tab));
  document.querySelectorAll('.tab').forEach(b => b.classList.toggle('active', b.dataset.tab === tab));
  window.scrollTo({top:0,behavior:'smooth'});
  if (tab === 'stats' || tab === 'history' || tab === 'home') renderAll();
}
document.querySelectorAll('[data-tab]').forEach(b => b.addEventListener('click', () => go(b.dataset.tab)));
document.querySelectorAll('[data-go]').forEach(b => b.addEventListener('click', () => go(b.dataset.go)));

function escapeHtml(s) {
  return String(s).replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
}
function dateLabel(iso) {
  return new Date(iso).toLocaleDateString('ru-RU',{day:'numeric',month:'short',year:'numeric'});
}
function workoutCard(w) {
  const count = w.sets.length;
  const names = [...new Set(w.sets.map(s=>s.exercise))].join(', ');
  return `<article class="workout-item"><div class="item-icon">✓</div><div class="item-main"><strong>${dateLabel(w.date)}</strong><small>${escapeHtml(names)}</small></div><span class="item-value">${count} подх.</span></article>`;
}
function renderAll() {
  const sets = workouts.flatMap(w => w.sets);
  const reps = sets.reduce((n,s)=>n+Number(s.reps),0);
  const week = workouts.filter(w => Date.now()-new Date(w.date).getTime() < 7*86400000).length;
  $('workout-count').textContent = workouts.length;
  $('set-count').textContent = sets.length;
  $('rep-count').textContent = reps;
  $('week-count').textContent = week;
  $('recent-list').innerHTML = workouts.length ? workouts.slice(0,3).map(workoutCard).join('') : '<div class="empty-state">Твои завершённые тренировки появятся здесь.</div>';
  $('history-list').innerHTML = workouts.length ? workouts.map(workoutCard).join('') : '<div class="empty-state">История пока пуста. Запиши первую тренировку.</div>';
  renderDraft();
  renderStats();
}
function renderDraft() {
  $('draft-count').textContent = draft.length;
  $('finish-workout').disabled = draft.length === 0;
  $('draft-list').classList.toggle('empty-state', draft.length === 0);
  $('draft-list').innerHTML = draft.length ? draft.map((s,i)=>`<article class="workout-item"><div class="item-icon">${i+1}</div><div class="item-main"><strong>${escapeHtml(s.exercise)}</strong><small>${s.reps} повторений</small></div><span class="item-value">${s.weight} кг</span><button class="text-btn remove-set" data-index="${i}" aria-label="Удалить">×</button></article>`).join('') : 'Пока нет подходов. Добавь первый выше.';
  document.querySelectorAll('.remove-set').forEach(b => b.addEventListener('click',()=>{draft.splice(Number(b.dataset.index),1);renderDraft();}));
}
function renderCatalog(filter='') {
  const found = catalog.filter(([name,muscle]) => `${name} ${muscle}`.toLowerCase().includes(filter.toLowerCase()));
  $('exercise-catalog').innerHTML = found.map(([name,muscle])=>`<article class="catalog-item"><div class="item-icon">＋</div><div class="item-main"><strong>${escapeHtml(name)}</strong><small>${escapeHtml(muscle)}</small></div><button class="text-btn use-exercise" data-name="${escapeHtml(name)}">Выбрать</button></article>`).join('') || '<div class="empty-state">Ничего не найдено.</div>';
  document.querySelectorAll('.use-exercise').forEach(b=>b.addEventListener('click',()=>{$('exercise').value=b.dataset.name;go('workout');toast('Упражнение выбрано');}));
}
function renderStats() {
  const days = [];
  for(let i=6;i>=0;i--){const d=new Date();d.setHours(0,0,0,0);d.setDate(d.getDate()-i);const next=new Date(d);next.setDate(next.getDate()+1);const count=workouts.filter(w=>{const t=new Date(w.date);return t>=d&&t<next}).length;days.push({label:d.toLocaleDateString('ru-RU',{weekday:'short'}).slice(0,2),count});}
  const max=Math.max(1,...days.map(d=>d.count));
  $('week-chart').innerHTML=days.map(d=>`<div class="bar-col"><b>${d.count||''}</b><div class="bar" style="height:${Math.max(3,d.count/max*82)}%"></div><small>${d.label}</small></div>`).join('');
  const counts={};workouts.forEach(w=>w.sets.forEach(s=>counts[s.exercise]=(counts[s.exercise]||0)+1));
  const sorted=Object.entries(counts).sort((a,b)=>b[1]-a[1]).slice(0,6);
  $('exercise-stats').innerHTML=sorted.length?sorted.map(([name,n])=>`<article class="workout-item"><div class="item-main"><strong>${escapeHtml(name)}</strong></div><span class="item-value">${n} подх.</span></article>`).join(''):'<div class="empty-state">Добавь тренировки, чтобы увидеть статистику.</div>';
}
$('add-set').addEventListener('click',()=>{
  const weight=Number($('weight').value.replace(',','.'));const reps=Number($('reps').value);
  if($('weight').value.trim()===''||!Number.isFinite(weight)||weight<0||weight>1000||!Number.isInteger(reps)||reps<1||reps>100){toast('Проверь вес и повторения');return;}
  draft.push({exercise:$('exercise').value,weight,reps});$('weight').value='';renderDraft();toast('Подход добавлен');
});
$('finish-workout').addEventListener('click',()=>{
  if(!draft.length)return;
  workouts.unshift({date:new Date().toISOString(),sets:[...draft]});
  draft=[];save();go('home');toast('Тренировка сохранена');
});
$('exercise-search').addEventListener('input',e=>renderCatalog(e.target.value));
load();renderAll();renderCatalog();
if('serviceWorker' in navigator) window.addEventListener('load',()=>navigator.serviceWorker.register('./sw.js').catch(()=>{}));
