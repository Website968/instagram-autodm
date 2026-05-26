const SUPABASE_URL = 'YOUR_PROJECT_URL';
const SUPABASE_KEY = 'YOUR_ANON_KEY';
const sb = supabase.createClient(SUPABASE_URL, SUPABASE_KEY);

// Redirect if not logged in
sb.auth.getSession().then(({ data }) => {
  if (!data.session) window.location.href = 'index.html';
  else { loadAccount(); loadRules(); }
});

async function logout() {
  await sb.auth.signOut();
  window.location.href = 'index.html';
}

// --- Instagram connection ---
function connectInstagram() {
  // Replace with your Facebook App ID
  const APP_ID = 'YOUR_FB_APP_ID';
  const REDIRECT = encodeURIComponent(window.location.origin + '/dashboard.html');
  const SCOPES = 'instagram_basic,instagram_manage_comments,instagram_manage_messages,pages_show_list';
  window.location.href =
    `https://www.facebook.com/dialog/oauth?client_id=${APP_ID}&redirect_uri=${REDIRECT}&scope=${SCOPES}&response_type=code`;
}

async function loadAccount() {
  const { data: { user } } = await sb.auth.getUser();
  const { data } = await sb.from('accounts').select('ig_username').eq('user_id', user.id).single();
  const el = document.getElementById('ig-status');
  if (data?.ig_username) el.textContent = '✓ Connected: @' + data.ig_username;
}

// --- Rules ---
async function addRule() {
  const keyword = document.getElementById('keyword').value.trim();
  const dm_message = document.getElementById('dm-msg').value.trim();
  if (!keyword || !dm_message) return alert('Fill in both fields.');

  const { data: { user } } = await sb.auth.getUser();
  await sb.from('rules').insert({ user_id: user.id, keyword, dm_message });
  document.getElementById('keyword').value = '';
  document.getElementById('dm-msg').value = '';
  loadRules();
}

async function loadRules() {
  const { data: { user } } = await sb.auth.getUser();
  const { data } = await sb.from('rules').select('*').eq('user_id', user.id).order('created_at', { ascending: false });
  const list = document.getElementById('rules-list');
  if (!data?.length) { list.innerHTML = '<p class="sub">No rules yet.</p>'; return; }

  list.innerHTML = data.map(r => `
    <div class="rule-row">
      <div>
        <span class="badge">keyword: ${r.keyword}</span>
        <p class="sub">${r.dm_message}</p>
      </div>
      <div style="display:flex;gap:8px;align-items:center">
        <label class="switch">
          <input type="checkbox" ${r.is_active ? 'checked' : ''} onchange="toggleRule('${r.id}', this.checked)">
          <span class="slider"></span>
        </label>
        <button class="small danger" onclick="deleteRule('${r.id}')">✕</button>
      </div>
    </div>
  `).join('');
}

async function toggleRule(id, active) {
  await sb.from('rules').update({ is_active: active }).eq('id', id);
}

async function deleteRule(id) {
  if (!confirm('Delete this rule?')) return;
  await sb.from('rules').delete().eq('id', id);
  loadRules();
}