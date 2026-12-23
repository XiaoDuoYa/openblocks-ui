import shapes from '../../../examples/shapes.md'
import contrast from '../../../examples/contrast.md'
import split from '../../../examples/split.md'
import dough from '../../../examples/dough.md'
import sprint from '../../../examples/sprint.md'
import english from '../../../examples/english.md'
import inbox from '../../../examples/inbox.md'
import daylight from '../../../examples/daylight.md'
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
  {
    id: 'split',
    text: split,
    tab: ['Split a bill', '旅行分账'],
    ask: [
      'We all paid for different parts of our trip. Who owes whom?',
      '我们四个人旅行时分别垫了钱，最后该怎么分账？',
    ],
    zh: ['**大家平摊。** 输入每个人垫付的金额，下方会把转账算到分。', '### 谁该转给谁'],
  },
  {
    id: 'dough',
    text: dough,
    tab: ['Pizza dough', '披萨配方'],
    ask: ['How much flour do I need for four pizzas?', '做四张披萨，需要多少面粉和水？'],
    zh: [
      '披萨面团的含水率等于**水的重量除以面粉重量**。改变份数时，配方比例保持不变。',
      '这里的盐为面粉重量的 2.5%，速发干酵母为 0.2%。修改配方后，称量清单会重置。',
    ],
  },
  {
    id: 'sprint',
    text: sprint,
    tab: ['Release plan', '项目排期'],
    ask: [
      'Can a team of three ship these features in ten days?',
      '三个人，十个工作日，这些需求能做完吗？',
    ],
    zh: [
      '先估算**团队实际能投入多少时间**，再决定哪些需求可以留到下一次。',
      '这里假设任务可以拆分给多人并行完成。会议和其他项目会挤占投入时间，任务依赖也可能影响实际工期。',
    ],
  },
  {
    id: 'english',
    text: english,
    tab: ['English', '英语练习'],
    ask: ['Can we practice phrasal verbs in context?', '用五个日常场景考考我的英语短语动词。'],
    zh: ['做完这 **5 道题**，可以只练刚刚答错的部分。'],
  },
  {
    id: 'contrast',
    text: contrast,
    tab: ['Contrast', '配色检查'],
    ask: ['Can people read this text on my brand color?', '这组品牌色搭配能让人看清文字吗？'],
    zh: [
      '先选一组**文字色和背景色**。你可以自己调整，也可以让它从黑白两色中挑出对比度更高的一个。',
      '按 WCAG AA 标准，常规字重、字号低于 24 CSS 像素的文字需达到 4.5 比 1，较大文字需达到 3 比 1。这里仅检查主句的颜色对比度。',
    ],
  },
  {
    id: 'inbox',
    text: inbox,
    tab: ['Spam filter', '邮件分类'],
    ask: [
      'Can a very accurate spam filter still make lots of mistakes?',
      '垃圾邮件检出率达到 95%，为什么还会经常误拦邮件？',
    ],
    zh: [
      '过滤器能抓到 **95% 的垃圾邮件**，被抓到的邮件里也有 95% 是垃圾邮件吗？用 10,000 封邮件来试验。',
      '检出率看全部垃圾邮件里有多少被抓住，精确率看被拦下的邮件里有多少真是垃圾邮件。两个分母不同，所以误报率很低时也可能误拦很多正常邮件。',
    ],
  },
  {
    id: 'daylight',
    text: daylight,
    tab: ['Seasons', '四季日照'],
    ask: ['Why are summer days so much longer near the poles?', '为什么越靠近两极，夏天的白昼就越长？'],
    zh: [
      '四季会改变**太阳在天空中的高度**和**日照时间**。先在同一纬度对比六月与十二月，再换到赤道另一边。',
      '曲线表示一天中的太阳高度角，金色线段表示白昼。模型以当地太阳时计算，忽略大气折射和地形遮挡。',
    ],
  },
] as const

export const sections = [
  { id: 'creative', name: ['Creative', '创意'], items: ['shapes', 'skyline', 'contrast'] },
  { id: 'life', name: ['Everyday', '生活'], items: ['study', 'split', 'dough'] },
  { id: 'work', name: ['Work', '工作'], items: ['workshop', 'sprint', 'inbox'] },
  { id: 'learn', name: ['Learn', '学习'], items: ['daylight', 'light', 'english'] },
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
