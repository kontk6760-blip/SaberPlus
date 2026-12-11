window.authClient = window.saberClient;

const loginForm = document.getElementById('loginForm');
const loginMessage = document.getElementById('loginMessage');

async function verifyAdmin(user) {
  const {data,error} = await window.authClient
    .from('admins').select('user_id')
    .eq('user_id',user.id).maybeSingle();

  if (error || !data) {
    await window.authClient.auth.signOut();
    loginMessage.textContent =
      'هذا الحساب لا يملك صلاحية المدير.';
    return;
  }

  document.getElementById('loginScreen').style.display = 'none';
  document.getElementById('adminLayout').style.display = 'flex';

  if (window.loadAdminProducts) await window.loadAdminProducts();
  if (window.loadAdminOrders) await window.loadAdminOrders();
}

loginForm.addEventListener('submit', async event => {
  event.preventDefault();
  loginMessage.textContent = 'جارٍ التحقق...';

  const {data,error} = await window.authClient.auth.signInWithPassword({
    email:document.getElementById('loginEmail').value.trim(),
    password:document.getElementById('loginPassword').value
  });

  if (error) {
    loginMessage.textContent = 'تعذر تسجيل الدخول. تحقق من بياناتك.';
    return;
  }
  await verifyAdmin(data.user);
});

window.authClient.auth.getSession().then(({data}) => {
  if (data.session) verifyAdmin(data.session.user);
});
