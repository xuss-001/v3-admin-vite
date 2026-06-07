import { useRouteListener } from "@@/composables/useRouteListener"
import { DeviceEnum } from "@@/constants/app-key"
import { debounce } from "lodash-es"
import { useAppStore } from "@/pinia/stores/app"

/** 参考 Bootstrap 的响应式设计将最大移动端宽度设置为 992 */
const MAX_MOBILE_WIDTH = 992

/** 用于判断当前设备是否为移动端 */
function isMobile() {
  const rect = document.body.getBoundingClientRect()
  return rect.width - 1 < MAX_MOBILE_WIDTH
}

/** 模块级共享的 resize 处理函数，只创建一次 debounce */
const resizeHandler = debounce(() => {
  if (document.hidden) return
  const appStore = useAppStore()
  const _isMobile = isMobile()
  appStore.toggleDevice(_isMobile ? DeviceEnum.Mobile : DeviceEnum.Desktop)
  _isMobile && appStore.closeSidebar(true)
}, 100)

let resizeListenerCount = 0

/**
 * @name 浏览器宽度变化 Composable
 * @description 根据浏览器宽度变化，变换 Layout 布局
 */
export function useResize() {
  const appStore = useAppStore()

  const { listenerRouteChange } = useRouteListener()

  // 监听路由变化，根据设备类型调整布局
  listenerRouteChange(() => {
    if (appStore.device === DeviceEnum.Mobile && appStore.sidebar.opened) {
      appStore.closeSidebar(false)
    }
  })

  // 在组件挂载前添加窗口大小变化事件监听器
  onBeforeMount(() => {
    if (resizeListenerCount === 0) {
      window.addEventListener("resize", resizeHandler)
    }
    resizeListenerCount++
  })

  // 在组件挂载后根据窗口大小判断设备类型并调整布局
  onMounted(() => {
    if (isMobile()) {
      appStore.toggleDevice(DeviceEnum.Mobile)
      appStore.closeSidebar(true)
    }
  })

  // 在组件卸载前移除窗口大小变化事件监听器
  onBeforeUnmount(() => {
    resizeListenerCount--
    if (resizeListenerCount === 0) {
      resizeHandler.cancel()
      window.removeEventListener("resize", resizeHandler)
    }
  })
}
