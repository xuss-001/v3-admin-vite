import { getCurrentUserApi } from "@@/apis/users"
import { setToken as _setToken, getToken, removeToken } from "@@/utils/local-storage"
import { pinia } from "@/pinia"
import { resetRouter, router } from "@/router"
import { routerConfig } from "@/router/config"
import { usePermissionStore } from "./permission"
import { useTagsViewStore } from "./tags-view"

export const useUserStore = defineStore("user", () => {
  const token = ref<string>(getToken() || "")

  const roles = ref<string[]>([])

  const username = ref<string>("")

  const tagsViewStore = useTagsViewStore()

  const permissionStore = usePermissionStore()

  // 设置 Token
  const setToken = (value: string) => {
    _setToken(value)
    token.value = value
  }

  // 获取用户详情
  const getInfo = async () => {
    const { data } = await getCurrentUserApi()
    username.value = data.username
    // 验证返回的 roles 是否为一个非空数组，否则塞入一个没有任何作用的默认角色，防止路由守卫逻辑进入无限循环
    roles.value = data.roles?.length > 0 ? data.roles : routerConfig.defaultRoles
  }

  // 模拟角色变化
  const changeRoles = (role: string) => {
    const newToken = `token-${role}`
    // 先清旧 token，再清内存状态（与 logout 顺序一致），最后设新 token
    removeToken()
    roles.value = []
    username.value = ""
    resetRouter()
    resetTagsView()
    permissionStore.resetRoutes()
    setToken(newToken)
    // 跳转到首页，让路由守卫自动拉取新角色的信息和权限路由
    router.replace("/")
  }

  // 登出
  const logout = () => {
    removeToken()
    token.value = ""
    roles.value = []
    username.value = ""
    resetRouter()
    resetTagsView()
    permissionStore.resetRoutes()
  }

  // 重置 Token（登出的别名，保持接口兼容）
  const resetToken = () => {
    logout()
  }

  // 重置 Visited Views 和 Cached Views（无论是否开启缓存，登出时必须清空）
  const resetTagsView = () => {
    tagsViewStore.delAllVisitedViews()
    tagsViewStore.delAllCachedViews()
  }

  return { token, roles, username, setToken, getInfo, changeRoles, logout, resetToken }
})

/**
 * @description 在 SPA 应用中可用于在 pinia 实例被激活前使用 store
 * @description 在 SSR 应用中可用于在 setup 外使用 store
 */
export function useUserStoreOutside() {
  return useUserStore(pinia)
}
