import { createRouter, createWebHistory } from 'vue-router'
import Login from '../views/login.vue'
import NotesView from '@/views/NotesView.vue'
import AppLayout from '@/layouts/AppLayout.vue'
import NotesDetailView from '@/views/NotesDetailView.vue'
import { useAuthStore } from '@/stores/auth.ts'
import NotesEditView from '@/views/NotesEditView.vue'


const router = createRouter({
  history: createWebHistory(import.meta.env.BASE_URL),
  routes: [
    {
      path: '/',
      redirect: '/login',
    },
    {
      path: '/login',
      name: 'login',
      component: Login,
    },
    {
      path: '/register',
      name: 'register',
      // 与登录路由复用同一组件，切换时保留邮箱、密码的响应式状态。
      component: Login,
    },  
    {
      path: '/app',
      component: AppLayout,
      redirect: '/app/notes',
      meta: {
        requiresAuth: true
      },
      children: [
        {
          path: 'notes',
          name: 'notes',
          component: NotesView,
        },
        {
          path: 'notes/:id',
          name: 'notes/:id',
          component: NotesDetailView,
          meta: { hideAppHeader: true },
        },
        {
          path: 'notes/:id/edit',
          name: 'note-edit',
          component: NotesEditView,
          meta: { hideAppHeader: true },
        },
      ]
    },
  ],
})

// 声明在守卫外面，每次导航都能读到同一个变量
// 将恢复会话状态的 promise 存起来
let initialSesssionCheck: Promise<void> | undefined

// 注册路由守卫的地方，穿进去的回调就是守卫本身（执行判断）
router.beforeEach(async (to) => {
  const authStore = useAuthStore()

  // 先恢复会话（如果会话还未过期），可以防止页面刷新之后，pinia 重新加载，没有用户信息跳回登录页的情况
  if (initialSesssionCheck === undefined)
    initialSesssionCheck = authStore.restoreSession()
  await initialSesssionCheck
  // 等待回调执行完后再访问 authStore.user

  if (to.meta.requiresAuth && authStore.user === null) {
    return {name: 'login', replace: true}
  }
})

export default router
