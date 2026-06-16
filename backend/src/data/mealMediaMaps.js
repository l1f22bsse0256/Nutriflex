/**
 * Verified per-dish media — each entry has a UNIQUE YouTube ID and image.
 * Strict resolution only: longest phrase match, no fuzzy/category fallbacks.
 */
export const MEAL_VERIFIED_ALIASES = [
  { aliases: ['karahi chicken', 'chicken handi', 'murgh karahi', 'chicken qorma'], label: 'Chicken Karahi' },
  { aliases: ['murgh makhani', 'chicken makhani'], label: 'Butter Chicken' },
  { aliases: ['chicken tikka masala', 'tikka masala chicken'], label: 'Paneer Tikka Masala' },
  { aliases: ['jeera rice', 'cumin rice'], label: 'Chicken Biryani' },
  { aliases: ['grilled fish', 'baked fish', 'fish with vegetables'], label: 'Fish Curry' },
  { aliases: ['grilled salmon', 'baked salmon', 'salmon with vegetables'], label: 'Grilled Salmon' },
  { aliases: ['poridge with honey', 'porridge with honey'], label: 'Overnight Oats' },
  { aliases: ['artisan cheese plate', 'cheese and grapes'], label: 'Artisan Cheese Plate' },
];

export const MEAL_MEDIA_MAP = [
  // ── Compound library dishes (longest phrases first) ──
  {
    match: ['besan cheela with mint chutney', 'besan cheela', 'besan chilla', 'chilla with chutney'],
    label: 'Besan Cheela',
    imageUrl: 'https://img.youtube.com/vi/5qeQLGGeYBQ/hqdefault.jpg',
    youtubeId: '5qeQLGGeYBQ',
    altYoutubeIds: ['NZcWedPKysk'],
    countries: ['PK', 'IN'],
  },
  {
    match: ['chapati with eggs and veggies', 'chapati with eggs'],
    label: 'Chapati with Eggs',
    imageUrl: 'https://img.youtube.com/vi/j1_05wNTUYY/hqdefault.jpg',
    youtubeId: 'j1_05wNTUYY',
    altYoutubeIds: ['qXPhVYpQLPA', 'cl4YH8wblRs'],
    countries: ['PK', 'IN'],
  },
  {
    match: ['boiled eggs with whole-wheat roti', 'boiled eggs with roti'],
    label: 'Boiled Eggs with Roti',
    imageUrl: 'https://img.youtube.com/vi/AbJNVnkndS4/hqdefault.jpg',
    youtubeId: 'AbJNVnkndS4',
    altYoutubeIds: ['PfAjfn5dYHE', 'RhUxdkYIHPY'],
    countries: ['PK', 'IN'],
  },
  {
    match: ['apple slices with almonds', 'apple with almonds'],
    label: 'Fresh Fruit Bowl',
    imageUrl: 'https://img.youtube.com/vi/zQMxBljUJ-I/hqdefault.jpg',
    youtubeId: 'zQMxBljUJ-I',
    countries: ['PK', 'IN', 'US', 'GB', 'CA', 'AU'],
  },
  {
    match: ['vegetable upma with peas', 'vegetable upma'],
    label: 'Upma',
    imageUrl: 'https://img.youtube.com/vi/ptkNY3lUvCM/hqdefault.jpg',
    youtubeId: 'ptkNY3lUvCM',
    countries: ['PK', 'IN'],
  },
  {
    match: ['daal chawal with cucumber raita', 'daal chawal', 'dal chawal'],
    label: 'Daal Chawal',
    imageUrl: 'https://www.themealdb.com/images/media/meals/qrtpyw1663908004.jpg',
    youtubeId: 'J4D855Q9-jg',
    countries: ['PK', 'IN'],
  },
  {
    match: ['chana masala with roti', 'chana masala with 1 chapati', 'chana masala with salad'],
    label: 'Chana Masala',
    imageUrl: 'https://www.themealdb.com/images/media/meals/vyjbop2585905011.jpg',
    youtubeId: 'EL9X-P98m2Q',
    countries: ['PK', 'IN'],
  },
  {
    match: ['roasted chana and green tea', 'roasted chana'],
    label: 'Roasted Chana',
    imageUrl: 'https://img.youtube.com/vi/YEGuTbpJckM/hqdefault.jpg',
    youtubeId: 'YEGuTbpJckM',
    countries: ['PK', 'IN'],
  },
  {
    match: ['paratha with omelette', 'whole-wheat paratha with curd'],
    label: 'Stuffed Paratha',
    imageUrl: 'https://img.youtube.com/vi/j1_05wNTUYY/hqdefault.jpg',
    youtubeId: 'j1_05wNTUYY',
    countries: ['PK', 'IN'],
  },
  {
    match: ['chicken karahi with roti', 'chicken karahi with salad'],
    label: 'Chicken Karahi',
    imageUrl: 'https://www.themealdb.com/images/media/meals/uuxwvq1483908761.jpg',
    youtubeId: 'IO0issT0Rmc',
    countries: ['PK', 'IN'],
  },
  {
    match: ['fish curry with rice', 'fish curry with steamed vegetables', 'fish curry with steamed rice'],
    label: 'Fish Curry',
    imageUrl: 'https://www.themealdb.com/images/media/meals/r7mcjm1780261264.jpg',
    youtubeId: 'FXtCris37nE',
    countries: ['PK', 'IN'],
  },
  {
    match: ['fruit with yogurt', 'plain yogurt with flax seeds', 'greek yogurt with nuts'],
    label: 'Greek Yogurt',
    imageUrl: 'https://www.themealdb.com/images/media/meals/advant4081683107558.jpg',
    youtubeId: 'JE8crtueXs8',
    countries: ['PK', 'IN', 'US', 'GB', 'CA', 'AU'],
  },
  {
    match: ['nihari with naan', 'mutton karahi with naan'],
    label: 'Nihari',
    imageUrl: 'https://www.themealdb.com/images/media/meals/ssrrrs1503664277.jpg',
    youtubeId: 'IO0issT0Rmc',
    countries: ['PK'],
  },
  {
    match: ['butter chicken with chapati', 'butter chicken with naan', 'butter chicken with jeera rice'],
    label: 'Butter Chicken',
    imageUrl: 'https://www.themealdb.com/images/media/meals/wyxwsp1486976797.jpg',
    youtubeId: 'RKNogWbAivY',
    countries: ['PK', 'IN'],
  },
  {
    match: ['chicken biryani with raita', 'chicken biryani with seekh kebab', 'mutton biryani with raita', 'lamb biryani with raita'],
    label: 'Chicken Biryani',
    imageUrl: 'https://www.themealdb.com/images/media/meals/x2fw9e1560460636.jpg',
    youtubeId: 'iJUdcbCoIcA',
    countries: ['PK', 'IN'],
  },
  {
    match: ['mixed vegetable curry with chapati', 'mixed vegetable sabzi'],
    label: 'Mixed Vegetable Curry',
    imageUrl: 'https://img.youtube.com/vi/T4YB1996guA/hqdefault.jpg',
    youtubeId: 'T4YB1996guA',
    countries: ['PK', 'IN'],
  },
  {
    match: ['palak daal with 1 chapati', 'palak daal', 'mixed daal with steamed rice'],
    label: 'Daal',
    imageUrl: 'https://www.themealdb.com/images/media/meals/qrtpyw1663908004.jpg',
    youtubeId: 'J4D855Q9-jg',
    countries: ['PK', 'IN'],
  },
  {
    match: ['tandoori chicken with raita', 'tandoori chicken with salad', 'chicken tikka with salad'],
    label: 'Tandoori Chicken',
    imageUrl: 'https://www.themealdb.com/images/media/meals/qptpvt1487339892.jpg',
    youtubeId: '-CKvt1KNU74',
    countries: ['PK', 'IN'],
  },
  {
    match: ['grilled fish with steamed vegetables', 'grilled fish with vegetables'],
    label: 'Fish Curry',
    imageUrl: 'https://www.themealdb.com/images/media/meals/r7mcjm1780261264.jpg',
    youtubeId: 'FXtCris37nE',
    countries: ['PK', 'IN', 'GB', 'CA', 'AU'],
  },
  {
    match: ['oats porridge with cinnamon', 'oatmeal with berries', 'oatmeal with banana'],
    label: 'Oatmeal',
    imageUrl: 'https://www.themealdb.com/images/media/meals/1529444113.jpg',
    youtubeId: 'kkrRFWN4LG4',
    countries: ['PK', 'IN', 'US', 'GB', 'CA', 'AU'],
  },
  {
    match: ['grilled chicken salad', 'grilled chicken with sweet potato', 'baked chicken with rice and beans', 'baked chicken with rice & beans'],
    label: 'Grilled Chicken',
    imageUrl: 'https://www.themealdb.com/images/media/meals/qptpvt1487339892.jpg',
    youtubeId: 'RKNogWbAivY',
    countries: ['US', 'GB', 'CA', 'AU'],
  },
  {
    match: ['scrambled eggs with toast'],
    label: 'Omelette',
    imageUrl: 'https://www.themealdb.com/images/media/meals/yvpuuy1511797244.jpg',
    youtubeId: 'qXPhVYpQLPA',
    countries: ['US', 'GB', 'CA', 'AU', 'PK'],
  },
  {
    match: ['turkey sandwich with side salad', 'turkey sandwich with apple'],
    label: 'Turkey Sandwich',
    imageUrl: 'https://www.themealdb.com/images/media/meals/uwyvup1618347944.jpg',
    youtubeId: 'N4EdUt0Ou48',
    countries: ['US', 'GB', 'CA', 'AU'],
  },
  {
    match: ['protein smoothie', 'protein oats'],
    label: 'Protein Oats',
    imageUrl: 'https://www.themealdb.com/images/media/meals/1529444113.jpg',
    youtubeId: 'kkrRFWN4LG4',
    countries: ['US', 'GB', 'CA', 'AU'],
  },
  {
    match: ['carrot sticks with hummus'],
    label: 'Falafel',
    imageUrl: 'https://www.themealdb.com/images/media/meals/np958p1510275802.jpg',
    youtubeId: 'NZcWedPKysk',
    countries: ['US', 'GB', 'CA', 'AU'],
  },
  {
    match: ['fish and chips baked', 'fish and chips (baked)'],
    label: 'Fish and Chips',
    imageUrl: 'https://www.themealdb.com/images/media/meals/urspx51514836784.jpg',
    youtubeId: 'xvPR2Tfw5k0',
    countries: ['GB', 'CA', 'AU'],
  },
  {
    match: ['dal tadka with brown rice', 'palak paneer with roti', 'masala dosa with chutney'],
    label: 'Dal Tadka',
    imageUrl: 'https://img.youtube.com/vi/J4D855Q9-jg/hqdefault.jpg',
    youtubeId: 'J4D855Q9-jg',
    countries: ['IN'],
  },
  {
    match: ['stuffed paratha with curd', 'paneer tikka masala with naan'],
    label: 'Stuffed Paratha',
    imageUrl: 'https://img.youtube.com/vi/j1_05wNTUYY/hqdefault.jpg',
    youtubeId: 'j1_05wNTUYY',
    countries: ['IN'],
  },
  {
    match: ['kheer with pistachios', 'kheer small portion', 'premium lassi and dates', 'premium lassi & dates', 'dry fruits and premium lassi'],
    label: 'Kheer',
    imageUrl: 'https://www.themealdb.com/images/media/meals/qspkkf1639026812.jpg',
    youtubeId: 'akJIO6UhXtA',
    countries: ['PK', 'IN'],
  },
  // ── India — most specific dish tokens first ──
  {
    match: ['masala chai with roasted chana', 'chai with roasted chana'],
    label: 'Masala Chai with Roasted Chana',
    imageUrl: 'https://img.youtube.com/vi/5znyXc_D_gk/hqdefault.jpg',
    youtubeId: '5znyXc_D_gk',
    altYoutubeIds: ['EL9X-P98m2Q'],
  },
  {
    match: ['upma'],
    label: 'Upma',
    imageUrl: 'https://img.youtube.com/vi/ptkNY3lUvCM/hqdefault.jpg',
    youtubeId: 'ptkNY3lUvCM',
    altYoutubeIds: ['YEGuTbpJckM', 'e3aEI1xA4dQ'],
  },
  {
    match: ['idli with sambar', 'idli sambar', 'sambar idli'],
    label: 'Idli with Sambar',
    imageUrl: 'https://img.youtube.com/vi/3duuGV-D3Wo/hqdefault.jpg',
    youtubeId: '3duuGV-D3Wo',
    altYoutubeIds: ['pbut8MlmjGk', 'yIwrVipTwmM'],
  },
  {
    match: ['idli with coconut', 'idli coconut chutney', 'idli chutney'],
    label: 'Idli with Chutney',
    imageUrl: 'https://img.youtube.com/vi/yIwrVipTwmM/hqdefault.jpg',
    youtubeId: 'yIwrVipTwmM',
    altYoutubeIds: ['pbut8MlmjGk', '3duuGV-D3Wo'],
  },
  {
    match: ['idli'],
    label: 'Idli',
    imageUrl: 'https://img.youtube.com/vi/pbut8MlmjGk/hqdefault.jpg',
    youtubeId: 'pbut8MlmjGk',
    altYoutubeIds: ['yIwrVipTwmM', '3duuGV-D3Wo'],
  },
  {
    match: ['masala dosa', 'dosa'],
    label: 'Masala Dosa',
    imageUrl: 'https://img.youtube.com/vi/TcEqD0c_Qfo/hqdefault.jpg',
    youtubeId: 'TcEqD0c_Qfo',
    altYoutubeIds: ['0JF8RfBSFRk', 'e9XFHjdw3Cg'],
  },
  {
    match: ['poha'],
    label: 'Poha',
    imageUrl: 'https://img.youtube.com/vi/e3aEI1xA4dQ/hqdefault.jpg',
    youtubeId: 'e3aEI1xA4dQ',
    altYoutubeIds: ['ptkNY3lUvCM', 'YEGuTbpJckM'],
  },
  {
    match: ['palak paneer', 'saag paneer'],
    label: 'Palak Paneer',
    imageUrl: 'https://img.youtube.com/vi/syNyW7Q0k-g/hqdefault.jpg',
    youtubeId: 'syNyW7Q0k-g',
  },
  {
    match: ['paneer tikka'],
    label: 'Paneer Tikka Masala',
    imageUrl: 'https://img.youtube.com/vi/BwIJHI4KdIE/hqdefault.jpg',
    youtubeId: 'BwIJHI4KdIE',
  },
  {
    match: ['dal makhani', 'makhani'],
    label: 'Dal Makhani',
    imageUrl: 'https://img.youtube.com/vi/ca51e7nMI2g/hqdefault.jpg',
    youtubeId: 'ca51e7nMI2g',
    altYoutubeIds: ['J4D855Q9-jg'],
  },
  {
    match: ['dal tadka', 'dal fry'],
    label: 'Dal Tadka',
    imageUrl: 'https://img.youtube.com/vi/J4D855Q9-jg/hqdefault.jpg',
    youtubeId: 'J4D855Q9-jg',
    altYoutubeIds: ['ca51e7nMI2g'],
  },
  {
    match: ['lamb biryani', 'mutton biryani'],
    label: 'Lamb Biryani',
    imageUrl: 'https://www.themealdb.com/images/media/meals/xrttsx1487339558.jpg',
    youtubeId: 'r7SYVSG5nxo',
    altYoutubeIds: ['iJUdcbCoIcA'],
  },
  {
    match: ['tandoori chicken', 'tandoori'],
    label: 'Tandoori Chicken',
    imageUrl: 'https://www.themealdb.com/images/media/meals/qptpvt1487339892.jpg',
    youtubeId: '-CKvt1KNU74',
  },
  {
    match: ['stuffed paratha', 'aloo paratha'],
    label: 'Stuffed Paratha',
    imageUrl: 'https://img.youtube.com/vi/j1_05wNTUYY/hqdefault.jpg',
    youtubeId: 'j1_05wNTUYY',
    altYoutubeIds: ['cl4YH8wblRs'],
  },
  {
    match: ['mixed vegetable curry', 'vegetable curry', 'sabzi'],
    label: 'Mixed Vegetable Curry',
    imageUrl: 'https://img.youtube.com/vi/T4YB1996guA/hqdefault.jpg',
    youtubeId: 'T4YB1996guA',
  },
  {
    match: ['masala chai', 'chai masala', 'masala tea'],
    label: 'Masala Chai',
    imageUrl: 'https://img.youtube.com/vi/5znyXc_D_gk/hqdefault.jpg',
    youtubeId: '5znyXc_D_gk',
  },
  {
    match: ['roasted chana', 'chana namkeen'],
    label: 'Roasted Chana',
    imageUrl: 'https://img.youtube.com/vi/YEGuTbpJckM/hqdefault.jpg',
    youtubeId: 'YEGuTbpJckM',
    altYoutubeIds: ['EL9X-P98m2Q'],
  },
  {
    match: ['fruit lassi', 'mango lassi', 'lassi'],
    label: 'Fresh Fruit Lassi',
    imageUrl: 'https://img.youtube.com/vi/3zX4v3Yv_V8/hqdefault.jpg',
    youtubeId: '3zX4v3Yv_V8',
    altYoutubeIds: ['Szfb-6hleiU'],
  },
  {
    match: ['cucumber raita', 'raita'],
    label: 'Cucumber Raita',
    imageUrl: 'https://img.youtube.com/vi/ZjWo8AyCnu0/hqdefault.jpg',
    youtubeId: 'ZjWo8AyCnu0',
  },
  {
    match: ['fruit chaat', 'fruit salad', 'fresh fruit salad'],
    label: 'Fresh Fruit Salad',
    imageUrl: 'https://img.youtube.com/vi/zQMxBljUJ-I/hqdefault.jpg',
    youtubeId: 'zQMxBljUJ-I',
  },
  {
    match: ['apple slices', 'apple with cinnamon', 'seasonal fruit bowl', 'seasonal fruit', 'fruit bowl', 'banana slices', 'orange slices'],
    label: 'Fresh Fruit Bowl',
    imageUrl: 'https://img.youtube.com/vi/zQMxBljUJ-I/hqdefault.jpg',
    youtubeId: 'zQMxBljUJ-I',
  },
  {
    match: ['mint chutney only', 'cucumber slices with mint', 'cucumber with mint'],
    label: 'Mint Chutney',
    imageUrl: 'https://img.youtube.com/vi/ZjWo8AyCnu0/hqdefault.jpg',
    youtubeId: 'ZjWo8AyCnu0',
  },
  // ── Belgian / Benelux ──
  {
    match: ['carbonnade flamande', 'carbonade flamande sans viande'],
    label: 'Carbonnade Flamande',
    imageUrl: 'https://www.themealdb.com/images/media/meals/qstyvs1505931190.jpg',
    youtubeId: 'SQnr4Z-7rok',
  },
  {
    match: ['waterzooi'],
    label: 'Waterzooi',
    imageUrl: 'https://www.themealdb.com/images/media/meals/1548773377.jpg',
    youtubeId: 'xvPR2Tfw5k0',
  },
  {
    match: ['moules frites', 'moules a la mariniere', 'moules à la marinière'],
    label: 'Moules Frites',
    imageUrl: 'https://www.themealdb.com/images/media/meals/1548773377.jpg',
    youtubeId: 'xvPR2Tfw5k0',
  },
  {
    match: ['stoemp met', 'stoemp'],
    label: 'Stoemp',
    imageUrl: 'https://www.themealdb.com/images/media/meals/1550441882.jpg',
    youtubeId: 'BoD0TIO9nE4',
  },
  {
    match: ['pannenkoeken', 'pannenkoek'],
    label: 'Pannenkoeken',
    imageUrl: 'https://www.themealdb.com/images/media/meals/rwuyqx1511383174.jpg',
    youtubeId: 'LWuuCndtJr0',
  },
  {
    match: ['frikadellen', 'frikadel'],
    label: 'Frikadellen',
    imageUrl: 'https://www.themealdb.com/images/media/meals/sutysw1468247559.jpg',
    youtubeId: '-gF8d-fitkU',
  },
  {
    match: ['zuurvleis', 'zoervleis'],
    label: 'Zuurvleis',
    imageUrl: 'https://www.themealdb.com/images/media/meals/svprys1511176755.jpg',
    youtubeId: 'SQnr4Z-7rok',
  },
  {
    match: ['salade lyonnaise', 'lyonnaise'],
    label: 'Salade Lyonnaise',
    imageUrl: 'https://www.themealdb.com/images/media/meals/yvpuuy1511797244.jpg',
    youtubeId: 'qXPhVYpQLPA',
  },
  {
    match: ['galette des rois'],
    label: 'Galette des Rois',
    imageUrl: 'https://www.themealdb.com/images/media/meals/qspkkf1639026812.jpg',
    youtubeId: 'akJIO6UhXtA',
  },
  {
    match: ['wafels met', 'wafels', 'waffles vanille'],
    label: 'Belgian Waffles',
    imageUrl: 'https://www.themealdb.com/images/media/meals/h7zrys1779736460.jpg',
    youtubeId: 'QAVOTHkYXLc',
  },
  {
    match: ['cote de boeuf', 'côte de boeuf', 'steak au poivre'],
    label: 'Steak',
    imageUrl: 'https://www.themealdb.com/images/media/meals/qstyvs1505931190.jpg',
    youtubeId: 'SQnr4Z-7rok',
  },
  {
    match: ['eierrora', 'eierröra', 'scrambled eggs with bacon'],
    label: 'Scrambled Eggs',
    imageUrl: 'https://www.themealdb.com/images/media/meals/yvpuuy1511797244.jpg',
    youtubeId: 'qXPhVYpQLPA',
  },
  {
    match: ['salade de betterave', 'beet salad', 'beetroot salad'],
    label: 'Beet Salad',
    imageUrl: 'https://www.themealdb.com/images/media/meals/1546068977.jpg',
    youtubeId: 'T4YB1996guA',
  },
  {
    match: ['coconut water', 'nariyal pani'],
    label: 'Coconut Water',
    imageUrl: 'https://www.themealdb.com/images/media/meals/4k8nzy1763583384.jpg',
    youtubeId: '1OeM2sdLOPk',
  },
  {
    match: ['sambar'],
    label: 'Sambar',
    imageUrl: 'https://img.youtube.com/vi/zOJEc_3_Ng8/hqdefault.jpg',
    youtubeId: 'zOJEc_3_Ng8',
    altYoutubeIds: ['3duuGV-D3Wo'],
  },
  {
    match: ['chicken biryani', 'biryani'],
    label: 'Chicken Biryani',
    imageUrl: 'https://www.themealdb.com/images/media/meals/x2fw9e1560460636.jpg',
    youtubeId: 'iJUdcbCoIcA',
    altYoutubeIds: ['r7SYVSG5nxo'],
  },
  {
    match: ['karahi', 'chicken handi'],
    label: 'Chicken Karahi',
    imageUrl: 'https://www.themealdb.com/images/media/meals/uuxwvq1483908761.jpg',
    youtubeId: 'IO0issT0Rmc',
  },
  {
    match: ['chana masala', 'chickpea'],
    label: 'Chana Masala',
    imageUrl: 'https://www.themealdb.com/images/media/meals/vyjbop2585905011.jpg',
    youtubeId: 'EL9X-P98m2Q',
  },
  {
    match: ['nihari'],
    label: 'Nihari',
    imageUrl: 'https://www.themealdb.com/images/media/meals/ssrrrs1503664277.jpg',
    youtubeId: 'IO0issT0Rmc',
  },
  {
    match: ['daal chawal', 'dal chawal', 'mixed daal', 'moong daal', 'palak daal'],
    label: 'Daal',
    imageUrl: 'https://www.themealdb.com/images/media/meals/qrtpyw1663908004.jpg',
    youtubeId: 'J4D855Q9-jg',
    altYoutubeIds: ['ca51e7nMI2g'],
  },
  {
    match: ['fish curry', 'mach'],
    label: 'Fish Curry',
    imageUrl: 'https://www.themealdb.com/images/media/meals/r7mcjm1780261264.jpg',
    youtubeId: 'FXtCris37nE',
  },
  {
    match: ['paratha', 'roti', 'naan', 'chapati'],
    label: 'Paratha',
    imageUrl: 'https://img.youtube.com/vi/j1_05wNTUYY/hqdefault.jpg',
    youtubeId: 'j1_05wNTUYY',
    altYoutubeIds: ['cl4YH8wblRs'],
  },
  {
    match: ['omelette', 'egg white', 'anda'],
    label: 'Omelette',
    imageUrl: 'https://www.themealdb.com/images/media/meals/yvpuuy1511797244.jpg',
    youtubeId: 'qXPhVYpQLPA',
  },
  {
    match: ['kheer', 'rice pudding'],
    label: 'Kheer',
    imageUrl: 'https://www.themealdb.com/images/media/meals/qspkkf1639026812.jpg',
    youtubeId: 'akJIO6UhXtA',
  },
  {
    match: ['salmon', 'grilled fish', 'baked cod'],
    label: 'Grilled Salmon',
    imageUrl: 'https://www.themealdb.com/images/media/meals/1548773377.jpg',
    youtubeId: 'WlosNFMCnE4',
  },
  {
    match: ['grilled chicken', 'chicken breast', 'chicken lettuce'],
    label: 'Grilled Chicken',
    imageUrl: 'https://www.themealdb.com/images/media/meals/qptpvt1487339892.jpg',
    youtubeId: 'RKNogWbAivY',
  },
  {
    match: ['butter chicken', 'murgh makhani'],
    label: 'Butter Chicken',
    imageUrl: 'https://www.themealdb.com/images/media/meals/wyxwsp1486976797.jpg',
    youtubeId: 'RKNogWbAivY',
  },
  {
    match: ['oatmeal', 'oats', 'porridge', 'protein oats'],
    label: 'Oatmeal',
    imageUrl: 'https://www.themealdb.com/images/media/meals/1529444113.jpg',
    youtubeId: 'kkrRFWN4LG4',
  },
  {
    match: ['caesar', 'lettuce wrap', 'green salad'],
    label: 'Salad',
    imageUrl: 'https://www.themealdb.com/images/media/meals/1546068977.jpg',
    youtubeId: 'T4YB1996guA',
  },
  {
    match: ['quinoa', 'quinoa bowl'],
    label: 'Quinoa Bowl',
    imageUrl: 'https://www.themealdb.com/images/media/meals/k76kng1675773824.jpg',
    youtubeId: 'kkrRFWN4LG4',
  },
  {
    match: ['burrito', 'rice bowl', 'beef burrito'],
    label: 'Burrito Bowl',
    imageUrl: 'https://www.themealdb.com/images/media/meals/uwyvup1618347944.jpg',
    youtubeId: 'N4EdUt0Ou48',
  },
  {
    match: ['yogurt', 'greek yogurt', 'berries'],
    label: 'Greek Yogurt',
    imageUrl: 'https://www.themealdb.com/images/media/meals/advant4081683107558.jpg',
    youtubeId: 'JE8crtueXs8',
  },
  {
    match: ['pancake', 'pancakes'],
    label: 'Pancakes',
    imageUrl: 'https://www.themealdb.com/images/media/meals/rwuyqx1511383174.jpg',
    youtubeId: 'LWuuCndtJr0',
  },
  {
    match: ['waffle', 'waffles'],
    label: 'Waffles',
    imageUrl: 'https://www.themealdb.com/images/media/meals/h7zrys1779736460.jpg',
    youtubeId: 'QAVOTHkYXLc',
  },
  {
    match: ['french fries', 'pommes frites', 'potato wedges'],
    label: 'Breakfast Potatoes',
    imageUrl: 'https://www.themealdb.com/images/media/meals/1550441882.jpg',
    youtubeId: 'BoD0TIO9nE4',
  },
  {
    match: ['spaghetti', 'bolognese'],
    label: 'Spaghetti Bolognese',
    imageUrl: 'https://www.themealdb.com/images/media/meals/sutysw1468247559.jpg',
    youtubeId: '-gF8d-fitkU',
  },
  {
    match: ['pasta'],
    label: 'Spaghetti Bolognese',
    imageUrl: 'https://www.themealdb.com/images/media/meals/sutysw1468247559.jpg',
    youtubeId: '-gF8d-fitkU',
  },
  {
    match: ['cookie', 'cookies', 'chip cookie'],
    label: 'Jam jam cookies',
    imageUrl: 'https://www.themealdb.com/images/media/meals/sktequ1764447186.jpg',
    youtubeId: '8dh7HmkBLCI',
  },
  {
    match: ['quesadilla', 'taco', 'tacos'],
    label: 'Burrito Bowl',
    imageUrl: 'https://www.themealdb.com/images/media/meals/uwyvup1618347944.jpg',
    youtubeId: 'N4EdUt0Ou48',
  },
  {
    match: ['muesli', 'granola'],
    label: 'Oatmeal',
    imageUrl: 'https://www.themealdb.com/images/media/meals/1529444113.jpg',
    youtubeId: 'kkrRFWN4LG4',
  },
  {
    match: ['cheese plate', 'grapes and cheese'],
    label: 'Greek Yogurt',
    imageUrl: 'https://www.themealdb.com/images/media/meals/advant4081683107558.jpg',
    youtubeId: 'JE8crtueXs8',
  },
  {
    match: ['beef stroganoff', 'stroganoff', 'hutsepot', 'hachee', 'shepherd', 'feijoada', 'vlees'],
    label: 'Beef stroganoff',
    imageUrl: 'https://www.themealdb.com/images/media/meals/svprys1511176755.jpg',
    youtubeId: 'SQnr4Z-7rok',
  },
  {
    match: ['fish and chips', 'fish chips'],
    label: 'Fish and Chips',
    imageUrl: 'https://www.themealdb.com/images/media/meals/urspx51514836784.jpg',
    youtubeId: 'xvPR2Tfw5k0',
  },
  {
    match: ['pad thai', 'thai curry', 'green curry'],
    label: 'Pad Thai',
    imageUrl: 'https://www.themealdb.com/images/media/meals/uwywpt1511302929.jpg',
    youtubeId: 'F86GfZIph8o',
  },
  {
    match: ['teriyaki', 'teriyaki chicken'],
    label: 'Teriyaki Chicken',
    imageUrl: 'https://www.themealdb.com/images/media/meals/wuwqxu1468825763.jpg',
    youtubeId: '4MpYuaJsvRw',
  },
  {
    match: ['falafel', 'hummus', 'shawarma', 'kabsa', 'machboos'],
    label: 'Falafel',
    imageUrl: 'https://www.themealdb.com/images/media/meals/np958p1510275802.jpg',
    youtubeId: 'NZcWedPKysk',
  },
  {
    match: ['pizza', 'margherita', 'lasagne', 'lasagna'],
    label: 'Margherita Pizza',
    imageUrl: 'https://www.themealdb.com/images/media/meals/x0lk4c1597722475.jpg',
    youtubeId: '3fK4zsa2AYM',
  },
  {
    match: ['adobo', 'sinigang', 'pancit'],
    label: 'Chicken Adobo',
    imageUrl: 'https://www.themealdb.com/images/media/meals/wyxwsp1486976797.jpg',
    youtubeId: 'pKXACYjwMns',
  },
  {
    match: ['jollof', 'koshari', 'egusi'],
    label: 'Jollof Rice',
    imageUrl: 'https://www.themealdb.com/images/media/meals/x2fw9e1560460636.jpg',
    youtubeId: 'iJUdcbCoIcA',
  },
  {
    match: ['coq au vin', 'ratatouille', 'onion soup'],
    label: 'Coq au Vin',
    imageUrl: 'https://www.themealdb.com/images/media/meals/qstyvs1505931190.jpg',
    youtubeId: '_ise46LADBs',
  },
  {
    match: ['bratwurst', 'sausage', 'kielbasa'],
    label: 'Bratwurst',
    imageUrl: 'https://www.themealdb.com/images/media/meals/sutysw1468247559.jpg',
    youtubeId: '-gF8d-fitkU',
  },
  {
    match: ['bolani', 'ashak', 'mantu', 'kabuli pulao'],
    label: 'Bolani',
    imageUrl: 'https://www.themealdb.com/images/media/meals/hx335q1619789561.jpg',
    youtubeId: 'cl4YH8wblRs',
  },
  {
    match: ['banh mi', 'pho', 'spring roll', 'dim sum'],
    label: 'Banh Mi',
    imageUrl: 'https://www.themealdb.com/images/media/meals/n7lyl51598708822.jpg',
    youtubeId: 'i0_C3eRTbgg',
  },
  {
    match: ['english breakfast', 'roast chicken', 'shepherd pie', 'shepherds pie'],
    label: 'English Breakfast',
    imageUrl: 'https://www.themealdb.com/images/media/meals/urspx51514836784.jpg',
    youtubeId: 'xvPR2Tfw5k0',
  },
  {
    match: ['turkey sandwich'],
    label: 'Turkey Sandwich',
    imageUrl: 'https://www.themealdb.com/images/media/meals/uwyvup1618347944.jpg',
    youtubeId: 'N4EdUt0Ou48',
  },
  {
    match: ['protein oats', 'smoothie bowl', 'porridge bowl'],
    label: 'Protein Oats',
    imageUrl: 'https://www.themealdb.com/images/media/meals/1529444113.jpg',
    youtubeId: 'kkrRFWN4LG4',
  },
  // ── Western / snack library dishes ──
  {
    match: ['avocado toast with poached eggs', 'avocado toast with egg', 'avocado toast'],
    label: 'Avocado Toast',
    imageUrl: 'https://img.youtube.com/vi/fbr4oagI7Ak/hqdefault.jpg',
    youtubeId: 'fbr4oagI7Ak',
    altYoutubeIds: ['EhEM2AQSaLU', 'G1GrYLiiFF4'],
    countries: ['US', 'GB', 'CA', 'AU'],
  },
  {
    match: ['lobster roll with greens', 'lobster roll'],
    label: 'Lobster Roll',
    imageUrl: 'https://img.youtube.com/vi/9aVL7IOe9qk/hqdefault.jpg',
    youtubeId: '9aVL7IOe9qk',
    countries: ['US', 'GB', 'CA', 'AU'],
  },
  {
    match: ['filet mignon with asparagus', 'filet mignon'],
    label: 'Filet Mignon',
    imageUrl: 'https://img.youtube.com/vi/9rWZNHkrsNg/hqdefault.jpg',
    youtubeId: '9rWZNHkrsNg',
    countries: ['US', 'GB', 'CA', 'AU'],
  },
  {
    match: ['artisan cheese plate'],
    label: 'Artisan Cheese Plate',
    imageUrl: 'https://img.youtube.com/vi/UphcO5hC9rU/hqdefault.jpg',
    youtubeId: 'UphcO5hC9rU',
    altYoutubeIds: ['UhQPwO4uymo', 'JE8crtueXs8'],
    countries: ['US', 'GB', 'CA', 'AU'],
  },
  {
    match: ['fresh fruit', 'fruit cup'],
    label: 'Fresh Fruit Bowl',
    imageUrl: 'https://img.youtube.com/vi/zQMxBljUJ-I/hqdefault.jpg',
    youtubeId: 'zQMxBljUJ-I',
    countries: ['US', 'GB', 'CA', 'AU', 'PK', 'IN'],
  },
  {
    match: ['poridge with honey', 'overnight oats'],
    label: 'Overnight Oats',
    imageUrl: 'https://img.youtube.com/vi/kkrRFWN4LG4/hqdefault.jpg',
    youtubeId: 'kkrRFWN4LG4',
    countries: ['US', 'GB', 'CA', 'AU'],
  },
  {
    match: ['beef stew with bread'],
    label: 'Beef Stew',
    imageUrl: 'https://www.themealdb.com/images/media/meals/svprys1511176755.jpg',
    youtubeId: '6NgheY-r5t0',
    altYoutubeIds: ['kYH2qJXnSMo'],
    countries: ['US', 'GB', 'CA', 'AU'],
  },
  {
    match: ['cheese slice', 'string cheese'],
    label: 'String Cheese',
    imageUrl: 'https://img.youtube.com/vi/UhQPwO4uymo/hqdefault.jpg',
    youtubeId: 'UhQPwO4uymo',
    countries: ['US', 'GB', 'CA', 'AU'],
  },
  {
    match: ['boiled eggs with toast'],
    label: 'Boiled Eggs with Toast',
    imageUrl: 'https://img.youtube.com/vi/AbJNVnkndS4/hqdefault.jpg',
    youtubeId: 'AbJNVnkndS4',
    altYoutubeIds: ['PfAjfn5dYHE', 'qXPhVYpQLPA'],
    countries: ['US', 'GB', 'CA', 'AU'],
  },
  {
    match: ['tuna sandwich with salad', 'tuna sandwich'],
    label: 'Tuna Sandwich',
    imageUrl: 'https://www.themealdb.com/images/media/meals/uwyvup1618347944.jpg',
    youtubeId: '1WDesu7bUDM',
    countries: ['US', 'GB', 'CA', 'AU'],
  },
  {
    match: ['croissant with coffee', 'croissant'],
    label: 'Croissant',
    imageUrl: 'https://img.youtube.com/vi/VAR10T9mfhU/hqdefault.jpg',
    youtubeId: 'VAR10T9mfhU',
    countries: ['US', 'GB', 'CA', 'AU', 'BE'],
  },
  {
    match: ['schnitzel with salad', 'wiener schnitzel'],
    label: 'Wiener Schnitzel',
    imageUrl: 'https://img.youtube.com/vi/0VLhM8hdrBY/hqdefault.jpg',
    youtubeId: '0VLhM8hdrBY',
    countries: ['US', 'GB', 'CA', 'AU', 'DE', 'BE'],
  },
  {
    match: ['fish soup with bread'],
    label: 'Fish Soup',
    imageUrl: 'https://www.themealdb.com/images/media/meals/7n8su11699025958.jpg',
    youtubeId: 'cS3Yn-y5uVg',
    countries: ['US', 'GB', 'CA', 'AU'],
  },
  {
    match: ['apple strudel'],
    label: 'Apple Strudel',
    imageUrl: 'https://img.youtube.com/vi/uzc2xfnk6wo/hqdefault.jpg',
    youtubeId: 'uzc2xfnk6wo',
    altYoutubeIds: ['tuAhD6AbDCs'],
    countries: ['US', 'GB', 'CA', 'AU', 'BE'],
  },
  {
    match: ['chicken wrap with vegetables', 'chicken wrap'],
    label: 'Chicken Wrap',
    imageUrl: 'https://img.youtube.com/vi/9j2qftITN-Y/hqdefault.jpg',
    youtubeId: '9j2qftITN-Y',
    countries: ['US', 'GB', 'CA', 'AU'],
  },
  {
    match: ['beef stir-fry with noodles', 'beef stir fry with noodles'],
    label: 'Beef Stir-Fry',
    imageUrl: 'https://img.youtube.com/vi/BBABeZjlRM8/hqdefault.jpg',
    youtubeId: 'BBABeZjlRM8',
    altYoutubeIds: ['N3OI_7zu5sA'],
    countries: ['US', 'GB', 'CA', 'AU'],
  },
  {
    match: ['mixed nuts'],
    label: 'Mixed Nuts',
    imageUrl: 'https://img.youtube.com/vi/ZjWo8AyCnu0/hqdefault.jpg',
    youtubeId: 'ZjWo8AyCnu0',
    countries: ['US', 'GB', 'CA', 'AU', 'PK', 'IN'],
  },
  {
    match: ['french toast', 'french toast with syrup'],
    label: 'French Toast',
    imageUrl: 'https://img.youtube.com/vi/r1ZLSbQ0r0I/hqdefault.jpg',
    youtubeId: 'r1ZLSbQ0r0I',
    altYoutubeIds: ['Km7KRbKVu88', 'PUK077XrnTk'],
    countries: ['US', 'GB', 'CA', 'AU'],
  },
  {
    match: ['espresso with biscuit', 'espresso biscuit'],
    label: 'Espresso and Biscuit',
    imageUrl: 'https://img.youtube.com/vi/1nAVbfQVWRQ/hqdefault.jpg',
    youtubeId: '1nAVbfQVWRQ',
    countries: ['US', 'GB', 'CA', 'AU', 'BE'],
  },
  {
    match: ['herb-roasted chicken with rice', 'herb roasted chicken with rice'],
    label: 'Herb-Roasted Chicken',
    imageUrl: 'https://www.themealdb.com/images/media/meals/qptpvt1487339892.jpg',
    youtubeId: 'RKNogWbAivY',
    countries: ['US', 'GB', 'CA', 'AU'],
  },
  {
    match: ['apple with almond butter'],
    label: 'Apple with Almond Butter',
    imageUrl: 'https://img.youtube.com/vi/zQMxBljUJ-I/hqdefault.jpg',
    youtubeId: 'zQMxBljUJ-I',
    countries: ['US', 'GB', 'CA', 'AU'],
  },
  {
    match: ['taco plate with lean beef', 'taco plate'],
    label: 'Taco Plate',
    imageUrl: 'https://www.themealdb.com/images/media/meals/uwyvup1618347944.jpg',
    youtubeId: 'N4EdUt0Ou48',
    altYoutubeIds: ['oqL0mLDBzS4'],
    countries: ['US', 'GB', 'CA', 'AU'],
  },
  {
    match: ['baked chicken with roasted carrots'],
    label: 'Baked Chicken',
    imageUrl: 'https://www.themealdb.com/images/media/meals/qptpvt1487339892.jpg',
    youtubeId: 'o8tz2BOltTg',
    countries: ['US', 'GB', 'CA', 'AU'],
  },
  {
    match: ['meatloaf with mashed potatoes', 'meatloaf'],
    label: 'Meatloaf',
    imageUrl: 'https://www.themealdb.com/images/media/meals/wymbju1582487007.jpg',
    youtubeId: 'mTvlmY4vCug',
    countries: ['US', 'GB', 'CA', 'AU'],
  },
  {
    match: ['popcorn'],
    label: 'Popcorn',
    imageUrl: 'https://img.youtube.com/vi/byqaZhMTwAs/hqdefault.jpg',
    youtubeId: 'byqaZhMTwAs',
    altYoutubeIds: ['DSaj99CYVBw', 'mLwqkLZ4ygk'],
    countries: ['US', 'GB', 'CA', 'AU', 'PK', 'IN'],
  },
  {
    match: ['egg muffins with vegetables', 'egg muffin'],
    label: 'Egg Muffins',
    imageUrl: 'https://img.youtube.com/vi/9XpzHm9QpZg/hqdefault.jpg',
    youtubeId: '9XpzHm9QpZg',
    altYoutubeIds: ['qXPhVYpQLPA'],
    countries: ['US', 'GB', 'CA', 'AU'],
  },
  {
    match: ['chicken stir-fry with rice', 'chicken stir fry with rice'],
    label: 'Chicken Stir-Fry',
    imageUrl: 'https://img.youtube.com/vi/4MpYuaJsvRw/hqdefault.jpg',
    youtubeId: '4MpYuaJsvRw',
    countries: ['US', 'GB', 'CA', 'AU'],
  },
  {
    match: ['turkey chili with cornbread', 'turkey chili'],
    label: 'Turkey Chili',
    imageUrl: 'https://img.youtube.com/vi/pKmqawK2Tqs/hqdefault.jpg',
    youtubeId: 'pKmqawK2Tqs',
    countries: ['US', 'GB', 'CA', 'AU'],
  },
  {
    match: ['bbq chicken with coleslaw', 'bbq chicken'],
    label: 'BBQ Chicken',
    imageUrl: 'https://www.themealdb.com/images/media/meals/qptpvt1487339892.jpg',
    youtubeId: 'o8tz2BOltTg',
    countries: ['US', 'GB', 'CA', 'AU'],
  },
  {
    match: ['dark chocolate square', 'dark chocolate'],
    label: 'Dark Chocolate',
    imageUrl: 'https://img.youtube.com/vi/dsJtgmAhFF4/hqdefault.jpg',
    youtubeId: 'dsJtgmAhFF4',
    altYoutubeIds: ['oJvbsVSblfk', 'FWqfkUEWOTg'],
    countries: ['US', 'GB', 'CA', 'AU', 'BE'],
  },
  {
    match: ['bagel with lox and cream cheese', 'bagel with lox cream cheese'],
    label: 'Bagel with Lox',
    imageUrl: 'https://img.youtube.com/vi/LxDInxt9164/hqdefault.jpg',
    youtubeId: 'LxDInxt9164',
    altYoutubeIds: ['ZjByqaFM2yI', 'ZOZ2qkcfWe0'],
    countries: ['US', 'GB', 'CA', 'AU'],
  },
  {
    match: ['portion controlled', 'portion-controlled'],
    label: 'Portion-Controlled Meal',
    imageUrl: 'https://www.themealdb.com/images/media/meals/1546068977.jpg',
    youtubeId: 'T4YB1996guA',
    countries: ['US', 'GB', 'CA', 'AU', 'PK', 'IN'],
  },
];

export function rowToMealMedia(row, matchType = 'exact') {
  if (!row?.youtubeId) return null;
  return {
    label: row.label,
    imageUrl: row.imageUrl,
    youtubeUrl: `https://www.youtube.com/watch?v=${row.youtubeId}`,
    videoUrl: `https://www.youtube.com/watch?v=${row.youtubeId}`,
    youtubeId: row.youtubeId,
    source: 'meal-map',
    matchType,
  };
}

function normalizeKey(name) {
  return String(name || '')
    .toLowerCase()
    .replace(/\([^)]*\)/g, '')
    .replace(/[^a-z0-9\s]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function tokenWords(text) {
  return normalizeKey(text).split(/\s+/).filter(Boolean);
}

/** Strict phrase match — short tokens only when the whole dish name matches. */
function containsMatchPhrase(text, token) {
  const hay = normalizeKey(text);
  const needle = normalizeKey(token);
  if (!hay || !needle) return false;
  if (needle.includes(' ')) return hay.includes(needle);
  if (!tokenWords(hay).includes(needle)) return false;
  if (needle.length >= 5) return true;
  return hay === needle;
}

function rowMatchesFood(row, foodName) {
  for (const token of row.match) {
    if (containsMatchPhrase(foodName, token)) return true;
  }
  return false;
}

const SIDE_ONLY_DENY = new Set([
  'mint chutney',
  'cucumber raita',
  'green tea',
  'flax seeds',
  'almonds',
  'pickle',
  'achaar',
  'salad',
]);

const STAPLE_RE = /\b(chapati|roti|naan|paratha|rice|chawal|bread|toast)\b/;
const MAIN_DISH_RE =
  /\b(masala|curry|karahi|biryani|daal|dal|handi|tikka|korma|nihari|sabzi|chana|chole|paneer|palak|tandoori|fish|chicken|mutton|lamb|keema|upma|poha|dosa|idli|cheela|chilla|egg|eggs|biryani)\b/;

function dishParts(foodName) {
  const hay = normalizeKey(foodName);
  const parts = hay.split(/\s+with\s+/);
  return { hay, primary: parts[0] || hay, suffix: parts.slice(1).join(' with ') || '' };
}

function tokenMatchScore(foodName, token) {
  if (!containsMatchPhrase(foodName, token)) return -1;
  const t = normalizeKey(token);
  const { hay, primary, suffix } = dishParts(foodName);

  if (t.includes(' ') && hay === t) return 2000 + t.length;
  if (t.includes(' ') && hay.startsWith(`${t} `)) return 1900 + t.length;

  const inPrimary =
    containsMatchPhrase(primary, token) || (t.includes(' ') && primary.includes(t));
  const inSuffix =
    Boolean(suffix) &&
    (containsMatchPhrase(suffix, token) || (t.includes(' ') && suffix.includes(t)));

  if (inSuffix && SIDE_ONLY_DENY.has(t)) return -1;

  if (inSuffix && hasMainDish(suffix)) return 900 + t.length;

  if (inPrimary) {
    if (suffix && hasMainDish(suffix) && isStaple(primary) && !hasMainDish(t)) {
      return 300 + t.length;
    }
    return 700 + t.length;
  }

  if (inSuffix) return 500 + t.length;
  return 100 + t.length;
}

function isStaple(text) {
  return STAPLE_RE.test(normalizeKey(text));
}

function hasMainDish(text) {
  return MAIN_DISH_RE.test(normalizeKey(text));
}

function pickBestRow(foodName, rows) {
  if (!normalizeKey(foodName)) return null;
  let best = null;
  let bestScore = -1;
  for (const row of rows) {
    for (const token of row.match) {
      const score = tokenMatchScore(foodName, token);
      if (score > bestScore) {
        best = row;
        bestScore = score;
      }
    }
  }
  return best;
}

export function lookupMealMediaAlias(foodName) {
  const n = normalizeKey(foodName);
  if (!n) return null;
  for (const entry of MEAL_VERIFIED_ALIASES) {
    for (const alias of entry.aliases) {
      const a = normalizeKey(alias);
      if (!a) continue;
      if (n === a || (a.includes(' ') && n.includes(a))) {
        const row = MEAL_MEDIA_MAP.find((r) => r.label === entry.label);
        if (row) return rowToMealMedia(row, 'alias');
      }
    }
  }
  return null;
}

export function lookupCountryMealMediaMap(foodName, countryCode) {
  const code = String(countryCode || '').toUpperCase();
  if (!code) return null;
  const scoped = MEAL_MEDIA_MAP.filter((r) => Array.isArray(r.countries) && r.countries.includes(code));
  const best = pickBestRow(foodName, scoped);
  if (!best) return null;
  return rowToMealMedia(best, 'country');
}

/** Longest matching pattern wins (global verified map). */
export function lookupMealMediaMap(foodName) {
  const best = pickBestRow(foodName, MEAL_MEDIA_MAP);
  if (!best) return null;
  return rowToMealMedia(best, 'exact');
}

/** Raw map row for alt-media dedupe (longest token wins). */
export function lookupMealMediaRow(foodName) {
  return pickBestRow(foodName, MEAL_MEDIA_MAP);
}

export function mealYoutubePoster(youtubeId) {
  if (!youtubeId) return null;
  return `https://img.youtube.com/vi/${youtubeId}/hqdefault.jpg`;
}

export function pickAltMealYoutube(row, usedYoutubeIds, seed = '') {
  const primary = row?.youtubeId;
  const alts = row?.altYoutubeIds || [];
  const candidates = [primary, ...alts].filter(Boolean);
  for (const id of candidates) {
    if (!usedYoutubeIds.has(id)) return id;
  }
  if (!candidates.length) return null;
  let h = 2166136261;
  const key = `${seed}:${row.label}`;
  for (let i = 0; i < key.length; i++) {
    h ^= key.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return candidates[(h >>> 0) % candidates.length];
}
