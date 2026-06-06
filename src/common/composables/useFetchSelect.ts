type OptionValue = string | number

/** Select 需要的数据格式 */
interface SelectOption {
  value: OptionValue
  label: string
  disabled?: boolean
}

/** 接口响应格式 */
type ApiData = ApiResponseData<SelectOption[]>

/** 入参格式，暂时只需要传递 api 函数即可 */
interface FetchSelectProps {
  api: () => Promise<ApiData>
}

/** 下拉选择器 Composable */
export function useFetchSelect(props: FetchSelectProps) {
  const { api } = props

  const loading = ref<boolean>(false)

  const options = ref<SelectOption[]>([])

  const value = ref<OptionValue>("")

  const error = ref<Error | null>(null)

  let isUnmounted = false
  let requestId = 0

  const loadData = () => {
    const currentId = ++requestId
    loading.value = true
    options.value = []
    error.value = null
    api()
      .then((res) => {
        if (isUnmounted) return
        if (currentId !== requestId) return
        options.value = res.data
      })
      .catch((err) => {
        if (isUnmounted) return
        if (currentId !== requestId) return
        error.value = err
      })
      .finally(() => {
        if (isUnmounted) return
        if (currentId !== requestId) return
        loading.value = false
      })
  }

  onMounted(() => {
    loadData()
  })

  onBeforeUnmount(() => {
    isUnmounted = true
  })

  return { loading, options, value, error, loadData }
}
