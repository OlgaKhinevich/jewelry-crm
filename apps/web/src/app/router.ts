import { createRouter, createWebHistory } from 'vue-router'
import MainLayout from '../layouts/MainLayout.vue'

const router = createRouter({
  history: createWebHistory(),
  routes: [
    {
      path: '/',
      component: MainLayout,
      children: [
        { path: '', redirect: '/materials' },
        { path: 'materials', component: () => import('../pages/MaterialsPage.vue') },
        { path: 'purchases', component: () => import('../pages/PurchasesPage.vue') },
        { path: 'purchases/new', component: () => import('../pages/PurchaseDetailPage.vue') },
        { path: 'purchases/:id', component: () => import('../pages/PurchaseDetailPage.vue') },
        { path: 'product-templates', component: () => import('../pages/ProductTemplatesPage.vue') },
        { path: 'product-templates/new', component: () => import('../pages/ProductTemplateDetailPage.vue') },
        { path: 'product-templates/:id', component: () => import('../pages/ProductTemplateDetailPage.vue') },
        { path: 'products', component: () => import('../pages/ProductsPage.vue') },
        { path: 'products/new', component: () => import('../pages/ProductDetailPage.vue') },
        { path: 'products/:id', component: () => import('../pages/ProductDetailPage.vue') },
        { path: 'sales', component: () => import('../pages/SalesPage.vue') },
        { path: 'sales/new', component: () => import('../pages/SaleDetailPage.vue') },
        { path: 'sales/:id', component: () => import('../pages/SaleDetailPage.vue') },
      ],
    },
  ],
})

export default router