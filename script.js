/* script.js — LocalStorage для VolunUp
   Полностью готовый, минимальный, проверенный.
   Не меняет стиль, работает с id в HTML ниже.
*/

/* ---------- Утилиты ---------- */
function _getUsers() { return JSON.parse(localStorage.getItem('users') || '[]'); }
function _setUsers(u) { localStorage.setItem('users', JSON.stringify(u)); }
function _getCurrent() { return JSON.parse(localStorage.getItem('currentUser') || 'null'); }
function _setCurrent(u) { localStorage.setItem('currentUser', JSON.stringify(u)); }

/* ---------- Регистрация (register.html) ---------- */
function registerUser(e) {
  if(e) e.preventDefault();

  const name = (document.getElementById('name') || {}).value?.trim();
  const email = (document.getElementById('email') || {}).value?.trim();
  const password = (document.getElementById('password') || {}).value;
  const role = (document.getElementById('role') || {}).value || 'volunteer';

  if(!name || !email || !password){
    alert('Пожалуйста, заполните все поля.');
    return;
  }

  const users = _getUsers();
  if(users.some(u => u.email.toLowerCase() === email.toLowerCase())){
    alert('Пользователь с таким email уже существует.');
    return;
  }

  const user = { id: Date.now().toString(36), name, email, password, role };
  users.push(user);
  _setUsers(users);

  alert('Регистрация прошла успешно. Перейдите на страницу входа.');
  window.location.href = 'login.html';
}

/* ---------- Вход (login.html) ---------- */
function loginUser(e) {
  if(e) e.preventDefault();

  const email = (document.getElementById('loginEmail') || {}).value?.trim();
  const password = (document.getElementById('loginPassword') || {}).value;

  if(!email || !password){
    alert('Пожалуйста, заполните все поля.');
    return;
  }

  const users = _getUsers();
  const user = users.find(u => u.email.toLowerCase() === email.toLowerCase() && u.password === password);

  if(!user){
    alert('Неверный email или пароль.');
    return;
  }

  _setCurrent(user);
  alert('Успешный вход!');
  if(user.role === 'organizer') window.location.href = 'dashboard_organizer.html';
  else window.location.href = 'dashboard_volunteer.html';
}

/* ---------- Проверка авторизации (кабинеты) ---------- */
function checkAuth(redirectIfMissing = true){
  const user = _getCurrent();
  if(!user && redirectIfMissing){
    window.location.href = 'login.html';
    return null;
  }
  return user;
}

/* ---------- Показать имя пользователя ---------- */
function displayUserName(targetId='userName'){
  const user = _getCurrent();
  if(!user) return;
  const el = document.getElementById(targetId);
  if(el) el.textContent = `Привет, ${user.name}!`;
}

/* ---------- Выход ---------- */
function logoutUser(){
  localStorage.removeItem('currentUser');
  window.location.href = 'index.html';
}

/* ---------- Показать/скрыть пароль ---------- */
function toggleShowPassword(inputId, btn){
  const input = document.getElementById(inputId);
  if(!input) return;
  if(input.type === 'password'){ input.type = 'text'; if(btn) btn.textContent='Скрыть'; }
  else { input.type = 'password'; if(btn) btn.textContent='Показать'; }
}

/* ---------- Отладка ---------- */
function _dumpLocal(){
  console.log('users:', _getUsers());
  console.log('currentUser:', _getCurrent());
}

/* ======================
   Volunteer dashboard helpers
====================== */
function loadProfile(){
  const user = _getCurrent();
  if(!user) return;

  user.profile = user.profile || {};
  const [first, ...rest] = (user.profile.firstName || user.name || '').split(' ');

  document.getElementById('firstName').value = user.profile.firstName || first || '';
  document.getElementById('lastName').value = user.profile.lastName || rest.join(' ') || '';
  document.getElementById('city').value = user.profile.city || user.profile.town || '';
  document.getElementById('age').value = user.profile.age || '';
  document.getElementById('skills').value = (user.profile.skills || []).join(', ');
  document.getElementById('contact').value = user.profile.contact || user.email || '';
  document.getElementById('bio').value = user.profile.bio || '';

  if(user.profile.photo){
    const preview = document.getElementById('avatarPreview');
    preview.style.backgroundImage = `url(${user.profile.photo})`;
    preview.style.backgroundSize = 'cover';
    preview.textContent = '';
  }
}

function saveProfile(){
  const user = _getCurrent();
  if(!user) { alert('Ошибка: пользователь не найден. Повторно войдите.'); return; }

  user.profile = user.profile || {};
  user.profile.firstName = document.getElementById('firstName').value.trim();
  user.profile.lastName = document.getElementById('lastName').value.trim();
  user.profile.city = document.getElementById('city').value.trim();
  user.profile.age = document.getElementById('age').value;
  user.profile.skills = document.getElementById('skills').value.split(',').map(s=>s.trim()).filter(Boolean);
  user.profile.contact = document.getElementById('contact').value.trim();
  user.profile.bio = document.getElementById('bio').value.trim();

  const photoInput = document.getElementById('profilePhoto');
  if(photoInput?.dataset?.dataurl){
    user.profile.photo = photoInput.dataset.dataurl;
  }

  let users = _getUsers();
  users = users.map(u => u.email === user.email ? user : u);
  _setUsers(users);
  _setCurrent(user);
  alert('Профиль сохранён.');
}

/* ---------- Рендер проектов ---------- */
function renderProjects(searchTerm='', skillFilter=''){
  const list = document.getElementById('projectsList');
  if(!list) return;
  list.innerHTML = '';

  let projects = JSON.parse(localStorage.getItem('projects') || '[]');
  if(!projects || projects.length === 0){
    projects = [
      { id:'p1', title:'Помощь в приюте', organizer:'AnimalCare', date:'2025-11-12', reward:'Сертификат', skills:['работа с животными','организация'], seats:5, applicants:[], status:'open', desc:'Уход за животными и выгул.'},
      { id:'p2', title:'Уборка парка', organizer:'GreenWorld', date:'2025-11-20', reward:'Опыт', skills:['экология','физическая работа'], seats:10, applicants:[], status:'open', desc:'Сбор мусора и посадка деревьев.'}
    ];
    localStorage.setItem('projects', JSON.stringify(projects));
  }

  const term = (searchTerm || '').toLowerCase();

  projects.filter(p => {
    const inSearch = !term || ((p.title + p.desc + p.organizer + (p.skills||[]).join(' ') + p.date).toLowerCase().includes(term));
    const inSkill = !skillFilter || (p.skills||[]).map(s=>s.toLowerCase()).includes(skillFilter.toLowerCase());
    return inSearch && inSkill;
  }).forEach(p => {
    const el = document.createElement('div');
    el.className = 'vacancy';
    el.innerHTML = `
      <div style="display:flex;justify-content:space-between;align-items:start">
        <div>
          <strong>${escapeHtml(p.title)}</strong>
          <div class="small-muted">${escapeHtml(p.organizer)} • ${escapeHtml(p.date)}</div>
        </div>
        <div style="text-align:right">
          <div class="pill">Мест: ${p.seats || '-'}</div>
          <div style="font-size:13px;color:${p.status==='open'?'#16a34a':'#ef4444'};font-weight:600">${p.status==='open'?'Открыта':'Закрыта'}</div>
        </div>
      </div>
      <p style="margin:8px 0">${escapeHtml(p.desc || '')}</p>
      <div style="display:flex;gap:8px;align-items:center">
        <button class="btn" data-id="${p.id}" onclick="applyToProject('${p.id}')">Откликнуться</button>
        <div class="small-muted">Навыки: ${(p.skills||[]).join(', ')}</div>
      </div>
    `;
    list.appendChild(el);
  });
}

function escapeHtml(s){
  if(!s) return '';
  return String(s).replace(/[&<>\"]/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
}

/* ---------- Отклик на проект ---------- */
function applyToProject(projectId){
  const user = _getCurrent();
  if(!user){ alert('Пожалуйста, войдите.'); window.location.href='login.html'; return; }

  let projects = JSON.parse(localStorage.getItem('projects') || '[]');
  const project = projects.find(p => p.id === projectId);
  if(!project){ alert('Проект не найден'); return; }
  if(project.status !== 'open'){ alert('Эта вакансия закрыта.'); return; }

  project.applicants = project.applicants || [];
  if(project.applicants.includes(user.email)){ alert('Вы уже откликались.'); return; }

  project.applicants.push(user.email);
  projects = projects.map(p => p.id === projectId ? project : p);
  localStorage.setItem('projects', JSON.stringify(projects));

  let users = _getUsers();
  users = users.map(u => {
    if(u.email === user.email){
      u.applied = u.applied || [];
      u.applied.push(projectId);
      user.applied = u.applied;
    }
    return u;
  });
  _setUsers(users);
  _setCurrent(user);

  alert('Отклик отправлен! Организатор увидит ваш профиль.');
  renderProjects(document.getElementById('searchProject')?.value || '', document.getElementById('filterSkill')?.value || '');
}
/* ======================
   Organizer Dashboard Logic
   ====================== */

// открыть форму создания вакансии
function openCreateVacancyForm(){
  const title = prompt("Название проекта:");
  if(!title) return;

  const desc = prompt("Описание:");
  const date = prompt("Дата (например 2025-11-21):");
  const seats = parseInt(prompt("Количество мест:"), 10) || 0;
  const skills = prompt("Навыки (через запятую):")?.split(',').map(s=>s.trim()).filter(Boolean) || [];

  const user = _getCurrent();
  if(!user){ alert("Ошибка: перезайдите."); return; }
  if(user.role !== 'organizer'){ alert("Только организатор может создавать вакансии."); return; }

  const newProj = {
    id: Date.now().toString(36),
    title,
    desc,
    date,
    seats,
    skills,
    organizer: user.name,
    organizerEmail: user.email,
    applicants: [],
    status: "open"
  };

  const projects = JSON.parse(localStorage.getItem('projects')||'[]');
  projects.push(newProj);
  localStorage.setItem('projects', JSON.stringify(projects));

  alert("Вакансия успешно создана!");
  renderOrganizerProjects();
}


// показать вакансии, созданные организатором
function renderOrganizerProjects(){
  const user = _getCurrent();
  if(!user) return;

  const projects = JSON.parse(localStorage.getItem('projects')||'[]')
    .filter(p => p.organizerEmail === user.email);

  const list = document.getElementById('vacancyList');
  if(!list) return;

  if(projects.length === 0){
    list.innerHTML = "<p class='small-muted'>Вы ещё не создавали вакансий.</p>";
    return;
  }
  
  list.innerHTML = projects.map(p => `
    <div class="project-card" style="border:1px solid var(--border); padding:12px; border-radius:8px; margin-bottom:12px;">
      <div style="display:flex; justify-content:space-between; align-items:center;">
        <div>
          <strong>${p.title}</strong><br>
          <span class="small-muted">${p.date} • ${p.time}</span>
        </div>
        <button class="ghost" onclick="toggleDetails('${p.id}')">Подробнее</button>
      </div>

      <div id="details-${p.id}" style="display:none; margin-top:10px; border-top:1px solid var(--border); padding-top:10px;">
        <p><strong>Описание:</strong> ${p.description}</p>
        <p><strong>Место:</strong> ${p.place}</p>
        <p><strong>Награда / бонусы:</strong> ${p.reward}</p>
        <p><strong>Навыки:</strong> ${p.skills}</p>
        <p><strong>Мест:</strong> ${p.seats}</p>
        <p><strong>Контакты:</strong> ${p.contacts}</p>

        <button class="btn small" style="margin-top:10px;" onclick="viewApplicants('${p.id}')">
          Смотреть отклики
        </button>
      </div>
    </div>
  `).join('');
}

  list.innerHTML = "";
  projects.forEach(p=>{
    const el = document.createElement('div');
    el.className = 'vacancy';
    el.innerHTML = `
      <strong>${escapeHtml(p.title)}</strong>
      <div class="small-muted">${escapeHtml(p.date)}</div>
      <p>${escapeHtml(p.desc)}</p>
      <div class="small-muted">Навыки: ${(p.skills||[]).join(', ')}</div>
      <button class="btn" onclick="viewApplicants('${p.id}')">Смотреть отклики (${p.applicants?.length || 0})</button>
    `;
    list.appendChild(el);
  });


// показать отклики
function viewApplicants(projectId){
  const projects = JSON.parse(localStorage.getItem('projects')||'[]');
  const project = projects.find(p => p.id === projectId);
  if(!project) return;

  const responses = document.getElementById('responsesList');
  if(!responses) return;

  if(!project.applicants || project.applicants.length === 0){
    responses.innerHTML = "<p class='small-muted'>Пока нет откликов.</p>";
    return;
  }

  const users = _getUsers();
  responses.innerHTML = "";

  project.applicants.forEach(email=>{
    const u = users.find(x=>x.email===email);
    const el = document.createElement('div');
    el.className = 'vacancy';
    el.innerHTML = `
      <strong>${escapeHtml(u.name)}</strong>
      <p class="small-muted">${escapeHtml(u.email)}</p>
      <p>${u.profile?.bio || 'Без описания'}</p>
    `;
    responses.appendChild(el);
  });
}


// запуск при загрузке dashboard-org.html
function initOrganizerDashboard(){
  displayUserName('userName');
  renderOrganizerProjects();
  viewApplicants(null); // очищает список откликов на старте
}
function loadOrganizerProfile(){
  const user = _getCurrent();
  if(!user) return;

  user.org = user.org || {};

  document.getElementById('orgName').value = user.org.name || user.name;
  document.getElementById('orgCity').value = user.org.city || '';
  document.getElementById('orgInfo').value = user.org.info || '';
  document.getElementById('orgContacts').value = user.org.contacts || user.email;
}

function saveOrganizerProfile(){
  const user = _getCurrent();
  if(!user) return alert("Ошибка. Войдите снова.");

  user.org = {
    name: document.getElementById('orgName').value.trim(),
    city: document.getElementById('orgCity').value.trim(),
    info: document.getElementById('orgInfo').value.trim(),
    contacts: document.getElementById('orgContacts').value.trim()
  };

  const users = _getUsers().map(u => u.email === user.email ? user : u);
  _setUsers(users);
  _setCurrent(user);

  alert("Сохранено!");
}

function createProject(){
  const user = _getCurrent();
  const p = {
    id: Date.now().toString(36),
    title: projTitle.value.trim(),
    desc: projDesc.value.trim(),
    date: projDate.value,
    time: projTime.value.trim(),
    place: projPlace.value.trim(),
    reward: projReward.value.trim(),
    skills: projSkills.value.split(',').map(s=>s.trim()).filter(Boolean),
    seats: +projSeats.value || 0,
    organizer: user.org?.name || user.name,
    organizerEmail: user.email,
    applicants: [],
    status: "open"
  };

  const projects = JSON.parse(localStorage.getItem('projects')||'[]');
  projects.push(p);
  localStorage.setItem('projects', JSON.stringify(projects));

  renderOrganizerProjects();
  alert("Вакансия создана!");
}
/* ==========================
   Organizer: navigation, theme, projects (create/delete/toggle)
   Вставь этот блок в конец script.js
   ========================== */

// Навигация с кнопки "Назад"
function goToOrganizerDashboard(){
  // гарантированно переходим в файл в той же папке
  window.location.href = 'dashboard-organizer.html';
}

/* ===== Тема: light/dark (сохранение) ===== */
function applySavedTheme(){
  const t = localStorage.getItem('volun_theme') || 'light';
  if(t === 'dark'){
    document.body.classList.add('dark-theme');
    document.body.classList.remove('light-theme');
  } else {
    document.body.classList.add('light-theme');
    document.body.classList.remove('dark-theme');
  }
}
function toggleTheme(){
  const isDark = document.body.classList.contains('dark-theme');
  if(isDark){
    document.body.classList.remove('dark-theme');
    document.body.classList.add('light-theme');
    localStorage.setItem('volun_theme','light');
  } else {
    document.body.classList.remove('light-theme');
    document.body.classList.add('dark-theme');
    localStorage.setItem('volun_theme','dark');
  }
}

/* ===== Создание проекта — теперь с валидацией обязательных полей ===== */
function createProject(){
  const user = _getCurrent();
  if(!user || user.role !== 'organizer'){ alert('Требуется вход как организатор'); return; }

  const title = (document.getElementById('projTitle')||{}).value?.trim();
  const desc  = (document.getElementById('projDesc')||{}).value?.trim();
  const date  = (document.getElementById('projDate')||{}).value;
  const time  = (document.getElementById('projTime')||{}).value?.trim();
  const place = (document.getElementById('projPlace')||{}).value?.trim();
  const reward= (document.getElementById('projReward')||{}).value?.trim();
  const skills= (document.getElementById('projSkills')||{}).value?.split(',').map(s=>s.trim()).filter(Boolean);
  const seats = parseInt((document.getElementById('projSeats')||{}).value, 10) || 0;
  const contacts = (document.getElementById('projContacts')||{}).value?.trim() || user.email || '';

  // обязательные поля: title, date, time, place
  if(!title || !date || !time || !place){
    alert('Пожалуйста, заполните обязательные поля: название, дата, время, адрес.');
    return;
  }

  const newProj = {
    id: Date.now().toString(36),
    title, desc, date, time, place, reward, skills, seats,
    organizer: user.org?.name || user.name,
    organizerEmail: user.email,
    contacts,
    applicants: [],
    status: 'open'
  };

  const projects = JSON.parse(localStorage.getItem('projects')||'[]');
  projects.push(newProj);
  localStorage.setItem('projects', JSON.stringify(projects));

  // очистим форму (удобство)
  ['projTitle','projDesc','projDate','projTime','projPlace','projReward','projSkills','projSeats','projContacts'].forEach(id=>{
    const el = document.getElementById(id);
    if(el) el.value = '';
  });

  renderOrganizerProjects();
  alert('Вакансия создана!');
}

/* ===== Рендер вакансий организатора с кнопками (удалить, стоп/запуск, смотреть отклики) ===== */
function renderOrganizerProjects(){
  const user = _getCurrent();
  if(!user) return;

  const projects = JSON.parse(localStorage.getItem('projects')||'[]')
  .filter(p => p.organizerEmail === user.email);

  const list = document.getElementById('vacancyList');
  if(!list) return;
  if(projects.length === 0){
    list.innerHTML = '<div class="small-muted">Вы ещё не создавали вакансий.</div>';
    return;
  }

  list.innerHTML = '';
  my.forEach(p=>{
    const div = document.createElement('div');
    div.className = 'vacancy';
    div.innerHTML = `
      <div style="display:flex;justify-content:space-between;align-items:start;gap:10px">
        <div style="flex:1">
          <strong>${escapeHtml(p.title)}</strong>
          <div class="small-muted">${escapeHtml(p.date)} ${escapeHtml(p.time)} • ${escapeHtml(p.place)}</div>
          <p style="margin:8px 0">${escapeHtml(p.desc || '')}</p>
          <div class="small-muted">Контакты: ${escapeHtml(p.contacts || '')}</div>
          <div class="small-muted">Навыки: ${(p.skills||[]).join(', ')}</div>
        </div>

        <div style="text-align:right;display:flex;flex-direction:column;gap:8px;align-items:flex-end">
          <div class="pill" style="background:${p.status==='open'?'#dcfce7':'#fee2e2'};color:${p.status==='open'?'#166534':'#991b1b'}">${p.status==='open'?'Открыта':'Закрыта'}</div>
          <div class="small-muted">Мест: ${p.seats||0}</div>
          <div style="display:flex;gap:8px;margin-top:8px">
            <button class="btn" onclick="viewApplicants('${p.id}')">Отклики (${(p.applicants||[]).length})</button>
            <button class="ghost" onclick="toggleProjectStatus('${p.id}')">${p.status==='open'?'Закрыть':'Открыть'}</button>
            <button class="ghost" onclick="deleteProject('${p.id}')">Удалить</button>
          </div>
        </div>
      </div>
    `;
    list.appendChild(div);
  });
}

/* ===== Удаление вакансии ===== */
function deleteProject(projectId){
  if(!confirm('Удалить вакансию окончательно?')) return;
  let projects = JSON.parse(localStorage.getItem('projects')||'[]');
  projects = projects.filter(p => p.id !== projectId);
  localStorage.setItem('projects', JSON.stringify(projects));
  renderOrganizerProjects();
}

/* ===== Переключение статуса (open/closed) ===== */
function toggleProjectStatus(projectId){
  let projects = JSON.parse(localStorage.getItem('projects')||'[]');
  const idx = projects.findIndex(p => p.id === projectId);
  if(idx === -1) return;
  projects[idx].status = projects[idx].status === 'open' ? 'closed' : 'open';
  localStorage.setItem('projects', JSON.stringify(projects));
  renderOrganizerProjects();
}

/* ===== Инициализация dashboard организатора: тема + рендер ===== */
function initOrganizerDashboard(){
  applySavedTheme();
  displayUserName('userName');
  renderOrganizerProjects();
  // очистим список откликов (если был)
  const resp = document.getElementById('responsesList');
  if(resp) resp.innerHTML = '<div class="small-muted">Выберите вакансию, чтобы увидеть отклики.</div>';
}
function toggleProjectDetails(id){
  const box = document.getElementById('details-'+id);
  if(!box) return;
  box.style.display = box.style.display === 'none' ? 'block' : 'none';
}
