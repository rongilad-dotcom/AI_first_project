const API_URL = '';
let token = localStorage.getItem('token');
let currentUser = JSON.parse(localStorage.getItem('user') || 'null');

// Check if user is logged in
function init() {
  if (token && currentUser) {
    showDashboard();
    loadActivities();
  } else {
    showAuth();
  }
  // Set default date to today
  document.getElementById('activity-date').value = new Date().toISOString().split('T')[0];
}

// API helper
async function api(endpoint, options = {}) {
  const headers = { 'Content-Type': 'application/json' };
  if (token) headers['Authorization'] = `Bearer ${token}`;

  const res = await fetch(`${API_URL}${endpoint}`, { ...options, headers });
  const data = await res.json();

  if (!res.ok) throw new Error(data.error || 'Something went wrong');
  return data;
}

// Auth
function showTab(tab) {
  document.querySelectorAll('.tab').forEach(t => t.classList.remove('active'));
  document.getElementById('login-form').classList.toggle('hidden', tab !== 'login');
  document.getElementById('register-form').classList.toggle('hidden', tab !== 'register');
  event.target.classList.add('active');
}

async function handleLogin(e) {
  e.preventDefault();
  const errorEl = document.getElementById('login-error');
  errorEl.textContent = '';

  try {
    const data = await api('/api/auth/login', {
      method: 'POST',
      body: JSON.stringify({
        email: document.getElementById('login-email').value,
        password: document.getElementById('login-password').value
      })
    });

    token = data.token;
    currentUser = data.user;
    localStorage.setItem('token', token);
    localStorage.setItem('user', JSON.stringify(currentUser));
    showDashboard();
    loadActivities();
  } catch (err) {
    errorEl.textContent = err.message;
  }
}

async function handleRegister(e) {
  e.preventDefault();
  const errorEl = document.getElementById('register-error');
  errorEl.textContent = '';

  try {
    const data = await api('/api/auth/register', {
      method: 'POST',
      body: JSON.stringify({
        username: document.getElementById('register-username').value,
        email: document.getElementById('register-email').value,
        password: document.getElementById('register-password').value
      })
    });

    token = data.token;
    currentUser = data.user;
    localStorage.setItem('token', token);
    localStorage.setItem('user', JSON.stringify(currentUser));
    showDashboard();
    loadActivities();
  } catch (err) {
    errorEl.textContent = err.message;
  }
}

function logout() {
  token = null;
  currentUser = null;
  localStorage.removeItem('token');
  localStorage.removeItem('user');
  showAuth();
}

// UI helpers
function showAuth() {
  document.getElementById('auth-section').classList.remove('hidden');
  document.getElementById('dashboard-section').classList.add('hidden');
}

function showDashboard() {
  document.getElementById('auth-section').classList.add('hidden');
  document.getElementById('dashboard-section').classList.remove('hidden');
  document.getElementById('user-greeting').textContent = `Hi, ${currentUser.username}`;
}

// Activities
async function loadActivities() {
  try {
    const activities = await api('/api/activities');
    const list = document.getElementById('activities-list');
    const noActivities = document.getElementById('no-activities');

    if (activities.length === 0) {
      list.innerHTML = '';
      noActivities.classList.remove('hidden');
      return;
    }

    noActivities.classList.add('hidden');
    list.innerHTML = activities.map(a => renderActivity(a)).join('');
  } catch (err) {
    console.error('Failed to load activities:', err);
  }
}

function renderActivity(activity) {
  const pace = (activity.duration_minutes / activity.distance_km).toFixed(2);
  const shareSection = activity.is_public
    ? `<span class="share-link">🔗 ${window.location.origin}/shared/${activity.share_token}</span>
       <button class="btn btn-small btn-secondary" onclick="unshareActivity(${activity.id})">Make Private</button>`
    : `<button class="btn btn-small btn-secondary" onclick="shareActivity(${activity.id})">Share</button>`;

  return `
    <div class="activity-item">
      <div class="activity-top">
        <div>
          <div class="activity-title">${escapeHtml(activity.title)}</div>
          <div class="activity-date">📅 ${activity.date}</div>
        </div>
      </div>
      <div class="activity-stats">
        <div class="stat">
          <span class="stat-value">${activity.distance_km}</span>
          <span class="stat-label">km</span>
        </div>
        <div class="stat">
          <span class="stat-value">${activity.duration_minutes}</span>
          <span class="stat-label">min</span>
        </div>
        <div class="stat">
          <span class="stat-value">${pace}</span>
          <span class="stat-label">min/km</span>
        </div>
      </div>
      ${activity.notes ? `<p class="activity-notes">📝 ${escapeHtml(activity.notes)}</p>` : ''}
      <div class="activity-actions">
        ${shareSection}
        <button class="btn btn-small btn-danger" onclick="deleteActivity(${activity.id})">Delete</button>
      </div>
    </div>
  `;
}

async function handleAddActivity(e) {
  e.preventDefault();

  try {
    await api('/api/activities', {
      method: 'POST',
      body: JSON.stringify({
        title: document.getElementById('activity-title').value,
        distance_km: parseFloat(document.getElementById('activity-distance').value),
        duration_minutes: parseInt(document.getElementById('activity-duration').value),
        date: document.getElementById('activity-date').value,
        notes: document.getElementById('activity-notes').value
      })
    });

    // Reset form
    document.getElementById('activity-form').reset();
    document.getElementById('activity-date').value = new Date().toISOString().split('T')[0];
    loadActivities();
  } catch (err) {
    alert(err.message);
  }
}

async function deleteActivity(id) {
  if (!confirm('Delete this activity?')) return;

  try {
    await api(`/api/activities/${id}`, { method: 'DELETE' });
    loadActivities();
  } catch (err) {
    alert(err.message);
  }
}

async function shareActivity(id) {
  try {
    await api(`/api/activities/${id}/share`, { method: 'POST' });
    loadActivities();
  } catch (err) {
    alert(err.message);
  }
}

async function unshareActivity(id) {
  try {
    await api(`/api/activities/${id}/unshare`, { method: 'POST' });
    loadActivities();
  } catch (err) {
    alert(err.message);
  }
}

function escapeHtml(text) {
  const div = document.createElement('div');
  div.textContent = text;
  return div.innerHTML;
}

// Initialize
init();
