<script lang="ts" setup>
import { useFetchSelect } from "@@/composables/useFetchSelect"
import { WarningFilled } from "@element-plus/icons-vue"
import { getSelectDataApi } from "./apis/use-fetch-select"

const { loading, options, value, error, loadData } = useFetchSelect({
  api: getSelectDataApi
})
</script>

<template>
  <div class="app-container">
    <el-alert
      title="示例说明"
      type="primary"
      description="通过 composable 自动调用 api 后拿到 Select 组件需要的数据并传递给 Select 组件。可通过 loadData 手动刷新，error 用于感知接口错误，快速连续调用时已做竞态处理仅保留最新结果。"
      show-icon
    />
    <el-card v-if="error" shadow="never" class="error-card">
      <div class="error-content">
        <div class="error-info">
          <el-icon class="error-icon">
            <WarningFilled />
          </el-icon>
          <span>加载失败：{{ error.message }}</span>
        </div>
        <el-button type="primary" :loading="loading" @click="loadData">
          重试
        </el-button>
      </div>
    </el-card>
    <el-card shadow="never" v-loading="loading" class="toolbar-card">
      <template #header>
        <div class="card-header">
          <span>操作区</span>
          <el-button type="primary" :loading="loading" @click="loadData">
            刷新数据
          </el-button>
        </div>
      </template>
      <p>可快速连续点击「刷新数据」触发多次请求，验证旧请求会被取消、仅最新一次结果生效。</p>
    </el-card>
    <el-card header="Select 示例" shadow="never" v-loading="loading">
      <el-select v-model="value" filterable>
        <el-option v-for="(item, index) in options" v-bind="item" :key="index" placeholder="请选择" />
      </el-select>
    </el-card>
    <el-card header="Select V2 示例（如果数据量过多，可以选择该组件）" shadow="never" v-loading="loading">
      <el-select-v2 v-model="value" :options="options" filterable placeholder="请选择" />
    </el-card>
  </div>
</template>

<style lang="scss" scoped>
.el-alert {
  margin-bottom: 20px;
}

.el-card {
  margin-bottom: 20px;
}

.card-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
}

.toolbar-card p {
  margin: 0;
  color: var(--el-text-color-secondary);
}

.error-card {
  border-color: var(--el-color-danger-light-7);
  background-color: var(--el-color-danger-light-9);

  :deep(.el-card__body) {
    padding: 14px 20px;
  }
}

.error-content {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 16px;
}

.error-info {
  display: flex;
  align-items: center;
  gap: 8px;
  color: var(--el-color-danger);
}

.error-icon {
  font-size: 18px;
}
</style>
