const home = user => location.href = user.role === 'SELLER' ? '../seller/dashboard.html' : '../buyer/index.html';

function checkMatch(data) {
  if (data.get('password') !== data.get('confirmPassword')) throw new Error('The passwords do not match');
}

if (PAGE === 'register' && new URLSearchParams(location.search).get('role') === 'SELLER') $('[name=role]').value = 'SELLER';

if (PAGE === 'login' || PAGE === 'register') {
  onSubmit($('form'), async data => {
    if (PAGE === 'register') checkMatch(data);
    const session = await api('/auth/' + PAGE, { method: 'POST', body: Object.fromEntries(data) });
    if (PAGE === 'register' && !session?.token) { location.href = 'login.html'; return; }
    saveSession(session);
    home(session.user);
  });
}

if (PAGE === 'forgot') {
  onSubmit($('#forgot'), async data => {
    await api('/auth/forgot-password', { method: 'POST', body: Object.fromEntries(data) });
    showMessage('If that email has an account, a reset link is on its way.', true);
  });
}

if (PAGE === 'reset') {
  onSubmit($('#reset'), async data => {
    checkMatch(data);
    const token = new URLSearchParams(location.search).get('token');
    await api('/auth/reset-password', { method: 'POST', body: { token, password: data.get('password') } });
    showMessage('Password saved. You can now log in.', true);
  });
}
