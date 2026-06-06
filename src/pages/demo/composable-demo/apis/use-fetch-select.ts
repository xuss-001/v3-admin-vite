/** 模拟接口响应数据 */
const SELECT_RESPONSE_DATA = {
  code: 0,
  data: [
    {
      label: "苹果",
      value: 1
    },
    {
      label: "香蕉",
      value: 2
    },
    {
      label: "橘子",
      value: 3,
      disabled: true
    }
  ],
  message: "获取 Select 数据成功"
}

const ERROR_MESSAGE = "接口发生错误"

/** 模拟接口 */
export function getSelectDataApi(signal?: AbortSignal) {
  return new Promise<typeof SELECT_RESPONSE_DATA>((resolve, reject) => {
    const timer = setTimeout(() => {
      if (Math.random() < 0.8) {
        // 模拟接口调用成功
        resolve(SELECT_RESPONSE_DATA)
      } else {
        // 模拟接口调用出错
        const err = new Error(ERROR_MESSAGE)
        ElMessage.error(ERROR_MESSAGE)
        reject(err)
      }
    }, 2000)

    signal?.addEventListener("abort", () => {
      clearTimeout(timer)
      reject(new DOMException("Aborted", "AbortError"))
    })
  })
}
