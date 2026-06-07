<script lang="ts" setup>
import type { RouteLocationNormalizedGeneric, RouteRecordRaw, RouterLink } from "vue-router"
import type { TagView } from "@/pinia/stores/tags-view"
import { useRouteListener } from "@@/composables/useRouteListener"
import { Close } from "@element-plus/icons-vue"
import path from "path-browserify"
import { usePermissionStore } from "@/pinia/stores/permission"
import { useTagsViewStore } from "@/pinia/stores/tags-view"
import ScrollPane from "./ScrollPane.vue"

const router = useRouter()

const route = useRoute()

const tagsViewStore = useTagsViewStore()

const permissionStore = usePermissionStore()

const { listenerRouteChange } = useRouteListener()

/** 标签页组件元素的引用数组 */
const tagRefs = useTemplateRef<InstanceType<typeof RouterLink>[]>("tagRefs")

/** 右键菜单 DOM 引用 */
const contextMenuRef = useTemplateRef<HTMLUListElement>("contextMenuRef")

/** 右键菜单的状态 */
const visible = ref(false)

/** 右键菜单位置是否已校正完成 */
const menuReady = ref(false)

/** 右键菜单的 top 位置 */
const top = ref(0)

/** 右键菜单的 left 位置 */
const left = ref(0)

/** 当前正在右键操作的标签页 */
const selectedTag = ref<TagView>({})

/** 判断标签页是否激活 */
function isActive(tag: TagView) {
  return tag.path === route.path
}

/** 判断标签页是否固定 */
function isAffix(tag: TagView) {
  return tag.meta?.affix
}

/** 筛选出固定标签页 */
function filterAffixTags(routes: RouteRecordRaw[], basePath = "/") {
  const tags: TagView[] = []
  routes.forEach((route) => {
    const tagPath = path.resolve(basePath, route.path)
    if (isAffix(route)) {
      tags.push({
        fullPath: tagPath,
        path: tagPath,
        name: route.name,
        meta: { ...route.meta }
      })
    }
    if (route.children) {
      const childTags = filterAffixTags(route.children, tagPath)
      tags.push(...childTags)
    }
  })
  return tags
}

/** 固定的标签页（实时计算，感知权限路由变化） */
const affixTags = computed(() => filterAffixTags(permissionStore.routes))

/** 首页兜底路径：优先取固定标签，其次取根路由的 redirect，最终兜底 "/" */
const homePath = computed(() => {
  const firstAffix = affixTags.value[0]
  if (firstAffix?.fullPath) return firstAffix.fullPath
  if (firstAffix?.path) return firstAffix.path
  const rootRoute = permissionStore.routes.find(r => r.path === "/")
  if (typeof rootRoute?.redirect === "string") return rootRoute.redirect
  return "/"
})

/** 初始化标签页 */
function initTags() {
  for (const tag of affixTags.value) {
    tag.name && tagsViewStore.addVisitedView(tag)
  }
}

/** 当权限路由加载后新增带 affix 的标签时，自动补到 visitedViews */
watch(affixTags, (tags) => {
  for (const tag of tags) {
    tag.name && tagsViewStore.addVisitedView(tag)
  }
}, { deep: true })

/** 添加标签页 */
function addTags(route: RouteLocationNormalizedGeneric) {
  if (route.name) {
    tagsViewStore.addVisitedView(route)
    tagsViewStore.addCachedView(route)
  }
}

/** 刷新当前正在右键操作的标签页 */
function refreshSelectedTag(view: TagView) {
  tagsViewStore.delCachedView(view)
  router.replace({ path: `/redirect${view.path}`, query: view.query })
}

/** 关闭当前正在右键操作的标签页 */
function closeSelectedTag(view: TagView) {
  tagsViewStore.delVisitedView(view)
  tagsViewStore.delCachedView(view)
  isActive(view) && toLastView(tagsViewStore.visitedViews, view)
}

/** 关闭其他标签页 */
function closeOthersTags() {
  const fullPath = selectedTag.value.fullPath
  if (fullPath !== route.path && fullPath !== undefined) {
    router.push(fullPath)
  }
  tagsViewStore.delOthersVisitedViews(selectedTag.value)
  tagsViewStore.delOthersCachedViews(selectedTag.value)
}

/** 关闭所有标签页 */
function closeAllTags(_view: TagView) {
  tagsViewStore.delAllVisitedViews()
  tagsViewStore.delAllCachedViews()
  const tags = affixTags.value
  if (tags.length > 0) {
    if (tags.some(tag => tag.path === route.path)) return
    const latestAffix = tags[tags.length - 1]
    const targetPath = latestAffix.fullPath ?? latestAffix.path ?? homePath.value
    router.push(targetPath)
  } else {
    router.push(homePath.value)
  }
}

/** 跳转到最后一个标签页 */
function toLastView(visitedViews: TagView[], _view: TagView) {
  if (visitedViews.length > 0) {
    const latestView = visitedViews[visitedViews.length - 1]
    const fullPath = latestView.fullPath ?? latestView.path
    if (fullPath) {
      router.push(fullPath)
      return
    }
  }
  router.push(homePath.value)
}

/** 打开右键菜单面板 */
function openMenu(tag: TagView, e: MouseEvent) {
  selectedTag.value = tag
  left.value = e.clientX + 10
  top.value = e.clientY
  menuReady.value = false
  visible.value = true
  nextTick(() => {
    const menu = contextMenuRef.value
    if (!menu) {
      menuReady.value = true
      return
    }
    const menuWidth = menu.offsetWidth
    const menuHeight = menu.offsetHeight
    const { innerWidth, innerHeight } = window
    const maxLeft = innerWidth - menuWidth
    const maxTop = innerHeight - menuHeight
    if (left.value > maxLeft) left.value = maxLeft
    if (top.value > maxTop) top.value = maxTop
    if (left.value < 0) left.value = 0
    if (top.value < 0) top.value = 0
    menuReady.value = true
  })
}

/** 关闭右键菜单面板 */
function closeMenu() {
  visible.value = false
  menuReady.value = false
}

watch(visible, (value) => {
  value ? document.body.addEventListener("click", closeMenu) : document.body.removeEventListener("click", closeMenu)
})

initTags()

// 监听路由变化
listenerRouteChange((route) => {
  addTags(route)
}, true)
</script>

<template>
  <div class="tags-view-container">
    <ScrollPane class="tags-view-wrapper" :tag-refs="tagRefs">
      <router-link
        v-for="tag in tagsViewStore.visitedViews"
        :key="tag.path"
        ref="tagRefs"
        :class="{ active: isActive(tag) }"
        class="tags-view-item"
        :to="{ path: tag.path, query: tag.query }"
        @click.middle="!isAffix(tag) && closeSelectedTag(tag)"
        @contextmenu.prevent="openMenu(tag, $event)"
      >
        {{ tag.meta?.title }}
        <el-icon v-if="!isAffix(tag)" :size="12" @click.prevent.stop="closeSelectedTag(tag)">
          <Close />
        </el-icon>
      </router-link>
    </ScrollPane>
    <ul ref="contextMenuRef" v-show="visible" class="contextmenu" :class="{ ready: menuReady }" :style="{ left: `${left}px`, top: `${top}px` }">
      <li @click="refreshSelectedTag(selectedTag)">
        刷新
      </li>
      <li v-if="!isAffix(selectedTag)" @click="closeSelectedTag(selectedTag)">
        关闭
      </li>
      <li @click="closeOthersTags">
        关闭其它
      </li>
      <li @click="closeAllTags(selectedTag)">
        关闭所有
      </li>
    </ul>
  </div>
</template>

<style lang="scss" scoped>
.tags-view-container {
  height: var(--v3-tagsview-height);
  width: 100%;
  color: var(--v3-tagsview-text-color);
  overflow: hidden;
  .tags-view-wrapper {
    .tags-view-item {
      display: inline-flex;
      align-items: center;
      justify-content: center;
      position: relative;
      cursor: pointer;
      height: 26px;
      line-height: 26px;
      border: 1px solid var(--v3-tagsview-tag-border-color);
      border-radius: var(--v3-tagsview-tag-border-radius);
      background-color: var(--v3-tagsview-tag-bg-color);
      padding: 0 8px;
      font-size: 12px;
      margin-left: 5px;
      margin-top: 4px;
      &:first-of-type {
        margin-left: 5px;
      }
      &:last-of-type {
        margin-right: 5px;
      }
      &.active {
        background-color: var(--v3-tagsview-tag-active-bg-color);
        color: var(--v3-tagsview-tag-active-text-color);
        border-color: var(--v3-tagsview-tag-active-border-color);
      }
      .el-icon {
        margin-left: 5px;
        margin-right: 1px;
        border-radius: 50%;
        &:hover {
          background-color: var(--v3-tagsview-tag-icon-hover-bg-color);
          color: var(--v3-tagsview-tag-icon-hover-color);
        }
      }
    }
  }
  .contextmenu {
    margin: 0;
    z-index: 3000;
    position: fixed;
    list-style-type: none;
    padding: 5px 0;
    border-radius: 4px;
    font-size: 12px;
    color: var(--v3-tagsview-contextmenu-text-color);
    background-color: var(--v3-tagsview-contextmenu-bg-color);
    box-shadow: var(--v3-tagsview-contextmenu-box-shadow);
    opacity: 0;
    pointer-events: none;
    transition: opacity 0.1s ease;
    &.ready {
      opacity: 1;
      pointer-events: auto;
    }
    li {
      margin: 0;
      padding: 7px 16px;
      cursor: pointer;
      &:hover {
        color: var(--v3-tagsview-contextmenu-hover-text-color);
        background-color: var(--v3-tagsview-contextmenu-hover-bg-color);
      }
    }
  }
}
</style>
