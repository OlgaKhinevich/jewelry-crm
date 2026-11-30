<template>
  <div class="layout">
    <aside class="sidebar">
      <h2 class="logo">Jewelry CRM</h2>
        <nav>
            <RouterLink to="/materials">Материалы</RouterLink>
            <RouterLink to="/purchases">Закупки</RouterLink>
            <RouterLink to="/products">Изделия</RouterLink>
            <RouterLink to="/product-templates">Шаблоны изделий</RouterLink>
            <RouterLink to="/sales">Продажи</RouterLink>
        </nav>
    </aside>

    <main class="content">
      <router-view />
    </main>
  </div>
</template>

<style scoped>
.layout {
  display: flex;
  min-height: 100vh;
}

.sidebar {
  width: 220px;
  padding: 20px;
  border-right: 1px solid #e5e7eb;
  background: #fff;
}

.logo {
  margin: 0 0 20px;
  font-size: 20px;
}

nav {
  display: flex;
  flex-direction: column;
  gap: 8px;
}

nav a {
  padding: 8px 10px;
  border-radius: 8px;
  text-decoration: none;
  color: #374151;
}

nav a.router-link-active {
  background: #f3f4f6;
  font-weight: 600;
}

.content {
  flex: 1;
  padding: 24px;
}
</style>