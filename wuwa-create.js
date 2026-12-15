/* PawPixl: Create a Graphic for Wuthering Waves (/wuwa/create).
   Makes a shareable picture from what a player saved in My WuWa Roster and My WuWa Teams: a build card, a team card and
   a roster showcase, in the same three sizes and with the same page layout (cg classes) as the Genshin creator.
   WuWa data only. It reads the WuWa roster (pp.wuwa.roster) through wuwa-roster-core.js and never touches the Genshin
   roster, the Genshin creator (create.js) or any Genshin data. Everything is drawn in this browser on a canvas.
   Only what the player saved is drawn. Anything not saved is shown as not saved, never filled in.
   No damage numbers and no calculated stats: the stat panel shows exactly what the player typed.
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
const DEF = { subs: true, panel: true, note: false, forte: true, el: '', rar: '' };
let C = null, X = null, D = null, DOC = null, st = null, TOKEN = 0, LAST = null, LANG = 'en', NM = null, SLOTS = [];
const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, m => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[m]));
const $ = id => document.getElementById(id);

/* ---------- languages: PawPixl's own labels. Columns: English, French, Spanish, Japanese, Chinese, Arabic ---------- */
const CT_ROWS = [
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
 ['Create a Graphic', 'Créer une image', 'Crear una imagen', '画像を作る', '制作图片', 'إنشاء صورة'],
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
function weaponBlock(c, B, IM) {
  return (w, s) => { const sz = 104 * s; if (!B.w) return line(c, t('No weapon saved in My Roster'))(w, s);
    return { h: sz, draw(x, y) { const name = nWeap(B.w.id); tile(c, IM.get(artSrc('weapons/' + B.w.id)), x, y, sz, RARC[B.W.r] || RARC[4], name); const tx = x + sz + 18 * s, tw = w - sz - 18 * s; const f = fit(c, name, tw, 30 * s, 20 * s, 700);
      F(c, 700, f.px, BODY); c.fillStyle = INK; c.textAlign = 'left'; c.textBaseline = 'top'; c.fillText(f.t, tx, y + 8 * s); const sub = fit(c, t('Lv {n}', { n: B.w.lv }) + ' · ' + t('Rank {n}', { n: B.w.rank }), tw, 21 * s, 14 * s, 600); F(c, 600, sub.px, BODY); c.fillStyle = MUT; c.fillText(sub.t, tx, y + 48 * s);
      F(c, 700, 18 * s, BODY); c.fillStyle = GOLD; c.fillText('★'.repeat(B.W.r || 0), tx, y + 78 * s); } }; };
}
function forteBlock(c, B) {
  return (w, s) => { const f = B.x.forte; if (!f) return line(c, t('Forte levels not saved'))(w, s); const n = RC.FORTE.length, gap = 10 * s, cw = (w - gap * (n - 1)) / n, h = 78 * s;
    return { h, draw(x, y) { RC.FORTE.forEach((k, i) => { const cx = x + i * (cw + gap); rr(c, cx, y, cw, h, 14 * s); c.fillStyle = 'rgba(255,255,255,.06)'; c.fill(); const v = f[k];
      F(c, 800, 30 * s, BODY); c.fillStyle = v ? INK : DIM; c.textAlign = 'center'; c.textBaseline = 'top'; c.fillText(v ? String(v) : '–', cx + cw / 2, y + 8 * s); const lf = fit(c, t(FSHORT[k]), cw - 8 * s, 15 * s, 10 * s, 600); F(c, 600, lf.px, BODY); c.fillStyle = MUT; c.fillText(lf.t, cx + cw / 2, y + 50 * s); }); } }; };
}
function echoBlock(c, B, IM, opt) {
  return (w, s) => { if (!B.E.length) return line(c, t('No Echoes saved in My Roster'))(w, s);
    const sz = 92 * s, gap = 12 * s, rows = B.E.map(e => { const subs = opt.subs && e.subs ? e.subs.map(q => nStat(q.stat) + (q.value != null ? ' ' + fmtV(q.stat, q.value) : '')) : []; F(c, 500, 17 * s, BODY); const L = subs.length ? wrap(c, subs.join('  ·  '), w - sz - 18 * s, 3) : []; return { e, L, h: Math.max(sz, 62 * s + L.length * 24 * s) }; });
    return { h: rows.reduce((a, r) => a + r.h, 0) + gap * (rows.length - 1), draw(x, y) { let yy = y; rows.forEach(r => { const e = r.e, name = nEcho(e.id), tx = x + sz + 18 * s, tw = w - sz - 18 * s, main = B.x.mainEcho === e.uid;
      tile(c, IM.get(artSrc('echoes/' + e.id)), x, yy, sz, RARC[e.rarity] || RARC[5], name);
      F(c, 800, 16 * s, BODY); rr(c, x + sz - 30 * s, yy + sz - 30 * s, 26 * s, 26 * s, 8 * s); c.fillStyle = 'rgba(8,10,20,.88)'; c.fill(); c.fillStyle = '#fff'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(e.cost + '', x + sz - 17 * s, yy + sz - 16 * s);
      const mv = e.main ? nStat(e.main.stat) + (e.main.value != null ? ' ' + fmtV(e.main.stat, e.main.value) : '') : ''; F(c, 700, 20 * s, BODY); const mvt = mv ? ell(c, mv, tw * .5) : '', mw = mv ? c.measureText(mvt).width : 0;
      const nf = fit(c, (main ? '◆ ' : '') + name, tw - mw - (mv ? 14 * s : 0), 24 * s, 17 * s, 700); F(c, 700, nf.px, BODY); c.fillStyle = INK; c.textAlign = 'left'; c.textBaseline = 'top'; c.fillText(nf.t, tx, yy + 2 * s);
      if (mv) { F(c, 700, 20 * s, BODY); c.fillStyle = GOLD; c.textAlign = 'right'; c.fillText(mvt, x + w, yy + 4 * s); }
      F(c, 600, 17 * s, BODY); c.fillStyle = MUT; c.textAlign = 'left'; c.fillText(ell(c, t('{n}-cost', { n: e.cost }) + ' · +' + e.lv + ' · ' + (e.set ? nSon(e.set) : t('no Sonata saved')) + (mv ? '' : ' · ' + t('main stat not saved')), tw), tx, yy + 32 * s);
      F(c, 500, 17 * s, BODY); c.fillStyle = 'rgba(232,236,248,.8)'; r.L.forEach((l, i) => c.fillText(l, tx, yy + 60 * s + i * 24 * s)); yy += r.h + gap; }); } }; };
}
function sonataBlock(c, B, IM) {
  return (w, s) => { if (!B.son.length) return line(c, t(B.E.length ? 'No Sonata bonus active' : 'No Echoes saved, so no Sonata bonus'))(w, s); const sz = 52 * s, gap = 10 * s;
    return { h: B.son.length * sz + gap * (B.son.length - 1), draw(x, y) { B.son.forEach((q, i) => { const yy = y + i * (sz + gap), img = IM.get(artSrc('sonata/' + q.set)); rr(c, x, yy, sz, sz, sz / 2); c.fillStyle = rgba(B.cols[0], .22); c.fill(); if (img) c.drawImage(img, x + 6 * s, yy + 6 * s, sz - 12 * s, sz - 12 * s);
      const pc = t('{n}-piece', { n: q.pieces[q.pieces.length - 1] }); F(c, 700, 20 * s, BODY); const pw = c.measureText(pc).width; c.fillStyle = GOLD; c.textAlign = 'right'; c.textBaseline = 'middle'; c.fillText(pc, x + w, yy + sz / 2 + 1);
      F(c, 700, 22 * s, BODY); c.fillStyle = INK; c.textAlign = 'left'; c.fillText(ell(c, nSon(q.set), w - sz - 26 * s - pw), x + sz + 14 * s, yy + sz / 2 + 1); }); } }; };
}
function statBlock(c, B) {
  return (w, s) => { const P = B.x.panel || {}, K = RC.PANEL.filter(k => P[k] != null), cols = w > 700 * s ? 3 : 2, rh = 40 * s, rows = Math.ceil(K.length / cols), cw = w / cols; F(c, 500, 15 * s, BODY); const NL = wrap(c, t('As typed in My Roster. PawPixl does not calculate these.'), w, 2);
    return { h: rows * rh + 6 * s + NL.length * 20 * s, draw(x, y) { K.forEach((k, i) => { const cx = x + (i % cols) * cw, cy = y + Math.floor(i / cols) * rh; c.textBaseline = 'top'; F(c, 700, 21 * s, BODY); const vt = fmtV(k, P[k]), vw = c.measureText(vt).width; c.fillStyle = INK; c.textAlign = 'right'; c.fillText(vt, cx + cw - 22 * s, cy + 3 * s); F(c, 600, 19 * s, BODY); c.fillStyle = MUT; c.textAlign = 'left'; c.fillText(ell(c, nStat(k), cw - 34 * s - vw), cx, cy + 4 * s); });
      F(c, 500, 15 * s, BODY); c.fillStyle = DIM; c.textAlign = 'left'; NL.forEach((l, i) => c.fillText(l, x, y + rows * rh + 4 * s + i * 20 * s)); } }; };
}
function noteBlock(c, text) { return (w, s) => { F(c, 500, 20 * s, BODY); const L = wrap(c, text, w, 4); return { h: L.length * 29 * s, draw(x, y) { F(c, 500, 20 * s, BODY); c.fillStyle = 'rgba(232,236,248,.86)'; c.textAlign = 'left'; c.textBaseline = 'top'; L.forEach((l, i) => c.fillText(l, x, y + i * 29 * s)); } }; }; }
function idText(c, B, align) {
  return (w, s) => { const nmf = fit(c, B.n, w, 96 * s, 40 * s, 400, DISP), list = [t('Lv {n}', { n: B.x.lv || '?' }), 'S' + (B.x.chain || 0)].concat(B.E.length ? [t('Echo cost {a} of {b}', { a: B.cost, b: 12 })] : []);
    return { h: 34 * s + nmf.px * 1.1 + 34 * s + 48 * s, draw(x, y) { const ax = align === 'center' ? x + w / 2 : x; F(c, 700, 24 * s, BODY); c.fillStyle = GOLD; c.textAlign = align || 'left'; c.textBaseline = 'top'; c.save(); try { c.letterSpacing = (5 * s) + 'px'; } catch (e) {} c.fillText('★'.repeat(B.R.r || 0), ax, y); c.restore();
      F(c, 400, nmf.px, DISP); c.fillStyle = INK; c.fillText(nmf.t, ax, y + 34 * s); F(c, 600, 23 * s, BODY); c.fillStyle = B.cols[1]; c.fillText(ell(c, nEl(B.R.el) + ' · ' + nWt(B.R.wt), w), ax, y + 34 * s + nmf.px * 1.1); chips(c, list, x, y + 34 * s + nmf.px * 1.1 + 40 * s, w, s, B.cols, align); } }; };
}
const artBlock = (c, B, IM, ratio) => (w, s) => ({ h: w * ratio, draw(x, y) { cover(c, artOf(B, IM), x, y, w, w * ratio, 26 * s, B.cols, B.n, B.id); } });
/* art on the left, name and chips on the right */
function heroRow(c, B, IM) { return (w, s) => { const aw = w * .4, ah = aw * 1.18, tb = idText(c, B)(w - aw - 30 * s, s); return { h: Math.max(ah, tb.h), draw(x, y) { cover(c, artOf(B, IM), x, y, aw, ah, 26 * s, B.cols, B.n, B.id); tb.draw(x + aw + 30 * s, y + Math.max(0, (ah - tb.h) / 2)); } }; }; }
const side = (a, b, ratio) => (w, s) => { const g = 20 * s, wa = (w - g) * (ratio || .5), A = a(wa, s), Bk = b(w - g - wa, s); return { h: Math.max(A.h, Bk.h), draw(x, y) { A.draw(x, y); Bk.draw(x + wa + g, y); } }; };

/* columns of blocks, shrunk together until every column fits its height */
function compose(cols, area, max) {
  let s = max || 1, made = null; const gap = () => 20 * s;
  for (; s >= .46; s -= .02) { made = cols.map(col => col.blocks.map(b => b(col.w, s))); if (made.every(M => M.reduce((a, m) => a + m.h, 0) + gap() * (M.length - 1) <= area.h)) break; }
  const fitOk = s >= .46; cols.forEach((col, i) => { const M = made[i], tot = M.reduce((a, m) => a + m.h, 0), spare = area.h - tot - gap() * (M.length - 1), extra = M.length > 1 ? Math.min(gap() * 1.2, Math.max(0, spare) / (M.length - 1)) : 0; let y = area.y; M.forEach(m => { m.draw(col.x, y); y += m.h + gap() + extra; }); });
  return { scale: Math.round(s * 100) / 100, fit: fitOk };
}

/* ---------- the three pictures ---------- */
const GAME = 'Wuthering Waves';
function imgsOf(B) { return [artSrc('res/' + B.id + '-art'), headSrc(B.id), B.w ? artSrc('weapons/' + B.w.id) : ''].concat(B.E.map(e => artSrc('echoes/' + e.id)), B.son.map(q => artSrc('sonata/' + q.set))); }
function drawBuild(c, W, H, IM) {
  const B = build(st.c), M = 56, A = B.cols[1], o = st.opt; backdrop(c, W, H, B.cols); brand(c, W, H, M, t('My build') + ' · ' + GAME);
  const area = { y: M + 72, h: H - 2 * M - 72 - 26 }, P = (tt, b) => panel(c, tt, b, A);
  const pWeapon = P(t('Weapon'), weaponBlock(c, B, IM)), pForte = P(t('Forte'), forteBlock(c, B)), pEcho = P(t('Echoes'), echoBlock(c, B, IM, o)), pSon = P(t('Sonata'), sonataBlock(c, B, IM));
  const pStat = o.panel && B.x.panel ? P(t('Stat panel'), statBlock(c, B)) : null, pNote = o.note && B.x.note ? P(t('Note'), noteBlock(c, B.x.note)) : null, more = [pStat, pNote].filter(Boolean);
  if (st.fmt === 'v') return compose([{ x: M, w: W - 2 * M, blocks: [heroRow(c, B, IM), o.forte ? side(pWeapon, pForte, .5) : pWeapon, pEcho, pSon].concat(more) }], area);
  if (st.fmt === 's') { const lw = 400, g = 28; return compose([{ x: M, w: lw, blocks: [artBlock(c, B, IM, .78), idText(c, B), pWeapon].concat(o.forte ? [pForte] : []) }, { x: M + lw + g, w: W - 2 * M - lw - g, blocks: [pEcho, pSon].concat(more) }], area); }
  const g = 30, w1 = 500, w3 = 700, w2 = W - 2 * M - w1 - w3 - 2 * g;
  return compose([{ x: M, w: w1, blocks: [artBlock(c, B, IM, 1.12), idText(c, B)] }, { x: M + w1 + g, w: w2, blocks: [pWeapon].concat(o.forte ? [pForte] : [], [pSon], more) }, { x: M + w1 + g + w2 + g, w: w3, blocks: [pEcho] }], area, 1.12);
}
function curTeam() { return DOC.teams.find(x => x.uid === st.team) || null; }
function memberBlock(c, B, IM, tall) {
  return (w, s) => { const ok = own(B.id), aw = tall ? w : 190 * s, ah = tall ? Math.min(w * .92, 360 * s) : 230 * s, tw = tall ? w : w - aw - 24 * s, NS = t('Not saved');
    const me = B.x.mainEcho ? (DOC.echoes.find(e => e.uid === B.x.mainEcho) || {}).id : '';
    const lines = ok ? [[t('Weapon'), B.w ? nWeap(B.w.id) + ' · ' + t('Lv {n}', { n: B.w.lv }) + ' · R' + B.w.rank : NS, !B.w], [t('Sonata'), B.son.length ? B.son.map(q => nSon(q.set) + ' ' + t('{n}pc', { n: q.pieces[q.pieces.length - 1] })).join(', ') : t(B.E.length ? 'No bonus active' : 'No Echoes saved'), !B.son.length], [t('Main Echo'), me ? nEcho(me) : NS, !me]] : [];
    const nmf = fit(c, B.n, tw, 58 * s, 30 * s, 400, DISP), th = nmf.px * 1.12 + 32 * s + 48 * s + lines.length * 56 * s;
    return { h: tall ? ah + 20 * s + th : Math.max(ah, th), draw(x, y) { cover(c, artOf(B, IM), x, y, aw, ah, 22 * s, B.cols, B.n, B.id); const tx = tall ? x : x + aw + 24 * s; let yy = tall ? y + ah + 20 * s : y + Math.max(0, (ah - th) / 2);
      F(c, 400, nmf.px, DISP); c.fillStyle = INK; c.textAlign = 'left'; c.textBaseline = 'top'; c.fillText(nmf.t, tx, yy); yy += nmf.px * 1.12; F(c, 600, 21 * s, BODY); c.fillStyle = B.cols[1]; c.fillText(ell(c, nEl(B.R.el) + ' · ' + nWt(B.R.wt), tw), tx, yy); yy += 32 * s;
      if (ok) chips(c, [t('Lv {n}', { n: B.x.lv || '?' }), 'S' + (B.x.chain || 0)], tx, yy, tw, s, B.cols); else { const nf = fit(c, t('Not marked as owned'), tw, 20 * s, 13 * s, 600); F(c, 600, nf.px, BODY); c.fillStyle = DIM; c.textAlign = 'left'; c.textBaseline = 'top'; c.fillText(nf.t, tx, yy + 6 * s); } yy += 48 * s;
      lines.forEach(([k, v, dim]) => { c.textAlign = 'left'; c.textBaseline = 'top'; F(c, 800, 14 * s, BODY); c.fillStyle = MUT; c.save(); try { c.letterSpacing = (1.6 * s) + 'px'; } catch (e) {} c.fillText(ell(c, k.toUpperCase(), tw), tx, yy); c.restore(); const vf = fit(c, v, tw, 20 * s, 14 * s, 600); F(c, 600, vf.px, BODY); c.fillStyle = dim ? DIM : INK; c.fillText(vf.t, tx, yy + 20 * s); yy += 56 * s; }); } }; };
}
function titleBlock(c, title, sub, accent) { return (w, s) => { const f = fit(c, title, w, 84 * s, 36 * s, 400, DISP); return { h: f.px * 1.1 + (sub ? 36 * s : 0), draw(x, y) { F(c, 400, f.px, DISP); c.fillStyle = INK; c.textAlign = 'left'; c.textBaseline = 'top'; c.fillText(f.t, x, y); if (sub) { F(c, 600, 23 * s, BODY); c.fillStyle = accent || MUT; c.fillText(ell(c, sub, w), x, y + f.px * 1.1 + 4 * s); } } }; }; }
function drawTeam(c, W, H, IM) {
  const tm = curTeam(), Bs = tm.members.map(build), cols = Bs[0].cols, M = 56, o = st.opt; backdrop(c, W, H, [Bs[0].cols[0], Bs[2].cols[1]]); brand(c, W, H, M, t('My team') + ' · ' + GAME);
  const head = titleBlock(c, tm.name, [...new Set(Bs.map(b => nEl(b.R.el)))].join(' · '), cols[1]), note = o.note && tm.notes ? panel(c, t('Notes'), noteBlock(c, tm.notes), cols[1]) : null, mp = (b, i, tall) => panel(c, t('Resonator {n}', { n: i + 1 }), memberBlock(c, b, IM, tall), b.cols[1]);
  if (st.fmt !== 'v') { const hd = head(W - 2 * M, st.fmt === 's' ? .8 : 1); hd.draw(M, M + 72); const top = M + 72 + hd.h + 22, g = st.fmt === 's' ? 16 : 26, cw = (W - 2 * M - 2 * g) / 3, nh = note ? 150 : 0;
    const r = compose(Bs.map((b, i) => ({ x: M + i * (cw + g), w: cw, blocks: [mp(b, i, true)] })), { y: top, h: H - M - 26 - top - nh }, 1.3); if (note) { const n = note(W - 2 * M, .8); n.draw(M, H - M - 26 - n.h); } return r; }
  return compose([{ x: M, w: W - 2 * M, blocks: [head].concat(Bs.map((b, i) => mp(b, i, false)), note ? [note] : []) }], { y: M + 72, h: H - 2 * M - 72 - 26 }, 1.6);
}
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

async function render(cv) {
  const tk = ++TOKEN, [W, H] = FMT[st.fmt] || FMT.v; DOC = loadDoc(); CUT = [];
  let need = [], kind = st.kind, L = [];
  if (kind === 'build') { if (!st.c || !own(st.c)) kind = 'none-b'; else need = imgsOf(build(st.c)); }
  else if (kind === 'team') { const tm = curTeam(); if (!tm) kind = 'none-t'; else tm.members.forEach(id => { need = need.concat(imgsOf(build(id))); }); }
  else if (kind === 'glow') { if (!st.c || !own(st.c)) kind = 'none-b'; else if (!snaps()[st.c]) kind = 'none-g'; else need = [artSrc('res/' + st.c + '-art'), headSrc(st.c)]; }
  else { L = rosterList(); if (!L.length) kind = 'none-r'; else need = L.map(r => headSrc(r.id)); }
  try { if (document.fonts && document.fonts.load) await Promise.all([document.fonts.load('400 40px Anton'), document.fonts.load('500 20px Poppins'), document.fonts.load('600 20px Poppins'), document.fonts.load('700 20px Poppins'), document.fonts.load('800 20px Poppins')]); } catch (e) {}
  need = [...new Set(need.filter(Boolean))]; const got = await Promise.all(need.map(loadImg)); if (tk !== TOKEN) return null; const IM = new Map(need.map((s, i) => [s, got[i]]));
  if (cv.width !== W || cv.height !== H) { cv.width = W; cv.height = H; } const c = cv.getContext('2d'); c.clearRect(0, 0, W, H); c.textBaseline = 'alphabetic'; c.textAlign = 'left'; SLOTS = [];
  let rep;
  if (kind === 'build') rep = drawBuild(c, W, H, IM); else if (kind === 'team') rep = drawTeam(c, W, H, IM); else if (kind === 'roster') rep = drawRoster(c, W, H, IM, L); else if (kind === 'glow') rep = drawGlow(c, W, H, IM, snaps()[st.c]);
  else rep = empty(c, W, H, t(kind === 'none-g' ? 'Save a “before” for this Resonator first, then come back after improving the build.' : kind === 'none-b' ? 'Choose a Resonator you own.' : kind === 'none-t' ? 'Choose one of your saved teams.' : 'Mark the Resonators you own in My Roster first.'));
  rep.kind = kind; rep.cut = CUT.slice(); rep.missing = need.filter((s, i) => !got[i]).length; rep.slots = SLOTS.map(q => q.k); rep.lang = LANG; return (LAST = rep);
}

/* ---------- the page ---------- */
const tools = () => '<nav class="pp-tools" aria-label="Your tools"><a href="/wuwa/roster" data-link>My Roster</a><a href="/wuwa/teams" data-link>My Teams</a><a href="/wuwa/create" data-link aria-current="page">Graphics</a><a href="/wuwa/planner" data-link>Planner</a>' + (window.PPWuwaLabOn && window.PPWuwaLabOn() ? '<a href="/wuwa/buildlab" data-link>Build Lab <small class=\"pp-tag\">Beta</small></a>' + '<a href=\"/wuwa/teamlab\" data-link class=\"pp-soon\">Team Lab <small class=\"pp-tag\">Soon</small></a>' : '') + '</nav>';
async function page(ctx) {
  C = ctx; LANG = (C.lang && C.lang()) || 'en'; if (!CTI[LANG]) LANG = 'en';
  const [R, W, E, S, rules, A, names] = await Promise.all([C.db('resonators'), C.db('weapons'), C.db('echoes'), C.db('sonata'), C.get('db/echo-rules.json').catch(() => ({})), C.art(), LANG !== 'en' && LANG !== 'ar' ? C.get('db/names.' + LANG + '.json').catch(() => null) : null]);
  NM = names; X = RC.index({ resonators: R, weapons: W, echoes: E, sonata: S, rules }); D = { R: R.slice().sort((a, b) => a.n.localeCompare(b.n)), A }; DOC = loadDoc();
  /* a signed-in player on a device with no roster yet: use the one saved in their account (My Roster does the full sync) */
  if (C.account && !Object.keys(DOC.resonators).length && !DOC.teams.length) { try { const uid = await C.account.user(), row = uid ? await C.account.load() : null; if (row && row.data) { const d = RC.clean(row.data, X); localStorage.setItem(KEY, JSON.stringify(d)); localStorage.setItem('pp.wuwa.roster.sync', JSON.stringify({ u: uid, at: row.updated_at, dirty: false })); DOC = d; } } catch (e) {} }
  C.theme(); C.nav('roster'); C.meta('Create a WuWa graphic · build cards, team cards and roster showcases', 'Turn your saved Wuthering Waves Resonators and teams into a shareable picture. Free, made in your browser.');
  /* data-nt: this page translates itself (labels in CT, official names from the names files), so the site's page translator leaves it alone */
  return tools() + '<section class="ros ww-ros ww-cg" data-nt="1"><div class="ros-h"><div><div class="eyebrow">' + esc(t('My Roster')) + '</div><h1 class="disp" style="font-size:40px;margin:8px 0 4px">' + esc(t('Create a Graphic')) + '</h1><p class="muted">' + esc(t('A picture of your own build, team or roster to share. It uses what you saved in My Roster, so there is nothing to type again.')) + '</p></div>'
    + '<div class="ros-tools"><a class="btn" href="/wuwa/roster" data-link>' + esc(t('My Roster')) + '</a><a class="btn" href="/wuwa/teams" data-link>' + esc(t('My Teams')) + '</a></div></div><div id="wcgroot"></div></section>';
}
function readState() { let sv = {}; try { sv = JSON.parse(localStorage.getItem(SKEY) || '{}') || {}; } catch (e) {} const q = new URLSearchParams(location.search), k = q.get('kind');
  return { kind: KINDS.some(x => x[0] === k) ? k : KINDS.some(x => x[0] === sv.kind) ? sv.kind : 'build', fmt: FMT[q.get('fmt')] ? q.get('fmt') : FMT[sv.fmt] ? sv.fmt : 'v', c: q.get('c') || sv.c || '', team: q.get('team') || sv.team || '', page: 0, opt: Object.assign({}, DEF, sv.opt || {}), adj: sv.adj && typeof sv.adj === 'object' && !Array.isArray(sv.adj) ? sv.adj : {} }; }
function saveState() { const ks = Object.keys(st.adj); if (ks.length > 120) ks.slice(0, ks.length - 120).forEach(k => delete st.adj[k]); try { localStorage.setItem(SKEY, JSON.stringify({ kind: st.kind, fmt: st.fmt, c: st.c, team: st.team, opt: st.opt, adj: st.adj })); } catch (e) {} }
function after(m) {
  const root = $('wcgroot'); if (!root) return; st = readState(); const O = owned(); if (!X.R[st.c] || !own(st.c)) st.c = (O[0] || {}).id || ''; if (!curTeam()) st.team = (DOC.teams[0] || {}).uid || '';
  const T = s => esc(t(s)), dcOn = DISCORD_READY && !!C.discord;
  root.innerHTML = '<div class="cg"><div class="cg-side"><div class="ros-seg cg-kinds" role="tablist" aria-label="' + T('Create a Graphic') + '">' + KINDS.map(([k, tt]) => '<button type="button" role="tab" data-wcg-kind="' + k + '">' + T(tt) + '</button>').join('') + '</div><div id="wcg-pick"></div>'
    + '<div class="eyebrow cg-e">' + T('Size') + '</div><div class="ros-seg cg-fmt">' + Object.keys(FMT).map(k => '<button type="button" data-wcg-fmt="' + k + '"><b>' + T(FMT[k][2]) + '</b><small>' + FMT[k][3] + '</small></button>').join('') + '</div>'
    + '<details class="cg-more" id="wcg-more"><summary>' + T('Choose what to show') + '</summary><div id="wcg-tog" class="cg-tog"></div></details>'
    + '<button type="button" class="btn cg-adjb" id="wcg-adj" hidden aria-expanded="false" aria-controls="wcg-adjp">' + T('Adjust artwork') + '</button><div class="cg-adj" id="wcg-adjp" hidden></div>'
    + '<div class="cg-act"><button type="button" class="btn primary" id="wcg-dl">' + T('Download PNG') + '</button><button type="button" class="btn cg-dcb" id="wcg-dc" hidden>' + T('Send to Discord') + '</button><button type="button" class="btn" id="wcg-copy" hidden>' + T('Copy image') + '</button></div><p class="muted cg-note" id="wcg-msg" role="status" aria-live="polite"></p>'
    + '<p class="muted cg-note">' + T('Made in your browser from My WuWa Roster. Nothing is uploaded. Anything you have not saved is shown as not saved, never filled in.') + '</p></div>'
    + '<div class="cg-stage"><div class="cg-frame" id="wcg-frame"><canvas id="wcg-canvas" width="1080" height="1920" role="img" aria-label="' + T('Create a Graphic') + '"></canvas></div><div class="cg-pager" id="wcg-pager" hidden></div></div></div>';
  const cv = $('wcg-canvas'), say = x => { $('wcg-msg').textContent = x || ''; }; if (navigator.clipboard && window.ClipboardItem) $('wcg-copy').hidden = false;
  const sel = (id, label, opts, val) => '<label class="cg-l">' + esc(label) + '<select id="' + id + '">' + opts.map(([v, tx]) => '<option value="' + esc(v) + '"' + (v === val ? ' selected' : '') + '>' + esc(tx) + '</option>').join('') + '</select></label>';
  let ADJ = false, AK = '', drag = null, busy = false, again = false;
  function drawPick() {
    root.querySelectorAll('[data-wcg-kind]').forEach(b => b.setAttribute('aria-selected', String(b.dataset.wcgKind === st.kind))); root.querySelectorAll('[data-wcg-fmt]').forEach(b => b.setAttribute('aria-pressed', String(b.dataset.wcgFmt === st.fmt))); $('wcg-frame').dataset.fmt = st.fmt;
    let h = '', tg = [];
    if (st.kind === 'build') { h = O.length ? '<div class="eyebrow cg-e">' + T('Resonator') + '</div>' + sel('wcg-c', t('Resonator to show'), O.map(r => [r.id, nRes(r.id)]), st.c) : '<p class="panel" style="padding:14px"><a href="/wuwa/roster" data-link>' + T('Mark the Resonators you own in My Roster first.') + '</a></p>'; tg = [['forte', 'Forte levels'], ['subs', 'Echo substats'], ['panel', 'Stat panel (what you typed)'], ['note', 'Your note']]; }
    else if (st.kind === 'team') { h = DOC.teams.length ? '<div class="eyebrow cg-e">' + T('Team') + '</div>' + sel('wcg-t', t('Team to show'), DOC.teams.map(x => [x.uid, x.name]), st.team) : '<p class="panel" style="padding:14px"><a href="/wuwa/teams" data-link>' + T('Save a team in My Teams first.') + '</a></p>'; tg = [['note', 'Team notes']]; }
    else if (st.kind === 'glow') { const sn = snaps()[st.c], when = sn && sn.at ? new Date(sn.at).toLocaleDateString(LANG === 'en' ? undefined : LANG, { year: 'numeric', month: 'short', day: 'numeric' }) : '';
      h = O.length ? '<div class="eyebrow cg-e">' + T('Resonator') + '</div>' + sel('wcg-c', t('Resonator to show'), O.map(r => [r.id, nRes(r.id)]), st.c) + '<div class="cg-row" style="margin-top:10px"><button type="button" class="btn" id="wcg-snap">' + T('Save today as “before”') + '</button><a class="btn" href="/wuwa/roster" data-link>' + T('My Roster') + '</a></div><p class="muted cg-note" id="wcg-snapn">' + esc(sn ? t('“Before” saved on {d}.', { d: when }) : t('No “before” saved for this Resonator yet.')) + ' ' + T('Kept on this device. Improve the build in My Roster, then come back here.') + '</p>' : '<p class="panel" style="padding:14px"><a href="/wuwa/roster" data-link>' + T('Mark the Resonators you own in My Roster first.') + '</a></p>'; }
    else { h = '<div class="eyebrow cg-e">' + T('Who to include') + '</div>' + sel('wcg-el', t('Attribute'), [['', t('Every attribute')]].concat(Object.keys(EL2).map(e => [e, nEl(e)])), st.opt.el) + sel('wcg-rar', t('Rarity'), [['', t('Every rarity')], ['5', t('{n}★ only', { n: 5 })], ['4', t('{n}★ only', { n: 4 })]], st.opt.rar); }
    $('wcg-pick').innerHTML = h; $('wcg-tog').innerHTML = tg.map(([k, tx]) => '<label class="cg-ck"><input type="checkbox" data-wcg-opt="' + k + '"' + (st.opt[k] ? ' checked' : '') + '> ' + T(tx) + '</label>').join(''); $('wcg-more').hidden = !tg.length;
  }
  /* Adjust artwork: pick the art (teams have three), zoom with the slider, drag it in the preview */
  function adjDraw() {
    const ks = (LAST && LAST.slots) || [], b = $('wcg-adj'), p = $('wcg-adjp'); b.hidden = !ks.length; if (!ks.length) { ADJ = false; }
    if (!ks.includes(AK)) AK = ks[0] || ''; b.setAttribute('aria-expanded', String(ADJ)); p.hidden = !ADJ || !ks.length; cv.style.touchAction = ADJ ? 'none' : ''; cv.style.cursor = ADJ ? (drag ? 'grabbing' : 'grab') : '';
    if (p.hidden) { p.innerHTML = ''; return; } const a = adjOf(AK);
    p.innerHTML = (ks.length > 1 ? sel('wcg-adj-k', t('Artwork'), ks.map(k => [k, nRes(k)]), AK) : '') + '<label class="cg-l">' + T('Zoom') + '<input type="range" id="wcg-adj-z" min="100" max="300" step="1" value="' + Math.round(a.z * 100) + '"></label><p class="muted cg-note" style="margin:6px 0">' + T('Drag the picture in the preview to move it.') + '</p><div class="row" style="gap:8px"><button type="button" class="btn" id="wcg-adj-r">' + T('Reset') + '</button><button type="button" class="btn" id="wcg-adj-x">' + T('Done') + '</button></div>';
  }
  async function paint(quiet) {
    const r = await render(cv); if (!r) return; const pg = $('wcg-pager');
    if (r.pages > 1) { pg.hidden = false; pg.innerHTML = '<button type="button" class="btn" data-wcg-pg="-1"' + (st.page ? '' : ' disabled') + '>' + T('Previous') + '</button><span>' + esc(t('Page {a} of {b}', { a: st.page + 1, b: r.pages })) + '</span><button type="button" class="btn" data-wcg-pg="1"' + (st.page < r.pages - 1 ? '' : ' disabled') + '>' + T('Next') + '</button>'; } else { pg.hidden = true; pg.innerHTML = ''; }
    if (!quiet) { say(r.empty ? '' : r.fit === false ? t('There is a lot here, so the text is at its smallest. Untick something under “Choose what to show” for a roomier picture.') : r.cut.length ? t('A long note was shortened to fit.') : r.missing ? t('Some pictures could not be loaded. A letter is shown instead.') : ''); adjDraw(); }
    $('wcg-dl').disabled = !!r.empty; $('wcg-copy').disabled = !!r.empty; const dc = $('wcg-dc'); dc.hidden = !(dcOn && st.kind === 'build'); dc.disabled = !!r.empty;
  }
  const qpaint = () => { if (busy) { again = true; return; } busy = true; paint(true).then(() => { busy = false; if (again) { again = false; qpaint(); } }, () => { busy = false; }); };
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
    if (b.dataset.wcgKind) { st.kind = b.dataset.wcgKind; st.page = 0; saveState(); drawPick(); return paint(); }
    if (b.dataset.wcgFmt) { st.fmt = b.dataset.wcgFmt; st.page = 0; saveState(); drawPick(); return paint(); }
    if (b.dataset.wcgPg) { st.page = Math.max(0, st.page + (+b.dataset.wcgPg)); return paint(); }
    if (b.id === 'wcg-adj') { ADJ = !ADJ; return adjDraw(); }
    if (b.id === 'wcg-adj-x') { ADJ = false; return adjDraw(); }
    if (b.id === 'wcg-adj-r') { delete st.adj[AK]; saveState(); await paint(true); return adjDraw(); }
    if (b.id === 'wcg-snap') { if (!st.c || !own(st.c)) return; DOC = loadDoc(); const S = snaps(); if (S[st.c] && !b.dataset.sure) { b.dataset.sure = '1'; b.textContent = t('Replace the saved “before”?'); return; }
      S[st.c] = { d: factsOf(build(st.c)), at: Date.now() }; const ks = Object.keys(S); if (ks.length > 200) ks.sort((x, y) => (S[x].at || 0) - (S[y].at || 0)).slice(0, ks.length - 200).forEach(k => delete S[k]); try { localStorage.setItem(SNAPK, JSON.stringify(S)); } catch (x) {} drawPick(); const nb = $('wcg-snap'); if (nb) nb.textContent = t('Saved as “before” ✓'); return paint(); }
    if (b.id === 'wcg-dc') return sendDc(b);
    if (b.id === 'wcg-dl') { if (LAST && LAST.empty) return; (window.PPEv||function(){})('card:dl'); const bl = await blob(); if (!bl) return say(t('The picture could not be made. Try again.')); const a = document.createElement('a'); a.href = URL.createObjectURL(bl); a.download = fname(); document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 4000); return say(t('Saved as {f}', { f: fname() })); }
    if (b.id === 'wcg-copy') { try { const bl = await blob(); await navigator.clipboard.write([new ClipboardItem({ 'image/png': bl })]); say(t('Copied. Paste it wherever you like.')); } catch (x) { say(t('Copying is blocked in this browser. Use Download PNG.')); } } });
  root.addEventListener('input', e => { if (e.target.id !== 'wcg-adj-z' || !AK) return; const a = adjOf(AK); a.z = clamp(+e.target.value / 100, 1, 3); setAdj(AK, a); qpaint(); });
  root.addEventListener('change', e => { const x = e.target; if (x.id === 'wcg-adj-z') return saveState(); if (x.id === 'wcg-adj-k') { AK = x.value; return adjDraw(); }
    if (x.dataset.wcgOpt) st.opt[x.dataset.wcgOpt] = x.checked; else if (x.id === 'wcg-c') st.c = x.value; else if (x.id === 'wcg-t') st.team = x.value; else if (x.id === 'wcg-el') { st.opt.el = x.value; st.page = 0; } else if (x.id === 'wcg-rar') { st.opt.rar = x.value; st.page = 0; } else return; saveState(); paint(); });
  drawPick(); paint(); window.__wcg = { state: st, paint, render: () => render(cv), get last() { return LAST; }, get slots() { return SLOTS; }, saveState };
}
window.PPWuwaCreate = { page, after, FMT, _glowRows: glowRows, _gridPlan: gridPlan, _fmtV: fmtV, _rows: CT_ROWS };
})();
