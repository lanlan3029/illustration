const prompts = {
  zh: '以【两只奶白小兔】为主角，画一张 3:4 竖版满版新年贺卡。主角的种类、数量和外观以括号内的描述为准，参考图仅用于画风和布局。主角站在雪地上，围着湖蓝条纹针织围巾，抱着系金色大蝴蝶结的朱红礼盒。单个角色居中，多个角色并排、左高右低，微微朝向画面中心。复古北欧儿童绘本风，不透明水粉叠色，彩铅勾出断续细线，保留纸纹、蜡笔颗粒与干笔露白。保留主角的标志性特征，约 2.2 头身，圆脸、短小四肢，黑色椭圆眼、蜜桃腮红和小弧线微笑。主体居中，整体宽度不超过画宽的 88%，完整呈现全身，底部约 12% 是起伏的奶白积雪。深湖蓝底，疏落点缀大小不一的白色雪点和少量金色星点。顶部约三分之一居中写香槟金粗笔手写字，第一行“Happy New”，第二行“Year”，只写一次，不要添加年份或数字。平面色块、轻微阴影，避免塑料感、复杂背景、边框、签名和水印。',
  en: 'Create a full-bleed 3:4 portrait New Year card featuring 【two ivory rabbits】. Use the bracketed description for subject identity, count and appearance. Use the sample only for layout and texture. Each character stands in snow wearing a teal striped scarf and holding a vermilion gift with a large gold bow. Center a single character. Arrange multiple characters side by side, taller on the left, turned slightly inward. Vintage Nordic picture-book gouache, broken pencil outlines, dry brush, crayon grain and visible paper. Preserve distinctive features. Round faces, short limbs, black oval eyes, peach cheeks and curved smiles, 2.2 heads tall. Center the full figures within 88% of the canvas width, without cropping. Ivory snow covers the bottom 12%. Scatter white flakes and sparse gold stars on deep teal. Center chunky champagne-gold brush lettering in the upper third, “Happy New” above “Year”, once only. Do not include any year or digits. Flat colors, subtle shadows, no glossy rendering, complex scenery, borders, signatures or watermarks.',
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
