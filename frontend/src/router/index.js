import { createRouter, createWebHistory } from 'vue-router';
import UserQuery from '../views/UserQuery.vue';
import AdminLogin from '../views/AdminLogin.vue';
import AdminDashboard from '../views/AdminDashboard.vue';
import { getToken } from '../auth';

function requireToken(to, from, next) {
  const token = getToken();
  if (!token) return next({ name: 'admin-login' });
  return next();
}

const router = createRouter({
  history: createWebHistory(),
  routes: [
    { path: '/', name: 'user-query', component: UserQuery },
    { path: '/admin/login', name: 'admin-login', component: AdminLogin },
    { path: '/admin', name: 'admin-dashboard', component: AdminDashboard, beforeEnter: requireToken },
  ],
});

export default router;

