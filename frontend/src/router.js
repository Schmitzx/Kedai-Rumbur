import { createRouter, createWebHistory } from 'vue-router';
import { state } from './lib/store';

const routes = [
  { path: '/login', name: 'login', component: () => import('./views/LoginView.vue') },
  {
    path: '/', component: () => import('./components/AppLayout.vue'),
    children: [
      { path: '', redirect: () => (state.user?.role === 'owner' ? '/dashboard' : '/pos') },
      { path: 'dashboard', component: () => import('./views/DashboardView.vue'), meta: { owner: true } },
      { path: 'pos', component: () => import('./views/PosView.vue') },
      { path: 'inventory', component: () => import('./views/InventoryView.vue') },
      { path: 'bom', component: () => import('./views/BomView.vue'), meta: { owner: true } },
      { path: 'menu', component: () => import('./views/MenuAdminView.vue'), meta: { owner: true } },
      { path: 'reports', component: () => import('./views/ReportsView.vue'), meta: { owner: true } },
    ],
  },
  { path: '/:pathMatch(.*)*', redirect: '/' },
];

const router = createRouter({ history: createWebHistory(), routes });

router.beforeEach((to) => {
  if (to.name !== 'login' && !state.user) return '/login';
  if (to.name === 'login' && state.user) return '/';
  if (to.meta.owner && state.user?.role !== 'owner') return '/pos';
});

export default router;
