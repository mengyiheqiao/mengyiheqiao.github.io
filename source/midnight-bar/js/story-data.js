/* ==========================================================================
   《零时海吧 · 汐的夜半角落》v3.0 剧情、场景热点与台词配置库
   设定基调：20 岁，话少、松弛、理性克制、对待外来闯入者先礼后兵，微藏甜食癖。
   ========================================================================== */
(function (root) {
  'use strict';

  var MIDNIGHT_BAR_DATA = {
    meta: {
      title: '零时海吧',
      subtitle: '独立飞地 · 汐的吧台',
      version: '3.0.0',
      storageKey: 'jiayu_midnight_bar_v3'
    },

    /* ----------------------------------------------------------------------
       1. 看板娘基础配置（5 态立绘 + 弹丸论破眼部 Cut-in）
       ---------------------------------------------------------------------- */
    character: {
      id: 'xi',
      name: '汐',
      title: '零时海吧 · 代理主理人',
      autoCardboardRim: false, // 已由构建脚本烘焙发丝级白边与厚纸板边缘
      sprites: {
        welcome: 'assets/xi-standee-welcome.webp',   // 平视不笑 · 审视闯入者
        bartend: 'assets/xi-standee-bartend.webp',   // 端起蓝色星海特调 · 下战书
        playful: 'assets/xi-standee-playful.webp',   // 夹牌看穿心思 · 压迫感
        tipsy: 'assets/xi-standee-tipsy.webp',       // 微醺克制 · 泛红持牌
        defeat: 'assets/xi-standee-defeat.webp'      // 防线失守 · 扶着腰间银钥匙
      },
      cutInEyes: 'assets/xi-cutin-eyes.webp'
    },

    scenes: {
      exterior: 'assets/bg-exterior.webp',
      counter: 'assets/bg-counter.webp',
      counterFg: 'assets/fg-counter-bar.webp'
    },

    /* ----------------------------------------------------------------------
       2. 两幕 2.5D 自由调查热点（坐标对齐 1600x900 宽景图层）
       ---------------------------------------------------------------------- */
    hotspots: {
      exterior: [
        {
          id: 'sea_horizon',
          xPct: 22,
          yPct: 55,
          zPx: -90,
          kind: 'inspect',
          badge: '调查',
          label: '月光海面',
          lines: [
            '防波堤外只有退潮的浪声。零点过后，这片水域连路灯都没几盏，偏偏前面那扇门还亮着。'
          ]
        },
        {
          id: 'hidden_shell',
          xPct: 43,
          yPct: 80,
          zPx: 25,
          kind: 'collect',
          badge: '拾取',
          label: '石阶缝里的白海螺',
          reward: 'bonusShell',
          lines: [
            '湿润石缝里卡着一只被潮水磨光滑的白海螺。',
            '姑且收进口袋——听说待会儿在酒桌上能拿它换一轮酒单。（🐚 额外海螺币 +1）'
          ],
          collectedLines: [
            '石阶缝里已经空了，只剩夜露反着门灯的暖光。'
          ]
        },
        {
          id: 'wind_chime',
          xPct: 68,
          yPct: 33,
          zPx: -10,
          kind: 'action',
          badge: '拨弄',
          label: '贝壳铜风铃',
          lines: [
            '铜铃轻响了一声。隔着厚实木门，屋里隐约飘出一阵闷闷的旧钢琴声——像德彪西的《月光》。',
            '琴声停了半秒，门后传来一道平淡冷静的女声：「……外面冷。要进来就直接推门，别在门口晃。」'
          ]
        },
        {
          id: 'frosted_window',
          xPct: 61,
          yPct: 49,
          zPx: -55,
          kind: 'inspect',
          badge: '窥看',
          label: '磨砂暖窗',
          lines: [
            '透过磨砂玻璃，隐约能看见一个蓝发女生站在酒架前。她腰上挂着一串扑克牌和一枚银色钥匙，似乎正朝门口这边看过来。'
          ]
        },
        {
          id: 'tavern_door',
          xPct: 79,
          yPct: 63,
          zPx: 10,
          kind: 'move',
          targetRoom: 'counter',
          badge: '推门',
          label: '闯入零时海吧'
        }
      ],

      counter: [
        {
          id: 'inner_door',
          xPct: 12.5,
          yPct: 54,
          zPx: -70,
          kind: 'action',
          badge: '试探',
          label: '落锁的暗木内门',
          actionType: 'inspectInnerDoor'
        },
        {
          id: 'sugar_dish',
          xPct: 31,
          yPct: 58,
          zPx: 40,
          kind: 'action',
          badge: '触碰',
          label: '白瓷方糖碟',
          actionType: 'touchSugarDish'
        },
        {
          id: 'liquor_shelf',
          xPct: 37,
          yPct: 35,
          zPx: -85,
          kind: 'inspect',
          badge: '调查',
          label: '雕花藏酒架',
          lines: [
            '架子上码着几十瓶标签古旧的基酒与果酿，越往右边的瓶身颜色越深。',
            '旁边压着几张手写的草稿纸，密密麻麻记着酒精配比和三杯博弈的概率笔记。'
          ]
        },
        {
          id: 'xi_bartender',
          xPct: 50,
          yPct: 43,
          zPx: -15,
          kind: 'talk',
          badge: '对峙',
          label: '店主 · 汐'
        },
        {
          id: 'pixel_pets',
          xPct: 65,
          yPct: 57,
          zPx: 45,
          kind: 'action',
          badge: '观察',
          label: 'Claude 与 Gemini',
          actionType: 'pokePixelPets'
        },
        {
          id: 'upright_piano',
          xPct: 78,
          yPct: 54,
          zPx: -75,
          kind: 'action',
          badge: '选曲',
          label: '角落旧立式钢琴',
          actionType: 'openPianoMenu'
        },
        {
          id: 'ocean_window',
          xPct: 90,
          yPct: 41,
          zPx: -95,
          kind: 'action',
          badge: '远眺',
          label: '拱形新月海窗',
          actionType: 'inspectOceanWindow'
        }
      ]
    },

    /* ----------------------------------------------------------------------
       3. 与《夜潮》(/music/) 联动的钢琴曲谱库
       ---------------------------------------------------------------------- */
    pianoTracks: [
      {
        id: 'clair-de-lune',
        title: '月光 · Clair de Lune',
        composer: '德彪西',
        tag: '默认夜曲',
        serious: false,
        xiLine: '《月光》。刚弹到一半你就推门进来了。'
      },
      {
        id: 'nocturne-op27-2',
        title: '夜曲 · Op.27 No.2',
        composer: '肖邦',
        tag: '舒缓夜潮',
        serious: false,
        xiLine: '这首适合发呆，不太适合算牌。不过你喜欢的话就放着吧。'
      },
      {
        id: 'raindrop',
        title: '雨滴前奏曲 · Raindrop',
        composer: '肖邦',
        tag: '沉静滴答',
        serious: false,
        xiLine: '反复落下的单音，听久了很容易让人走神。待会儿选杯别算错了。'
      },
      {
        id: 'this-game-animenz',
        title: 'This Game · Animenz 改编',
        composer: '隐藏谱页',
        tag: '认真推演局',
        serious: true,
        xiLine: '……把压在最底下的这首翻出来了？行。既然选了这首，待会儿上桌我就不留手了。'
      }
    ],

    /* ----------------------------------------------------------------------
       4. 代入「汐」性格的对话体系（外冷理智、平淡松弛、不迎合）
       ---------------------------------------------------------------------- */
    xiVoice: {
      firstEnter: {
        lateNight: '……门没锁，外面起风了吧。随便坐，别碰左边那扇门就行。',
        regularReturn: '又过来了？上次那局还没算完吗。随便找个位子吧。',
        withKeyReturn: '门后的地方已经随你进了。……还留在这儿，是想再喝一杯还是再赌一局？'
      },
      innerDoorLocked: [
        '别拧了，锁芯不是外面能撬开的那种。',
        '这间店本来只是借网站角落开的一块飞地，里面不招待外人。……非要过这道门的话，坐下陪我喝完一局「三杯试饮」。赢了，腰上这把钥匙借你；输了，自己原路出去。'
      ],
      innerDoorUnlocked: [
        '银钥匙咔哒一声旋开锁舌，门缝里透出书房里一盏温和的台灯。',
        '桌面上安静摊着写了一半的手稿与词条，里面的守夜人似乎已经听见了脚步声……（【第一幕 · 汐的门槛】已突破，后续篇章敬请期待。）'
      ],
      sugarDishLines: [
        '……手收回去。那盘方糖是我自己留着配苦茶的，不在今晚的酒单里。',
        '看什么看。店里没客人的时候吃颗糖犯法吗。'
      ],
      petLines: [
        '（橙色方块 Claude 顶着银灰菱形一动不动）汐头也不抬：「别戳它，它在帮我压着昨晚写一半的概率草稿。」',
        '（紫色像素猫 Gemini 懒洋洋地甩了下尾巴）汐：「它总爱挑度数最高的那瓶酒旁边蹲着。不过别指望它会替你报信。」',
        '（两只小家伙并排挤在蜡烛旁看着你）汐：「它们习惯夜里不睡觉了，跟你一样。」'
      ],
      oceanWindowLine: '窗外那片海一直顺着琴键起伏。要是不急着跟我赌这把钥匙，从这扇窗去《夜潮》坐一会儿听完一首曲子也行。',
      talkMenuIntro: '我这儿没有菜单，也不会客套。想直接赌那把钥匙，还是先让我调杯酒试试你的情绪？',
      duelChallengeLine: '既然坐下了，规矩很简单：桌上三杯，轮流选着喝，谁微醺先满 100° 谁认输。……别指望我会让着闯入者。'
    },

    /* ----------------------------------------------------------------------
       5. 情绪调酒实验（4 款免费实验特调 · 不卖惨不讨好）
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
        mixLine: '刚从外面吹了一鼻子冷风进来，手都僵了吧。稍等，给你换个温一点的方子。',
        serveLine: '给。烤橙皮加了一点点蜜——趁热抿一口，免得待会儿上桌还没两杯就先撑不住。',
        afterTasteLine: '嗯，肩膀终于松下来了。这杯算顺手试配方，不用提钱的事。'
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
        mixLine: '想保持清醒跟我算牌？那行，我手边正好有现切的青柠和细海盐。',
        serveLine: '拿好，《海盐青柠苏打》。味道比较直白，刚好配你待会儿想看穿我牌面的眼神。',
        afterTasteLine: '眼神确实利索了不少。这样玩起来才不会太无聊。'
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
        mixLine: '状态很好？很少见有闯入者进来还这么从容。那就试一下我昨晚调的新蓝酒。',
        serveLine: '《零时星海》，顺手再压一枚白海螺在杯垫边上——算今晚的开局彩头。',
        afterTasteLine: '居然一口就咽下去了，酒量比我想的稳一点。'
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
        mixLine: '把配方交给我？你对一个拦路的店主倒是挺放心。……等我三十秒。',
        serveLine: '给你，偏苦的基酒里我偷偷加了半勺融化过的方糖——太苦的话我再给你加冰。',
        afterTasteLine: '嗯？竟然没挑刺。看来你口味跟我平时差不多。'
      }
    ],

    /* ----------------------------------------------------------------------
       6. 三杯试饮：6 张心境技巧牌定义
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
        upgradeHint: '微醺 ≥50° 进阶：额外排除 1 杯非最烈'
      },
      water: {
        id: 'water',
        name: '温水缓神',
        tier: '浅酌',
        minTipsy: 0,
        targetMode: 'none',
        summary: '微醺值 -15°（仅限首张）',
        detail: '喝半杯冰水把节奏压稳（-15°）。本回合出过其他牌后不可使用，且用后直接准备选杯。',
        upgradeAt: null
      },
      swap: {
        id: 'swap',
        name: '移杯',
        tier: '微醺',
        minTipsy: 30,
        targetMode: 'two_cups',
        summary: '当面调换两杯位置',
        detail: '互换任意两只试饮盅的位置，既能避雷，也能打乱汐刚锁定的位置记忆。',
        upgradeAt: null
      },
      spike: {
        id: 'spike',
        name: '添一勺基酒',
        tier: '微醺',
        minTipsy: 30,
        targetMode: 'single_cup',
        summary: '指定 1 杯度数 ×2',
        detail: '往指定酒盅暗添一勺高浓度基酒，使其本轮度数 ×2（最高 ×4）。',
        upgradeAt: null
      },
      courtesy: {
        id: 'courtesy',
        name: '客随主便',
        tier: '上头',
        minTipsy: 60,
        targetMode: 'none',
        summary: '让汐先选，你再挑剩的',
        detail: '让汐先盲选锁定 1 杯，你从剩下的两杯中从容择一。',
        upgradeAt: null
      },
      doubleToast: {
        id: 'doubleToast',
        name: '替你干了',
        tier: '上头',
        minTipsy: 60,
        targetMode: 'double_pick',
        summary: '你连饮 2 杯(70%)，逼她喝第 3 杯',
        detail: '主动选 2 杯一饮而尽（两杯总度数按 70% 折算），逼汐喝下最后第 3 杯！',
        upgradeAt: null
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
       7. 牌桌台词 & 鼠标微动作「犹豫捕捉」台词
       ---------------------------------------------------------------------- */
    duelLines: {
      roundStart: {
        calm: [
          '三只杯子的底数就在这儿。看够了就说一声，我扣盖洗杯。',
          '酒单摆明了。想换配比就押海螺币，不换我就洗了。'
        ],
        teasing: [
          '挺稳的嘛，还没乱了分寸。……来吧，下一轮。',
          '别光盯着我的手，看酒单。'
        ],
        tipsy: [
          '……有点上头了。行，继续吧，最后那点钥匙还没让你拿走呢。',
          '声音好像飘了一点……没事，选杯吧，我看得清。'
        ]
      },
      whispers: {
        honestMild: [
          '第 {slot} 号杯我顺手试过边角，度数不高，算安全。',
          '第 {slot} 号里面是轻的那一杯，信不信随你。'
        ],
        honestStrong: [
          '第 {slot} 号杯挺烈的。要是我来拿，大概会避开它。',
          '第 {slot} 号杯的后劲不小，手别滑错地方。'
        ],
        bluffMild: [
          '第 {slot} 号杯看着挺温和的，这把想稳一点的话可以挑它。',
          '我觉得第 {slot} 号没什么杀伤力——要不要信一次？'
        ],
        bluffStrong: [
          '第 {slot} 号杯气味很冲，像今晚最凶的那只。',
          '第 {slot} 号有点烫手，换我我就不碰了。'
        ],
        trueNotePrefix: '（汐抬眼平视着你，语气没有半分试探）'
      },
      hesitationLines: {
        afterInspectDodge: '刚闻完第 {inspected} 号杯，手指就立刻挪去第 {hovered} 号……看来刚才那杯确实烫手？',
        longCupHover: '你在第 {hovered} 号杯上面停了两秒多了。在算概率，还是不敢赌？',
        rapidHoverSwitch: '来回晃了这么多次，其实心里早就排除掉一只了吧。',
        fastSpikeSwap: '刚加完料就立刻挪杯子——想把哪只推给我？'
      },
      xiMoves: {
        xiSwap: [
          '第 {a} 号和第 {b} 号刚才摆歪了，我替你挪正。',
          '别太依赖刚才那眼的记忆——这两只我换过位置了。'
        ],
        xiSpike: [
          '第 {slot} 号杯太清淡了。当着你的面，我添了半勺陈酿进去。',
          '给第 {slot} 号补了点后劲。至于它原本是多少度，你猜。'
        ]
      },
      guestActions: {
        aroma: '嗯，先摸清底细再下手是聪明的。',
        water: '知道压一压节奏，比硬撑强。',
        swap: '趁现在换了位置？……行，那刚才的假设我重算。',
        spike: '当面加料吗。记好了，别待会儿反倒落回自己手里。',
        courtesy: '要让我先选？……行啊，那这只我拿走了。',
        doubleToast: '自己吞两杯把最后那只塞给我？……挺狠的干法，我接了。'
      },
      roundReveal: {
        bluffCaught: '你刚才一直在看我的表情，没看杯子。',
        honestProven: '说过了，这次没骗你。',
        xiTookHeavy: '……啧，这杯确实有点烈。失算了。',
        guestTookHeavy: '脸色变了？……桌边放了冰水，自己缓一缓。',
        peacefulRound: '这一轮都很谨慎，打了个平手。'
      },
      suddenDeath: '……居然同时撑过线了。都不算赢——各退回 85°，下一把加赛一局定死活。',
      endings: {
        guestWin: {
          title: '第一道门锁 · 汐的退让',
          normalLine: '……行。手有点热，再算下去要出错了。这局算你赢——腰上这把银钥匙借你，左边那扇门自己去开吧。',
          overkillLine: '……最后那手真够绝的。耳根都在烧，完全被你算进去了……拿去吧，钥匙给你。',
          seriousLine: '……连《This Game》底下那套算牌节奏都接住了？行，这把输得心服口服。门后的人，也许正等着你呢。'
        },
        guestLoss: {
          title: '规矩如此 · 原路请回',
          line: '你眼神已经开始飘了，这局我赢。……别硬撑着走，靠在吧台歇五分钟喝完那杯温水再出门。钥匙今晚就不借你了。'
        }
      },
      coasterQuotes: [
        '“你刚才犹豫的那两秒，其实挺好猜的。—— 汐”',
        '“下次半夜再翻墙进来，记得先挑首好听点的钢琴曲。”',
        '“这把钥匙只开第一道门。里面那位，可比我难对付多了。”',
        '“别顺走我的方糖罐，下次来照样不招待。”'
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
