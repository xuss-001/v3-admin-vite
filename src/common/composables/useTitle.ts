/** 项目标题 */
const VITE_APP_TITLE = import.meta.env.VITE_APP_TITLE ?? "V3 Admin Vite"

/** 动态标题 */
const dynamicTitle = ref<string>("")

let titleWatchStop: (() => void) | null = null

function ensureTitleWatch() {
  if (titleWatchStop) return
  titleWatchStop = watch(dynamicTitle, (value, oldValue) => {
    if (document && value !== oldValue) {
      document.title = value
    }
  })
  getCurrentScope()?.cleanups.push(() => {
    titleWatchStop?.()
    titleWatchStop = null
  })
}

/** 设置标题 */
function setTitle(title?: string) {
  ensureTitleWatch()
  dynamicTitle.value = title ? `${VITE_APP_TITLE} | ${title}` : VITE_APP_TITLE
}

/** 标题 Composable */
export function useTitle() {
  ensureTitleWatch()
  return { setTitle }
}
