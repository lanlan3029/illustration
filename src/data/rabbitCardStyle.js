const prompts = {
  zh: '画一张 3:4 竖版满版新年贺卡。两只奶白小兔并排站在雪地上，左高右低，微微相向，各抱一个系金色大蝴蝶结的朱红礼盒，围着湖蓝条纹针织围巾。参照示例的画风和布局，以本段描述为准。复古北欧儿童绘本风，不透明水粉叠色，彩铅勾出断续细线，保留纸纹、蜡笔颗粒与干笔露白。除耳朵外约 2.2 头身，圆脸短爪，黑色椭圆眼、蜜桃腮红和小弧线微笑。两只兔子合占画宽约 88%，完整露出耳尖和脚，底部约 12% 是起伏的奶白积雪。深湖蓝底，疏落点缀大小不一的白色雪点和少量金色星点。顶部约三分之一居中写香槟金粗笔手写字，第一行“Happy New”，第二行“Year”，只写一次，不要添加年份或数字。平面色块、轻微阴影，避免塑料感、复杂背景、边框、签名和水印。',
  en: 'Paint a full-bleed 3:4 portrait New Year card. Two ivory rabbits stand together in snow, taller on the left, leaning toward each other in teal striped scarves, each holding a vermilion gift with a large gold bow. Follow the sample for layout and texture, prioritizing this description. Vintage Nordic picture-book gouache, broken pencil outlines, dry brush, crayon grain and visible paper. Round faces, tiny paws, black oval eyes, peach cheeks and curved smiles, 2.2 heads tall excluding ears. Fit both rabbits across 88% of the width with ears and feet visible. Ivory snow covers the bottom 12%. Scatter white flakes and sparse gold stars on deep teal. Center chunky champagne-gold brush lettering in the upper third, “Happy New” above “Year”, once only. Do not include any year or digits. Flat colors, subtle shadows, no glossy rendering, complex scenery, borders, signatures or watermarks.',
}

export function rabbitCardStyle(locale) {
  return {
    id: -1, // Local preset, outside the server catalog.
    key: 'newYearRabbits',
    artStyle: locale === 'en' ? 'New Year Rabbits' : '小白兔新年贺卡',
    category: 'watercolor',
    featured: true,
    autoReference: true,
    preferredSize: '768x1024',
    image: '/images/new-year-rabbits.webp',
    basePrompt: prompts[locale === 'en' ? 'en' : 'zh'],
  }
}
