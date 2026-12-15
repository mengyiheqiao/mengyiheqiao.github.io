/* ==========================================================================
   《零时海吧 · 汐的夜半角落》v4.2 剧情、鲜活人物对话与多态表情编排库
   人物底色：20 岁，神秘独立、性格开朗松弛、聪明爱调侃、有边界感、微藏甜食癖。
   ========================================================================== */
(function (root) {
  'use strict';

  var MIDNIGHT_BAR_DATA = {
    meta: {
      title: '零时海吧',
      subtitle: '独立飞地 · 汐的吧台',
      version: '4.2.0',
      storageKey: 'jiayu_midnight_bar_v4',
      sessionKey: 'jiayu_midnight_bar_session_v4'
    },

    /* ----------------------------------------------------------------------
       1. 看板娘「汐」9 态 v2 立牌 + 3 套超清眼部 Cut-In
       ---------------------------------------------------------------------- */
    character: {
      id: 'xi',
      name: '汐',
      title: '零时海吧 · 主理人',
      sprites: {
        welcome: 'assets/xi-standee-welcome.webp',
        bartend: 'assets/xi-standee-bartend.webp',
        playful: 'assets/xi-standee-playful.webp',
        tipsy: 'assets/xi-standee-tipsy.webp',
        defeat: 'assets/xi-standee-defeat.webp',
        sugar: 'assets/xi-standee-sugar.webp',
        flustered: 'assets/xi-standee-flustered.webp',
        thinking: 'assets/xi-standee-thinking.webp',
        shuffling: 'assets/xi-standee-shuffling.webp'
      },
      cutIns: {
        cool: 'assets/xi-cutin-cool.webp',
        serious: 'assets/xi-cutin-serious.webp',
        blush: 'assets/xi-cutin-blush.webp'
      },
      cutInEyes: 'assets/xi-cutin-serious.webp'
    },

    scenes: {
      exterior: 'assets/bg-exterior.webp',
      counter: 'assets/bg-counter.webp',
      counterFg: 'assets/fg-counter-bar.webp',
      barAngle: 'assets/bg-bar-angle.webp',
      piano: 'assets/bg-piano.webp',
      innerStudy: 'assets/cg-inner-study.webp',
      xiSmile: 'assets/cg-xi-smile.webp'
    },

    assets: {
      duelCardBack: 'assets/duel-cardback.webp',
      duelCup: 'assets/duel-cup.webp'
    },

    /* ----------------------------------------------------------------------
       2. 四视角 2.5D 精准热点坐标
       ---------------------------------------------------------------------- */
    rooms: {
      exterior: {
        name: '门外海堤',
        leftRoom: null,
        rightRoom: null,
        hotspots: [
          { id: 'sea_horizon', xPct: 20, yPct: 62, kind: 'inspect', badge: '调查', label: '月光海面' },
          { id: 'hidden_shell', xPct: 35, yPct: 83, kind: 'collect', badge: '拾取', label: '石阶缝里的白海螺' },
          { id: 'wind_chime', xPct: 45, yPct: 39, kind: 'action', badge: '拨弄', label: '贝壳铜风铃' },
          { id: 'tavern_door', xPct: 66, yPct: 56, kind: 'move', targetRoom: 'counter', badge: '推门', label: '推开胡桃木酒馆门' },
          { id: 'frosted_window', xPct: 88, yPct: 47, kind: 'inspect', badge: '窥看', label: '拱形磨砂暖窗' }
        ]
      },
      lounge: {
        name: '侧厅卡座',
        leftRoom: null,
        rightRoom: 'counter',
        hotspots: [
          { id: 'liquor_shelf', xPct: 31, yPct: 38, kind: 'inspect', badge: '调查', label: '雕花藏酒架' },
          { id: 'bar_notebook', xPct: 24, yPct: 74, kind: 'inspect', badge: '翻看', label: '汐的概率草稿本' },
          { id: 'bar_dice', xPct: 50, yPct: 66, kind: 'inspect', badge: '观察', label: '旧扑克与皮质骰盅' },
          { id: 'booth_table', xPct: 84, yPct: 76, kind: 'inspect', badge: '歇脚', label: '靠海圆桌卡座' },
          { id: 'ocean_window', xPct: 84, yPct: 47, kind: 'action', badge: '远眺', label: '拱形新月海窗' }
        ]
      },
      counter: {
        name: '零时海吧',
        leftRoom: 'lounge',
        rightRoom: 'piano',
        hotspots: [
          { id: 'inner_door', xPct: 17.5, yPct: 51, kind: 'action', badge: '调查', label: '沉重的暗木门' },
          { id: 'liquor_shelf', xPct: 36, yPct: 31, kind: 'inspect', badge: '调查', label: '雕花藏酒架' },
          { id: 'go_piano', xPct: 83.5, yPct: 51, kind: 'move', targetRoom: 'piano', badge: '走近', label: '前往钢琴与海窗角' }
        ]
      },
      piano: {
        name: '钢琴海窗',
        leftRoom: 'counter',
        rightRoom: null,
        hotspots: [
          { id: 'upright_piano', xPct: 36, yPct: 56, kind: 'action', badge: '选曲', label: '旧立式钢琴 · 琴谱架' },
          { id: 'ocean_window', xPct: 74, yPct: 44, kind: 'action', badge: '远眺', label: '拱形新月海窗' }
        ]
      }
    },

    inspectLines: {
      sea_horizon: {
        title: '月光海面',
        lines: [
          '防波堤外只有退潮的浪声。零点过后，这片水域连路灯都没几盏，偏偏前面那扇胡桃木门还亮着暖黄的光。'
        ]
      },
      hidden_shell: {
        title: '石阶缝里的白海螺',
        lines: [
          '湿润石阶缝里卡着一只被潮水磨得温润的白海螺，在门灯下微微反光。',
          '姑且收进口袋——说不定待会儿在酒馆里派得上用场。（🐚 额外海螺币 +1）'
        ],
        collectedLines: [
          '石阶缝里已经空了，只剩夜露反着门灯的暖光。'
        ]
      },
      wind_chime: {
        title: '贝壳铜风铃',
        lines: [
          '铜铃清脆地晃了一声。隔着厚实胡桃木门，屋里隐约飘出一阵温和的旧立式钢琴声——像是德彪西的《月光》。',
          { speaker: '门后的女声', text: '「外头海风挺凉的吧？门没锁，想避风就直接推开进来，别站在门口吹着啦。」' }
        ]
      },
      frosted_window: {
        title: '拱形磨砂暖窗',
        lines: [
          '透过温暖的磨砂玻璃，隐约能看见一个蓝长发女生正站在酒架前，手里轻巧地洗着一副扑克牌，心情似乎很不错。'
        ]
      },
      liquor_shelf: {
        title: '雕花藏酒架',
        lines: [
          '架子上整齐码着几十瓶标签古旧的基酒与果酿，从澄澈的柑橘苏打到深琥珀色的陈酿，越往右边颜色越深。',
          '瓶脚下压着几页手写配方卡，写着「给失眠的人」「给刚吹完冷风的人」「给自己：半勺糖不够就加一整勺」。'
        ]
      },
      bar_notebook: {
        title: '汐的概率草稿本',
        lines: [
          '摊开的淡黄纸页上字迹清隽明快，写着几行条件概率推演，页角却俏皮地涂了一只紫色像素小猫和一颗方糖。',
          '最底下有一行用铅笔随手补上的小字：「人类盯着某只杯子超过两秒的时候，十有八九已经在心里打退堂鼓了。」'
        ]
      },
      bar_dice: {
        title: '旧扑克与皮质骰盅',
        lines: [
          '一副边角微磨的深蓝星纹扑克和一个暗棕皮质骰盅。店里没客人的深夜，汐大概就靠着海风，一个人自得其乐地推演牌局。'
        ]
      },
      booth_table: {
        title: '靠海圆桌卡座',
        lines: [
          '窗边的小圆桌只摆了两张木椅，桌面映着拱窗外碎银似的月光。坐在这里听琴发呆，确实能把外面的时间忘掉。'
        ]
      }
    },

    /* ----------------------------------------------------------------------
       3. 与《夜潮》(/music/) 真钢琴采样联动的 6 首曲谱
       ---------------------------------------------------------------------- */
    pianoTracks: [
      {
        id: 'clair-de-lune',
        title: '月光 · Clair de Lune',
        composer: '德彪西',
        tag: '默认夜曲',
        serious: false,
        xiLine: '《月光》呀。刚弹到一半你就推门进来了，刚好留给今晚垫个底。'
      },
      {
        id: 'nocturne-op27-2',
        title: '夜曲 · Op.27 No.2',
        composer: '肖邦',
        tag: '舒缓夜潮',
        serious: false,
        xiLine: '这首挺舒服的，适合托着下巴听海发呆——就是不太适合动脑子算牌，哈哈。'
      },
      {
        id: 'raindrop',
        title: '雨滴前奏曲 · Raindrop',
        composer: '肖邦',
        tag: '沉静滴答',
        serious: false,
        xiLine: '反复落下的单音，像潮水一点点拍在石阶上。待会儿上桌可别听得走神了哦。'
      },
      {
        id: 'moonlight-1',
        title: '月光奏鸣曲 · 第一乐章',
        composer: '贝多芬',
        tag: '深蓝静夜',
        serious: false,
        xiLine: '低音区压得很沉的一首呢。配着外面的夜海听，倒有种整片海域只剩这盏灯的感觉。'
      },
      {
        id: 'ashes-of-dreams',
        title: 'Ashes of Dreams · 尼尔钢琴集',
        composer: '冈部启一',
        tag: '深夜留白',
        serious: false,
        xiLine: '……哎，居然挑中了这首？平时只有快打烊的时候我自己会弹呢。慢慢听吧。'
      },
      {
        id: 'this-game-animenz',
        title: 'This Game · Animenz 改编',
        composer: '隐藏谱页',
        tag: '认真推演局',
        serious: true,
        xiLine: '哟，把压在最底下的黑边曲谱都翻出来了？眼光真毒——那说好了，待会儿上桌我可就不留手啦！'
      }
    ],

    /* ----------------------------------------------------------------------
       4. 「汐」鲜活人物自由对话话题库（逐句切换 9 态立牌，凸显神秘、独立、开朗）
       ---------------------------------------------------------------------- */
    xiTopics: {
      whoAreYou: {
        id: 'whoAreYou',
        label: '你是谁？在这里干什么的？',
        tag: '初识',
        lines: [
          { sprite: 'playful', bounce: true, text: '哟，刚坐下就先查起户口啦？我叫汐——海潮的汐。这间「零时海吧」唯一的老板，兼调酒师，兼深夜偶尔客串一下的钢琴手。' },
          { sprite: 'bartend', text: '平时干嘛嘛……看心情给路过的夜猫子调几杯不在菜单上的实验特调，没人来的时候就自己洗洗牌、算点好玩的小概率，听海浪把零点推过去。' },
          { sprite: 'welcome', text: '不过先说好，我可不是什么景点向导或者迎宾客服哦。你把我当成恰好借了这片海边角落开店、顺道能陪你聊两句的朋友就行。' }
        ]
      },
      aboutBar: {
        id: 'aboutBar',
        label: '这间酒馆怎么会开在这种角落里？',
        tag: '关于海吧',
        lines: [
          { sprite: 'thinking', text: '嗯……非要形容的话，这里算是一块「独立飞地」吧。既不在闹市里，也不太管外面发生什么事。' },
          { sprite: 'playful', text: '原先这片站点的主人留了这么一块听得到海潮声的安静角落，我看着挺合眼缘，就顺手搬来一架旧钢琴和整面胡桃木酒架，挂牌开张了。' },
          { sprite: 'welcome', text: '至于他嘛——平时大概忙着写自己的文字、折腾点稀奇古怪的小玩意吧。我们各过各的时间，互不打扰，反而最自在不过了。' }
        ]
      },
      dailyLife: {
        id: 'dailyLife',
        label: '没客人的时候，你一个人不无聊吗？',
        tag: '日常',
        lines: [
          { sprite: 'playful', bounce: true, text: '怎么会无聊！深夜一个人的时间明明最奢侈好不好。' },
          { sprite: 'shuffling', text: '兴致来了就拆副星纹扑克自己跟自己博弈，推演几种不同的加注策略；算累了就去右边窗下弹会儿德彪西，看月亮一点点挪过海面。' },
          { sprite: 'sugar', bounce: true, text: '实在嘴巴寂寞的时候，泡一杯很苦的红茶，再偷偷……咳、我是说，再整理一下明天要试的新酒方子！才不是在偷吃甜食！' }
        ]
      },
      aboutPets: {
        id: 'aboutPets',
        label: '吧台角那两只像素小家伙是谁呀？',
        tag: '吉祥物',
        lines: [
          { sprite: 'playful', text: '你说它们俩呀？那可是我这间小店的夜班吉祥物。' },
          { sprite: 'welcome', text: '棕橘色方块、头顶飘着小银菱形的那只叫 Claude，脾气特别稳，平时最爱帮我压着写了一半的草稿纸；旁边晃尾巴的紫猫叫 Gemini，挑嘴得很，总爱往度数最高的酒瓶旁边凑。' },
          { sprite: 'tipsy', text: '它们虽然不会说话，但有它们一左一右在吧台边晃悠，这间深夜小店就热闹多啦。你手痒的话可以直接去戳戳它们，不过别喂太多糖哦。' }
        ]
      },
      aboutPiano: {
        id: 'aboutPiano',
        label: '听门外有钢琴声，你平时喜欢弹什么曲子？',
        tag: '钢琴',
        lines: [
          { sprite: 'welcome', text: '平时大多弹德彪西或者肖邦吧，夜里海浪声慢，慢一点的曲子才合拍。' },
          { sprite: 'playful', bounce: true, text: '不过嘛……琴谱架最底下其实还藏了一页边角发黑的曲谱。节奏快得要命，平时我可懒得拿出来弹——' },
          { sprite: 'shuffling', text: '除非遇到真想动真格跟我切磋牌技的客人。如果你去右边琴架把它翻出来点播，那今晚这局牌，咱们可就得玩点刺激的啦♪' }
        ]
      },
      aboutSugar: {
        id: 'aboutSugar',
        label: '老实交代，那盘方糖是你藏的甜食癖吧？',
        tag: '抓包彩蛋',
        lines: [
          { sprite: 'flustered', bounce: true, text: '……喂！哪有客人刚进门就这么理直气壮揭老板老底的？' },
          { sprite: 'sugar', text: '调酒师天天尝各种苦艾、烟熏威士忌，舌头累了吃两颗方糖平衡一下味觉，这、这完全符合科学和健康常识好吧！' },
          { sprite: 'tipsy', text: '……哼，看在你这么敏锐的份上，算你抓住我一个小把柄。不许往外乱说哦，不然下次给你调的酒我就故意少放半勺糖浆。' }
        ]
      },
      aboutDoorBeforeWin: {
        id: 'aboutDoorBeforeWin',
        label: '左边那扇打不开的暗木门，后面是什么？',
        tag: '门后之谜',
        lines: [
          { sprite: 'thinking', text: '去拧左边那扇门了？那是这间店唯一落锁的地方。' },
          { sprite: 'welcome', text: '里面不是酒窖，是这地方原本的主人留着写东西、放旧稿的书房。晚上偶尔还亮着台灯，平时我也不怎么去打扰。' },
          { sprite: 'playful', bounce: true, text: '好奇很正常。不过外头没钥匙——真想往里看的话，先坐下跟我把桌上的酒喝完再聊吧。' }
        ]
      },
      takeKeyReaction: {
        id: 'takeKeyReaction',
        label: '顺走银钥匙',
        lines: [
          { sprite: 'tipsy', text: '（趁汐微醺靠在吧台歇口气，你伸手从扑克牌边轻巧拿起了那枚雕花银钥匙。）' },
          { sprite: 'playful', bounce: true, grantKey: true, text: '……手挺快。行吧，既然赢了我，又自己找到了门，借你进去看看。看完记得把门带好。' }
        ]
      }
    },

    /* ----------------------------------------------------------------------
       5. 「汐」日常招呼、门锁探索与双宠台词（绝不提前剧透钥匙！）
       ---------------------------------------------------------------------- */
    xiVoice: {
      firstEnter: {
        lateNight: '来了呀？外头海风挺大吧，快进来暖和暖和。店里地方不大，想先四处转转、听听钢琴，还是坐下来跟我聊两句都随意♪',
        regularReturn: '哟，又吹着夜风溜达过来啦？今晚是想喝一杯新调的，还是再来跟我过两招？',
        afterWinNoDoor: '刚才那局打得挺漂亮嘛，害我到现在耳根还有点热。……怎么，还在打量这间小店？随便逛吧，说不定会发现什么有意思的角落哦。',
        withKeyReturn: '银钥匙都借给你啦，左边那扇暗木门随时可以去推开看看。……当然，想先留在这儿再听首琴、再赌一局我也很欢迎♪'
      },
      idleWhispers: [
        { sprite: 'welcome', text: '（汐轻快地擦亮一只郁金香酒杯，抬头冲你笑了笑）「别拘束，钢琴那边和侧厅卡座都可以过去看看哦。」' },
        { sprite: 'thinking', text: '（汐把三张星纹牌在指尖转出漂亮的弧线）「嗯……刚才那套概率模型，好像还能藏点小陷阱进去。」' },
        { sprite: 'sugar', text: '（汐飞快往自己杯里丢进两颗方糖，撞上你的目光瞬间故作镇定）「……咳，我这是在测试糖度溶解速度，认真的！」' },
        { sprite: 'playful', text: '（汐冲吧台角的两只小家伙抬了抬下巴）「Claude 和 Gemini 今晚精神得很呢，你摸摸它们试试？」' }
      ],
      innerDoorDiscoveryBeforeWin: [
        '这是一扇厚重的暗木内门，铜质门把冰凉沉手，用力拧了两下却纹丝不动——显然从里头或者专用锁芯锁死了。',
        '凑近门缝隐约能嗅到一缕温和的纸墨香，门底似乎还漏出一线极淡的暖黄台灯光。……这间小小海吧后面，居然还藏着别的房间？'
      ],
      innerDoorDiscoveryAfterWin: [
        '厚重的暗木内门锁得严严实实，门把纹丝不动。门缝深处隐约透出一点温暖的台灯光晕。',
        '你突然想起刚才赢下牌局后，汐微醺靠在吧台边时，扑克牌旁悄悄滑出来露在吧台上的那枚雕花银钥匙……'
      ],
      silverKeyInspectNoDoor: [
        '趁汐微醺靠在吧台缓神，你瞥见她手边压着一枚雕花旧银钥匙，在暖灯下微微反光。',
        '不知是开店里哪扇锁着的门的——先在店里转转，找到打不开的那扇门再说吧。'
      ],
      innerDoorCutscene: [
        '银钥匙咔哒一声旋开旧铜锁，厚重的暗木内门缓缓推开一道缝隙。',
        '一股淡淡的纸墨与暖茶气味漫出来——书房里只亮着一盏琥珀色旧台灯，桌面上安静摊着写了一半的手稿与词条卡片。',
        '桌后的守夜人听见门响，停下笔，隔着暖光安静抬起了头……',
        '【第一幕 · 汐的门槛】已通关！书房之后的故事与楼上汐的秘密角落，敬请期待下一章。'
      ],
      sugarDishLines: [
        '哎呀，手下留情！那盘方糖是我自己偷偷留着配苦茶的，可不在今晚的酒单里哦。',
        '哈哈，还惦记着这盘糖呢？店里没客人的时候偷吃两颗怎么啦，调酒师也是要补充糖分的嘛。',
        '……行吧行吧，实在想拿的话，最多允许你偷一颗去喂吧台上那两只小家伙。'
      ],
      claudePetLines: [
        '（你轻轻戳了戳棕橘方块 Claude，它开心得原地弹了两下，头顶银灰菱形亮起暖金光！）汐笑着托腮：「它平时最爱帮我压草稿纸，难得见它这么给新客人面子。」',
        '（Claude 晃了晃小短腿，头顶冒出一个小音符 ♪）汐：「看来它挺喜欢你身上的节奏感。」',
        '（Claude 眯起 ^ ^ 笑眼蹭了蹭吧台边缘）汐：「别把它宠坏啦，待会儿还要替我当裁判呢。」'
      ],
      geminiPetLines: [
        '（你顺手摸了摸紫色像素小猫 Gemini 的尖耳朵，它瞬间眯起眼咕噜咕噜冒出小爱心 ♥）汐挑眉笑道：「平时高冷得很，今天居然肯让你随便撸？」',
        '（Gemini 甩着紫尾巴在吧台踱了两步，回过头好奇盯着你）汐：「别指望它会替你偷看我底牌哦——不过我偷偷出牌时，它倒老爱竖耳朵。」',
        '（Gemini 缩成一团软乎乎的紫猫团子）汐：「看来今晚海吧的气氛很合它心意呢。」'
      ],
      feedPetsSugarLine: '（你分了两小块白方糖递过去——Claude 蹦起来一口接住，Gemini 用爪子拨弄两下开心啃了起来！）汐无奈又好笑地摇摇头：「拿你们没办法，这次算老板请客啦。」',
      oceanWindowLine: '窗外那片海一直跟着琴键起伏。要是不急着跟我玩牌，从这扇窗去《夜潮》听完一整首曲子也挺惬意的。',
      talkMenuIntro: '今晚想做点什么？随便聊聊、先来杯情绪特调，还是直接上桌陪我玩一局海吧的小游戏？',
      duelChallengeLine: '既然坐下了，规矩很简单：桌上三杯，轮流选着喝，谁微醺先满 100° 谁认输。……放心，我下手很有分寸的——才怪呢♪'
    },

    /* ----------------------------------------------------------------------
       6. 情绪调酒实验（4 款免费实验特调）
       ---------------------------------------------------------------------- */
    welcomeDrinks: [
      {
        id: 'unwind',
        name: '晚潮热托迪',
        moodLabel: '神经紧绷，先缓一口气',
        moodTag: '温热柑橘 · 护胃',
        badge: '情绪实验 01',
        liquidColor: '#d98a3c',
        garnish: 'orange',
        buff: 'gentleBuffer',
        buffTitle: '微醺余韵：温润护胃',
        buffDesc: '牌局中首次单轮承受 ≥25° 时，自动柔和抵消 8°。',
        mixLine: '刚吹完海风进来，手都有点凉了吧？等我一下，给你换个温润点的方子。',
        serveLine: '来，烤橙皮配了一点点蜂蜜——趁热抿一口，肩膀放松了才好享受今晚嘛。',
        afterTasteLine: '嗯，脸色一下子柔和多啦。这杯算顺手试新配方，不用跟我客气。'
      },
      {
        id: 'clear',
        name: '海盐青柠苏打',
        moodLabel: '脑子发沉，想喝清醒一点的',
        moodTag: '清冽气泡 · 醒神',
        badge: '情绪实验 02',
        liquidColor: '#7fd4c8',
        garnish: 'lime',
        buff: 'trueNote',
        buffTitle: '微醺余韵：澄明直觉',
        buffDesc: '牌局第 1 回合汐给出的提示 100% 为真话（她懒得跟清醒人绕弯）。',
        mixLine: '想打起精神跟我算牌呀？行，手边正好有现切的青柠和细海盐。',
        serveLine: '拿好，《海盐青柠苏打》。清冽直白，刚好配你待会儿想看穿我心思的眼神♪',
        afterTasteLine: '眼神立刻利索了不少嘛！这样玩起来才够意思。'
      },
      {
        id: 'spark',
        name: '零时星海',
        moodLabel: '状态不错，挑一杯带点后劲的',
        moodTag: '深蓝果木 · 雀跃',
        badge: '情绪实验 03',
        liquidColor: '#5688e8',
        garnish: 'star',
        buff: 'extraShell',
        buffTitle: '微醺余韵：海螺馈赠',
        buffDesc: '牌局开局额外多带 1 枚可重刷酒单的海螺币。',
        mixLine: '状态很好？喜欢这种从容劲儿！那就请你尝尝我昨晚刚调出来的新蓝酒。',
        serveLine: '《零时星海》，顺手再压一枚白海螺在杯垫边上——算今晚送你的开局彩头！',
        afterTasteLine: '居然一口就喝下去了，酒量比我想的稳多啦。'
      },
      {
        id: 'trust',
        name: '半勺方糖的赌约',
        moodLabel: '无所谓，看你心情随便调吧',
        moodTag: '随机实验 · 隐藏余韵',
        badge: '情绪实验 04',
        liquidColor: '#9d6ec9',
        garnish: 'ice',
        buff: 'random',
        buffTitle: '微醺余韵：汐的随机样本',
        buffDesc: '随机赋予前三种余韵效果中的一项。',
        mixLine: '把配方全权交给我？你对第一次见的老板倒是挺放心呀。……等我三十秒！',
        serveLine: '给，偏苦的基酒里我偷偷化了半勺方糖进去——要是嫌苦我再给你加冰哦。',
        afterTasteLine: '咦？居然完全没皱眉。看来你口味跟我意外地合拍呢。'
      }
    ],

    /* ----------------------------------------------------------------------
       7. 三杯试饮：6 张心境技巧牌定义
       ---------------------------------------------------------------------- */
    cards: {
      aroma: {
        id: 'aroma',
        name: '闻香',
        tier: '浅酌',
        minTipsy: 0,
        targetMode: 'single_cup',
        summary: '偷看 1 杯的真实度数',
        detail: '凑近分辨指定 1 盅的真实度数；若自身微醺 ≥50°，顺带标出另 1 盅「非最烈」。',
        upgradeAt: 50,
        upgradeHint: '微醺 ≥50° 进阶：额外排除 1 杯非最烈',
        artImg: 'assets/card-aroma.webp',
        artPos: '50% 36%'
      },
      water: {
        id: 'water',
        name: '温水缓神',
        tier: '浅酌',
        minTipsy: 0,
        targetMode: 'none',
        summary: '微醺值 -15°（仅限首张）',
        detail: '喝半杯冰水把节奏压稳（-15°）。本回合出过其他牌后不可使用，且用后直接准备选杯。',
        upgradeAt: null,
        artImg: 'assets/card-water.webp',
        artPos: '50% 48%'
      },
      feint: {
        id: 'feint',
        name: '虚晃一枪',
        tier: '反读心',
        minTipsy: 15,
        targetMode: 'single_cup',
        summary: '对 1 杯做假动作，诱使汐主动避开它',
        detail: '故意朝某只酒盅虚点示意，反向欺骗汐的读心判断，逼她绕开这杯或一头撞进你设好的烈酒坑。',
        upgradeAt: null,
        artImg: 'assets/card-feint.webp',
        artPos: '50% 50%'
      },
      swap: {
        id: 'swap',
        name: '移杯',
        tier: '微醺',
        minTipsy: 30,
        targetMode: 'two_cups',
        summary: '当面调换两杯位置',
        detail: '互换任意两只试饮盅的位置，既能避雷，也能打乱汐刚锁定的位置记忆。',
        upgradeAt: null,
        artImg: 'assets/card-swap.webp',
        artPos: '50% 50%'
      },
      spike: {
        id: 'spike',
        name: '添一勺基酒',
        tier: '微醺',
        minTipsy: 30,
        targetMode: 'single_cup',
        summary: '指定 1 杯度数 ×2',
        detail: '往指定酒盅暗添一勺高浓度基酒，使其本轮度数 ×2（最高 ×4）。',
        upgradeAt: null,
        artImg: 'assets/card-spike.webp',
        artPos: '50% 48%'
      },
      courtesy: {
        id: 'courtesy',
        name: '客随主便',
        tier: '上头',
        minTipsy: 60,
        targetMode: 'none',
        summary: '让汐先选，你再挑剩的',
        detail: '让汐先盲选锁定 1 杯，你从剩下的两杯中从容择一。',
        upgradeAt: null,
        artImg: 'assets/card-courtesy.webp',
        artPos: '50% 48%'
      },
      doubleToast: {
        id: 'doubleToast',
        name: '替你干了',
        tier: '上头',
        minTipsy: 60,
        targetMode: 'double_pick',
        summary: '你连饮 2 杯(70%)，逼她喝第 3 杯',
        detail: '主动选 2 杯一饮而尽（两杯总度数按 70% 折算），逼汐喝下最后第 3 杯！',
        upgradeAt: null,
        artImg: 'assets/card-doubleToast.webp',
        artPos: '50% 46%'
      }
    },

    drinkPoolCatalog: {
      light: [
        { name: '海雾苏打', abv: 8, color: '#7fd4c8' },
        { name: '白桃乌龙冰萃', abv: 10, color: '#e6b19a' },
        { name: '月光冷泡清茶', abv: 12, color: '#9cc8a8' },
        { name: '薄荷盐渍水', abv: 14, color: '#6fc2d0' }
      ],
      medium: [
        { name: '晚霞青梅酿', abv: 18, color: '#e5a35d' },
        { name: '蜜桃起泡酒', abv: 22, color: '#ea8b82' },
        { name: '桂花米露酒', abv: 24, color: '#e3c06c' },
        { name: '琥珀金巴利', abv: 26, color: '#d47448' },
        { name: '浅海琴酒特调', abv: 30, color: '#83b9d8' }
      ],
      heavy: [
        { name: '陈酿海港朗姆', abv: 32, color: '#c86042' },
        { name: '烟熏泥煤威士忌', abv: 36, color: '#b85038' },
        { name: '深海苦艾利口', abv: 40, color: '#58b38f' },
        { name: '零时风暴烈酿', abv: 44, color: '#a83c54' },
        { name: '沉船黑朗姆', abv: 48, color: '#8d334c' }
      ]
    },

    /* ----------------------------------------------------------------------
       8. 牌桌台词 & 结局文案（绝不在未发现暗木门前主动提钥匙！）
       ---------------------------------------------------------------------- */
    duelLines: {
      roundStart: {
        calm: [
          '三只杯子的底数都亮在这儿啦。看清楚就说一声，我扣盖洗杯咯。',
          '酒单摆明了！想换配比就押海螺币，不换我就开始洗啦。'
        ],
        teasing: [
          '挺稳的嘛，居然还没乱了分寸。……来吧，下一轮！',
          '别光盯着我手里的牌背看呀，酒单才重要♪'
        ],
        tipsy: [
          '唔……有点微微上头了。不过我脑袋还清醒得很，继续继续！',
          '声音好像飘了一点点……没事，选杯吧，这把还能翻回来呢。'
        ]
      },
      whispers: {
        honestMild: [
          '第 {slot} 号杯我顺手试过边角，度数挺温柔的，算安全牌吧。',
          '第 {slot} 号里面是轻的那一杯哦，信不信就看你的直觉啦。'
        ],
        honestStrong: [
          '第 {slot} 号杯挺烈的，换我来选的话，大概会先绕着它走。',
          '第 {slot} 号杯后劲可不小，手别滑错地方咯。'
        ],
        bluffMild: [
          '第 {slot} 号杯看着挺温和的呀，这把想稳一点的话可以挑它？',
          '我觉得第 {slot} 号没什么杀伤力——要不要赌一把信我一次♪'
        ],
        bluffStrong: [
          '第 {slot} 号杯气味好冲，感觉像是今晚最凶的那只呢。',
          '第 {slot} 号有点烫手，换我我就不碰啦。'
        ],
        trueNotePrefix: '（汐抬眼直视着你，嘴角带着坦然的笑）'
      },
      hesitationLines: {
        afterInspectDodge: '哈哈，刚闻完第 {inspected} 号杯，手指就立刻滑去第 {hovered} 号——刚才那杯果然烫手吧？',
        longCupHover: '你在第 {hovered} 号杯上面停了两秒多咯。在心算概率，还是不敢赌呀？',
        rapidHoverSwitch: '来回晃了这么多次，其实心里早就偷偷排除掉一只了吧♪',
        fastSpikeSwap: '刚加完料就急着挪杯子——想把哪只坑塞给我呀？',
        touchHold: '指尖按在第 {hovered} 号杯上迟迟不松手——心里没底了吧？'
      },
      xiMoves: {
        xiSwap: [
          '第 {a} 号和第 {b} 号刚才摆歪了，我替你挪正。',
          '别太依赖刚才那一眼——这两只我换过位置了。'
        ],
        xiSpike: [
          '第 {slot} 号杯太清淡了。当着你的面添半勺陈酿，这样才够劲。',
          '给第 {slot} 号补了点后劲，至于它原本是多少度，你猜。'
        ],
        xiMist: [
          '刚才刚看清底牌？不好意思——迷雾盖香，重洗一遍记忆吧。',
          '明牌留着多没意思，盖回去换个位置，重新算。'
        ],
        xiSeal: [
          '你一直盯着第 {slot} 号杯——那这只归我了，从剩下两杯里挑吧。',
          '眼神太诚实了。第 {slot} 号杯我先锁走，逼你做个二选一。'
        ]
      },
      debate: {
        breakLines: [
          '……啧！连刚才那点语气破绽都被你抓住了？好吧，那句确实是骗你的。',
          '……被当场拆穿了啊。行，这杯的底细归你看了，算你狠。'
        ],
        counterLines: [
          '话都没听完就急着开枪？刚才那句，我可一个字都没撒谎。',
          '太疑神疑鬼了——拆错真话的代价，自己扛着吧。'
        ]
      },
      clash: {
        guestAmbush: '……好阴的一手暗扣逼酒！我居然选了稳饮，硬生生吃了 ×1.8。',
        xiBackstab: '哈哈，就知道你会求稳——我盖的是【逼酒】，这杯度数 ×1.8，慢慢喝吧。',
        chickenCrash: '两个人都盖了【逼酒】？！胆小鬼对撞——全场 ×2 直接互爆，看谁先撑不住！'
      },
      guestActions: {
        aroma: '嗯，先摸清底细再下手，聪明。',
        water: '知道压一压节奏，比硬撑强。',
        feint: '故意在那只杯子前晃了一手？……行，算你给我下了个钩子。',
        swap: '趁现在换了位置？那刚才的假设我重算。',
        spike: '当面加料吗？记好位置，别待会儿反倒落回自己手里。',
        courtesy: '要让我先选？行，那这只我就拿走了。',
        doubleToast: '自己吞两杯把最后那只塞给我？够果断，我接了。'
      },
      roundReveal: {
        bluffCaught: '哈哈，上当了吧！你刚才一直在看我的表情，没看杯子。',
        honestProven: '说过了嘛，这次真的没骗你。',
        xiTookHeavy: '……嘶，这杯真有点烈！失算了失算了。',
        guestTookHeavy: '脸色变了？……桌边有冰水，先缓一口气别硬撑哦。',
        peacefulRound: '这一轮都很谨慎嘛，算打了个平手。'
      },
      suddenDeath: '……居然同时撑过线了！这可不算分出胜负——各退回 85°，加赛一局定输赢！',
      endings: {
        guestWinFirstNoDoor: {
          title: '微醺胜负 · 吧台边的银光',
          normalLine: '「行，这把你赢了。……让我歇两分钟，头有点热。」她往后靠回酒架缓神，腰间星纹扑克后滑出一枚雕花旧银钥匙，安静露在吧台边缘，她一时似乎没顾上收回去。',
          overkillLine: '「……最后那手挺狠，完全被你算进去了。」她微醺着轻撑吧台，手边一枚雕花银钥匙跟着滑落出来，在暖灯下泛着微光。',
          seriousLine: '「……连《This Game》底下那套节奏都接住了，服气。」她痛快地笑了一声往后仰靠，腰带旁那枚一直藏得很好的银钥匙悄然滑露在吧台边。'
        },
        guestWinWithDoor: {
          title: '微醺胜负 · 可乘之机',
          normalLine: '「行，这把算我输了。……头有点热，先趴一会儿。」她靠回吧台缓神，扑克牌旁那枚雕花银钥匙正巧滑露在她手边——你立刻想起了左侧那扇打不开的暗木门。',
          overkillLine: '「……彻底被你算死了。让我喘口气。」汐微醺泛红地轻扶额角，吧台边那枚露出来的银钥匙就在眼前，触手可及。',
          seriousLine: '「……完全体都压不住你，厉害。」她松开手里残余的星纹牌靠回吧台，手边那枚雕花银钥匙静静闪着微光。回吧台看看吧。'
        },
        guestWinRepeat: {
          title: '再胜一局 · 夜色渐深',
          normalLine: '「又赢了一局。看来今晚桌上的风向确实站在你这边。」',
          overkillLine: '「最后这把收得太利落了……喝杯冰水歇会儿吧。」',
          seriousLine: '「认真局还能连胜？下次我得换套新算路了。」'
        },
        guestLoss: {
          title: '规矩如此 · 海风醒神',
          line: '「眼神飘了，这局我赢。喝完温水先回门外海堤吹会儿风醒醒神，想好新套路随时再推门进来。」'
        }
      },
      coasterQuotes: [
        '“你刚才犹豫的那两秒，其实挺可爱的。—— 汐”',
        '“下次半夜溜达进来，记得先挑首好听的钢琴曲哦。”',
        '“能把老板赢到耳根发热的客人，今晚算你头一个。”',
        '“不许顺走我的方糖碟，抓到了要罚喝一杯最苦的！”'
      ]
    }
  };

  if (typeof module !== 'undefined' && module.exports) {
    module.exports = MIDNIGHT_BAR_DATA;
  }
  if (root) {
    root.MIDNIGHT_BAR_DATA = MIDNIGHT_BAR_DATA;
  }
})(typeof window !== 'undefined' ? window : globalThis);
