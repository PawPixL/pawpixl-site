/* PawPixl: Make a Card for Wuthering Waves (/wuwa/create).
   Makes a shareable picture from what a player saved in My WuWa Roster and My WuWa Teams: a build card, a team card and
   a roster showcase, in the same three sizes and with the same page layout (cg classes) as the Genshin creator.
   WuWa data only. It reads the WuWa roster (pp.wuwa.roster) through wuwa-roster-core.js and never touches the Genshin
   roster, the Genshin creator (create.js) or any Genshin data. Everything is drawn in this browser on a canvas.
   A build is the player's own when they saved one, otherwise PawPixl's guide example, and the card says which. Anything not saved is
   shown as not saved, never filled in. The stat screen the player typed comes first; other stats and the team damage estimate come from
   the WuWa Build Lab and Team Lab, and the estimate is always labelled as one.
   Languages: the page and the picture follow the site language. Official names (Resonators, weapons, Echoes, Sonata,
   stats) come from the published names.<lang>.json files; Arabic keeps the English names. PawPixl's own labels are in CT.
   Glow-up: save a Resonator as a "before" (kept on this device, pp.wuwa.snaps), improve them, and get a before-and-now picture.
   It lists only saved facts that changed (levels, Chain, weapon, Echoes, Sonata, typed stats). No damage is claimed.
   Adjust artwork: zoom and drag each Resonator's art; saved per Resonator on this device.
   Send to Discord: the picture goes to the player's own private folder (the same one the Genshin creator uses), under a
   WuWa file name. It stays switched off (DISCORD_READY) until the PawPixl Discord bot can post WuWa cards. */
(function () {
'use strict';
const RC = window.PPWuwaRoster, KEY = 'pp.wuwa.roster', SKEY = 'pp.wuwa.create';
const DISCORD_READY = false;
const FMT = { v: [1080, 1920, 'Vertical', '1080 × 1920'], s: [1080, 1080, 'Square', '1080 × 1080'], l: [1920, 1080, 'Landscape', '1920 × 1080'] };
const KINDS = [['build', 'Build card'], ['team', 'Team card'], ['roster', 'Roster showcase'], ['glow', 'Glow-up']];
const SNAPK = 'pp.wuwa.snaps';
const TEAL = '#19d3b5', GOLD = '#f2c45a', INK = '#f3f5fb', MUT = 'rgba(232,236,248,.66)', DIM = 'rgba(232,236,248,.42)';
const BODY = 'Poppins, "Noto Sans", "Noto Sans JP", "Noto Sans SC", "Noto Sans Arabic", system-ui, -apple-system, "Segoe UI", sans-serif', DISP = 'Anton, Poppins, "Noto Sans", system-ui, sans-serif';
const EL2 = { Glacio: ['#3aa8ff', '#a9dcff'], Fusion: ['#ff6a3d', '#ffb08a'], Electro: ['#a066ff', '#d3b6ff'], Aero: ['#2fd3a8', '#9ff0d8'], Spectro: ['#e7c13c', '#fff0a8'], Havoc: ['#d0457f', '#f2a0c4'] };
const NEUT = ['#19d3b5', '#f2c45a'];
const RARC = { 5: ['#a8692f', '#e0a54e'], 4: ['#6b4f9e', '#a681d6'], 3: ['#3d6c99', '#6aa6d6'], 2: ['#3f7a5b', '#6fb48d'], 1: ['#5c636e', '#8b939e'] };
const FLAT = new Set(['hp', 'attack', 'def']);
const FSHORT = { basic: 'Basic', skill: 'Skill', forte: 'Forte', liberation: 'Liberation', intro: 'Intro' };
const DEF = { tdmg: true, title: '', subs: true, panel: true, note: false, forte: true, el: '', rar: '' };
let C = null, X = null, D = null, DOC = null, st = null, TOKEN = 0, LAST = null, LANG = 'en', NM = null, SLOTS = [];
const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, m => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[m]));
const $ = id => document.getElementById(id);

/* ---------- languages: PawPixl's own labels. Columns: English, French, Spanish, Japanese, Chinese, Arabic ---------- */
const CT_ROWS = [
 ["Make a card", "Créer une carte", "Crear una tarjeta", "カードを作る", "制作卡片", "أنشئ بطاقة"],
 ["Pick a Resonator, add a team, share the card.", "Choisis un Résonateur, ajoute une équipe, partage la carte.", "Elige un Resonador, añade un equipo y comparte la tarjeta.", "共鳴者を選び、チームを加えて、カードをシェア。", "选择共鸣者，加入队伍，分享卡片。", "اختر شخصية، أضف فريقاً، وشارك البطاقة."],
 ["Build", "Build", "Build", "ビルド", "配装", "التشكيلة"],
 ["Roster", "Collection", "Colección", "所持キャラ", "角色", "الشخصيات"],
 ["Change Resonator", "Changer de Résonateur", "Cambiar de Resonador", "共鳴者を変更", "更换共鸣者", "غيّر الشخصية"],
 ["Choose a Resonator", "Choisis un Résonateur", "Elige un Resonador", "共鳴者を選ぶ", "选择共鸣者", "اختر شخصية"],
 ["Guide build", "Build du guide", "Build de la guía", "ガイドのビルド", "攻略配装", "تشكيلة الدليل"],
 ["Guide team", "Équipe du guide", "Equipo de la guía", "ガイドのチーム", "攻略队伍", "فريق الدليل"],
 ["Not your equipment", "Pas ton équipement", "No es tu equipamiento", "自分の装備ではありません", "并非你的装备", "ليست معداتك"],
 ["Not saved yet: {x}", "Pas encore enregistré : {x}", "Aún sin guardar: {x}", "未保存：{x}", "尚未保存：{x}", "لم يُحفظ بعد: {x}"],
 ["weapon", "arme", "arma", "武器", "武器", "السلاح"],
 ["Weapon not saved", "Arme non enregistrée", "Arma sin guardar", "武器は未保存", "未保存武器", "السلاح غير محفوظ"],
 ["No Sonata bonus", "Aucun bonus Sonata", "Sin bonificación Sonata", "ハーモニー効果なし", "无合鸣效果", "لا مكافأة سوناتا"],
 ["Edit my build", "Modifier mon build", "Editar mi build", "マイビルドを編集", "编辑我的配装", "عدّل تشكيلتي"],
 ["Use my own build instead", "Utiliser mon propre build", "Usar mi propio build", "自分のビルドを使う", "改用我的配装", "استخدم تشكيلتي بدلاً منها"],
 ["optional", "facultatif", "opcional", "任意", "可选", "اختياري"],
 ["Clear", "Effacer", "Quitar", "クリア", "清除", "مسح"],
 ["Add", "Ajouter", "Añadir", "追加", "添加", "إضافة"],
 ["More teams", "Plus d’équipes", "Más equipos", "ほかのチーム", "更多队伍", "فرق أخرى"],
 ["Choose another team", "Choisir une autre équipe", "Elegir otro equipo", "別のチームを選ぶ", "选择其他队伍", "اختر فريقاً آخر"],
 ["Add a teammate", "Ajouter un coéquipier", "Añadir un compañero", "チームメイトを追加", "添加队友", "أضف زميلاً"],
 ["Swap {n}", "Remplacer {n}", "Cambiar {n}", "{n}を入れ替える", "更换{n}", "بدّل {n}"],
 ["Remove {n}", "Retirer {n}", "Quitar {n}", "{n}を外す", "移除{n}", "أزل {n}"],
 ["Teams with {n}", "Équipes avec {n}", "Equipos con {n}", "{n}のチーム", "含{n}的队伍", "فرق مع {n}"],
 ["Choose a team", "Choisis une équipe", "Elige un equipo", "チームを選ぶ", "选择队伍", "اختر فريقاً"],
 ["PawPixl guide teams", "Équipes des guides PawPixl", "Equipos de las guías PawPixl", "PawPixlガイドのチーム", "PawPixl 攻略队伍", "فرق أدلة PawPixl"],
 ["Search", "Rechercher", "Buscar", "検索", "搜索", "بحث"],
 ["Everyone", "Tous", "Todos", "全員", "全部", "الجميع"],
 ["Nobody matches.", "Aucun résultat.", "Sin resultados.", "見つかりません。", "没有匹配项。", "لا توجد نتائج."],
 ["Tall", "Vertical", "Vertical", "縦長", "竖版", "طولي"],
 ["Wide", "Paysage", "Horizontal", "横長", "横版", "عريض"],
 ["More options", "Plus d’options", "Más opciones", "その他の設定", "更多选项", "خيارات أخرى"],
 ["Download", "Télécharger", "Descargar", "ダウンロード", "下载", "تنزيل"],
 ["Share", "Partager", "Compartir", "シェア", "分享", "مشاركة"],
 ["Copy", "Copier", "Copiar", "コピー", "复制", "نسخ"],
 ["Move art", "Déplacer l’image", "Mover la imagen", "イラストを動かす", "移动立绘", "حرّك الصورة"],
 ["Reset the card", "Réinitialiser la carte", "Restablecer la tarjeta", "カードをリセット", "重置卡片", "أعد ضبط البطاقة"],
 ["Made in your browser. Nothing is uploaded.", "Créée dans ton navigateur. Rien n’est envoyé.", "Hecha en tu navegador. No se sube nada.", "ブラウザ内で作成。アップロードはされません。", "在浏览器中生成，不会上传。", "تُنشأ في متصفحك ولا يُرفع شيء."],
 ["Team damage", "Dégâts d’équipe", "Daño del equipo", "チームダメージ", "队伍伤害", "ضرر الفريق"],
 ["{v} in one rotation", "{v} en une rotation", "{v} en una rotación", "1ローテで{v}", "一轮循环 {v}", "{v} في دورة واحدة"],
 ["Estimate, real numbers differ", "Estimation, le réel varie", "Estimado, lo real varía", "推定値・実際とは異なります", "估算值，实际会有差异", "تقدير، الأرقام الفعلية تختلف"],
 ["{p} of the damage", "{p} des dégâts", "{p} del daño", "ダメージの{p}", "伤害占比 {p}", "{p} من الضرر"],
 ["Damage estimate", "Estimation des dégâts", "Estimación de daño", "ダメージ推定", "伤害估算", "تقدير الضرر"],
 ["Stats", "Stats", "Atributos", "ステータス", "属性", "الإحصاءات"],
 ["DMG", "DGT", "Daño", "ダメージ", "伤害", "ضرر"],
 ["Change", "Changer", "Cambiar", "変更", "更换", "تغيير"],
 ["Name on the card", "Nom sur la carte", "Nombre en la tarjeta", "カードに載せる名前", "卡片上的名称", "الاسم على البطاقة"],
 ["Build a different team in Team Lab", "Créer une autre équipe dans Team Lab", "Crear otro equipo en Team Lab", "Team Labで別のチームを作る", "在 Team Lab 组建其他队伍", "أنشئ فريقاً آخر في Team Lab"],
 ["Copying is blocked in this browser. Use Download.", "La copie est bloquée dans ce navigateur. Utilise Télécharger.", "Copiar está bloqueado en este navegador. Usa Descargar.", "このブラウザではコピーできません。ダウンロードしてください。", "此浏览器不允许复制，请使用下载。", "النسخ محظور في هذا المتصفح. استخدم التنزيل."],
 ['My build', 'Mon build', 'Mi build', 'マイビルド', '我的配装', 'تشكيلتي'],
 ['My team', 'Mon équipe', 'Mi equipo', 'マイチーム', '我的队伍', 'فريقي'],
 ['My roster', 'Ma collection', 'Mi colección', 'マイキャラ', '我的角色', 'شخصياتي'],
 ['Weapon', 'Arme', 'Arma', '武器', '武器', 'السلاح'],
 ['Forte', 'Forte', 'Forte', 'スキル', '技能', 'المهارات'],
 ['Echoes', 'Échos', 'Ecos', '音骸', '声骸', 'الأصداء'],
 ['Sonata', 'Sonata', 'Sonata', 'ハーモニー', '合鸣', 'سوناتا'],
 ['Stat panel', 'Statistiques', 'Estadísticas', 'ステータス', '属性面板', 'الإحصاءات'],
 ['Note', 'Note', 'Nota', 'メモ', '备注', 'ملاحظة'],
 ['Notes', 'Notes', 'Notas', 'メモ', '备注', 'ملاحظات'],
 ['Lv {n}', 'Niv. {n}', 'Nv. {n}', 'Lv.{n}', '{n}级', 'م {n}'],
 ['Rank {n}', 'Rang {n}', 'Rango {n}', 'ランク{n}', '谐振{n}阶', 'الرتبة {n}'],
 ['Echo cost {a} of {b}', 'Coût des Échos {a} sur {b}', 'Coste de Ecos {a} de {b}', '音骸コスト {a}/{b}', '声骸COST {a}/{b}', 'تكلفة الأصداء {a} من {b}'],
 ['No weapon saved in My Roster', 'Aucune arme enregistrée', 'Ningún arma guardada', '武器は未保存', '未保存武器', 'لم يُحفظ سلاح'],
 ['Forte levels not saved', 'Niveaux de Forte non enregistrés', 'Niveles de Forte sin guardar', 'スキルLvは未保存', '未保存技能等级', 'لم تُحفظ مستويات المهارات'],
 ['No Echoes saved in My Roster', 'Aucun Écho enregistré', 'Ningún Eco guardado', '音骸は未保存', '未保存声骸', 'لم تُحفظ أصداء'],
 ['No Sonata bonus active', 'Aucun bonus de Sonata actif', 'Sin bonificación de Sonata activa', 'ハーモニー効果なし', '未激活合鸣效果', 'لا توجد مكافأة سوناتا مفعّلة'],
 ['No Echoes saved, so no Sonata bonus', 'Aucun Écho enregistré, donc aucun bonus de Sonata', 'Sin Ecos guardados, sin bonificación de Sonata', '音骸が未保存のためハーモニー効果なし', '未保存声骸，因此没有合鸣效果', 'لا أصداء محفوظة، فلا مكافأة سوناتا'],
 ['As typed in My Roster. PawPixl does not calculate these.', 'Tel que saisi dans Ma collection. PawPixl ne calcule pas ces valeurs.', 'Tal como lo escribiste. PawPixl no calcula estos valores.', '入力した値をそのまま表示。PawPixlは計算していません。', '按你填写的数值显示，PawPixl 不做计算。', 'كما كتبتها أنت. PawPixl لا يحسب هذه القيم.'],
 ['{n}-cost', 'Coût {n}', 'Coste {n}', 'コスト{n}', 'COST {n}', 'تكلفة {n}'],
 ['no Sonata saved', 'Sonata non enregistrée', 'Sonata sin guardar', 'ハーモニー未保存', '未保存合鸣', 'سوناتا غير محفوظة'],
 ['main stat not saved', 'stat principale non enregistrée', 'atributo principal sin guardar', 'メインステ未保存', '未保存主属性', 'الإحصاء الرئيسي غير محفوظ'],
 ['{n}-piece', '{n} pièces', '{n} piezas', '{n}セット', '{n}件套', '{n} قطع'],
 ['{n}pc', '{n}p', '{n}p', '{n}セット', '{n}件', '{n}ق'],
 ['Resonator {n}', 'Résonateur {n}', 'Resonador {n}', '共鳴者{n}', '共鸣者{n}', 'الشخصية {n}'],
 ['Not saved', 'Non enregistré', 'Sin guardar', '未保存', '未保存', 'غير محفوظ'],
 ['No bonus active', 'Aucun bonus actif', 'Sin bonificación activa', '効果なし', '未激活效果', 'لا مكافأة مفعّلة'],
 ['No Echoes saved', 'Aucun Écho enregistré', 'Ningún Eco guardado', '音骸未保存', '未保存声骸', 'لا أصداء محفوظة'],
 ['Main Echo', 'Écho principal', 'Eco principal', 'メイン音骸', '主声骸', 'الصدى الرئيسي'],
 ['Not marked as owned', 'Non marqué comme possédé', 'No marcado como obtenido', '所持チェックなし', '未标记为已拥有', 'غير محدد كمملوك'],
 ['My Resonators', 'Mes Résonateurs', 'Mis Resonadores', 'マイ共鳴者', '我的共鸣者', 'شخصياتي'],
 ['{a} of {b} owned', '{a} sur {b} possédés', '{a} de {b} obtenidos', '{b}人中{a}人所持', '已拥有 {a}/{b}', 'تملك {a} من {b}'],
 ['Page {a} of {b}', 'Page {a} sur {b}', 'Página {a} de {b}', '{a}/{b}ページ', '第{a}/{b}页', 'صفحة {a} من {b}'],
 ['Basic', 'Normale', 'Básico', '通常', '普攻', 'عادي'], ['Skill', 'Compétence', 'Habilidad', 'スキル', '技能', 'مهارة'], ['Liberation', 'Libération', 'Liberación', '解放', '解放', 'تحرير'], ['Intro', 'Intro', 'Intro', '変奏', '变奏', 'مقدمة'],
 ['Choose a Resonator you own.', 'Choisis un Résonateur que tu possèdes.', 'Elige un Resonador que tengas.', '所持している共鳴者を選んでください。', '请选择你拥有的共鸣者。', 'اختر شخصية تملكها.'],
 ['Choose one of your saved teams.', 'Choisis une de tes équipes enregistrées.', 'Elige uno de tus equipos guardados.', '保存したチームを選んでください。', '请选择一个已保存的队伍。', 'اختر أحد فرقك المحفوظة.'],
 ['Mark the Resonators you own in My Roster first.', 'Marque d’abord les Résonateurs que tu possèdes.', 'Primero marca los Resonadores que tienes.', '先に所持している共鳴者をチェックしてください。', '请先标记你拥有的共鸣者。', 'حدّد أولاً الشخصيات التي تملكها.'],
 /* the page */
 ['Make a Card', 'Créer une image', 'Crear una imagen', '画像を作る', '制作图片', 'إنشاء صورة'],
 ['A picture of your own build, team or roster to share. It uses what you saved in My Roster, so there is nothing to type again.', 'Une image de ton build, de ton équipe ou de ta collection à partager. Elle utilise ce que tu as enregistré, donc rien à retaper.', 'Una imagen de tu build, equipo o colección para compartir. Usa lo que guardaste, así que no hay nada que volver a escribir.', '自分のビルド、チーム、所持キャラをシェア用の画像に。保存した内容を使うので入力し直す必要はありません。', '把你的配装、队伍或角色做成可分享的图片。直接使用你保存的内容，无需重新填写。', 'صورة لتشكيلتك أو فريقك أو شخصياتك للمشاركة. تستخدم ما حفظته، فلا حاجة لكتابة شيء من جديد.'],
 ['My Roster', 'Ma collection', 'Mi colección', 'マイキャラ', '我的角色', 'شخصياتي'], ['My Teams', 'Mes équipes', 'Mis equipos', 'マイチーム', '我的队伍', 'فرقي'],
 ['Build card', 'Carte de build', 'Tarjeta de build', 'ビルドカード', '配装卡', 'بطاقة التشكيلة'], ['Team card', 'Carte d’équipe', 'Tarjeta de equipo', 'チームカード', '队伍卡', 'بطاقة الفريق'], ['Roster showcase', 'Vitrine de collection', 'Vitrina de colección', '所持キャラ一覧', '角色展示', 'عرض الشخصيات'],
 ['Size', 'Format', 'Tamaño', 'サイズ', '尺寸', 'الحجم'], ['Vertical', 'Vertical', 'Vertical', '縦長', '竖版', 'عمودي'], ['Square', 'Carré', 'Cuadrado', '正方形', '方形', 'مربع'], ['Landscape', 'Paysage', 'Horizontal', '横長', '横版', 'أفقي'],
 ['Choose what to show', 'Choisir quoi afficher', 'Elegir qué mostrar', '表示する項目を選ぶ', '选择显示内容', 'اختر ما يُعرض'],
 ['Download PNG', 'Télécharger le PNG', 'Descargar PNG', 'PNGをダウンロード', '下载 PNG', 'تنزيل PNG'], ['Copy image', 'Copier l’image', 'Copiar imagen', '画像をコピー', '复制图片', 'نسخ الصورة'],
 ['Adjust artwork', 'Ajuster l’illustration', 'Ajustar la ilustración', 'イラストを調整', '调整立绘', 'ضبط الرسم'], ['Send to Discord', 'Envoyer sur Discord', 'Enviar a Discord', 'Discordに送る', '发送到 Discord', 'إرسال إلى Discord'],
 ['Resonator', 'Résonateur', 'Resonador', '共鳴者', '共鸣者', 'الشخصية'], ['Resonator to show', 'Résonateur à afficher', 'Resonador a mostrar', '表示する共鳴者', '要显示的共鸣者', 'الشخصية المعروضة'],
 ['Team', 'Équipe', 'Equipo', 'チーム', '队伍', 'الفريق'], ['Team to show', 'Équipe à afficher', 'Equipo a mostrar', '表示するチーム', '要显示的队伍', 'الفريق المعروض'],
 ['Who to include', 'Qui inclure', 'A quién incluir', '含める共鳴者', '包含哪些角色', 'من يُضمَّن'], ['Attribute', 'Attribut', 'Atributo', '属性', '属性', 'العنصر'], ['Rarity', 'Rareté', 'Rareza', 'レア度', '稀有度', 'الندرة'],
 ['Every attribute', 'Tous les attributs', 'Todos los atributos', 'すべての属性', '全部属性', 'كل العناصر'], ['Every rarity', 'Toutes les raretés', 'Todas las rarezas', 'すべてのレア度', '全部稀有度', 'كل الندرات'], ['{n}★ only', '{n}★ seulement', 'Solo {n}★', '★{n}のみ', '仅{n}★', '{n}★ فقط'],
 ['Forte levels', 'Niveaux de Forte', 'Niveles de Forte', 'スキルLv', '技能等级', 'مستويات المهارات'], ['Echo substats', 'Stats secondaires des Échos', 'Atributos secundarios de Ecos', '音骸のサブステ', '声骸副属性', 'الإحصاءات الفرعية للأصداء'],
 ['Stat panel (what you typed)', 'Statistiques (ce que tu as saisi)', 'Estadísticas (lo que escribiste)', 'ステータス（入力した値）', '属性面板（你填写的数值）', 'الإحصاءات (ما كتبته)'], ['Your note', 'Ta note', 'Tu nota', 'メモ', '你的备注', 'ملاحظتك'], ['Team notes', 'Notes d’équipe', 'Notas del equipo', 'チームメモ', '队伍备注', 'ملاحظات الفريق'],
 ['Previous', 'Précédent', 'Anterior', '前へ', '上一页', 'السابق'], ['Next', 'Suivant', 'Siguiente', '次へ', '下一页', 'التالي'], ['Zoom', 'Zoom', 'Zoom', 'ズーム', '缩放', 'تكبير'], ['Reset', 'Réinitialiser', 'Restablecer', 'リセット', '重置', 'إعادة ضبط'], ['Artwork', 'Illustration', 'Ilustración', 'イラスト', '立绘', 'الرسم'], ['Done', 'Terminé', 'Listo', '完了', '完成', 'تم'],
 ['Drag the picture in the preview to move it.', 'Fais glisser l’image dans l’aperçu pour la déplacer.', 'Arrastra la imagen en la vista previa para moverla.', 'プレビューの画像をドラッグして動かせます。', '在预览中拖动图片即可移动。', 'اسحب الصورة في المعاينة لتحريكها.'],
 ['Made in your browser from My WuWa Roster. Nothing is uploaded. Anything you have not saved is shown as not saved, never filled in.', 'Créé dans ton navigateur à partir de ta collection WuWa. Rien n’est envoyé. Ce que tu n’as pas enregistré est indiqué comme non enregistré, jamais inventé.', 'Hecho en tu navegador con tu colección de WuWa. No se sube nada. Lo que no guardaste aparece como sin guardar, nunca se inventa.', 'ブラウザ内でマイキャラのデータから作成。アップロードはされません。未保存の項目は「未保存」と表示され、補完されません。', '在你的浏览器中根据已保存的角色数据生成，不会上传任何内容。未保存的内容会显示为未保存，不会自动填充。', 'تُصنع في متصفحك من شخصياتك المحفوظة. لا يُرفع أي شيء. ما لم تحفظه يظهر كغير محفوظ ولا يُملأ تلقائياً.'],
 ['Save a team in My Teams first.', 'Enregistre d’abord une équipe.', 'Primero guarda un equipo.', '先にチームを保存してください。', '请先保存一个队伍。', 'احفظ فريقاً أولاً.'],
 ['There is a lot here, so the text is at its smallest. Untick something under “Choose what to show” for a roomier picture.', 'Il y a beaucoup de contenu, le texte est donc au plus petit. Décoche un élément pour une image plus aérée.', 'Hay mucho contenido, así que el texto está al mínimo. Desmarca algo para una imagen más despejada.', '内容が多いため文字が最小になっています。表示項目を減らすと見やすくなります。', '内容较多，文字已缩到最小。取消勾选某些项目可让图片更宽松。', 'المحتوى كثير، لذا النص في أصغر حجم. ألغِ تحديد عنصر لصورة أوسع.'],
 ['A long note was shortened to fit.', 'Une longue note a été raccourcie.', 'Una nota larga se acortó para que cupiera.', '長いメモは短縮されました。', '较长的备注已被缩短。', 'تم اختصار ملاحظة طويلة.'],
 ['Some pictures could not be loaded. A letter is shown instead.', 'Certaines images n’ont pas pu être chargées. Une lettre est affichée à la place.', 'Algunas imágenes no se pudieron cargar. Se muestra una letra en su lugar.', '一部の画像を読み込めませんでした。代わりに文字を表示しています。', '部分图片无法加载，已用字母代替。', 'تعذّر تحميل بعض الصور. يظهر حرف بدلاً منها.'],
 ['Saved as {f}', 'Enregistré sous {f}', 'Guardado como {f}', '{f} として保存しました', '已保存为 {f}', 'حُفظ باسم {f}'],
 ['The picture could not be made. Try again.', 'L’image n’a pas pu être créée. Réessaie.', 'No se pudo crear la imagen. Inténtalo de nuevo.', '画像を作成できませんでした。もう一度お試しください。', '无法生成图片，请重试。', 'تعذّر إنشاء الصورة. حاول مرة أخرى.'],
 ['Copied. Paste it wherever you like.', 'Copié. Colle-la où tu veux.', 'Copiado. Pégala donde quieras.', 'コピーしました。お好きな場所に貼り付けてください。', '已复制，可粘贴到任意位置。', 'تم النسخ. الصقها حيث تشاء.'],
 ['Copying is blocked in this browser. Use Download PNG.', 'La copie est bloquée dans ce navigateur. Utilise Télécharger le PNG.', 'Copiar está bloqueado en este navegador. Usa Descargar PNG.', 'このブラウザではコピーできません。PNGをダウンロードしてください。', '此浏览器不允许复制，请使用下载 PNG。', 'النسخ محظور في هذا المتصفح. استخدم تنزيل PNG.'],
 ['Sign in to pawpixl.com first, then press Send to Discord again.', 'Connecte-toi d’abord à pawpixl.com, puis appuie de nouveau sur Envoyer sur Discord.', 'Primero inicia sesión en pawpixl.com y vuelve a pulsar Enviar a Discord.', '先にpawpixl.comにログインしてから、もう一度「Discordに送る」を押してください。', '请先登录 pawpixl.com，然后再次点击发送到 Discord。', 'سجّل الدخول إلى pawpixl.com أولاً، ثم اضغط إرسال إلى Discord مجدداً.'],
 ['Connect Discord first: type /link in Discord and follow its link. Then press Send to Discord again.', 'Connecte d’abord Discord : tape /link dans Discord et suis le lien. Puis appuie de nouveau sur Envoyer sur Discord.', 'Primero conecta Discord: escribe /link en Discord y sigue el enlace. Luego vuelve a pulsar Enviar a Discord.', '先にDiscordを連携してください：Discordで /link と入力し、リンクを開きます。その後もう一度送信してください。', '请先连接 Discord：在 Discord 输入 /link 并打开链接，然后再次发送。', 'اربط Discord أولاً: اكتب /link في Discord واتبع الرابط. ثم اضغط إرسال مجدداً.'],
 ['Sent to your PawPixl Discord folder.', 'Envoyé dans ton dossier Discord PawPixl.', 'Enviado a tu carpeta de Discord de PawPixl.', 'PawPixlのDiscordフォルダに送信しました。', '已发送到你的 PawPixl Discord 文件夹。', 'أُرسلت إلى مجلد Discord الخاص بك في PawPixl.'],
 ['Couldn’t send the card. Check your connection and try again.', 'Impossible d’envoyer la carte. Vérifie ta connexion et réessaie.', 'No se pudo enviar la tarjeta. Revisa tu conexión e inténtalo de nuevo.', 'カードを送信できませんでした。接続を確認してもう一度お試しください。', '无法发送卡片，请检查网络后重试。', 'تعذّر إرسال البطاقة. تحقق من اتصالك وحاول مجدداً.'],
 /* glow-up */
 ['Glow-up', 'Progression', 'Progreso', 'ビフォーアフター', '成长对比', 'التطوّر'],
 ['My glow-up', 'Ma progression', 'Mi progreso', 'マイ成長記録', '我的成长', 'تطوّري'],
 ['Before and now', 'Avant et maintenant', 'Antes y ahora', 'ビフォー＆ナウ', '之前与现在', 'قبل والآن'],
 ['Before', 'Avant', 'Antes', '以前', '之前', 'قبل'], ['Now', 'Maintenant', 'Ahora', '現在', '现在', 'الآن'],
 ['Since {d}', 'Depuis le {d}', 'Desde el {d}', '{d} から', '自 {d} 起', 'منذ {d}'],
 ['Level', 'Niveau', 'Nivel', 'レベル', '等级', 'المستوى'],
 ['Resonance Chain', 'Chaîne de résonance', 'Cadena de Resonancia', '共鳴チェーン', '共鸣链', 'سلسلة الرنين'],
 ['Weapon level', 'Niveau de l’arme', 'Nivel del arma', '武器レベル', '武器等级', 'مستوى السلاح'],
 ['Weapon rank', 'Rang de l’arme', 'Rango del arma', '武器ランク', '武器谐振', 'رتبة السلاح'],
 ['Echoes saved', 'Échos enregistrés', 'Ecos guardados', '保存した音骸', '已保存声骸', 'الأصداء المحفوظة'],
 ['Echo levels', 'Niveaux des Échos', 'Niveles de Ecos', '音骸レベル合計', '声骸等级合计', 'مستويات الأصداء'],
 ['Echo cost', 'Coût des Échos', 'Coste de Ecos', '音骸コスト', '声骸COST', 'تكلفة الأصداء'],
 ['None', 'Aucun', 'Ninguno', 'なし', '无', 'لا شيء'],
 ['{n} more changes', '{n} autres changements', '{n} cambios más', 'ほか{n}件', '另有 {n} 项变化', '{n} تغييرات أخرى'],
 ['Only what you saved in My Roster. No damage is claimed.', 'Uniquement ce que tu as enregistré. Aucun dégât n’est annoncé.', 'Solo lo que guardaste. No se afirma ningún daño.', '保存した内容のみ。ダメージは表示しません。', '仅显示你保存的内容，不涉及伤害数值。', 'فقط ما حفظته أنت. لا يُذكر أي ضرر.'],
 ['Nothing has changed since the “before” was saved. Update {n} in My Roster and come back.', 'Rien n’a changé depuis l’enregistrement de l’« avant ». Mets à jour {n} dans Ma collection et reviens.', 'Nada ha cambiado desde que guardaste el «antes». Actualiza a {n} en Mi colección y vuelve.', '「ビフォー」保存後の変更はありません。マイキャラで{n}を更新してからもう一度どうぞ。', '保存“之前”后还没有变化。请在我的角色中更新{n}后再来。', 'لم يتغير شيء منذ حفظ «قبل». حدّث {n} في شخصياتي ثم عُد.'],
 ['Save a “before” for this Resonator first, then come back after improving the build.', 'Enregistre d’abord un « avant » pour ce Résonateur, puis reviens après avoir amélioré le build.', 'Primero guarda un «antes» de este Resonador y vuelve después de mejorar el build.', '先にこの共鳴者の「ビフォー」を保存し、育成してからもう一度どうぞ。', '请先为该共鸣者保存“之前”，提升配装后再来。', 'احفظ «قبل» لهذه الشخصية أولاً، ثم عُد بعد تحسين التشكيلة.'],
 ['Save today as “before”', 'Enregistrer aujourd’hui comme « avant »', 'Guardar hoy como «antes»', '今の状態を「ビフォー」に保存', '将当前状态保存为“之前”', 'احفظ اليوم كـ«قبل»'],
 ['Replace the saved “before”?', 'Remplacer l’« avant » enregistré ?', '¿Reemplazar el «antes» guardado?', '保存済みの「ビフォー」を置き換えますか？', '替换已保存的“之前”？', 'استبدال «قبل» المحفوظ؟'],
 ['Saved as “before” ✓', 'Enregistré comme « avant » ✓', 'Guardado como «antes» ✓', '「ビフォー」に保存しました ✓', '已保存为“之前” ✓', 'حُفظ كـ«قبل» ✓'],
 ['“Before” saved on {d}.', '« Avant » enregistré le {d}.', '«Antes» guardado el {d}.', '「ビフォー」保存日：{d}', '“之前”保存于 {d}。', 'حُفظ «قبل» في {d}.'],
 ['No “before” saved for this Resonator yet.', 'Aucun « avant » enregistré pour ce Résonateur.', 'Aún no hay un «antes» guardado para este Resonador.', 'この共鳴者の「ビフォー」は未保存です。', '尚未为该共鸣者保存“之前”。', 'لا يوجد «قبل» محفوظ لهذه الشخصية بعد.'],
 ['Kept on this device. Improve the build in My Roster, then come back here.', 'Conservé sur cet appareil. Améliore le build dans Ma collection, puis reviens ici.', 'Se guarda en este dispositivo. Mejora el build en Mi colección y vuelve aquí.', 'この端末に保存されます。マイキャラで育成してから戻ってきてください。', '保存在此设备上。在我的角色中提升配装后再回来。', 'يُحفظ على هذا الجهاز. حسّن التشكيلة في شخصياتي ثم عُد إلى هنا.'],
 ['Sending…', 'Envoi…', 'Enviando…', '送信中…', '发送中…', 'جارٍ الإرسال…']
];
const CTI = { fr: 1, es: 2, ja: 3, zh: 4, ar: 5 }, CT = {}; CT_ROWS.forEach(r => { CT[r[0]] = r; });
/* stat words for Arabic, which has no official names file */
const AR_STAT = { 'HP': 'الصحة', 'ATK': 'الهجوم', 'DEF': 'الدفاع', 'Crit. Rate': 'معدل الحرجة', 'Crit. DMG': 'ضرر الحرجة', 'Energy Regen': 'تجديد الطاقة' };
function t(s, v) {
  let r = s; const i = CTI[LANG];
  if (i) { const row = CT[s]; if (row && row[i]) r = row[i]; else if (NM && NM.terms && NM.terms[s]) r = NM.terms[s]; else if (LANG === 'ar' && AR_STAT[s]) r = AR_STAT[s]; }
  return v ? r.replace(/\{(\w+)\}/g, (m, k) => (v[k] == null ? '' : v[k])) : r;
}
const nm = (grp, id, en) => (NM && NM[grp] && NM[grp][id]) || en || id;
const nRes = id => nm('res', id, (X.R[id] || {}).n), nWeap = id => nm('weap', id, (X.W[id] || {}).n), nEcho = id => nm('echo', id, (X.E[id] || {}).n), nSon = id => nm('son', id, (X.S[id] || {}).n);
const nEl = e => nm('el', e, e), nWt = w => nm('wt', w, w);
/* a stat label: the official word when the names file has it; "HP%" keeps its sign */
const nStat = k => { const L = RC.LABEL[k] || k; return /%$/.test(L) ? t(L.slice(0, -1)) + '%' : t(L); };

const IMG = new Map();
function loadImg(src) { if (!src) return Promise.resolve(null); if (IMG.has(src)) return IMG.get(src); const p = new Promise(res => { const i = new Image(); i.decoding = 'async'; i.onload = () => res(i); i.onerror = () => res(null); i.src = src; }); IMG.set(src, p); return p; }
const artSrc = p => D.A[p] ? C.B + 'art/' + p + '.webp' : '';
const headSrc = id => C.headSrc(id, D.A) || artSrc('res/' + id + '-head');
const fmtV = (stat, v) => v == null ? '' : FLAT.has(stat) ? String(Math.round(v)) : (Math.round(v * 10) / 10) + '%';

/* ---------- drawing helpers (the same look as the Genshin creator: dark backdrop, colour glow, PAWPIXL mark) ---------- */
const F = (c, w, px, fam) => { c.font = w + ' ' + Math.max(8, Math.round(px)) + 'px ' + (fam || BODY); };
function rr(c, x, y, w, h, r) { r = Math.min(r, w / 2, h / 2); c.beginPath(); c.moveTo(x + r, y); c.arcTo(x + w, y, x + w, y + h, r); c.arcTo(x + w, y + h, x, y + h, r); c.arcTo(x, y + h, x, y, r); c.arcTo(x, y, x + w, y, r); c.closePath(); }
function ell(c, t, maxW) { t = String(t == null ? '' : t); if (c.measureText(t).width <= maxW) return t; let lo = 0, hi = t.length; while (lo < hi) { const m = (lo + hi + 1) >> 1; if (c.measureText(t.slice(0, m).trimEnd() + '…').width <= maxW) lo = m; else hi = m - 1; } return lo ? t.slice(0, lo).trimEnd() + '…' : '…'; }
function fit(c, t, maxW, max, min, w, fam) { let px = max; for (; px > min; px -= 2) { F(c, w, px, fam); if (c.measureText(t).width <= maxW) return { px, t }; } F(c, w, min, fam); return { px: min, t: ell(c, t, maxW) }; }
let CUT = [];
/* wraps on spaces; text with no spaces (Japanese, Chinese) and over-long words break by character */
function wrap(c, t, maxW, maxLines) {
  const out = []; String(t || '').split(/\n/).forEach(par => { let line = ''; const put = w => { const tr = line ? line + ' ' + w : w; if (c.measureText(tr).width <= maxW) { line = tr; return; } if (line) { out.push(line); line = ''; } if (c.measureText(w).width <= maxW) { line = w; return; } let cur = ''; for (const ch of w) { if (c.measureText(cur + ch).width > maxW && cur) { out.push(cur); cur = ch; } else cur += ch; } line = cur; }; par.split(/\s+/).filter(Boolean).forEach(put); if (line) out.push(line); });
  if (maxLines && out.length > maxLines) { const cut = out.slice(0, maxLines); cut[maxLines - 1] = ell(c, cut[maxLines - 1] + ' …', maxW); CUT.push(t); return cut; } return out;
}
function hex(h) { h = h.replace('#', ''); if (h.length === 3) h = h.split('').map(x => x + x).join(''); return [0, 2, 4].map(i => parseInt(h.slice(i, i + 2), 16)); }
function mix(a, b, t) { const A = hex(a), B = hex(b); return 'rgb(' + A.map((v, i) => Math.round(v + (B[i] - v) * t)).join(',') + ')'; }
const rgba = (h, a) => 'rgba(' + hex(h).join(',') + ',' + a + ')';
function backdrop(c, W, H, cols) {
  c.fillStyle = '#090c17'; c.fillRect(0, 0, W, H); const R = Math.max(W, H);
  let g = c.createRadialGradient(W * .12, H * .02, 0, W * .12, H * .02, R * .75); g.addColorStop(0, rgba(cols[0], .36)); g.addColorStop(1, rgba(cols[0], 0)); c.fillStyle = g; c.fillRect(0, 0, W, H);
  g = c.createRadialGradient(W * .95, H * .98, 0, W * .95, H * .98, R * .7); g.addColorStop(0, rgba(cols[1], .2)); g.addColorStop(1, rgba(cols[1], 0)); c.fillStyle = g; c.fillRect(0, 0, W, H);
  c.save(); c.strokeStyle = rgba(cols[1], .09); c.lineWidth = 2; [.32, .46, .6].forEach(k => { c.beginPath(); c.arc(W * .92, H * .06, R * k, 0, Math.PI * 2); c.stroke(); }); c.restore();
  g = c.createRadialGradient(W / 2, H / 2, Math.min(W, H) * .35, W / 2, H / 2, R * .85); g.addColorStop(0, 'rgba(5,7,14,0)'); g.addColorStop(1, 'rgba(5,7,14,.55)'); c.fillStyle = g; c.fillRect(0, 0, W, H);
  g = c.createLinearGradient(0, 0, W, 0); g.addColorStop(0, cols[0]); g.addColorStop(1, cols[1]); c.fillStyle = g; c.fillRect(0, 0, W, 10); c.fillRect(0, H - 6, W, 6);
}
function brand(c, W, H, M, tag) {
  c.textBaseline = 'alphabetic'; c.textAlign = 'left'; F(c, 400, 34, DISP); const g = c.createLinearGradient(M, 0, M + 190, 0); g.addColorStop(0, TEAL); g.addColorStop(1, GOLD); c.fillStyle = g; c.save(); try { c.letterSpacing = '3px'; } catch (e) {} c.fillText('PAWPIXL', M, M + 30); c.restore();
  if (tag) { F(c, 600, 22, BODY); c.fillStyle = MUT; c.textAlign = 'right'; c.fillText(ell(c, tag, W - 2 * M - 230), W - M, M + 27); }
  const hl = c.createLinearGradient(M, 0, W - M, 0); hl.addColorStop(0, 'rgba(255,255,255,.22)'); hl.addColorStop(1, 'rgba(255,255,255,0)'); c.fillStyle = hl; c.fillRect(M, M + 46, W - 2 * M, 1.5);
  F(c, 700, 22, BODY); c.fillStyle = 'rgba(232,236,248,.72)'; c.textAlign = 'center'; c.save(); try { c.letterSpacing = '1.5px'; } catch (e) {} c.fillText('pawpixl.com', W / 2, H - M + 18); c.restore();
}
function tile(c, img, x, y, sz, cols, letter) {
  rr(c, x, y, sz, sz, sz * .2); const g = c.createLinearGradient(x, y, x + sz, y + sz); g.addColorStop(0, mix(cols[0], '#0b0e1a', .25)); g.addColorStop(1, mix(cols[1], '#0b0e1a', .5)); c.fillStyle = g; c.fill(); c.lineWidth = Math.max(1.5, sz * .02); c.strokeStyle = rgba(cols[1], .75); c.stroke();
  if (img) { c.save(); rr(c, x, y, sz, sz, sz * .2); c.clip(); const k = Math.max(sz / img.width, sz / img.height), w = img.width * k, h = img.height * k; c.imageSmoothingQuality = 'high'; c.drawImage(img, x + (sz - w) / 2, y + (sz - h) / 2, w, h); c.restore(); }
  else { F(c, 400, sz * .46, DISP); c.fillStyle = 'rgba(255,255,255,.8)'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(String(letter || '?').slice(0, 1).toUpperCase(), x + sz / 2, y + sz / 2 + sz * .03); }
}
/* Adjust artwork: one saved placement per Resonator. z = zoom (1 = fills the box), x and y = which part is in view (0..1) */
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const adjOf = k => { const a = (st && st.adj && st.adj[k]) || {}; return { z: clamp(+a.z || 1, 1, 3), x: a.x == null ? .5 : clamp(+a.x, 0, 1), y: a.y == null ? .12 : clamp(+a.y, 0, 1) }; };
/* a picture that fills a rounded box (cover). key = the Resonator, so the player's own placement is used and the box is draggable */
function cover(c, img, x, y, w, h, r, cols, letter, key) {
  c.save(); rr(c, x, y, w, h, r); const g = c.createLinearGradient(x, y, x + w, y + h); g.addColorStop(0, mix(cols[0], '#0b0e1a', .5)); g.addColorStop(1, mix(cols[1], '#0b0e1a', .72)); c.fillStyle = g; c.fill(); c.clip();
  if (img) { const a = key ? adjOf(key) : { z: 1, x: .5, y: .12 }, k = Math.max(w / img.width, h / img.height) * a.z, iw = img.width * k, ih = img.height * k; c.imageSmoothingQuality = 'high'; c.drawImage(img, x + (w - iw) * a.x, y + (h - ih) * a.y, iw, ih); if (key) SLOTS.push({ k: key, box: [x, y, w, h], iw, ih }); }
  else { F(c, 400, Math.min(w, h) * .5, DISP); c.fillStyle = 'rgba(255,255,255,.8)'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(String(letter || '?').slice(0, 1).toUpperCase(), x + w / 2, y + h / 2); }
  const f = c.createLinearGradient(0, y + h * .62, 0, y + h); f.addColorStop(0, 'rgba(9,12,23,0)'); f.addColorStop(1, 'rgba(9,12,23,.78)'); c.fillStyle = f; c.fillRect(x, y + h * .62, w, h * .38);
  c.restore(); c.save(); rr(c, x + 1.5, y + 1.5, w - 3, h - 3, r); c.lineWidth = 3; const b = c.createLinearGradient(x, y, x + w, y + h); b.addColorStop(0, cols[1]); b.addColorStop(1, cols[0]); c.strokeStyle = b; c.globalAlpha = .85; c.stroke(); c.restore();
}
function chips(c, list, x, y, w, s, cols, align) {
  F(c, 700, 20 * s, BODY); const W2 = list.map(t => c.measureText(t).width + 28 * s), tot = W2.reduce((a, b) => a + b, 0) + 10 * s * (list.length - 1); let cx = align === 'center' ? x + (w - Math.min(tot, w)) / 2 : x;
  list.forEach((t, i) => { if (cx + W2[i] > x + w + 1) return; rr(c, cx, y, W2[i], 36 * s, 18 * s); c.fillStyle = i === 0 ? rgba(cols[0], .3) : 'rgba(255,255,255,.08)'; c.fill(); c.fillStyle = INK; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(t, cx + W2[i] / 2, y + 19 * s); cx += W2[i] + 10 * s; }); c.textAlign = 'left'; c.textBaseline = 'top';
}
/* a titled panel around a block. A block is (w, s) => { h, draw(x, y) } */
function panel(c, title, inner, accent) {
  return (w, s) => { const th = 44 * s, pad = 18 * s, body = inner(w - 2 * pad, s); return { h: th + body.h + 2 * pad - 6 * s, draw(x, y) {
    rr(c, x, y, w, th + body.h + 2 * pad - 6 * s, 20 * s); c.fillStyle = 'rgba(10,14,26,.62)'; c.fill(); c.lineWidth = 1.5; c.strokeStyle = 'rgba(255,255,255,.09)'; c.stroke();
    rr(c, x + pad, y + pad + 1 * s, 5 * s, 20 * s, 2.5 * s); c.fillStyle = accent; c.fill(); F(c, 800, 18 * s, BODY); c.fillStyle = accent; c.textAlign = 'left'; c.textBaseline = 'top'; c.save(); try { c.letterSpacing = (2.4 * s) + 'px'; } catch (e) {} c.fillText(ell(c, title.toUpperCase(), w - 2 * pad - 20 * s), x + pad + 16 * s, y + pad); c.restore();
    body.draw(x + pad, y + pad + th - 6 * s); } }; };
}
const line = (c, text, color) => (w, s) => { const f = fit(c, text, w, 21 * s, 14 * s, 600); return { h: 30 * s, draw(x, y) { F(c, 600, f.px, BODY); c.fillStyle = color || DIM; c.textAlign = 'left'; c.textBaseline = 'top'; c.fillText(f.t, x, y + 2 * s); } }; };

/* ---------- what the player saved, read once per picture ---------- */
function loadDoc() { try { const j = JSON.parse(localStorage.getItem(KEY) || 'null'); return j ? RC.clean(j, X) : RC.blank(); } catch (e) { return RC.blank(); } }
const rv = id => DOC.resonators[id] || {};
const own = id => rv(id).own === 'own';
const owned = () => D.R.filter(r => own(r.id));
function build(id) {
  const R = X.R[id], x = rv(id), w = x.weapon ? DOC.weapons.find(y => y.uid === x.weapon) : null, E = (x.echoes || []).map(u => DOC.echoes.find(y => y.uid === u)).filter(Boolean);
  return { id, R, n: nRes(id), x, w, W: w ? X.W[w.id] : null, E, son: RC.sonataActive(x, DOC, X), cols: EL2[R.el] || NEUT, cost: E.reduce((a, e) => a + e.cost, 0) };
}
const artOf = (B, IM) => IM.get(artSrc('res/' + B.id + '-art')) || IM.get(headSrc(B.id));

/* ---------- blocks ---------- */
function idText(c, B, align) {
  return (w, s) => { const nmf = fit(c, B.n, w, 96 * s, 40 * s, 400, DISP), list = [t('Lv {n}', { n: B.x.lv || '?' }), 'S' + (B.x.chain || 0)].concat(B.E.length ? [t('Echo cost {a} of {b}', { a: B.cost, b: 12 })] : []);
    return { h: 34 * s + nmf.px * 1.1 + 34 * s + 48 * s, draw(x, y) { const ax = align === 'center' ? x + w / 2 : x; F(c, 700, 24 * s, BODY); c.fillStyle = GOLD; c.textAlign = align || 'left'; c.textBaseline = 'top'; c.save(); try { c.letterSpacing = (5 * s) + 'px'; } catch (e) {} c.fillText('★'.repeat(B.R.r || 0), ax, y); c.restore();
      F(c, 400, nmf.px, DISP); c.fillStyle = INK; c.fillText(nmf.t, ax, y + 34 * s); F(c, 600, 23 * s, BODY); c.fillStyle = B.cols[1]; c.fillText(ell(c, nEl(B.R.el) + ' · ' + nWt(B.R.wt), w), ax, y + 34 * s + nmf.px * 1.1); chips(c, list, x, y + 34 * s + nmf.px * 1.1 + 40 * s, w, s, B.cols, align); } }; };
}
const artBlock = (c, B, IM, ratio) => (w, s) => ({ h: w * ratio, draw(x, y) { cover(c, artOf(B, IM), x, y, w, w * ratio, 26 * s, B.cols, B.n, B.id); } });
/* art on the left, name and chips on the right */
function heroRow(c, B, IM) { return (w, s) => { const aw = w * .4, ah = aw * 1.18, tb = idText(c, B)(w - aw - 30 * s, s); return { h: Math.max(ah, tb.h), draw(x, y) { cover(c, artOf(B, IM), x, y, aw, ah, 26 * s, B.cols, B.n, B.id); tb.draw(x + aw + 30 * s, y + Math.max(0, (ah - tb.h) / 2)); } }; }; }


/* columns of blocks, shrunk together until every column fits its height */
function compose(cols, area, max) {
  let s = max || 1, made = null; const gap = () => 20 * s;
  for (; s >= .46; s -= .02) { made = cols.map(col => col.blocks.map(b => b(col.w, s))); if (made.every(M => M.reduce((a, m) => a + m.h, 0) + gap() * (M.length - 1) <= area.h)) break; }
  const fitOk = s >= .46; cols.forEach((col, i) => { const M = made[i], tot = M.reduce((a, m) => a + m.h, 0), spare = area.h - tot - gap() * (M.length - 1), extra = M.length > 1 ? Math.min(gap() * 1.2, Math.max(0, spare) / (M.length - 1)) : 0; let y = area.y; M.forEach(m => { m.draw(col.x, y); y += m.h + gap() + extra; }); });
  return { scale: Math.round(s * 100) / 100, fit: fitOk };
}

const GAME = 'Wuthering Waves';
/* ---------- the shared card look (the same as the Genshin cards): full-bleed art, glass panels, one clear number ---------- */
const LAB = () => (window.PPWuwaBuildLabUI && window.PPWuwaBuildLabUI.lib && window.PPWuwaBuildLabUI.lib.D()) ? window.PPWuwaBuildLabUI.lib : null, GSTY = 'accessible', PCT0 = k => /percent|rate|damage|regen|bonus/.test(k);
/* everything one card shows about one Resonator: what the player saved, or the guide's example. Missing parts stay missing. */
async function cardOf(id, src) {
  const L = LAB(), B = build(id), mine = src !== 'guide' && own(id), R = B.R; let b = null, tot = null; if (L) { try { await Promise.all([L.guide(id), L.skills(id)]); b = mine ? L.fromRoster(id) : L.fitCrit(L.styleBuild(id, GSTY), id); if (b) { const sh = L.compute(b, id).sh; tot = sh && sh.ok ? sh.total : null; } } catch (e) { b = null; } }
  const o = { id, n: B.n, R, cols: B.cols, mine, role: L ? String(L.roleOf(id) || '') : '', lv: mine ? B.x.lv || 0 : 90, chain: mine ? B.x.chain || 0 : 0, note: mine ? B.x.note || '' : '', forte: mine ? B.x.forte || null : b ? b.forte : null, w: null, son: [], E: [], stats: [] };
  if (mine) { if (B.w) o.w = { id: B.w.id, lv: B.w.lv, r: B.w.rank, st: (B.W || {}).r }; o.son = B.son.map(q => ({ id: q.set, n: q.pieces[q.pieces.length - 1] })); o.E = B.E.map(e => ({ id: e.id, cost: e.cost, lv: e.lv, main: e.main, subs: e.subs || [], me: B.x.mainEcho === e.uid })); }
  else if (b) { if (b.weapon && b.weapon.id) o.w = { id: b.weapon.id, lv: b.weapon.lv, r: b.weapon.r, st: (X.W[b.weapon.id] || {}).r }; o.son = (b.sets || []).map(s => ({ id: s.id, n: s.n })); o.E = (b.echoes || []).filter(e => e.cost).map((e, i) => ({ id: i ? '' : b.me, cost: e.cost, main: e.main ? { stat: e.main } : null, subs: [], me: !i })); }
  /* the stat screen the player typed or imported comes first; worked-out stats only when the build is complete */
  const P = mine && B.x.panel ? B.x.panel : null, ok = tot && (!mine || (o.w && (o.E.length === 5 || b.fromSum))), T = Object.assign({}, ok ? tot : {}, P || {}), ek = String(R.el).toLowerCase() + '_damage_bonus';
  ['attack', 'crit_rate', 'crit_damage', ek, 'energy_regen', 'hp'].forEach(k => { if (T[k] != null && +T[k] > 0) o.stats.push([k === ek ? nEl(R.el) + ' ' + t('DMG') : nStat(k), k === 'attack' || k === 'hp' ? Math.floor(+T[k] + 1e-6).toLocaleString('en-US') : (Math.round(T[k] * 10) / 10).toFixed(1) + '%', k]); });
  o.miss = mine ? [!o.w && t('weapon'), !o.E.length && !(b && b.fromSum) && t('Echoes')].filter(Boolean) : []; return o;
}
const cardImgs = o => [artSrc('res/' + o.id + '-art'), headSrc(o.id), o.w ? artSrc('weapons/' + o.w.id) : ''].concat(o.E.map(e => e.id ? artSrc('echoes/' + e.id) : ''), o.son.map(q => artSrc('sonata/' + q.id)));
const about = v => v >= 1e6 ? (v / 1e6).toFixed(2) + 'M' : v >= 1e5 ? Math.round(v / 1e3) + 'K' : (v / 1e3).toFixed(1) + 'K', share = (E, id) => Math.round(((E.A.find(a => a.id === id) || {}).v || 0) / (E.v || 1) * 100) + '%';
const mfit = (c, s, w, max, min, wt, fam) => { const f = fit(c, s, w, max, Math.max(16, min), wt, fam); F(c, wt, f.px, fam); return f; };
function txt(c, s, x, y, px, wt, col, w, al, fam) { c.textAlign = al || 'left'; c.textBaseline = 'alphabetic'; F(c, wt, Math.max(16, px), fam); const f = w ? mfit(c, s, w, Math.max(16, px), 16, wt, fam) : { t: s }; c.fillStyle = col; c.fillText(f.t, x, y); return c.measureText(f.t).width; }
function cap(c, s, x, y, px, col, w) { px = Math.max(16, px); F(c, 800, px, BODY); c.save(); try { c.letterSpacing = Math.round(px * .1) + 'px'; } catch (e) {} c.textAlign = 'left'; c.textBaseline = 'alphabetic'; c.fillStyle = col; c.fillText(w ? ell(c, String(s).toUpperCase(), w) : String(s).toUpperCase(), x, y); const q = c.measureText(String(s).toUpperCase()).width; c.restore(); return q; }
function glass(c, x, y, w, h, cols, a) { c.save(); rr(c, x, y, w, h, 18); c.fillStyle = 'rgba(14,18,34,' + (a || .8) + ')'; c.fill(); const g = c.createLinearGradient(x, y, x + w, y + h); g.addColorStop(0, rgba(cols[1], .1)); g.addColorStop(1, 'rgba(255,255,255,0)'); c.fillStyle = g; c.fill(); c.lineWidth = 1.5; c.strokeStyle = 'rgba(255,255,255,.1)'; c.stroke(); rr(c, x + 18, y, w - 36, 2.5, 1.2); const l = c.createLinearGradient(x, 0, x + w, 0); l.addColorStop(0, rgba(cols[1], 0)); l.addColorStop(.5, rgba(cols[1], .85)); l.addColorStop(1, rgba(cols[1], 0)); c.fillStyle = l; c.fill(); c.restore(); }
function mark(c, x, y, px) { F(c, 400, px, DISP); const g = c.createLinearGradient(x, 0, x + 160, 0); g.addColorStop(0, TEAL); g.addColorStop(1, GOLD); c.fillStyle = g; c.textAlign = 'left'; c.textBaseline = 'alphabetic'; c.save(); try { c.letterSpacing = '3px'; } catch (e) {} c.fillText('PAWPIXL', x, y); c.restore(); }
const site = (c, x, y, px) => { c.save(); try { c.letterSpacing = '1.5px'; } catch (e) {} txt(c, 'pawpixl.com', x, y, px, 700, 'rgba(232,236,248,.72)', 0, 'center'); c.restore(); };
/* art that fills an area and melts into the background; draggable through "Move art" */
function bleed(c, IM, o, x, y, w, h, dy) { const img = IM.get(artSrc('res/' + o.id + '-art')) || null, cx = x + w / 2, cy = y + h * .45; const gl = c.createRadialGradient(cx, cy, 0, cx, cy, Math.max(w, h) * .62); gl.addColorStop(0, rgba(o.cols[0], .62)); gl.addColorStop(1, rgba(o.cols[0], 0)); c.fillStyle = gl; c.fillRect(cx - 4000, 8, 8000, c.canvas.height - 14);
  c.save(); c.strokeStyle = rgba(o.cols[1], .16); c.lineWidth = 2; [.3, .4, .5].forEach(k => { c.beginPath(); c.arc(cx, cy, Math.min(w, h) * k * 1.15, 0, Math.PI * 2); c.stroke(); }); c.restore();
  if (!img) { const hd = IM.get(headSrc(o.id)), z = Math.min(w, h) * .5; tile(c, hd, cx - z / 2, cy - z / 2, z, o.cols, o.n); return; }
  const a = adjOf(o.id); if (dy != null && !(st.adj && st.adj[o.id])) a.y = dy; const k = Math.max(w / img.width, h / img.height) * a.z, iw = img.width * k, ih = img.height * k; c.save(); c.beginPath(); c.rect(x, y, w, h); c.clip(); c.imageSmoothingQuality = 'high'; c.drawImage(img, x + (w - iw) * a.x, y + (h - ih) * a.y, iw, ih); SLOTS.push({ k: o.id, box: [x, y, w, h], iw, ih }); c.restore(); }
const shade = (c, x, y, w, h, v, a) => { const g = v ? c.createLinearGradient(0, y, 0, y + h) : c.createLinearGradient(x, 0, x + w, 0); g.addColorStop(0, 'rgba(9,12,23,0)'); g.addColorStop(.5, 'rgba(9,12,23,' + a * .66 + ')'); g.addColorStop(1, 'rgba(9,12,23,' + a + ')'); c.fillStyle = g; c.fillRect(x, y, w, h); };
/* the Resonance Chain: the S gem first, then six linked nodes, gold at S6. Same feature as the Genshin card's constellations. s 1 = 46 px high */
function chainRow(c, o, x, y, s) { const n = Math.max(0, Math.min(6, o.chain || 0)), h = 46 * s, six = n >= 6, C = six ? ['#b7801f', '#f5c84c'] : o.cols, px = h * .82; F(c, 400, px, DISP); const T = 'S' + n, tw = c.measureText(T).width, gw = tw + h * .54, top = y - h / 2; c.save(); c.shadowColor = six ? 'rgba(245,200,76,.55)' : n ? rgba(C[1], .5) : 'rgba(0,0,0,.5)'; c.shadowBlur = h * .45; rr(c, x, top, gw, h, h * .3); const g = c.createLinearGradient(x, top, x, top + h); if (six) { g.addColorStop(0, '#fff1c4'); g.addColorStop(.45, '#f5c84c'); g.addColorStop(1, '#b7801f'); } else if (!n) { g.addColorStop(0, 'rgba(38,44,64,.96)'); g.addColorStop(1, 'rgba(14,18,32,.96)'); } else { g.addColorStop(0, C[1]); g.addColorStop(1, mix(C[1], C[0], .6)); } c.fillStyle = g; c.fill(); c.shadowBlur = 0; c.lineWidth = 1.5; c.strokeStyle = n ? 'rgba(255,255,255,.75)' : rgba(C[1], .7); c.stroke(); c.fillStyle = !n ? '#eef1fa' : six ? '#3a2504' : '#06121a'; c.textAlign = 'left'; c.textBaseline = 'alphabetic'; const m = c.measureText(T); c.fillText(T, x + h * .27, y + ((m.actualBoundingBoxAscent || px * .72) - (m.actualBoundingBoxDescent || 0)) / 2);
  const r = h * .2, pd = h * .36, st = h * .66, rx = x + gw + h * .16, rh = h * .74, rw = pd * 2 + r * 2 + st * 5, X = i => rx + pd + r + i * st; rr(c, rx, y - rh / 2, rw, rh, rh / 2); c.fillStyle = 'rgba(9,12,23,.72)'; c.fill(); c.lineWidth = 1.5; c.strokeStyle = rgba(C[1], n ? .6 : .3); c.stroke(); for (let i = 0; i < 5; i++) { const on = i < n - 1; c.beginPath(); c.moveTo(X(i), y); c.lineTo(X(i + 1), y); c.lineWidth = on ? Math.max(2, h * .055) : 1.5; c.strokeStyle = on ? rgba(C[1], .95) : 'rgba(232,236,248,.2)'; c.stroke(); }
  for (let i = 0; i < 6; i++) { const on = i < n, d = r * (on ? 1.5 : 1.15); c.save(); c.translate(X(i), y); c.rotate(Math.PI / 4); if (on) { c.shadowColor = C[1]; c.shadowBlur = h * .4; } rr(c, -d / 2, -d / 2, d, d, d * .18); c.fillStyle = on ? C[1] : 'rgba(232,236,248,.05)'; c.fill(); c.shadowBlur = 0; c.lineWidth = on ? 2 : 1.5; c.strokeStyle = on ? '#fff' : 'rgba(232,236,248,.34)'; c.stroke(); c.restore(); } c.restore(); return rx + rw - x; }
/* a portrait's S mark, gold at S6 */
function sChip(c, n, right, bottom, h, cols) { const T = 'S' + n, six = n >= 6; F(c, 400, h * .86, DISP); const w = c.measureText(T).width + h * .56, x = right - w, y = bottom - h; c.save(); rr(c, x, y, w, h, h * .3); const g = c.createLinearGradient(x, y, x, bottom); if (six) { g.addColorStop(0, '#ffeeb8'); g.addColorStop(1, '#dba331'); } else if (!n) { g.addColorStop(0, '#262c40'); g.addColorStop(1, '#0e1220'); } else { g.addColorStop(0, cols[1]); g.addColorStop(1, mix(cols[1], cols[0], .6)); } c.fillStyle = g; c.fill(); c.lineWidth = 1.5; c.strokeStyle = 'rgba(255,255,255,' + (n ? .75 : .35) + ')'; c.stroke(); c.fillStyle = !n ? '#eef1fa' : six ? '#3a2504' : '#06121a'; c.textAlign = 'left'; c.textBaseline = 'alphabetic'; const m = c.measureText(T); c.fillText(T, x + h * .28, y + h / 2 + ((m.actualBoundingBoxAscent || h * .6) - (m.actualBoundingBoxDescent || 0)) / 2); c.restore(); }
function pill(c, s, x, y, h, bg) { F(c, 800, h * .46, BODY); const w = c.measureText(s).width + h * .9; rr(c, x, y, w, h, h / 2); c.fillStyle = bg; c.fill(); c.fillStyle = '#071016'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(s, x + w / 2, y + h / 2 + 1); return w; }
/* the name block. Returns its height; draw = false only measures */
function headBlock(c, o, x, y, w, s, sz, draw) { let yy = y; if (draw) { const ew = cap(c, nEl(o.R.el), x, yy + 20 * s, 20 * s, o.cols[1]); txt(c, '★'.repeat(o.R.r || 0), x + ew + 14 * s, yy + 20 * s, 20 * s, 700, GOLD); } yy += 32 * s; const f = mfit(c, o.n.toUpperCase(), w, sz * s, 34 * s, 400, DISP); if (draw) { c.save(); c.shadowColor = 'rgba(0,0,0,.55)'; c.shadowBlur = 18; F(c, 400, f.px, DISP); c.fillStyle = '#fff'; c.textAlign = 'left'; c.textBaseline = 'alphabetic'; c.fillText(f.t, x, yy + f.px * .98); c.restore(); } yy += f.px * 1.1;
  const bits = [o.lv ? t('Lv {n}', { n: o.lv }) : '', nWt(o.R.wt), LANG === 'en' ? o.role : ''].filter(Boolean).join('  ·  '); if (draw) txt(c, bits, x, yy + 24 * s, 24 * s, 600, 'rgba(232,236,248,.92)', w); yy += 40 * s;
  if (st.opt.note && o.note) { F(c, 500, Math.max(16, 20 * s), BODY); const N2 = wrap(c, o.note, w, 2); if (draw) N2.forEach((l, i) => txt(c, l, x, yy + 20 * s + i * 27 * s, 20 * s, 500, MUT)); yy += N2.length * 27 * s + 6 * s; }
  if (draw) chainRow(c, o, x, yy + 30 * s, 1.1 * s); const cw0 = 50.6 * s * 6.25; F(c, 800, 18.4 * s, BODY); const pl = c.measureText(t(o.mine ? 'My build' : 'Guide build')).width + 36 * s, side = o.mine && !o.miss.length && cw0 + pl <= w; if (side) { if (draw) pill(c, t('My build'), x + cw0, yy + 10 * s, 40 * s, TEAL); return yy + 62 * s - y; } yy += 66 * s; if (draw) { const pw = pill(c, t(o.mine ? 'My build' : 'Guide build'), x, yy, 40 * s, o.mine ? TEAL : GOLD); if (!o.mine) txt(c, t('Not your equipment'), x + pw + 14 * s, yy + 27 * s, 18 * s, 600, 'rgba(232,236,248,.85)', w - pw - 14 * s); else if (o.miss.length) txt(c, t('Not saved yet: {x}', { x: o.miss.join(', ') }), x + pw + 14 * s, yy + 27 * s, 18 * s, 600, GOLD, w - pw - 14 * s); } return yy + 40 * s - y; }
/* one panel: picture, small label, name, one line under it */
function gear(c, IM, x, y, w, h, o, k, s) { glass(c, x, y, w, h, o.cols); const pad = 16 * s, sz = Math.min(h - pad * 2, 116 * s), ty = y + (h - sz) / 2, tx = x + pad + sz + 18 * s, tw = w - sz - pad * 2 - 18 * s; const W2 = k === 'w', it = W2 ? o.w : o.son[0];
  const img = it ? IM.get(artSrc((W2 ? 'weapons/' : 'sonata/') + it.id)) : null, nme = it ? (W2 ? nWeap(it.id) : nSon(it.id)) : t(W2 ? 'Weapon not saved' : 'No Sonata bonus');
  if (W2 || !img) tile(c, img, x + pad, ty, sz, W2 && it ? RARC[it.st] || RARC[4] : ['#2b3350', '#55618c'], it ? nme : '–'); else { tile(c, null, x + pad, ty, sz, o.cols, ' '); c.drawImage(img, x + pad + sz * .14, ty + sz * .14, sz * .72, sz * .72); }
  F(c, 700, 30 * s, BODY); let px = 30 * s, L = wrap(c, nme, tw); while ((24 * s + L.length * px * 1.16 + 28 * s > h - 8 * s || L.length > 2 || L.some(l => c.measureText(l).width > tw)) && px > 18) { px -= 1; F(c, 700, px, BODY); L = wrap(c, nme, tw); } L = L.slice(0, 2); const sub = !it ? '' : W2 ? t('Lv {n}', { n: it.lv }) + '  ·  ' + t('Rank {n}', { n: it.r }) : o.son.map((q, i) => (i ? nSon(q.id) + ' ' : '') + t('{n}-piece', { n: q.n })).join(' + ');
  const blk = 24 * s + L.length * px * 1.16 + (sub ? 28 * s : 0); let yy = y + (h - blk) / 2; cap(c, t(W2 ? 'Weapon' : 'Sonata'), tx, yy + 14 * s, 15 * s, o.cols[1], tw); yy += 24 * s; L.forEach((l, i) => { F(c, 700, px, BODY); c.fillStyle = it ? '#fff' : MUT; c.textAlign = 'left'; c.textBaseline = 'alphabetic'; c.fillText(l, tx, yy + px * .92 + i * px * 1.16); }); yy += L.length * px * 1.16; if (sub) txt(c, sub, tx, yy + 20 * s, 19 * s, 600, 'rgba(232,236,248,.8)', tw); }
function forteRow(c, o, x, y, w, h, s) { const n = RC.FORTE.length, cw = w / n; glass(c, x, y, w, h, o.cols); RC.FORTE.forEach((k, i) => { const v = (o.forte || {})[k], cx = x + (i + .5) * cw; if (i) { c.fillStyle = 'rgba(255,255,255,.1)'; c.fillRect(x + i * cw, y + h * .24, 1.5, h * .52); } F(c, 400, h * .4, DISP); c.fillStyle = v ? '#fff' : DIM; c.textAlign = 'center'; c.textBaseline = 'alphabetic'; c.fillText(v ? String(v) : '–', cx, y + h * .54); txt(c, t(FSHORT[k]), cx, y + h * .84, 17 * s, 600, MUT, cw - 8, 'center'); }); }
function statRow(c, L, o, x, y, w, h, per, s) { const rows = Math.ceil(L.length / per), cw = w / per, ch = h / rows, pd = 20 * s; glass(c, x, y, w, h, o.cols); const px = Math.min(...L.map(q => mfit(c, q[1], cw - pd * 2, Math.min(ch * .46, 62 * s), 20, 400, DISP).px)); L.forEach((q, i) => { const cx = x + (i % per) * cw, cy = y + Math.floor(i / per) * ch; c.fillStyle = 'rgba(255,255,255,.1)'; if (i % per) c.fillRect(cx, cy + ch * .22, 1.5, ch * .56); else if (i) c.fillRect(x + pd, cy, w - 2 * pd, 1.5); const y0 = cy + (ch - 26 * s - px) / 2; F(c, 800, Math.max(16, 16 * s), BODY); const lb = c.measureText(q[0].toUpperCase()).width + q[0].length * 2 > cw - pd * 1.4 ? q[0].replace(/ \S+$/, '') : q[0]; cap(c, lb, cx + pd, y0 + 15 * s, 16 * s, o.cols[1], cw - pd * 1.4); F(c, 400, px, DISP); c.fillStyle = '#fff'; c.textAlign = 'left'; c.textBaseline = 'alphabetic'; c.fillText(q[1], cx + pd, y0 + 26 * s + px * .95); }); }
/* the five Echoes: main stat large, substats under it when they were saved */
function echoStrip(c, IM, o, x, y, w, h, s) { const E = o.E, g = 10 * s, n = 5, cw = (w - g * (n - 1)) / n, subs = st.opt.subs && E.some(e => e.subs.length); for (let i = 0; i < n; i++) { const e = E[i], cx = x + i * (cw + g); glass(c, cx, y, cw, h, o.cols); if (!e) { txt(c, '–', cx + cw / 2, y + h / 2 + 8, 24, 700, DIM, 0, 'center'); continue; } const p = 12 * s, sz = Math.min(56 * s, h - 2 * p), img = e.id ? IM.get(artSrc('echoes/' + e.id)) : null;
  if (img) tile(c, img, cx + p, y + p, sz, RARC[5], ''); else tile(c, null, cx + p, y + p, sz, o.cols, String(e.cost)); const tx = cx + p + sz + 10 * s, tw = cw - sz - p * 2 - 10 * s, ms = e.main ? nStat(e.main.stat).replace(/ DMG( Bonus)?%?$/, ' ' + t('DMG')) : t('Not saved');
  txt(c, t('{n}-cost', { n: e.cost }), tx, y + p + 17 * s, 15 * s, 700, o.cols[1], tw); if (e.main && e.main.value != null) { const f = mfit(c, fmtV(e.main.stat, e.main.value), tw, 27 * s, 16, 400, DISP); c.fillStyle = '#fff'; c.textAlign = 'left'; c.textBaseline = 'alphabetic'; c.fillText(f.t, tx, y + p + 50 * s); } else if (e.lv != null) txt(c, '+' + e.lv, tx, y + p + 44 * s, 18 * s, 700, '#fff', tw);
  if (h > 90 * s) txt(c, ms, cx + p, y + p + sz + 24 * s, 17 * s, 700, '#fff', cw - 2 * p); if (subs) { const y0 = y + p + sz + 38 * s, lh = Math.min(27 * s, (y + h - 8 * s - y0) / 5); if (lh >= 17) e.subs.slice(0, 5).forEach((q, j) => { const v = q.value != null ? fmtV(q.stat, q.value) : '', yy = y0 + (j + .78) * lh; const vw = txt(c, v, cx + cw - p, yy, 16 * s, 700, /^crit/.test(q.stat) ? GOLD : '#fff', 0, 'right'); txt(c, ell(c, nStat(q.stat).replace(/^Crit\. /, 'Crit ').replace('Energy Regen', 'ER').replace(/ DMG Bonus/, ''), cw - 2 * p - vw - 6), cx + p, yy, 16 * s, 500, MUT, cw - 2 * p - vw - 6); }); } } }
/* team damage: one number, always said to be an estimate, with each share */
function totalBlock(c, E, x, y, w, s, col) { cap(c, t('Team damage'), x, y + 15 * s, 15 * s, col); const px = 62 * s, by = y + 27 * s + px * .86; F(c, 400, px, DISP); c.fillStyle = '#fff'; c.textAlign = 'left'; c.textBaseline = 'alphabetic'; const dt = '≈ ' + about(E.v / (E.secs || 25)); c.fillText(dt, x, by); const ux = x + c.measureText(dt).width + 9 * s; F(c, 400, 30 * s, DISP); c.fillText('DPS', ux, by); const nx = ux + c.measureText('DPS').width + 20 * s; F(c, 700, 17 * s, BODY); const sm = [t('{v} in one rotation', { v: about(E.v) }), t('Estimate, real numbers differ')].some(q => c.measureText(q).width > x + w - nx); txt(c, sm ? about(E.v) : t('{v} in one rotation', { v: about(E.v) }), nx, by - 25 * s, 17 * s, 700, INK, x + w - nx); txt(c, t(sm ? 'Damage estimate' : 'Estimate, real numbers differ'), nx, by, 17 * s, 500, MUT, x + w - nx); return 27 * s + px; }
function shareBar(c, E, M, x, y, w, h) { const A = M.map(m => ({ m, p: ((E.A.find(a => a.id === m.id) || {}).v || 0) / (E.v || 1) })).filter(q => q.p > .004), g = 4, tw = w - g * (A.length - 1), big = A.filter(q => tw * q.p > h), bs = big.reduce((a, q) => a + q.p, 0), left = tw - h * (A.length - big.length); let xx = x; A.forEach(q => { const z = Math.max(h, tw * q.p > h ? left * q.p / bs : h); rr(c, xx, y, z, h, h / 2); c.fillStyle = q.m.cols[1]; c.fill(); xx += z + g; }); }
const teamH = (T, s) => !T ? 0 : (T.E ? 27 + 62 + 18 + 30 + 28 : 30) * s + 128 * s + 36 * s + 40 * s;
function teamBlock(c, IM, T, x, y, w, s) { if (!T) return 0; const h = teamH(T, s), pad = 20 * s, E = T.E, M = T.M; glass(c, x, y, w, h, M[0].cols, .9); let yy = y + pad; if (E) yy += totalBlock(c, E, x + pad, yy, w - 2 * pad, s, M[0].cols[1]) + 18 * s; else { cap(c, t('Team'), x + pad, yy + 15 * s, 15 * s, M[0].cols[1]); yy += 30 * s; } const cw = (w - 2 * pad) / 3, p = Math.min(128 * s, cw - 14 * s); M.forEach((m, i) => { const cx = x + pad + (i + .5) * cw; tile(c, IM.get(headSrc(m.id)), cx - p / 2, yy, p, m.cols, m.n); if (m.mine) { sChip(c, m.chain, cx + p / 2 - 5 * s, yy + p - 5 * s, 32 * s, m.cols); } txt(c, m.n, cx, yy + p + 27 * s, 19 * s, 700, i ? 'rgba(232,236,248,.92)' : '#fff', cw - 8, 'center'); if (E) txt(c, share(E, m.id), cx, yy + p + 56 * s, 23 * s, 800, m.cols[1], 0, 'center'); }); if (E) shareBar(c, E, M, x + pad, y + h - pad - 10 * s, w - 2 * pad, 10 * s); return h; }

function drawBuild(c, W, H, IM) {
  const o = CARD, T = CARD.T, A = o.stats, opt = st.opt, hasE = o.E.length > 0, subs = opt.subs && o.E.some(e => e.subs.length), hasF = opt.forte && !!o.forte, sN = opt.panel ? A : []; backdrop(c, W, H, o.cols);
  if (st.fmt === 'v') { const M = 56, w = W - 2 * M, g = 18, eh = hasE ? (subs ? 262 : 124) : 0, sh = sN.length ? 156 : 0, fh = hasF ? 104 : 0, th = teamH(T, 1), P = [150, fh, eh, sh, th].filter(Boolean), bot = P.reduce((a, b) => a + b, 0) + g * P.length + 64, AH = Math.min(1300, H - bot), gap = g + Math.max(0, (H - bot - AH) / P.length);
    bleed(c, IM, o, 0, 10, W, AH - 10, AH < 1000 ? .34 : AH < 1150 ? .2 : .1); const hh = headBlock(c, o, 0, -9999, w, 1, 108); shade(c, 0, AH - hh - 90, W, hh + 90, 1, .95); mark(c, M, M + 32, 34); headBlock(c, o, M, AH - hh - 22, w, 1, 108, true); let y = AH + 6;
    gear(c, IM, M, y, (w - 14) / 2, 150, o, 'w', 1); gear(c, IM, M + (w + 14) / 2, y, (w - 14) / 2, 150, o, 's', 1); y += 150 + gap; if (fh) { forteRow(c, o, M, y, w, fh, 1); y += fh + gap; } if (eh) { echoStrip(c, IM, o, M, y, w, eh, 1); y += eh + gap; } if (sh) { statRow(c, sN.slice(0, 4), o, M, y, w, sh, Math.min(4, sN.length), 1); y += sh + gap; } if (T) teamBlock(c, IM, T, M, y, w, 1); site(c, W / 2, H - 26, 22); return { fit: true }; }
  if (st.fmt === 's') { const M = 36, w0 = W - 2 * M, x = 500, w = W - x - M, eh = hasE ? (subs ? 236 : 118) : 0, top = H - 52 - eh; bleed(c, IM, o, -40, 20, 620, H - 26); if (eh) { shade(c, 0, top - 130, W, 130, 1, .9); c.fillStyle = 'rgba(9,12,23,.9)'; c.fillRect(0, top, W, H - top - 6); } mark(c, M, 66, 30); let y = 44; y += headBlock(c, o, x, y, w, .84, T ? 74 : 92, true) + 16; const room = top - (eh ? 14 : 0) - y, TT = T && T.E, ts = .74, th = teamH(T, ts), gh = T ? 112 : 116, fh = hasF && room - th - gh - 24 >= 84 + (sN.length && !T ? 110 : 0) ? 84 : 0;
    if (T) { gear(c, IM, x, y, (w - 10) / 2, gh, o, 'w', .7); gear(c, IM, x + (w + 10) / 2, y, (w - 10) / 2, gh, o, 's', .7); y += gh + 10; } else { gear(c, IM, x, y, w, gh, o, 'w', .86); y += gh + 10; gear(c, IM, x, y, w, gh, o, 's', .86); y += gh + 10; }
    if (fh) { forteRow(c, o, x, y, w, fh, .84); y += fh + 10; } const ty = top - (eh ? 14 : 0) - th, sh = (T ? ty - 10 : top - (eh ? 14 : 0)) - y; if (sN.length && sh >= 74) statRow(c, sN.slice(0, 4), o, x, y, w, Math.min(sh, T ? 130 : 260), sh > 200 && !T ? 2 : Math.min(4, sN.length), .8); if (T) teamBlock(c, IM, T, x, ty, w, ts); if (eh) echoStrip(c, IM, o, M, top, w0, eh, .92); site(c, W / 2, H - 18, 18); return { fit: true }; }
  const M = 56, x = 760, w = 540, xr = W - M, eh = hasE ? (subs ? 262 : 124) : 0, top = H - 74 - eh; bleed(c, IM, o, -20, 20, 800, H - 26); mark(c, M, 88, 34); let y = 70; y += headBlock(c, o, x, y, w, 1, 100, true) + 24; const x2 = x + w + 28, w2 = xr - x2, th = teamH(T, .9), lim = top - (eh ? 18 : 0), gh = Math.min(128, (lim - y - 14 - (hasF ? 110 : 0)) / 2);
  gear(c, IM, x, y, w, gh, o, 'w', .92); y += gh + 12; gear(c, IM, x, y, w, gh, o, 's', .92); y += gh + 12; if (hasF && lim - y >= 80) forteRow(c, o, x, y, w, Math.min(110, lim - y), 1);
  const sh = lim - 70 - (T ? th + 16 : 0); if (sN.length) { const L = T ? sN.slice(0, 4) : sN; statRow(c, L, o, x2, 70, w2, Math.min(sh, T ? 380 : 460), L.length > 1 ? 2 : 1, 1); } if (T) teamBlock(c, IM, T, x2, lim - th, w2, .9); if (eh) echoStrip(c, IM, o, x, top, xr - x, eh, 1); site(c, (x + xr) / 2, H - 32, 20); return { fit: true };
}
function curTeam() { return st.tm || null; }
/* a team: three tall pictures, the total, and what each one wears */
function drawTeam(c, W, H, IM) {
  const T = TCARD, E = T.E, MM = T.M, v = st.fmt === 'v', s = st.fmt === 's' ? .78 : 1, P = v ? 48 : st.fmt === 's' ? 34 : 56, w = W - 2 * P; backdrop(c, W, H, [MM[0].cols[0], MM[2].cols[1]]); mark(c, P, P + 30 * s, 32 * s); let y = P + 56 * s; const el = [...new Set(MM.map(m => nEl(m.R.el)))].join(' · '); cap(c, el, P, y + 17 * s, 17 * s, MM[0].cols[1], w); y += 28 * s; const f = mfit(c, String(st.opt.title || T.name || t('My team')).toUpperCase(), w, 84 * s, 34 * s, 400, DISP); c.fillStyle = '#fff'; c.textAlign = 'left'; c.textBaseline = 'alphabetic'; c.fillText(f.t, P, y + f.px * .95); y += f.px * 1.14;
  if (st.opt.note && T.notes) { F(c, 500, 20 * s, BODY); wrap(c, T.notes, w, 2).forEach(l => { txt(c, l, P, y + 20 * s, 20 * s, 500, MUT); y += 27 * s; }); y += 6; } if (E) { y += 8 * s; y += totalBlock(c, E, P, y, w, s, MM[0].cols[1]) + 14 * s; shareBar(c, E, MM, P, y, w, 10 * s); y += 28 * s; }
  const g = 16 * s, gh = v ? 118 : 104 * s, bot = H - (v ? 56 : 48 * s); if (v) { const th = (bot - y - g * 2) / 3; MM.forEach((m, i) => tileCard(c, IM, m, E, P, y + i * (th + g), w, th, 1, true)); } else { const cw = (w - 2 * g) / 3; MM.forEach((m, i) => { const x = P + i * (cw + g); tileCard(c, IM, m, E, x, y, cw, bot - y - 2 * gh - 2 * g * .7, s, false); const yy = bot - 2 * gh - g * .7; gear(c, IM, x, yy, cw, gh, m, 'w', s * .8); gear(c, IM, x, yy + gh + g * .7, cw, gh, m, 's', s * .8); }); } site(c, W / 2, H - (v ? 22 : 18), v ? 20 : 18); return { fit: true };
}
function tileCard(c, IM, m, E, x, y, w, h, s, wide) { c.save(); rr(c, x, y, w, h, 22); c.clip(); const g = c.createLinearGradient(x, y, x, y + h); g.addColorStop(0, mix(m.cols[0], '#0b0e1a', .5)); g.addColorStop(1, mix(m.cols[1], '#0b0e1a', .8)); c.fillStyle = g; c.fillRect(x, y, w, h); { const lw = !wide && w > h * 1.1; bleed(c, IM, m, lw ? x + w * .3 : x, y, wide ? w * .44 : lw ? w * .72 : w, h, wide ? .1 : lw ? .22 : .12); if (!wide) shade(c, x, y + h * .5, w, h * .5, 1, .95); } c.restore(); c.save(); rr(c, x + 1, y + 1, w - 2, h - 2, 22); c.lineWidth = 1.5; c.strokeStyle = rgba(m.cols[1], .55); c.stroke(); c.restore();
  const px = wide ? x + w * .45 : x + 20 * s, pw = wide ? w * .55 - 24 : w - 40 * s, hh = (wide ? 244 : 226) * s - (E ? 0 : 34 * s); let yy = wide ? y + Math.max(18, (h - hh - 130) / 2) : y + h - hh - 6 * s; const ew = cap(c, nEl(m.R.el), px, yy + 17 * s, 17 * s, m.cols[1]); txt(c, '★'.repeat(m.R.r || 0), px + ew + 10 * s, yy + 17 * s, 17 * s, 700, GOLD); yy += 26 * s; const f = mfit(c, m.n.toUpperCase(), pw, 60 * s, 26, 400, DISP); c.fillStyle = '#fff'; c.textAlign = 'left'; c.textBaseline = 'alphabetic'; c.fillText(f.t, px, yy + 56 * s); yy += 74 * s; chainRow(c, m, px, yy + 14 * s, s * .8); yy += 48 * s; if (E) { txt(c, t('{p} of the damage', { p: share(E, m.id) }), px, yy + 22 * s, 24 * s, 700, m.cols[1], pw); yy += 36 * s; } pill(c, t(m.mine ? 'My build' : 'Guide build'), px, yy, 32 * s, m.mine ? TEAL : GOLD); yy += 32 * s; if (wide) { const gw = (pw - 10) / 2, gy = yy + 16, gh = Math.min(116, y + h - gy - 16); if (gh > 70) { gear(c, IM, px, gy, gw, gh, m, 'w', .66); gear(c, IM, px + gw + 10, gy, gw, gh, m, 's', .66); } } }
function titleBlock(c, title, sub, accent) { return (w, s) => { const f = fit(c, title, w, 84 * s, 36 * s, 400, DISP); return { h: f.px * 1.1 + (sub ? 36 * s : 0), draw(x, y) { F(c, 400, f.px, DISP); c.fillStyle = INK; c.textAlign = 'left'; c.textBaseline = 'top'; c.fillText(f.t, x, y); if (sub) { F(c, 600, 23 * s, BODY); c.fillStyle = accent || MUT; c.fillText(ell(c, sub, w), x, y + f.px * 1.1 + 4 * s); } } }; }; }
function rosterList() { const o = st.opt; return owned().filter(r => (!o.el || r.el === o.el) && (!o.rar || String(r.r) === o.rar)).sort((a, b) => (b.r - a.r) || ((rv(b.id).lv || 0) - (rv(a.id).lv || 0)) || a.n.localeCompare(b.n)); }
/* the largest tile at which the page holds as many Resonators as possible; more than a page full goes onto further pages */
function gridPlan(n, w, h) { const MIN = 132, MAX = 230, G = 16, LAB = 44; let best = null; for (let cols = 2; cols <= 14; cols++) { const sz = Math.min(MAX, (w - G * (cols - 1)) / cols); if (sz < MIN) break; const rows = Math.max(1, Math.floor((h + G) / (sz + LAB + G))), cap = cols * rows; if (!best || (cap >= n && (best.cap < n || sz > best.sz)) || (best.cap < n && cap > best.cap)) best = { cols, rows, sz, cap, G, LAB }; } return best; }
function drawRoster(c, W, H, IM, L) {
  const M = 56, o = st.opt; backdrop(c, W, H, o.el && EL2[o.el] ? EL2[o.el] : NEUT); brand(c, W, H, M, t('My roster') + ' · ' + GAME);
  const hd = titleBlock(c, t('My Resonators'), t('{a} of {b} owned', { a: L.length, b: D.R.length }) + (o.el ? ' · ' + nEl(o.el) : '') + (o.rar ? ' · ' + o.rar + '★' : ''), GOLD)(W - 2 * M, 1); hd.draw(M, M + 72);
  const top = M + 72 + hd.h + 24, ah = H - M - 30 - top, P = gridPlan(L.length, W - 2 * M, ah), pages = Math.max(1, Math.ceil(L.length / P.cap)); st.page = Math.min(st.page, pages - 1); const part = L.slice(st.page * P.cap, (st.page + 1) * P.cap);
  const gw = P.cols * P.sz + P.G * (P.cols - 1), x0 = M + (W - 2 * M - gw) / 2;
  part.forEach((r, i) => { const x = x0 + (i % P.cols) * (P.sz + P.G), y = top + Math.floor(i / P.cols) * (P.sz + P.LAB + P.G), v = rv(r.id), name = nRes(r.id); tile(c, IM.get(headSrc(r.id)), x, y, P.sz, RARC[r.r] || RARC[4], name);
    const bd = (tx, right) => { F(c, 800, P.sz * .12, BODY); const bw = c.measureText(tx).width + P.sz * .1, bh = P.sz * .18, bx = right ? x + P.sz - bw - P.sz * .05 : x + P.sz * .05, by = y + P.sz - bh - P.sz * .05; rr(c, bx, by, bw, bh, bh * .35); c.fillStyle = 'rgba(8,10,20,.86)'; c.fill(); c.fillStyle = '#fff'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(tx, bx + bw / 2, by + bh / 2 + 1); };
    if (v.lv) bd(t('Lv {n}', { n: v.lv }), false); bd('S' + (v.chain || 0), true); F(c, 600, 19, BODY); c.fillStyle = INK; c.textAlign = 'center'; c.textBaseline = 'top'; c.fillText(ell(c, name, P.sz + 8), x + P.sz / 2, y + P.sz + 8); });
  if (pages > 1) { F(c, 600, 20, BODY); c.fillStyle = MUT; c.textAlign = 'right'; c.textBaseline = 'alphabetic'; c.fillText(t('Page {a} of {b}', { a: st.page + 1, b: pages }), W - M, H - M + 18); }
  return { scale: 1, fit: true, pages };
}
/* ---------- glow-up: a saved "before" against today ---------- */
function snaps() { try { const j = JSON.parse(localStorage.getItem(SNAPK) || '{}'); return j && typeof j === 'object' && !Array.isArray(j) ? j : {}; } catch (e) { return {}; } }
/* the plain facts of one build, with nothing that points into the roster (so a later edit cannot change the "before") */
function factsOf(B) { const x = B.x, o = { lv: x.lv || null, chain: x.chain || 0, forte: Object.assign({}, x.forte || {}), weapon: B.w ? { id: B.w.id, lv: B.w.lv, rank: B.w.rank } : null, echoes: B.E.map(e => ({ id: e.id, cost: e.cost, lv: e.lv || 0 })), son: B.son.map(q => ({ set: q.set, n: q.pieces[q.pieces.length - 1] })), panel: Object.assign({}, x.panel || {}) }; return JSON.parse(JSON.stringify(o)); }
function glowRows(a, b) { const R = [], row = (label, x, y) => { if (x !== y) R.push([label, x, y]); }, none = t('None'), wl = w => w ? nWeap(w.id) : none, sn = L => L.length ? L.map(q => nSon(q.set) + ' ' + t('{n}pc', { n: q.n })).join(', ') : none, sum = (L, k) => L.reduce((n, e) => n + (e[k] || 0), 0);
  row(t('Level'), a.lv ? String(a.lv) : '?', b.lv ? String(b.lv) : '?'); row(t('Resonance Chain'), 'S' + (a.chain || 0), 'S' + (b.chain || 0));
  RC.FORTE.forEach(k => row(t('Forte') + ' · ' + t(FSHORT[k]), (a.forte || {})[k] ? String(a.forte[k]) : '–', (b.forte || {})[k] ? String(b.forte[k]) : '–'));
  row(t('Weapon'), wl(a.weapon), wl(b.weapon)); if (a.weapon && b.weapon && a.weapon.id === b.weapon.id) { row(t('Weapon level'), String(a.weapon.lv), String(b.weapon.lv)); row(t('Weapon rank'), String(a.weapon.rank), String(b.weapon.rank)); }
  row(t('Echoes saved'), String((a.echoes || []).length), String((b.echoes || []).length)); row(t('Echo cost'), sum(a.echoes || [], 'cost') + ' / 12', sum(b.echoes || [], 'cost') + ' / 12'); row(t('Echo levels'), '+' + sum(a.echoes || [], 'lv'), '+' + sum(b.echoes || [], 'lv')); row(t('Sonata'), sn(a.son || []), sn(b.son || []));
  RC.PANEL.forEach(k => { const x = (a.panel || {})[k], y = (b.panel || {})[k]; if (x != null || y != null) row(nStat(k), x == null ? '–' : fmtV(k, x), y == null ? '–' : fmtV(k, y)); }); return R; }
function glowTable(c, R, cols, max) {
  return (w, s) => { const show = R.slice(0, max), more = R.length - show.length, rh = 50 * s, hh = 38 * s, c1 = w * .34, cw = (w - c1) / 2, fh = more > 0 ? 34 * s : 0;
    return { h: hh + show.length * rh + fh, draw(x, y) { c.textBaseline = 'top'; F(c, 800, 16 * s, BODY); c.textAlign = 'center'; c.save(); try { c.letterSpacing = (2 * s) + 'px'; } catch (e) {} c.fillStyle = MUT; c.fillText(t('Before').toUpperCase(), x + c1 + cw / 2, y); c.fillStyle = cols[1]; c.fillText(t('Now').toUpperCase(), x + c1 + cw * 1.5, y); c.restore();
      show.forEach((r, i) => { const yy = y + hh + i * rh; if (i % 2 === 0) { rr(c, x - 8 * s, yy - 4 * s, w + 16 * s, rh - 4 * s, 10 * s); c.fillStyle = 'rgba(255,255,255,.045)'; c.fill(); }
        c.textBaseline = 'middle'; const my = yy + rh / 2 - 4 * s; F(c, 600, 19 * s, BODY); c.fillStyle = MUT; c.textAlign = 'left'; c.fillText(ell(c, r[0], c1 - 12 * s), x + 4 * s, my);
        const fa = fit(c, r[1], cw - 30 * s, 21 * s, 12 * s, 600); F(c, 600, fa.px, BODY); c.fillStyle = DIM; c.textAlign = 'center'; c.fillText(fa.t, x + c1 + cw / 2, my);
        F(c, 700, 20 * s, BODY); c.fillStyle = cols[0]; c.fillText('→', x + c1 + cw, my); const fb = fit(c, r[2], cw - 30 * s, 23 * s, 12 * s, 800); F(c, 800, fb.px, BODY); c.fillStyle = INK; c.fillText(fb.t, x + c1 + cw * 1.5, my); });
      if (more > 0) { F(c, 600, 17 * s, BODY); c.fillStyle = MUT; c.textAlign = 'center'; c.textBaseline = 'top'; c.fillText(t('{n} more changes', { n: more }), x + w / 2, y + hh + show.length * rh + 6 * s); } } }; };
}
const paraBlock = (c, text, color) => (w, s) => { F(c, 500, 22 * s, BODY); const L = wrap(c, text, w, 5); return { h: L.length * 32 * s, draw(x, y) { F(c, 500, 22 * s, BODY); c.fillStyle = color || MUT; c.textAlign = 'left'; c.textBaseline = 'top'; L.forEach((l, i) => c.fillText(l, x, y + i * 32 * s)); } }; };
function drawGlow(c, W, H, IM, sn) {
  const B = build(st.c), M = 56, A = B.cols[1]; backdrop(c, W, H, B.cols); brand(c, W, H, M, t('My glow-up') + ' · ' + GAME);
  const area = { y: M + 72, h: H - 2 * M - 72 - 26 }, R = glowRows(sn.d || {}, factsOf(B)), when = sn.at ? new Date(sn.at).toLocaleDateString(LANG === 'en' ? undefined : LANG, { year: 'numeric', month: 'short', day: 'numeric' }) : '';
  const body = R.length ? glowTable(c, R, B.cols, st.fmt === 'v' ? 18 : 12) : paraBlock(c, t('Nothing has changed since the “before” was saved. Update {n} in My Roster and come back.', { n: B.n }));
  const pT = panel(c, t('Before and now') + (when ? ' · ' + t('Since {d}', { d: when }) : ''), body, A), foot = line(c, t('Only what you saved in My Roster. No damage is claimed.'));
  let rep;
  if (st.fmt === 'v') { /* few changes: a big picture on top and larger text, so the card is never half empty */
    const k = 1.25, n = R.length ? Math.min(R.length, 18) : 3, used = (44 + 38 + n * 50 + 36 + 34 + 30) * k + (34 + 96 * 1.1 + 34 + 48) * k + 4 * 25 * k, ratio = clamp((area.h - used) / (W - 2 * M), .34, 1.05);
    rep = ratio > .5 ? compose([{ x: M, w: W - 2 * M, blocks: [artBlock(c, B, IM, ratio), idText(c, B), pT, foot] }], area, k) : compose([{ x: M, w: W - 2 * M, blocks: [heroRow(c, B, IM), pT, foot] }], area); }
  else { const lw = st.fmt === 's' ? 380 : 520, g = 30; rep = compose([{ x: M, w: lw, blocks: [artBlock(c, B, IM, st.fmt === 's' ? .9 : 1.05), idText(c, B)] }, { x: M + lw + g, w: W - 2 * M - lw - g, blocks: [pT, foot] }], area, st.fmt === 'l' ? 1.3 : 1.15); }
  rep.changes = R.length; return rep;
}
function empty(c, W, H, text) { backdrop(c, W, H, NEUT); brand(c, W, H, 56, GAME); F(c, 600, 30, BODY); c.fillStyle = MUT; c.textAlign = 'center'; c.textBaseline = 'middle'; wrap(c, text, W - 200).forEach((l, i) => c.fillText(l, W / 2, H / 2 + i * 44)); return { empty: true }; }

async function render(cv, keep) {
  const tk = ++TOKEN, [W, H] = FMT[st.fmt] || FMT.v; DOC = loadDoc(); CUT = [];
  let need = [], kind = st.kind, L = [];
  if (kind === 'build') { if (!st.c) kind = 'none-b'; else if (keep && CARD && CARD.id === st.c) need = cardImgs(CARD).concat(...(CARD.T ? CARD.T.M.map(x => [headSrc(x.id)]) : [])); else { const o = await cardOf(st.c, st.src); if (tk !== TOKEN) return null; const m = mates(st.c); if (m.length === 2) o.T = await teamOf([st.c].concat(m), { [st.c]: st.src }); if (tk !== TOKEN) return null; CARD = o; need = cardImgs(o).concat(...(o.T ? o.T.M.map(x => [headSrc(x.id)]) : [])); } }
  else if (kind === 'team') { const tm = curTeam(); if (!tm) kind = 'none-t'; else if (keep && TCARD) need = [].concat(...TCARD.M.map(cardImgs)); else { const T = await teamOf(tm.t, {}); if (tk !== TOKEN) return null; TCARD = Object.assign(T, { name: tm.n, notes: tm.notes || '' }); need = [].concat(...T.M.map(cardImgs)); } }
  else if (kind === 'glow') { if (!st.c || !own(st.c)) kind = 'none-b'; else if (!snaps()[st.c]) kind = 'none-g'; else need = [artSrc('res/' + st.c + '-art'), headSrc(st.c)]; }
  else { L = rosterList(); if (!L.length) kind = 'none-r'; else need = L.map(r => headSrc(r.id)); }
  try { if (document.fonts && document.fonts.load) await Promise.all([document.fonts.load('400 40px Anton'), document.fonts.load('500 20px Poppins'), document.fonts.load('600 20px Poppins'), document.fonts.load('700 20px Poppins'), document.fonts.load('800 20px Poppins')]); } catch (e) {}
  need = [...new Set(need.filter(Boolean))]; const got = await Promise.all(need.map(loadImg)); if (tk !== TOKEN) return null; const IM = new Map(need.map((s, i) => [s, got[i]]));
  if (cv.width !== W || cv.height !== H) { cv.width = W; cv.height = H; } const c = cv.getContext('2d'); c.clearRect(0, 0, W, H); c.textBaseline = 'alphabetic'; c.textAlign = 'left'; SLOTS = [];
  let rep;
  if (kind === 'build') rep = drawBuild(c, W, H, IM); else if (kind === 'team') rep = drawTeam(c, W, H, IM); else if (kind === 'roster') rep = drawRoster(c, W, H, IM, L); else if (kind === 'glow') rep = drawGlow(c, W, H, IM, snaps()[st.c]);
  else rep = empty(c, W, H, t(kind === 'none-g' ? 'Save a “before” for this Resonator first, then come back after improving the build.' : kind === 'none-b' ? 'Choose a Resonator' : kind === 'none-t' ? 'Choose a team' : 'Mark the Resonators you own in My Roster first.'));
  rep.kind = kind; rep.cut = CUT.slice(); rep.missing = need.filter((s, i) => !got[i]).length; rep.slots = SLOTS.map(q => q.k); rep.lang = LANG; return (LAST = rep);
}
/* ---------- teams ---------- */
const isMain = id => { const L = LAB(); return !!L && /main dps|on.?field|main damage/i.test(String(L.roleOf(id) || '')); };
const labHas = id => !window.PPWuwaLabHas || window.PPWuwaLabHas(id), usable = id => !!X.R[id], okTeam = a => a.length === 3 && new Set(a).size === 3 && a.every(usable) && a.filter(x => /^rover-/.test(x)).length < 2;
const mates = id => (st.mt[id] || []).filter(x => usable(x) && x !== id);
/* the estimate comes from the WuWa Team Lab, which works out who deals the main damage first */
async function teamOf(ids, src) { const M = await Promise.all(ids.map(id => cardOf(id, src[id] || 'my'))), T = { M, E: null }; if (st.opt.tdmg === false || !okTeam(ids) || !ids.every(labHas) || !LAB() || !window.PPWuwaTeamLab || !window.PPWuwaTeamLab.est) return T;
  const main = ids.find(isMain) || ids[0], S2 = {}; M.forEach(m => { if (!m.mine) S2[m.id] = GSTY; }); try { T.E = await window.PPWuwaTeamLab.est([main].concat(ids.filter(x => x !== main)), S2); } catch (e) { console.error(e); } return T; }
let GT = {}, GTall = null;
const pickG = (gid, j) => { const G = (j && j.guide) || j || {}; return (G.recommendedTeams || []).filter(x => x && x.reviewed && (x.teammates || []).length === 2).map((x, i) => { const m = [[x.featuredResonatorId, x.featuredRole]].concat(x.teammates.map(q => [q.resonatorId, q.role])), k = m.findIndex(q => /main dps|on field/i.test(q[1] || '')); if (k > 0) m.unshift(m.splice(k, 1)[0]); return { id: 'g:' + gid + ':' + (x.id || i), n: x.title || '', t: m.map(q => q[0]) }; }).filter(x => okTeam(x.t)); };
async function guideOf(id) { const g = GUIDEIX[id]; if (!g) return []; if (!GT[id]) GT[id] = C.get('guides/' + g + '.json').then(j => pickG(g, j)).catch(() => []); return GT[id]; }
async function allGuide() { if (!GTall) GTall = Promise.all(Object.keys(GUIDEIX).map(guideOf)).then(A => { const seen = {}; return [].concat(...A).filter(x => { const k = x.t[0] + '|' + x.t.slice(1).sort().join(); return seen[k] ? false : (seen[k] = 1); }); }); return GTall; }
const mineTeams = () => DOC.teams.filter(x => okTeam(x.members || [])).map(x => ({ id: 's:' + x.uid, n: x.name, t: x.members, own: 1, notes: x.notes || '' }));
const rank = L => L.slice().sort((a, b) => b.t.filter(own).length - a.t.filter(own).length);
let GUIDEIX = {}, CARD = null, TCARD = null;

/* ---------- the page ---------- */
const tools = () => '<nav class="pp-tools" aria-label="Your tools"><a href="/wuwa/roster" data-link>My Roster</a><a href="/wuwa/teams" data-link>My Teams</a>' + (window.PPWuwaLabOn && window.PPWuwaLabOn() ? '<a href="/wuwa/buildlab" data-link>Build Lab <small class="pp-tag">Beta</small></a><a href="/wuwa/teamlab" data-link>Team Lab <small class="pp-tag">Beta</small></a>' : '') + '<a href="/wuwa/planner" data-link>Planner</a><a href="/wuwa/create" data-link aria-current="page">Cards</a></nav>';
async function page(ctx) {
  C = ctx; LANG = (C.lang && C.lang()) || 'en'; if (!CTI[LANG]) LANG = 'en';
  const [R, W, E, S, rules, A, names, GL] = await Promise.all([C.db('resonators'), C.db('weapons'), C.db('echoes'), C.db('sonata'), C.get('db/echo-rules.json').catch(() => ({})), C.art(), LANG !== 'en' && LANG !== 'ar' ? C.get('db/names.' + LANG + '.json').catch(() => null) : null, C.guides().catch(() => []), window.PPWuwaBuildLabUI ? window.PPWuwaBuildLabUI.lib.boot(ctx).catch(() => false) : false]);
  GUIDEIX = {}; (GL || []).forEach(g => { if (g && g.resonatorId) GUIDEIX[g.resonatorId] = g.id; });
  NM = names; X = RC.index({ resonators: R, weapons: W, echoes: E, sonata: S, rules }); D = { R: R.slice().sort((a, b) => a.n.localeCompare(b.n)), A }; DOC = loadDoc();
  /* a signed-in player on a device with no roster yet: use the one saved in their account (My Roster does the full sync) */
  if (C.account && !Object.keys(DOC.resonators).length && !DOC.teams.length) { try { const uid = await C.account.user(), row = uid ? await C.account.load() : null; if (row && row.data) { const d = RC.clean(row.data, X); localStorage.setItem(KEY, JSON.stringify(d)); localStorage.setItem('pp.wuwa.roster.sync', JSON.stringify({ u: uid, at: row.updated_at, dirty: false })); DOC = d; } } catch (e) {} }
  C.theme(); C.nav('roster'); C.meta('Make a WuWa card · builds, teams and rosters', 'Turn your Wuthering Waves Resonators and teams into a shareable card. Free, made in your browser.');
  /* data-nt: this page translates itself (labels in CT, official names from the names files), so the site's page translator leaves it alone */
  return tools() + '<section class="ros ww-ros ww-cg cgp" data-nt="1"><div class="ros-h"><div><h1 class="disp" style="font-size:clamp(34px,5vw,48px);margin:8px 0 4px">' + esc(t('Make a card')) + '</h1><p class="muted">' + esc(t('Pick a Resonator, add a team, share the card.')) + '</p></div></div><div id="wcgroot"></div></section>';
}
function readState() { let sv = {}; try { sv = JSON.parse(localStorage.getItem(SKEY) || '{}') || {}; } catch (e) {} const q = new URLSearchParams(location.search), k = q.get('kind'), obj = v => v && typeof v === 'object' && !Array.isArray(v) ? v : {};
  const mt = {}; Object.keys(obj(sv.mt)).forEach(id => { if (Array.isArray(sv.mt[id])) mt[id] = sv.mt[id].slice(0, 2).map(String); });
  return { kind: KINDS.some(x => x[0] === k) ? k : KINDS.some(x => x[0] === sv.kind) ? sv.kind : 'build', fmt: FMT[q.get('fmt')] ? q.get('fmt') : FMT[sv.fmt] ? sv.fmt : 'v', c: q.get('c') || sv.c || '', src: q.get('src') === 'guide' ? 'guide' : 'my', team: q.get('team') || sv.team || '', qt: (q.get('t') || '').split('_').filter(Boolean), tm: null, page: 0, opt: Object.assign({}, DEF, obj(sv.opt), { title: '' }), adj: obj(sv.adj), mt }; }
function saveState() { const ks = Object.keys(st.adj); if (ks.length > 120) ks.slice(0, ks.length - 120).forEach(k => delete st.adj[k]); const opt = Object.assign({}, st.opt); delete opt.title; try { localStorage.setItem(SKEY, JSON.stringify({ kind: st.kind, fmt: st.fmt, c: st.c, team: st.team, opt, adj: st.adj, mt: st.mt })); } catch (e) {} }
function after(m) {
  const root = $('wcgroot'); if (!root) return; st = readState(); if (st.qt.length === 3 && okTeam(st.qt)) { st.kind = 'team'; st.tm = { id: 'link', n: new URLSearchParams(location.search).get('n') || '', t: st.qt }; st.team = 'link'; }
  const T = s => esc(t(s)), dcOn = DISCORD_READY && !!C.discord, $q = s => root.querySelector(s), hasG = id => !!GUIDEIX[id] && !!LAB() && labHas(id), can = () => D.R.filter(r => usable(r.id) && (own(r.id) || hasG(r.id))).sort((a, b) => nRes(a.id).localeCompare(nRes(b.id)));
  if (!can().some(r => r.id === st.c)) { const O = owned(); st.c = ((O[0] || can().find(r => r.id === 'jinhsi') || can()[0]) || {}).id || ''; } if (!own(st.c) && hasG(st.c)) st.src = 'guide';
  root.innerHTML = '<div class="cg"><div class="cg-side cg-top"><div class="cg-kinds" role="tablist" aria-label="' + T('Make a card') + '">' + [['build', 'Build'], ['team', 'Team'], ['roster', 'Roster'], ['glow', 'Glow-up']].map(([k, tt]) => '<button type="button" role="tab" data-wcg-kind="' + k + '">' + T(tt) + '</button>').join('') + '</div><div id="cg-pick"></div><div id="cg-pt"></div></div>'
    + '<div class="cg-stage"><div class="cg-frame" id="wcg-frame"><canvas id="wcg-canvas" width="1080" height="1920" role="img" aria-label="' + T('Make a card') + '"></canvas></div><div class="cg-stagebar"><button type="button" class="btn primary" id="cg-dl">' + T('Download') + '</button><button type="button" class="btn" id="wcg-share" hidden>' + T('Share') + '</button><button type="button" class="btn" id="wcg-copy" hidden>' + T('Copy') + '</button><button type="button" class="btn cg-dcb" id="wcg-dc" hidden>Discord</button><button type="button" class="btn" id="wcg-adj" hidden aria-expanded="false" aria-controls="wcg-adjp">' + T('Move art') + '</button></div><p class="muted cg-note" id="cg-msg" role="status" aria-live="polite"></p><div class="cg-adj" id="wcg-adjp" hidden></div><div class="cg-pager" id="wcg-pager" hidden></div></div>'
    + '<div class="cg-side cg-low"><div class="cg-h"><h3>' + T('Size') + '</h3></div><div class="ros-seg cg-fmt" role="group" aria-label="' + T('Size') + '">' + Object.keys(FMT).map(k => '<button type="button" data-wcg-fmt="' + k + '" title="' + FMT[k][3] + '"><i style="width:' + ({ v: 11, s: 16, l: 24 })[k] + 'px;height:' + ({ v: 18, s: 16, l: 14 })[k] + 'px"></i>' + T({ v: 'Tall', s: 'Square', l: 'Wide' }[k]) + '</button>').join('') + '</div>'
    + '<details class="cg-more" id="cg-more"><summary>' + T('More options') + '</summary><div><div id="cg-tog" class="cg-tog"></div><button type="button" class="btn" id="wcg-reset">' + T('Reset the card') + '</button><p class="muted cg-note">' + T('Made in your browser. Nothing is uploaded.') + '</p></div></details></div></div>';
  const cv = $('wcg-canvas'), say = x => { $('cg-msg').textContent = x || ''; }; if (navigator.clipboard && window.ClipboardItem) $('wcg-copy').hidden = false;
  if (navigator.canShare && matchMedia('(pointer:coarse)').matches) { try { if (navigator.canShare({ files: [new File([''], 'a.png', { type: 'image/png' })] })) { $('wcg-share').hidden = false; $('wcg-copy').hidden = true; } } catch (e) {} }
  const sel = (id, label, opts, val) => '<label class="cg-l">' + esc(label) + '<select id="' + id + '">' + opts.map(([v, tx]) => '<option value="' + esc(v) + '"' + (v === val ? ' selected' : '') + '>' + esc(tx) + '</option>').join('') + '</select></label>';
  const face = (id, cls) => { const q = EL2[(X.R[id] || {}).el] || NEUT, u = headSrc(id); return '<span class="cg-f' + (cls ? ' ' + cls : '') + '" style="--a:' + q[0] + ';--b:' + q[1] + '">' + (u ? '<img src="' + esc(u) + '" alt="" loading="lazy" decoding="async">' : '<i>' + esc(nRes(id)[0] || '?') + '</i>') + '</span>'; };
  const teamBtn = (x, at) => '<button type="button" class="cg-tm" ' + at + '><span class="cg-fs">' + x.t.map(k => face(k)).join('') + '</span><span class="cg-tn"><b>' + esc(x.n || t('Guide team')) + '</b><small>' + x.t.map(k => esc(nRes(k))).join(', ') + '</small></span></button>';
  let ADJ = false, AK = '', drag = null, busy = false, again = false, PK = null, SUG = {}, TL = [];
  /* one picker for faces and teams */
  function pkClose() { if (!PK) return; const p = PK; PK = null; document.removeEventListener('keydown', p.key, true); p.el.remove(); document.body.classList.remove('cg-lock'); const f = p.back && $q(p.back); if (f) f.focus(); }
  function pkOpen(o) { pkClose(); const el = document.createElement('div'); el.className = 'cg-pk'; el.innerHTML = '<div class="cg-pkc" role="dialog" aria-modal="true" aria-label="' + esc(o.title) + '"><div class="cg-pkh"><h2>' + esc(o.title) + '</h2><button type="button" class="cg-pkx" data-pk-x aria-label="' + T('Done') + '">✕</button></div><input type="search" class="cg-pks" placeholder="' + T('Search') + '" aria-label="' + T('Search') + '" autocomplete="off">' + (o.seg && owned().length ? '<div class="ros-seg cg-pkg" role="group"><button type="button" data-pk-own="0">' + T('Everyone') + '</button><button type="button" data-pk-own="1">' + T('My Resonators') + '</button></div>' : '') + '<div class="cg-pkl"></div></div>';
    let mine = false; const inp = el.querySelector('input'), L = el.querySelector('.cg-pkl'), draw = () => { L.innerHTML = o.list(inp.value.trim().toLowerCase(), mine) || '<p class="muted cg-note">' + T('Nobody matches.') + '</p>'; el.querySelectorAll('[data-pk-own]').forEach(b => b.setAttribute('aria-pressed', String((b.dataset.pkOwn === '1') === mine))); };
    el.addEventListener('click', e => { if (e.target === el || e.target.closest('[data-pk-x]')) return pkClose(); const g = e.target.closest('[data-pk-own]'); if (g) { mine = g.dataset.pkOwn === '1'; return draw(); } const b = e.target.closest('[data-pk]'); if (b) { pkClose(); o.pick(b.dataset.pk); } }); inp.addEventListener('input', draw);
    const key = e => { if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); return pkClose(); } if (e.key !== 'Tab') return; const F2 = [...el.querySelectorAll('button,input')].filter(x => x.offsetParent !== null), a = F2[0], z = F2[F2.length - 1]; if (e.shiftKey && document.activeElement === a) { e.preventDefault(); z.focus(); } else if (!e.shiftKey && document.activeElement === z) { e.preventDefault(); a.focus(); } };
    document.addEventListener('keydown', key, true); PK = { el, key, back: o.back, draw }; root.appendChild(el); document.body.classList.add('cg-lock'); draw(); if (matchMedia('(pointer:fine)').matches) inp.focus(); else el.querySelector('.cg-pkx').focus({ preventScroll: true }); }
  const hit = (id, q) => !q || nRes(id).toLowerCase().includes(q) || (X.R[id].n || '').toLowerCase().includes(q), grid = (A, cur) => A.length ? '<div class="cg-gr">' + A.map(r => '<button type="button" data-pk="' + esc(r.id) + '"' + (r.id === cur ? ' aria-current="true"' : '') + '>' + face(r.id) + '<span>' + esc(nRes(r.id)) + '</span></button>').join('') + '</div>' : '';
  const teamList = (A, q) => { const L = A.filter(x => !q || (x.n || '').toLowerCase().includes(q) || x.t.some(k => hit(k, q))), b = Z => Z.map(x => teamBtn(x, 'data-pk="' + esc(x.id) + '"')).join(''), a = L.filter(x => x.own), g = L.filter(x => !x.own).slice(0, 60); return (a.length ? '<h3>' + T('My Teams') + '</h3>' + b(a) : '') + (g.length ? '<h3>' + T('PawPixl guide teams') + '</h3>' + b(g) : ''); };
  const setC = id => { st.c = id; st.src = own(id) ? 'my' : 'guide'; saveState(); drawPick(); paint(); };
  const setM = a => { if (a.length) st.mt[st.c] = a; else delete st.mt[st.c]; saveState(); drawTeamPick(); paint(true); };
  const pickRes = () => pkOpen({ title: t('Choose a Resonator'), back: '#cg-who', seg: 1, list: (q, me) => grid(can().filter(r => (!me || own(r.id)) && hit(r.id, q)), st.c), pick: setC });
  const pickSlot = i => { const M = mates(st.c), cur = M[i]; pkOpen({ title: cur ? t('Swap {n}', { n: nRes(cur) }) : t('Add a teammate'), back: '[data-pt-s="' + i + '"]', seg: 1, list: (q, me) => (cur && !q ? '<button type="button" class="btn cg-rm" data-pk="">' + esc(t('Remove {n}', { n: nRes(cur) })) + '</button>' : '') + grid(D.R.filter(r => { const o = M.filter((x, j) => j !== i).concat(st.c); return (own(r.id) || labHas(r.id)) && !o.includes(r.id) && !(/^rover-/.test(r.id) && o.some(x => /^rover-/.test(x))) && (!me || own(r.id)) && hit(r.id, q); }).sort((a, b) => nRes(a.id).localeCompare(nRes(b.id))), cur), pick: id => { const A = mates(st.c); if (id) A[Math.min(i, A.length)] = id; else A.splice(i, 1); setM(A.filter(Boolean).slice(0, 2)); } }); };
  const teamPicker = async (title, back, f, done) => { const Z = { L: mineTeams().filter(f) }; pkOpen({ title, back, list: q => teamList(Z.L, q), pick: id => { const x = Z.L.find(y => y.id === id); if (x) done(x); } }); const p = PK, G = rank((await allGuide()).filter(f)); Z.L = Z.L.concat(G); if (PK === p) p.draw(); };
  const fill = x => setM(x.t.filter(k => k !== st.c).slice(0, 2));
  async function drawTeamPick() { const box = $('cg-pt'); if (!box) return; if (st.kind !== 'build' || !st.c) { box.innerHTML = ''; return; } const id = st.c, M = mates(id), paintBox = G => { SUG = G; box.innerHTML = '<div class="cg-h"><h3>' + T('Team') + ' <small>' + T('optional') + '</small></h3>' + (M.length ? '<button type="button" class="cg-lk" id="cg-pt-clear">' + T('Clear') + '</button>' : '') + '</div><div class="cg-sl three"><span class="cg-s">' + face(id) + '<small>' + esc(nRes(id)) + '</small></span>' + [0, 1].map(i => '<button type="button" class="cg-s" data-pt-s="' + i + '" aria-label="' + esc(M[i] ? t('Swap {n}', { n: nRes(M[i]) }) : t('Add a teammate')) + '">' + (M[i] ? face(M[i]) + '<small>' + esc(nRes(M[i])) + '</small>' : '<span class="cg-f add">+</span><small>' + T('Add') + '</small>') + '</button>').join('') + '</div>' + (!M.length && G.length ? '<div class="cg-tms">' + G.slice(0, 2).map(x => teamBtn(x, 'data-pt-f="' + esc(x.id) + '"')).join('') + '</div>' : '') + '<button type="button" class="cg-lk" id="cg-pt-more">' + T(M.length ? 'Choose another team' : 'More teams') + '</button>'; };
    const mineT = mineTeams().filter(x => x.t.includes(id)); paintBox(mineT); const G = mineT.concat(rank(await guideOf(id)).filter(x => x.t.includes(id))); if (st.c === id && st.kind === 'build' && root.isConnected && !box.contains(document.activeElement)) paintBox(G); else SUG = G; }
  async function firstTeam() { if (st.tm || !root.isConnected) return; const mineT = mineTeams(); let x = mineT.find(y => y.id === 's:' + st.team || y.id === st.team); if (!x && /^g:/.test(st.team)) { const g = st.team.split(':')[1], id = Object.keys(GUIDEIX).find(k => GUIDEIX[k] === g); if (id) x = (await guideOf(id)).find(y => y.id === st.team); } if (!x) x = mineT[0] || (await guideOf('jinhsi'))[0] || rank(await allGuide())[0]; if (x) { st.tm = x; st.team = x.id; } }
  function drawPick() {
    root.querySelectorAll('[data-wcg-kind]').forEach(b => b.setAttribute('aria-selected', String(b.dataset.wcgKind === st.kind))); root.querySelectorAll('[data-wcg-fmt]').forEach(b => b.setAttribute('aria-pressed', String(b.dataset.wcgFmt === st.fmt))); $('wcg-frame').dataset.fmt = st.fmt; const O = owned();
    const noRos = '<p class="ros-note"><a href="/wuwa/roster" data-link>' + T('Mark the Resonators you own in My Roster first.') + '</a></p>'; let h = '', tg = [];
    if (st.kind === 'build') { const o = own(st.c), g = hasG(st.c); if (!o && g) st.src = 'guide'; else if (!g) st.src = 'my'; h = st.c ? '<button type="button" class="cg-who" id="cg-who">' + face(st.c, 'big') + '<span><b>' + esc(nRes(st.c)) + '</b><small>' + T('Change Resonator') + '</small></span></button>' + (o && g ? '<div class="ros-seg cg-src" role="group"><button type="button" data-wcg-src="my" aria-pressed="' + (st.src !== 'guide') + '">' + T('My build') + '</button><button type="button" data-wcg-src="guide" aria-pressed="' + (st.src === 'guide') + '">' + T('Guide build') + '</button></div>' : '') + '<a class="cg-lk" href="/wuwa/roster' + (o ? '?c=' + encodeURIComponent(st.c) : '') + '" data-link>' + T(o ? 'Edit my build' : 'Use my own build instead') + '</a>' : noRos; tg = [['tdmg', 'Damage estimate'], ['panel', 'Stats'], ['forte', 'Forte levels'], ['subs', 'Echo substats'], ['note', 'Your note']]; }
    else if (st.kind === 'team') { const x = curTeam(); h = x ? teamBtn(x, 'id="cg-tw"').replace('</small></span>', '</small></span><em>' + T('Change') + '</em>') + '<label class="cg-l">' + T('Name on the card') + '<input type="text" id="cg-title" maxlength="60" placeholder="' + esc(x.n || t('My team')) + '" value="' + esc(st.opt.title || '') + '"></label>' + (window.PPWuwaLabOn && window.PPWuwaLabOn() ? '<a class="cg-lk" href="/wuwa/teamlab?t=' + x.t.join('_') + '" data-link>' + T('Build a different team in Team Lab') + '</a>' : '') : ''; tg = [['tdmg', 'Damage estimate'], ['note', 'Team notes']]; }
    else if (st.kind === 'glow') { const sn = snaps()[st.c], when = sn && sn.at ? new Date(sn.at).toLocaleDateString(LANG === 'en' ? undefined : LANG, { year: 'numeric', month: 'short', day: 'numeric' }) : ''; if (!own(st.c)) st.c = (O[0] || {}).id || '';
      h = O.length ? '<button type="button" class="cg-who" id="cg-who">' + face(st.c, 'big') + '<span><b>' + esc(nRes(st.c)) + '</b><small>' + T('Change Resonator') + '</small></span></button><button type="button" class="btn" id="wcg-snap">' + T('Save today as “before”') + '</button><p class="muted cg-note" id="wcg-snapn">' + esc(sn ? t('“Before” saved on {d}.', { d: when }) : t('No “before” saved for this Resonator yet.')) + ' ' + T('Kept on this device. Improve the build in My Roster, then come back here.') + '</p>' : noRos; }
    else h = O.length ? sel('wcg-el', t('Attribute'), [['', t('Every attribute')]].concat(Object.keys(EL2).map(e => [e, nEl(e)])), st.opt.el) + sel('wcg-rar', t('Rarity'), [['', t('Every rarity')], ['5', t('{n}★ only', { n: 5 })], ['4', t('{n}★ only', { n: 4 })]], st.opt.rar) : noRos;
    $('cg-pick').innerHTML = h; $('cg-tog').innerHTML = tg.map(([k, tx]) => '<label class="cg-ck"><input type="checkbox" data-wcg-opt="' + k + '"' + (st.opt[k] ? ' checked' : '') + '> ' + T(tx) + '</label>').join(''); drawTeamPick();
  }
  /* Move art: pick the art (teams have three), zoom with the slider, drag it in the preview */
  function adjDraw() {
    const ks = (LAST && LAST.slots) || [], b = $('wcg-adj'), p = $('wcg-adjp'); b.hidden = !ks.length; if (!ks.length) { ADJ = false; }
    if (!ks.includes(AK)) AK = ks[0] || ''; b.setAttribute('aria-expanded', String(ADJ)); b.textContent = t(ADJ ? 'Done' : 'Move art'); p.hidden = !ADJ || !ks.length; cv.style.touchAction = ADJ ? 'none' : ''; cv.style.cursor = ADJ ? (drag ? 'grabbing' : 'grab') : '';
    if (p.hidden) { p.innerHTML = ''; return; } const a = adjOf(AK);
    p.innerHTML = (ks.length > 1 ? sel('wcg-adj-k', t('Artwork'), ks.map(k => [k, nRes(k)]), AK) : '') + '<label class="cg-l">' + T('Zoom') + '<input type="range" id="wcg-adj-z" min="100" max="300" step="1" value="' + Math.round(a.z * 100) + '"></label><p class="muted cg-note">' + T('Drag the picture in the preview to move it.') + '</p><button type="button" class="btn" id="wcg-adj-r">' + T('Reset') + '</button>';
  }
  async function paint(quiet) {
    if (st.kind === 'team' && !st.tm) { await firstTeam(); if (!root.isConnected) return; drawPick(); }
    const r = await render(cv, quiet === 2); if (!r) return; const pg = $('wcg-pager'); if (!pg) return;
    if (r.pages > 1) { pg.hidden = false; pg.innerHTML = '<button type="button" class="btn" data-wcg-pg="-1"' + (st.page ? '' : ' disabled') + '>' + T('Previous') + '</button><span>' + esc(t('Page {a} of {b}', { a: st.page + 1, b: r.pages })) + '</span><button type="button" class="btn" data-wcg-pg="1"' + (st.page < r.pages - 1 ? '' : ' disabled') + '>' + T('Next') + '</button>'; } else { pg.hidden = true; pg.innerHTML = ''; }
    if (!drag) { if (!quiet) say(r.empty ? '' : r.missing ? t('Some pictures could not be loaded. A letter is shown instead.') : ''); if (!busy) adjDraw(); }
    root.dataset.ready = '1'; $('cg-dl').disabled = $('wcg-share').disabled = !!r.empty; $('wcg-copy').disabled = !!r.empty; const dc = $('wcg-dc'); dc.hidden = !(dcOn && st.kind === 'build'); dc.disabled = !!r.empty;
  }
  const qpaint = () => { if (busy) { again = true; return; } busy = true; paint(2).then(() => { busy = false; if (again) { again = false; qpaint(); } }, () => { busy = false; }); };
  const setAdj = (k, a) => { st.adj[k] = { z: Math.round(a.z * 1000) / 1000, x: Math.round(a.x * 1000) / 1000, y: Math.round(a.y * 1000) / 1000 }; };
  const pt = e => { const r = cv.getBoundingClientRect(), k = cv.width / r.width; return [(e.clientX - r.left) * k, (e.clientY - r.top) * k]; };
  cv.addEventListener('pointerdown', e => { if (!ADJ) return; const [x, y] = pt(e), q = SLOTS.find(s => x >= s.box[0] && x <= s.box[0] + s.box[2] && y >= s.box[1] && y <= s.box[1] + s.box[3]); if (!q) return; e.preventDefault(); if (q.k !== AK) { AK = q.k; adjDraw(); } drag = { x, y, a: adjOf(AK), q }; try { cv.setPointerCapture(e.pointerId); } catch (x2) {} cv.style.cursor = 'grabbing'; });
  cv.addEventListener('pointermove', e => { if (!drag) return; const [x, y] = pt(e), q = drag.q, a = { z: drag.a.z, x: drag.a.x, y: drag.a.y }, rx = q.box[2] - q.iw, ry = q.box[3] - q.ih; if (rx < -1) a.x = clamp(drag.a.x + (x - drag.x) / rx, 0, 1); if (ry < -1) a.y = clamp(drag.a.y + (y - drag.y) / ry, 0, 1); setAdj(AK, a); qpaint(); });
  const endDrag = () => { if (!drag) return; drag = null; cv.style.cursor = ADJ ? 'grab' : ''; saveState(); };
  cv.addEventListener('pointerup', endDrag); cv.addEventListener('pointercancel', endDrag);
  const blob = () => new Promise(res => cv.toBlob(res, 'image/png'));
  const fname = () => 'PawPixl-WuWa-' + (st.kind === 'build' ? st.c : st.kind === 'glow' ? 'glowup-' + st.c : st.kind === 'team' ? 'team' : 'roster' + (LAST && LAST.pages > 1 ? '-' + (st.page + 1) : '')) + '-' + st.fmt + '.png';
  /* Send to Discord: the exact card on screen goes to the player's own private folder, under a WuWa name so it can never replace a Genshin card */
  async function sendDc(btn) { if (!dcOn || !LAST || LAST.empty || st.kind !== 'build' || btn.dataset.busy) return; btn.dataset.busy = '1'; const old = btn.textContent; btn.textContent = t('Sending…');
    try { const s = await C.discord.state(); if (s === 'out') return say(t('Sign in to pawpixl.com first, then press Send to Discord again.')); if (s !== 'linked') return say(t('Connect Discord first: type /link in Discord and follow its link. Then press Send to Discord again.')); const bl = await blob(); if (!bl) throw new Error('no picture'); await C.discord.send(bl, 'wuwa-build-' + st.c); say(t('Sent to your PawPixl Discord folder.')); }
    catch (e) { say(t('Couldn’t send the card. Check your connection and try again.')); } finally { delete btn.dataset.busy; btn.textContent = old; } }
  root.addEventListener('click', async e => { const b = e.target.closest('button'); if (!b) return;
    if (b.id === 'cg-who') return pickRes(); if (b.dataset.ptS !== undefined) return pickSlot(+b.dataset.ptS); if (b.dataset.ptF) { const x = SUG.find(y => y.id === b.dataset.ptF); if (x) fill(x); return; } if (b.id === 'cg-pt-clear') return setM([]);
    if (b.id === 'cg-pt-more') return teamPicker(t('Teams with {n}', { n: nRes(st.c) }), '#cg-pt-more', x => x.t.includes(st.c), fill); if (b.id === 'cg-tw') return teamPicker(t('Choose a team'), '#cg-tw', () => true, x => { st.tm = x; st.team = x.id; st.opt.title = ''; saveState(); drawPick(); paint(); });
    if (b.dataset.wcgSrc) { st.src = b.dataset.wcgSrc; drawPick(); return paint(); } if (b.id === 'wcg-reset') { st.opt = Object.assign({}, DEF); st.adj = {}; st.fmt = 'v'; saveState(); drawPick(); return paint(); }
    if (b.id === 'wcg-share') { if (!LAST || LAST.empty) return; const bl = await blob(); try { await navigator.share({ files: [new File([bl], fname(), { type: 'image/png' })] }); } catch (x) { if (x && x.name !== 'AbortError') say(t('Copying is blocked in this browser. Use Download.')); } return; }
    if (b.dataset.wcgKind) { st.kind = b.dataset.wcgKind; st.page = 0; saveState(); drawPick(); return paint(); }
    if (b.dataset.wcgFmt) { st.fmt = b.dataset.wcgFmt; st.page = 0; saveState(); drawPick(); return paint(); }
    if (b.dataset.wcgPg) { st.page = Math.max(0, st.page + (+b.dataset.wcgPg)); return paint(); }
    if (b.id === 'wcg-adj') { ADJ = !ADJ; return adjDraw(); }
    if (b.id === 'wcg-adj-r') { delete st.adj[AK]; saveState(); await paint(true); return adjDraw(); }
    if (b.id === 'wcg-snap') { if (!st.c || !own(st.c)) return; DOC = loadDoc(); const S = snaps(); if (S[st.c] && !b.dataset.sure) { b.dataset.sure = '1'; b.textContent = t('Replace the saved “before”?'); return; }
      S[st.c] = { d: factsOf(build(st.c)), at: Date.now() }; const ks = Object.keys(S); if (ks.length > 200) ks.sort((x, y) => (S[x].at || 0) - (S[y].at || 0)).slice(0, ks.length - 200).forEach(k => delete S[k]); try { localStorage.setItem(SNAPK, JSON.stringify(S)); } catch (x) {} drawPick(); const nb = $('wcg-snap'); if (nb) nb.textContent = t('Saved as “before” ✓'); return paint(); }
    if (b.id === 'wcg-dc') return sendDc(b);
    if (b.id === 'cg-dl') { if (LAST && LAST.empty) return; const bl = await blob(); if (!bl) return say(t('The picture could not be made. Try again.')); const a = document.createElement('a'); a.href = URL.createObjectURL(bl); a.download = fname(); document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 4000); return say(t('Saved as {f}', { f: fname() })); }
    if (b.id === 'wcg-copy') { try { const bl = await blob(); await navigator.clipboard.write([new ClipboardItem({ 'image/png': bl })]); say(t('Copied. Paste it wherever you like.')); } catch (x) { say(t('Copying is blocked in this browser. Use Download.')); } } });
  let tmr = 0; root.addEventListener('input', e => { if (e.target.id === 'cg-title') { st.opt.title = e.target.value.slice(0, 60); clearTimeout(tmr); tmr = setTimeout(() => paint(true), 180); return; } if (e.target.id !== 'wcg-adj-z' || !AK) return; const a = adjOf(AK); a.z = clamp(+e.target.value / 100, 1, 3); setAdj(AK, a); qpaint(); });
  root.addEventListener('change', e => { const x = e.target; if (x.id === 'wcg-adj-z') return saveState(); if (x.id === 'wcg-adj-k') { AK = x.value; return adjDraw(); }
    if (x.dataset.wcgOpt) st.opt[x.dataset.wcgOpt] = x.checked; else if (x.id === 'wcg-el') { st.opt.el = x.value; st.page = 0; } else if (x.id === 'wcg-rar') { st.opt.rar = x.value; st.page = 0; } else return; saveState(); paint(); });
  drawPick(); paint(); window.__wcg = { state: st, paint, render: () => render(cv), get last() { return LAST; }, get slots() { return SLOTS; }, saveState };
}
window.PPWuwaCreate = { page, after, FMT, _glowRows: glowRows, _gridPlan: gridPlan, _fmtV: fmtV, _rows: CT_ROWS };
})();
