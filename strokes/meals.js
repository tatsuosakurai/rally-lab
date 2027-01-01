((root) => {
  // 100gあたりの [kcal, たんぱく質, 脂質, 炭水化物]。文部科学省の食品成分データベース（肉と魚は「焼き」と書いたもの以外は生、ごはんは炊いた後）。
  const FOODS = {
    rice: ['ごはん', 156, 2.5, 0.3, 37.1],
    breast: ['鶏むね肉（皮なし）', 105, 23.3, 1.9, 0.1],
    thigh: ['鶏もも肉（皮なし）', 113, 19.0, 5.0, 0],
    salmon: ['鮭', 124, 22.3, 4.1, 0.1],
    tuna: ['まぐろ赤身', 115, 26.4, 1.4, 0.1],
    pork: ['豚ヒレ肉', 118, 22.2, 3.7, 0.3],
    egg: ['卵', 142, 12.2, 10.2, 0.4],
    tofu: ['木綿豆腐', 73, 7.0, 4.9, 1.5],
    broccoli: ['ブロッコリー', 37, 5.4, 0.6, 6.6],
    potato: ['蒸したさつまいも（皮つき）', 129, 0.9, 0.2, 33.7],
    oil: ['オリーブ油', 894, 0, 100, 0],
    // コンビニの品は商品ごとの値ではなく、同じ種類の食品の値で計算する。
    chicken: ['サラダチキン', 105, 23.3, 1.9, 0.1],
    saba: ['さばの塩焼き', 264, 25.2, 22.4, 0.4],
    grilled: ['鮭の塩焼き', 160, 29.1, 5.1, 0.1],
    boiled: ['ゆで卵', 134, 12.5, 10.4, 0.3],
    natto: ['納豆', 184, 16.5, 10.0, 12.1],
    edamame: ['枝豆（さやを除く）', 143, 13.0, 7.6, 10.6],
    banana: ['バナナ', 93, 1.1, 0.2, 22.5],
    sashimi: ['まぐろの刺身', 115, 26.4, 1.4, 0.1],
    yakitori: ['鶏ももの焼き鳥（塩）', 113, 19.0, 5.0, 0],
    beer: ['ビール', 39, 0.3, 0, 3.1],
  };
  const RICE = [150, 200, 250];

  // 参考にした食事法に書かれていた朝食の値。kcal は たんぱく質4・脂質9・炭水化物4 で計算した。
  const YOGURT = {
    title: 'ヨーグルトボウル',
    parts: ['低脂肪ギリシャヨーグルト 405g', 'ホエイプロテイン 1杯', 'グラノーラ 40g', '冷凍ブルーベリー 120g'],
    nutrition: { kcal: 619, protein: 69, fat: 11, carbs: 61 },
  };
  // セブン‐イレブンの商品ページの値（2027年1月1日に確認）。おにぎりは「熟成仕立て紀州南高梅」。
  const ONIGIRI = { kcal: 166, protein: 2.9, fat: 0.8, carbs: 37.8 };
  const SASAMI = { title: 'ささみ揚げ', parts: ['ささみ揚げ（梅しそ） 1個'], nutrition: { kcal: 130, protein: 10.7, fat: 5.4, carbs: 9.8 } };
  const EGGS = { title: 'ゆで卵', foods: { boiled: 100 } };
  const BREAKFASTS = [['1', 'おにぎり1個'], ['2', 'おにぎり2個'], ['yogurt', 'ヨーグルト']];
  const onigiri = (count) => ({
    title: `おにぎり${count}個`, parts: [`コンビニのおにぎり ${count}個`],
    nutrition: Object.fromEntries(Object.entries(ONIGIRI).map(([key, value]) => [key, value * count])),
  });
  const SALMON_ONIGIRI = { part: '鮭のおにぎり 2個', nutrition: { kcal: 364, protein: 9, fat: 5.4, carbs: 71.8 } };
  const CHICKEN_SALAD = { part: 'たんぱく質が摂れる鶏むね肉サラダ 1個', nutrition: { kcal: 186, protein: 21.7, fat: 9.3, carbs: 4.7 } };
  const RADISH_SALAD = { part: '大根サラダ 1袋', nutrition: { kcal: 21, protein: 0.7, fat: 0.1, carbs: 5.5 } };
  const SNACKS = {
    home: { title: '蒸したさつまいも', foods: { potato: 100 } },
    store: { title: 'バナナ1本', foods: { banana: 100 } },
  };
  const bowl = (title, foods) => ({ title, foods: { rice: 0, ...foods } });
  const side = { tofu: 100, broccoli: 100, oil: 5 };
  const LUNCH = bowl('蒸し鶏とブロッコリーの弁当', { breast: 120, broccoli: 100, oil: 5 });
  const salmon = bowl('焼き鮭と冷ややっこの定食', { salmon: 120, ...side });
  const WEEK = [
    { day: '月', lunch: LUNCH, dinner: salmon },
    { day: '火', lunch: LUNCH, dinner: bowl('豚ヒレのソテーと冷ややっこの定食', { pork: 120, ...side }) },
    { day: '水', lunch: LUNCH, dinner: bowl('まぐろの刺身と冷ややっこの定食', { tuna: 120, ...side }) },
    { day: '木', lunch: LUNCH, dinner: salmon },
    { day: '金', lunch: LUNCH, dinner: bowl('鶏ももの照り焼きと冷ややっこの定食', { thigh: 120, ...side }) },
    { day: '土', lunch: bowl('親子丼とブロッコリー', { thigh: 100, egg: 50, broccoli: 100 }), dinner: bowl('豚ヒレと豆腐の鍋', { pork: 120, ...side }) },
    { day: '日', lunch: bowl('まぐろ丼とブロッコリー', { tuna: 120, broccoli: 100, oil: 5 }), dinner: bowl('鶏ももと豆腐の鍋', { thigh: 120, ...side }) },
  ];

  const storeLunch = { title: 'サラダチキンと鮭おにぎり', items: [SALMON_ONIGIRI, RADISH_SALAD], foods: { chicken: 110, boiled: 50 } };
  const storeWeekend = { title: '鶏むね肉サラダと鮭おにぎり', items: [SALMON_ONIGIRI, CHICKEN_SALAD], foods: { boiled: 50 } };
  const storeSalmon = bowl('鮭の塩焼きと枝豆', { grilled: 80, edamame: 50, broccoli: 100 });
  const storeSaba = bowl('さばの塩焼きと冷ややっこ', { saba: 80, tofu: 150, broccoli: 100 });
  const storeChicken = bowl('サラダチキンと納豆', { chicken: 110, natto: 40, broccoli: 100 });
  const STORE_WEEK = [storeSalmon, storeChicken, storeSaba, storeSalmon, storeChicken, storeSaba, storeSalmon]
    .map((dinner, i) => ({ day: WEEK[i].day, lunch: i < 5 ? storeLunch : storeWeekend, dinner }));
  const PLACES = [['plan', '献立どおり'], ['izakaya', '居酒屋'], ['saizeriya', 'サイゼリヤ'], ['choushimaru', 'すし銚子丸']];
  // unknown の店は、たんぱく質の値が公表されていない。推測で埋めず、1日の合計から外す。
  const DINNERS_OUT = {
    izakaya: {
      title: '居酒屋', items: [{ part: 'おにぎり 1個', nutrition: ONIGIRI }],
      foods: { sashimi: 80, yakitori: 120, tofu: 150, edamame: 50 },
    },
    saizeriya: {
      title: 'サイゼリヤ', parts: ['若鶏のディアボラ風', '柔らか青豆の温サラダ', 'スモールライス'],
      unknown: 'カロリーとたんぱく質は確かめられませんでした',
    },
    choushimaru: {
      title: 'すし銚子丸', parts: ['まぐろ 99kcal', '生あじ 86kcal', '活〆みやび鯛 97kcal', '海老 75kcal', 'オーロラサーモン 143kcal'],
      unknown: '1皿ずつで約500kcal。たんぱく質は公表されていません',
    },
  };
  const beer = (drinks) => ({ title: `ビール中ジョッキ${drinks}杯`, foods: { beer: drinks * 400 } });
  const weekOf = (style) => (style === 'store' ? STORE_WEEK : WEEK);

  const sum = (list) => list.reduce((a, b) => ({ kcal: a.kcal + b.kcal, protein: a.protein + b.protein, fat: a.fat + b.fat, carbs: a.carbs + b.carbs }));
  const amounts = (meal, rice) => Object.entries(meal.foods || {}).map(([id, grams]) => [id, id === 'rice' ? rice : grams]);
  const partsOf = (meal, rice) => meal.parts || [...(meal.items || []).map(({ part }) => part), ...amounts(meal, rice).map(([id, grams]) => `${FOODS[id][0]} ${grams}g`)];
  const nutritionOf = (meal, rice) => meal.nutrition || sum([...(meal.items || []).map(({ nutrition }) => nutrition), ...amounts(meal, rice).map(([id, grams]) => {
    const [, kcal, protein, fat, carbs] = FOODS[id].map((value) => (typeof value === 'number' ? (value * grams) / 100 : value));
    return { kcal, protein, fat, carbs };
  })]);
  const mealsOf = ({ lunch, dinner }, { style = 'home', breakfast, tennis = 0, sasami = false, eggs = false, place = 'plan', drinks = 0 }) => [
    ['朝', breakfast === 'yogurt' ? YOGURT : onigiri(Number(breakfast))],
    ...(eggs ? [['追加', EGGS]] : []),
    ['昼', lunch], ['間食', SNACKS[style]],
    ...(tennis ? [['テニス前', onigiri(tennis)]] : []),
    ...(sasami ? [['追加', SASAMI]] : []),
    ['夕', DINNERS_OUT[place] || dinner],
    ...(place !== 'plan' && drinks ? [['お酒', beer(drinks)]] : []),
  ];
  const dayTotal = (day, choice) => sum(mealsOf(day, choice).filter(([, meal]) => !meal.unknown).map(([, meal]) => nutritionOf(meal, choice.rice)));

  const proteinRange = (goal) => ({ min: Math.round(goal * 1.5), max: Math.round(goal * 2.2) });
  function proteinAdvice(protein, goal) {
    const { min, max } = proteinRange(goal);
    if (protein < min) return `目安より約${Math.round(min - protein)}g少なめです。朝にゆで卵、ヨーグルト、サラダチキンのどれかを足すか、昼と夕の肉か魚を増やします。`;
    if (protein > max) return `目安より約${Math.round(protein - max)}g多めです。追加の品か、肉や魚を減らします。`;
    return '目安の範囲に入っています。';
  }

  const BASELINE = [
    ['朝', 'おにぎり1〜2個に、ゆで卵かギリシャヨーグルトを足す'],
    ['昼', 'サラダチキン、おにぎり2個、カットサラダ'],
    ['夕', '焼き魚か刺身の定食。ごはんは普通盛り'],
  ];
  const ORDERS = [
    ['定食屋', '焼き魚か鶏肉の定食。揚げ物は選ばず、ごはんは普通盛り'],
    ['牛丼屋', '牛丼の並盛りに、卵とサラダを足す'],
    ['そば・うどん屋', '温かいそばかうどんに、卵か鶏肉をのせる。天ぷらは付けない'],
    ['居酒屋', '刺身、焼き鳥（塩）、冷ややっこ、枝豆。最後におにぎり1個'],
    ['サイゼリヤ', '若鶏のディアボラ風、柔らか青豆の温サラダ、スモールライス。軽くしたい日はチキンのサラダと田舎風ミネストローネ'],
    ['すし銚子丸', 'まぐろ、あじ、鯛、海老など5皿ほど。海老フライ握り（248kcal）や爆盛り（270kcal以上）は1皿まで'],
    ['ホテルの朝食', '卵、焼き魚、ヨーグルト、果物。主食はごはん1杯に決める'],
  ];

  const meals = { FOODS, RICE, BREAKFASTS, PLACES, DINNERS_OUT, weekOf, BASELINE, ORDERS, mealsOf, partsOf, nutritionOf, dayTotal, proteinRange, proteinAdvice };
  if (typeof module !== 'undefined') module.exports = meals;
  else root.Meals = meals;
})(globalThis);
