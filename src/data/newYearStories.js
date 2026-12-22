const notes = [
  '今年是不是差不多能结束了，我有点想过年了。',
  `春节可以帮父母长辈做的事
1. 检查菜板、锅铲、木筷、不粘锅、电饭煲等厨具，如有发霉或掉涂层都要扔掉换新的。
2. 检查冰箱，做整体清洁，扔掉过期的食物。
3. 检查调料、食用油和大米，确认是否在保质期内，是否卫生合格。
4. 检查饮用水的状况。
5. 检查洗衣机、空调、电视机、热水器等电器是否正常，确认父母会使用。
6. 协助查看父母手机里是否有不安全的软件，下载好反诈 APP。
7. 询问他们有什么需要帮助的。
8. 检查药品，处理过期药物，补充常用药。`,
  '我发现每一年就是一个循环：等待过年，正在过年，年后缓冲，等待过年……',
  '现在没办法假装拒绝红包了，我看见钱就会笑！',
  '接下来的工作任务：一切等春节后再说',
  '有年终奖才有年味吧！',
]

export const newYearStories = notes.map((note, index) => ({
  id: 'newyear-example-' + (index + 1),
  editorial: true,
  note,
  postcardNote: note.includes('\n')
    ? '春节回家，陪爸妈清清冰箱，看看厨具、粮油、饮水和药品，再一起检查家电和手机。忙完了，坐下来问问他们：“还有什么想让我帮忙的？”'
    : note,
  imageUrl: '/images/newyear/story-' + (index + 1) + '-384.webp',
  postcardUrl: '/images/newyear/story-' + (index + 1) + '.webp?v=1024',
  avatarUrl: '/images/newyear/story-' + (index + 1) + '-avatar.webp',
}))
