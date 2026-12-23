import shapes from '../../../examples/shapes.md'
import study from '../../../examples/study.md'
import workshop from '../../../examples/workshop.md'
import light from '../../../examples/light.md'
import skyline from '../../../examples/skyline.md'

// These are ordinary assistant messages on disk. The demo translates only
// their surrounding prose. The interactive regions use the guest locale.
export const examples = [
  {
    id: 'shapes',
    text: shapes,
    tab: ['Point cloud', '流动点云'],
    ask: ['Can I reshape a cloud of points?', '能让我把一团星尘变成不同的形状吗？'],
    zh: [
      '这是**同一组 6,400 个点**。拖动可以旋转，也可以在运动中切换形态。',
      '每个点都有自己的坐标、颜色和大小。切换时，浏览器会补全移动轨迹，无需再次请求模型。',
    ],
  },
  {
    id: 'skyline',
    text: skyline,
    tab: ['Window', '窗边夜景'],
    ask: ['Show me a city with a secret in the night sky.', '给我一座城市，在夜空里藏一个秘密。'],
    zh: ['窗台前有一只猫。试试调整时间，再把整座城市的灯关掉。', '傍晚六点以后，星星就容易看见了。'],
  },
  {
    id: 'study',
    text: study,
    tab: ['Study', '复习计划'],
    ask: [
      'I have three hours to revise five topics. How should I split them?',
      '今晚有三个小时，五门功课怎么安排？',
    ],
    zh: [
      '先给最薄弱的两科多留一点时间。你可以调整时长和科目，下面的计划会自动重排。',
      '进度按已勾选科目的时长计算。取消科目后，剩余科目会分到空出来的时间。',
    ],
  },
  {
    id: 'light',
    text: light,
    tab: ['Refraction', '光学实验'],
    ask: [
      'Why can the water surface look like a mirror from below?',
      '为什么在水下抬头看，水面有时像一面镜子？',
    ],
    zh: [
      '光线从水中射向空气，会**偏离法线**。拖动下半区的光源，看看接近临界角时会发生什么。',
      '角度从虚线所示的法线量起。这里按斯涅尔定律计算，空气折射率取 1，光线亮度仅作示意。',
    ],
  },
  {
    id: 'workshop',
    text: workshop,
    tab: ['Budget', '预算试算'],
    ask: ['How many tickets would cover my workshop costs?', '周末办一场工作坊，卖出几张票能回本？'],
    zh: [
      '**先算一遍保本线。** 假设场租 1,800 元，每人消耗 45 元物料，最多容纳 30 人。',
      '每多一名学员，票款和物料费都会增加。点选下图，上方的预算也会跟着变化。',
    ],
  },
] as const

export function message(index: number, zh: boolean) {
  const item = examples[index]
  if (!zh) return item.text
  let n = 0
  return item.text
    .split(/(^```openblocks\r?\n[\s\S]*?^```[ \t]*$)/gm)
    .map((segment, i) =>
      i % 2 || !segment.trim() ? segment : segment.replace(/\S[\s\S]*\S/, () => item.zh[n++]),
    )
    .join('')
}
