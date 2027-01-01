const PLATFORM_NAMES = {
  xiaohongshu: { zh: '小红书', en: 'Xiaohongshu' },
  douyin: { zh: '抖音', en: 'Douyin' },
  youtube: { zh: 'YouTube Shorts', en: 'YouTube Shorts' },
};

const SOURCE_CLASS = {
  techcrunch: 'src-techcrunch',
  hfblog: 'src-hfblog',
  verge: 'src-verge',
  decoder: 'src-decoder',
  arstechnica: 'src-arstechnica',
  marktechpost: 'src-marktechpost',
  wired: 'src-wired',
  simonwillison: 'src-simonwillison',
  mittr: 'src-mittr',
  ollamablog: 'src-ollamablog',
  theregister: 'src-theregister',
  llamacpp: 'src-llamacpp',
  hackernews: 'src-hackernews',
  vllm: 'src-vllm',
  bbctech: 'src-bbctech',
  ollamagh: 'src-ollamagh',
  hftrend: 'src-hftrend',
  '9to5mac': 'src-ninetofive',
  tomshardware: 'src-tomshardware',
};

const STEPS = ['tts', 'compose', 'render', 'finalize'];
const SETTINGS_KEY = 'news2frame.settings.v2';
const LEGACY_SETTINGS_KEY = 'news2frame.settings.v1';
const NEWS_PAGE_SIZE = 12;

const LIMITS_UI = {
  zh: { headline: 28, body: 60, highlight: 12, narration: 140, title: 40, caption: 260 },
  en: { headline: 48, body: 110, highlight: 24, narration: 240, title: 90, caption: 420 },
};

const VOICE_EN = {
  longanlingxin: { name: 'Lingxin', desc: 'Warm & understanding' },
  xunanchuan: { name: 'Nanchuan', desc: 'Calm male voice' },
  longanhuan: { name: 'Huan', desc: 'Bubbly & energetic female' },
  longanfengyue: { name: 'Fengyue', desc: 'Natural & friendly' },
  longanyuanfei: { name: 'Yuanfei', desc: 'Elegant & poised female' },
  longanlingxi: { name: 'Lingxi', desc: 'Sweet & cute' },
  longanyang: { name: 'Yang', desc: 'Sunny young male' },
  longfeifei: { name: 'Feifei', desc: 'Sweet & delicate female' },
  longyan: { name: 'Yan', desc: 'Warm spring female' },
  longcheng: { name: 'Cheng', desc: 'Smart young male' },
  longze: { name: 'Ze', desc: 'Warm & energetic male' },
  longjielidou: { name: 'Jielidou', desc: 'Innocent boy' },
  longpaopao: { name: 'Paopao', desc: 'Soft & cuddly' },
  longke: { name: 'Ke', desc: 'Innocent child voice' },
  longhuohuo: { name: 'Huohuo', desc: 'Playful teen' },
  loongbella: { name: 'Bella', desc: 'Professional & thoughtful' },
  emily: { name: 'Emily', desc: 'British female voice' },
  eric: { name: 'Eric', desc: 'British male voice' },
  abby: { name: 'Abby', desc: 'American female voice' },
  andy: { name: 'Andy', desc: 'American male voice' },
};

const I18N = {
  zh: {
    'page.title': '帧报 News2Frame · 全球科技热点一键变成竖屏讲解视频',
    'page.desc':
      '聚合 18 个海外科技媒体与开源 AI 信息源（含 Hugging Face、The Decoder、MarkTechPost、Ollama、llama.cpp、vLLM 等）和 LiveBench LLM 评分榜，用大模型撰写中文或英文分镜口播稿，选择配音音色，通过 HyperFrames 渲染适合小红书、抖音和 YouTube Shorts 的 1080×1920 竖屏讲解短视频。',
    'brand.name': '帧报 <span>News2Frame</span>',
    'brand.tag': '全球科技热点 → 竖屏讲解短视频',
    'header.refresh': '刷新新闻',
    'header.refreshing': '刷新中…',
    'header.updated': '更新于 {time}',
    'header.cached': ' · 缓存',
    'header.dateLoading': '加载中…',
    'header.connecting': '正在连接新闻源',
    'hero.titleHtml': '全球科技头条，变成<br />一条能直接发的竖屏讲解视频。',
    'hero.sub':
      '聚合 TechCrunch、The Verge、Ars Technica、WIRED、MIT、Hugging Face、Ollama 等海外科技媒体与开源社区当天消息 → 大模型检索并撰写分镜口播稿 → 选择音色配音 → HyperFrames 渲染 MP4，适配小红书、抖音与 YouTube Shorts 的竖屏安全区。',
    'hero.step1': '选一条科技新闻',
    'hero.step2': '选平台和音色',
    'hero.step3': '脚本确认后成片',
    'mock.badge': 'TECH TODAY · 01',
    'mock.titleHtml': 'AI 芯片新禁令，<br /><span>到底影响谁？</span>',
    'mock.body': '一分钟拆清来龙去脉',
    'mock.caption': '海外科技热点，中文英文都能讲。',
    'mock.chipB': '中英双语 · 字幕同步',
    'news.title': '今日科技新闻',
    'news.loading': '正在抓取海外科技媒体…',
    'news.searchPlaceholder': '搜索标题关键词',
    'category.all': '全部',
    'category.open': '开源模型',
    'category.benchmark': '评测榜单',
    'category.local': '本地部署',
    'category.ai': 'AI',
    'category.hardware': '硬件',
    'category.software': '软件与安全',
    'category.business': '商业',
    'category.science': '科学',
    'news.unavailable': '新闻源暂时不可用',
    'news.fetchFailedTitle': '新闻抓取失败',
    'news.retry': '重新抓取',
    'news.count': '共 {items} 条 · 来自 {sources} 个今日活跃源',
    'news.countPartial': '共 {items} 条 · 来自 {sources} 个今日活跃源 · 部分源失败',
    'news.filtered': '筛选出 {shown} / {total} 条',
    'news.emptyFilteredTitle': '没有匹配的新闻',
    'news.emptyFilteredSub': '换个关键词，或者切换一下分类看看。',
    'news.loadMore': '展开剩余 {n} 条',
    'news.points': '{n} 分',
    'news.viewOriginal': '查看原文',
    'time.justNow': '刚刚',
    'time.minsAgo': '{n} 分钟前',
    'time.hoursAgo': '{n} 小时前',
    'time.daysAgo': '{n} 天前',
    'studio.kicker': '创作台',
    'studio.title.empty': '选择一条新闻开始',
    'studio.title.config': '设置生成参数',
    'studio.title.script': '确认讲解脚本',
    'studio.title.rendering': '正在生成竖屏视频',
    'studio.title.result': '成片预览与发布',
    'studio.step.empty': '步骤 0 / 4',
    'studio.step.config': '步骤 1 / 4 · 选平台和音色',
    'studio.step.script': '步骤 2 / 4 · 确认脚本',
    'studio.step.rendering': '步骤 3 / 4 · 渲染视频',
    'studio.step.result': '步骤 4 / 4 · 完成',
    'empty.title': '先从左边选一条海外科技新闻',
    'empty.desc': '选好后可以设置发布平台、视频时长、配音音色和语速，然后让大模型用中文或英文写讲解脚本。',
    'empty.step1': '聚合 TechCrunch、The Verge、Ars Technica、WIRED、MIT、Hugging Face、The Decoder、MarkTechPost、Ollama、llama.cpp、vLLM 等 18 个海外科技与开源 AI 信息源，并附带 LiveBench 模型评分榜',
    'empty.step2': '大模型在联网检索可用时先查资料，再用中文或英文写开场、要点和收尾讨论',
    'empty.step3': '逐场景合成 TTS 配音，HyperFrames 生成 9:16 竖屏成片',
    'config.platform': '发布平台',
    'platform.xiaohongshu.name': '小红书',
    'platform.xiaohongshu.desc': '客观解读 · 结构清晰 · 收藏向',
    'platform.douyin.name': '抖音',
    'platform.douyin.desc': '节奏紧凑 · 直奔主题 · 事实优先',
    'platform.youtube.name': 'YouTube Shorts',
    'platform.youtube.desc': '全球竖屏 · 事实清晰 · 订阅向',
    'config.duration': '视频时长',
    'duration.30': '30 秒',
    'duration.30sub': '约 5 个场景',
    'duration.45': '45 秒',
    'duration.45sub': '约 7 个场景',
    'duration.60': '60 秒',
    'duration.60sub': '约 9 个场景',
    'config.voice': '配音音色',
    'config.voiceHint': '语音合成',
    'config.rate': '语速',
    'config.rateSlow': '慢一点 0.8x',
    'config.rateNormal': '正常 1.0x',
    'config.rateFast': '快一点 1.2x',
    'config.extra': '补充要求',
    'config.extraHint': '可选',
    'config.extraPlaceholder': '例如：更偏技术视角 / 重点讲对开发者的影响 / 补充背景数据',
    'config.generate': '生成讲解脚本',
    'config.generating': '正在检索资料并撰写脚本…',
    'config.regenerate': '重新生成讲解脚本',
    'config.resume': '返回脚本预览',
    'config.foot': '联网检索可用时先查资料，再由大模型按当前界面语言撰写分镜与口播稿；脚本可编辑确认后再合成视频。',
    'config.preview': '试听',
    'config.previewLoading': '合成中…',
    'config.previewStop': '停止',
    'voice.loading': '正在获取音色列表…',
    'voice.empty': '没有可用音色',
    'script.back': '← 修改设置',
    'script.title': '确认脚本',
    'script.sub':
      '可以直接修改主标题、画面要点和口播文案；场景列表可上下滚动，长度限制已经按画面安全区算好。第一幕标题会同时用作封面大字。',
    'script.publishTitle': '发布标题',
    'script.captionLabel': '发布文案',
    'script.hashtagsLabel': '话题标签',
    'script.hashtagsHint': '用空格分隔',
    'script.target': '{duration} 秒目标',
    'script.scenesCount': '{n} 个场景',
    'script.confirmRender': '确认并生成配音视频',
    'script.regenerate': '重新生成脚本',
    'script.regenerating': '正在重新撰写脚本…',
    'script.summary': '将用「{voice}」音色以 {rate} 语速合成 {scenes} 段配音，并渲染为 1080×1920 竖屏视频。',
    'script.tipsLabel': '发布建议',
    'script.researchRefs': '（已参考 {n} 条检索资料）',
    'scene.kind.hook': '开场钩子',
    'scene.kind.point': '核心要点',
    'scene.kind.data': '关键信息',
    'scene.kind.ending': '收尾互动',
    'scene.card': '场景 {n}',
    'scene.headline': '画面主标题',
    'scene.headlineHint': '≤ {n} 字',
    'scene.body': '辅助要点',
    'scene.bodyHint': '≤ {n} 字，可留空',
    'scene.highlight': '画面标红词',
    'scene.highlightHint': '需出现在主标题里，否则自动忽略',
    'scene.narration': '口播文案',
    'scene.narrationHint': '≤ {n} 字，建议 20–30 字',
    'steps.tts': '合成口播配音',
    'steps.compose': '生成 HyperFrames 合成工程',
    'steps.render': '渲染 1080×1920 竖屏视频',
    'steps.finalize': '提取封面并保存作品',
    'rendering.steps.prepare': '准备生成任务',
    'rendering.steps.queued': '排队等待中',
    'rendering.steps.tts': '合成口播配音',
    'rendering.steps.compose': '生成合成工程',
    'rendering.steps.render': '渲染竖屏视频',
    'rendering.steps.finalize': '提取封面并保存',
    'rendering.steps.done': '生成完成',
    'rendering.subDefault': '请保持页面打开，完成后会自动切换到成片',
    'rendering.errorTitle': '生成失败',
    'rendering.backToEdit': '返回修改脚本',
    'rendering.backToRegen': '重新生成脚本',
    'result.title': '成片已生成',
    'result.done': '完成',
    'result.downloadVideo': '下载视频 MP4',
    'result.downloadCover': '下载封面',
    'result.copyLabel': '发布文案',
    'result.copyAll': '复制标题 + 文案 + 标签',
    'result.tipsLabel': '发布建议',
    'result.projectSummary': 'HyperFrames 工程 · 继续编辑',
    'result.projectDesc':
      '工程里保留了完整的分场景 HTML、字体和口播音频，可以进入目录用 <code>npm run dev</code> 打开预览，或用 HyperFrames 桌面端继续精修。',
    'result.copyCommand': '复制命令',
    'result.researchSummary': '检索参考资料',
    'result.newVideo': '换一条热点',
    'result.again': '基于当前脚本再生成一次',
    'result.scenes': '{n} 个场景',
    'result.elapsed': '生成用时 {n}s',
    'result.voice': '音色 {name}',
    'recent.title': '最近生成',
    'recent.subHtml': '渲染好的视频和工程都保存在本机的 <code>output/</code> 目录里',
    'footer.left': 'News2Frame · 本地创作工具',
    'footer.mid':
      '新闻源：TechCrunch / The Verge / Ars Technica / BBC / WIRED / MIT / The Register / 9to5Mac / Tom\'s / Hacker News / Hugging Face / The Decoder / MarkTechPost / Simon Willison / Ollama / llama.cpp / vLLM',
    'footer.right': '可自选写稿和配音服务 · HyperFrames 渲染',
    'board.kicker': '模型评分',
    'board.title': 'LLM 模型评分榜 · LiveBench',
    'board.refresh': '刷新榜单',
    'board.refreshing': '刷新中…',
    'board.loading': '正在获取 LiveBench 最新评分…',
    'board.unavailable': '评分榜暂时不可用',
    'board.loadFailed': 'LiveBench 评分加载失败',
    'board.retry': '重试',
    'board.empty': '暂无评分数据',
    'board.subtitle': 'LiveBench {release} 版 · 展示前 {count} 名（共 {total} 个模型）· 综合分按官方类别权重计算',
    'board.staleSuffix': ' · 使用缓存',
    'board.refreshFailedSuffix': ' · 刷新失败，显示缓存',
    'board.colRank': '#',
    'board.colModel': '模型',
    'board.colOverall': '综合分',
    'board.cat.long_agentic': '长程任务',
    'board.cat.reasoning': '推理',
    'board.cat.coding': '编程',
    'board.cat.browser': '浏览器',
    'board.cat.data_analysis': '数据分析',
    'board.cat.research': '研究',
    'board.cat.design': '设计',
    'toast.boardRefreshed': '评分榜已刷新',
    'toast.boardRefreshFailed': '评分榜刷新失败：{msg}',
    'toast.newsRefreshed': '新闻已刷新',
    'toast.newsPartial': '已刷新，{sources} 暂不可用',
    'toast.newsRefreshFailed': '刷新失败：{msg}',
    'toast.videoRendering': '视频正在生成中，请稍候',
    'toast.openHistoryBusy': '视频正在渲染中，请等待完成后再打开其他作品',
    'toast.langBusy': '视频正在渲染中，请稍候',
    'toast.previewFailed': '试听生成失败：请稍后重试或检查音色是否可用',
    'toast.previewAudioFailed': '试听音频加载失败，请稍后重试',
    'toast.copied': '已复制',
    'toast.copyFailed': '复制失败，请手动选择文本复制',
    'toast.copyAllOk': '已复制标题、文案和话题标签',
    'toast.copyCmdOk': '已复制本地预览命令',
    'toast.scriptResearchFailed': '已生成脚本，但联网检索失败，内容仅基于标题撰写',
    'toast.scriptGenerated': '脚本已生成，可以修改确认了',
    'toast.scriptRegenerated': '脚本已重新生成',
    'toast.scriptFailed': '脚本生成失败',
    'toast.selectNews': '请先选择一条新闻',
    'toast.selectVoice': '请选择一个 TTS 配音音色',
    'toast.noScript': '请先生成讲解脚本',
    'toast.renderCreateFailed': '创建生成任务失败',
    'toast.renderDone': '视频生成完成',
    'toast.renderFailed': '视频生成失败，请查看错误信息',
    'toast.pollFailed': '任务进度查询失败',
    'toast.jobMissing': '找不到任务，可能已被清理。',
    'toast.reconnecting': '暂时无法获取进度，正在自动重连…',
    'toast.scriptDataMissing': '当前作品缺少脚本数据',
    'toast.newVideo': '从左侧挑下一条科技新闻吧',
    'toast.backToConfigHint': '请先从左侧选择一条新闻，再调整平台、音色等设置',
  },
  en: {
    'page.title': 'News2Frame · Turn global tech headlines into vertical explainer videos',
    'page.desc':
      'Aggregates 18 global tech and open-source AI sources (Hugging Face, The Decoder, MarkTechPost, Ollama, llama.cpp, vLLM and more) plus the LiveBench LLM leaderboard, writes a script in English or Chinese with an LLM, narrates it with a configurable TTS provider, and renders a 1080×1920 vertical explainer for Xiaohongshu, Douyin and YouTube Shorts with HyperFrames.',
    'brand.name': 'News2Frame',
    'brand.tag': 'Global tech news → vertical explainer videos',
    'header.refresh': 'Refresh',
    'header.refreshing': 'Refreshing…',
    'header.updated': 'Updated {time}',
    'header.cached': ' · cached',
    'header.dateLoading': 'Loading…',
    'header.connecting': 'Connecting to news sources',
    'hero.titleHtml': 'Today’s global tech headlines,<br />built into a vertical explainer you can post.',
    'hero.sub':
      'Aggregates same-day reporting from TechCrunch, The Verge, Ars Technica, WIRED, MIT Technology Review, Hugging Face, Ollama and more → an LLM researches and drafts the script → choose a voice → HyperFrames renders an MP4 that fits the Xiaohongshu, Douyin and YouTube Shorts 9:16 safe zones.',
    'hero.step1': 'Pick a tech story',
    'hero.step2': 'Choose platform & voice',
    'hero.step3': 'Confirm script, get video',
    'mock.badge': 'TECH TODAY · 01',
    'mock.titleHtml': 'AI chip ban:<br /><span>who really wins?</span>',
    'mock.body': 'The whole story in 60 seconds',
    'mock.caption': 'Global tech news, explained in English or Chinese.',
    'mock.chipB': 'EN / 中文 · synced captions',
    'news.title': 'Today’s Tech News',
    'news.loading': 'Fetching global tech outlets…',
    'news.searchPlaceholder': 'Search headlines',
    'category.all': 'All',
    'category.open': 'Open Models',
    'category.benchmark': 'Benchmarks',
    'category.local': 'Local AI',
    'category.ai': 'AI',
    'category.hardware': 'Hardware',
    'category.software': 'Software & Security',
    'category.business': 'Business',
    'category.science': 'Science',
    'news.unavailable': 'News sources are temporarily unavailable',
    'news.fetchFailedTitle': 'Could not fetch the headlines',
    'news.retry': 'Try again',
    'news.count': '{items} stories · from {sources} active sources today',
    'news.countPartial': '{items} stories · {sources} active sources · some sources failed',
    'news.filtered': 'Showing {shown} of {total} stories',
    'news.emptyFilteredTitle': 'No matching stories',
    'news.emptyFilteredSub': 'Try another keyword or switch the category.',
    'news.loadMore': 'Show {n} more',
    'news.points': '{n} pts',
    'news.viewOriginal': 'Read original',
    'time.justNow': 'just now',
    'time.minsAgo': '{n}m ago',
    'time.hoursAgo': '{n}h ago',
    'time.daysAgo': '{n}d ago',
    'studio.kicker': 'Studio',
    'studio.title.empty': 'Pick a story to get started',
    'studio.title.config': 'Set up your video',
    'studio.title.script': 'Review the script',
    'studio.title.rendering': 'Rendering your vertical video',
    'studio.title.result': 'Video ready to publish',
    'studio.step.empty': 'Step 0 / 4',
    'studio.step.config': 'Step 1 / 4 · Platform & voice',
    'studio.step.script': 'Step 2 / 4 · Review script',
    'studio.step.rendering': 'Step 3 / 4 · Rendering video',
    'studio.step.result': 'Step 4 / 4 · Done',
    'empty.title': 'Pick a global tech story on the left',
    'empty.desc': 'Then choose the platform, duration, TTS voice and speed, and let the LLM draft a script in English or Chinese.',
    'empty.step1': 'Fresh coverage from 18 sources — TechCrunch, The Verge, Ars Technica, WIRED, MIT, Hugging Face, The Decoder, MarkTechPost, Ollama, llama.cpp, vLLM and more — plus the LiveBench LLM leaderboard',
    'empty.step2': 'When web research is available the LLM checks sources, then writes a factual opening, key points and discussion prompt in English or Chinese',
    'empty.step3': 'Scene-by-scene TTS voiceover and a 9:16 vertical video rendered by HyperFrames',
    'config.platform': 'Platform',
    'platform.xiaohongshu.name': 'Xiaohongshu',
    'platform.xiaohongshu.desc': 'Objective · structured · save-worthy',
    'platform.douyin.name': 'Douyin',
    'platform.douyin.desc': 'Tight pacing · direct · factual',
    'platform.youtube.name': 'YouTube Shorts',
    'platform.youtube.desc': 'Global vertical · clear facts · subscribe-driven',
    'config.duration': 'Duration',
    'duration.30': '30 sec',
    'duration.30sub': '~5 scenes',
    'duration.45': '45 sec',
    'duration.45sub': '~7 scenes',
    'duration.60': '60 sec',
    'duration.60sub': '~9 scenes',
    'config.voice': 'Voice',
    'config.voiceHint': 'Text to speech',
    'config.rate': 'Speaking speed',
    'config.rateSlow': 'Slower 0.8x',
    'config.rateNormal': 'Normal 1.0x',
    'config.rateFast': 'Faster 1.2x',
    'config.extra': 'Extra instructions',
    'config.extraHint': 'optional',
    'config.extraPlaceholder': 'e.g. more technical angle / focus on what it means for developers / add background data',
    'config.generate': 'Write the script',
    'config.generating': 'Researching and writing the script…',
    'config.regenerate': 'Regenerate script',
    'config.resume': 'Back to script preview',
    'config.foot': 'When web research is available the LLM checks sources first, then writes the storyboard and voiceover in the current interface language. You can edit the script before rendering.',
    'config.preview': 'Preview',
    'config.previewLoading': 'Generating…',
    'config.previewStop': 'Stop',
    'voice.loading': 'Loading voices…',
    'voice.empty': 'No voices available',
    'script.back': '← Edit settings',
    'script.title': 'Review the script',
    'script.sub':
      'Edit the on-screen headlines, key points and voiceover lines below. The scene list scrolls; every length limit matches the safe layout. The first scene headline doubles as the cover line.',
    'script.publishTitle': 'Post title',
    'script.captionLabel': 'Post caption',
    'script.hashtagsLabel': 'Hashtags',
    'script.hashtagsHint': 'separate with spaces',
    'script.target': '{duration}s target',
    'script.scenesCount': '{n} scenes',
    'script.confirmRender': 'Confirm & render video',
    'script.regenerate': 'Regenerate script',
    'script.regenerating': 'Rewriting the script…',
    'script.summary': 'Narrating {scenes} scenes with "{voice}" at {rate} and rendering a 1080×1920 vertical video.',
    'script.tipsLabel': 'Publishing tip',
    'script.researchRefs': '(Based on {n} research sources)',
    'scene.kind.hook': 'Hook',
    'scene.kind.point': 'Key point',
    'scene.kind.data': 'Key fact',
    'scene.kind.ending': 'Ending',
    'scene.card': 'Scene {n}',
    'scene.headline': 'On-screen headline',
    'scene.headlineHint': '≤ {n} chars',
    'scene.body': 'Supporting line',
    'scene.bodyHint': '≤ {n} chars, optional',
    'scene.highlight': 'Highlight phrase',
    'scene.highlightHint': 'must appear in the headline, otherwise ignored',
    'scene.narration': 'Voiceover',
    'scene.narrationHint': '≤ {n} chars, 14–20 words recommended',
    'steps.tts': 'Synthesize voiceover',
    'steps.compose': 'Build HyperFrames composition',
    'steps.render': 'Render 1080×1920 vertical video',
    'steps.finalize': 'Extract cover & save metadata',
    'rendering.steps.prepare': 'Preparing render job',
    'rendering.steps.queued': 'Waiting in queue',
    'rendering.steps.tts': 'Synthesizing voiceover',
    'rendering.steps.compose': 'Building composition',
    'rendering.steps.render': 'Rendering vertical video',
    'rendering.steps.finalize': 'Extracting cover',
    'rendering.steps.done': 'Finishing up',
    'rendering.subDefault': 'Keep this page open — the finished video will appear here automatically.',
    'rendering.errorTitle': 'Render failed',
    'rendering.backToEdit': 'Back to script',
    'rendering.backToRegen': 'Regenerate script',
    'result.title': 'Your video is ready',
    'result.done': 'Done',
    'result.downloadVideo': 'Download MP4',
    'result.downloadCover': 'Download cover',
    'result.copyLabel': 'Post caption',
    'result.copyAll': 'Copy title + caption + tags',
    'result.tipsLabel': 'Publishing tip',
    'result.projectSummary': 'HyperFrames project · keep editing',
    'result.projectDesc':
      'The project keeps every scene HTML file, bundled fonts and voiceover audio. Run <code>npm run dev</code> inside it to preview, or open it with the HyperFrames desktop app to keep polishing.',
    'result.copyCommand': 'Copy command',
    'result.researchSummary': 'Research sources',
    'result.newVideo': 'Pick another story',
    'result.again': 'Re-render from this script',
    'result.scenes': '{n} scenes',
    'result.elapsed': 'rendered in {n}s',
    'result.voice': 'voice {name}',
    'recent.title': 'Recent renders',
    'recent.subHtml': 'Finished videos and projects stay in <code>output/</code> on this machine',
    'footer.left': 'News2Frame · local creator tool',
    'footer.mid':
      'Sources: TechCrunch / The Verge / Ars Technica / BBC / WIRED / MIT / The Register / 9to5Mac / Tom\'s / Hacker News / Hugging Face / The Decoder / MarkTechPost / Simon Willison / Ollama / llama.cpp / vLLM',
    'footer.right': 'Configurable writing and voice providers · Rendered with HyperFrames',
    'board.kicker': 'MODEL SCORES',
    'board.title': 'LLM Leaderboard · LiveBench',
    'board.refresh': 'Refresh board',
    'board.refreshing': 'Refreshing…',
    'board.loading': 'Loading the latest LiveBench scores…',
    'board.unavailable': 'Leaderboard unavailable',
    'board.loadFailed': 'Could not load LiveBench scores',
    'board.retry': 'Try again',
    'board.empty': 'No score data',
    'board.subtitle': 'LiveBench release {release} · top {count} of {total} models · overall weighted by the official category weights',
    'board.staleSuffix': ' · cached',
    'board.refreshFailedSuffix': ' · refresh failed, showing cached scores',
    'board.colRank': '#',
    'board.colModel': 'Model',
    'board.colOverall': 'Overall',
    'board.cat.long_agentic': 'Long Agentic',
    'board.cat.reasoning': 'Reasoning',
    'board.cat.coding': 'Coding',
    'board.cat.browser': 'Browser',
    'board.cat.data_analysis': 'Data Analysis',
    'board.cat.research': 'Research',
    'board.cat.design': 'Design',
    'toast.boardRefreshed': 'Leaderboard refreshed',
    'toast.boardRefreshFailed': 'Leaderboard refresh failed: {msg}',
    'toast.newsRefreshed': 'Headlines refreshed',
    'toast.newsPartial': 'Refreshed — {sources} unavailable',
    'toast.newsRefreshFailed': 'Refresh failed: {msg}',
    'toast.videoRendering': 'A video is rendering — please wait',
    'toast.openHistoryBusy': 'A video is rendering — wait for it to finish before opening another work',
    'toast.langBusy': 'A video is rendering — please wait',
    'toast.previewFailed': 'Voice preview failed — try again or pick another voice',
    'toast.previewAudioFailed': 'Failed to load the preview audio — please try again',
    'toast.copied': 'Copied',
    'toast.copyFailed': 'Copy failed — please copy manually',
    'toast.copyAllOk': 'Copied title, caption and hashtags',
    'toast.copyCmdOk': 'Copied the local preview command',
    'toast.scriptResearchFailed': 'Script generated without web research — based on the headline only',
    'toast.scriptGenerated': 'Script ready — review and confirm it',
    'toast.scriptRegenerated': 'Script regenerated',
    'toast.scriptFailed': 'Script generation failed',
    'toast.selectNews': 'Pick a news item first',
    'toast.selectVoice': 'Choose a TTS voice first',
    'toast.noScript': 'Generate a script first',
    'toast.renderCreateFailed': 'Failed to create the render job',
    'toast.renderDone': 'Video is ready',
    'toast.renderFailed': 'Render failed — check the error details',
    'toast.pollFailed': 'Failed to check job progress',
    'toast.jobMissing': 'Job not found. It may have been removed.',
    'toast.reconnecting': 'Connection lost. Retrying automatically…',
    'toast.scriptDataMissing': 'This work is missing its script data',
    'toast.newVideo': 'Pick your next tech story on the left',
    'toast.backToConfigHint': 'Pick a news item on the left before changing platform or voice settings',
  },
};


Object.assign(I18N.en, {
  'header.settings': 'Settings',
  'hero.eyebrow': 'MULTI-LLM SCRIPT · MULTI-TTS VOICE · HYPERFRAMES 1080×1920',
  'hero.sub':
    'Aggregates same-day reporting from TechCrunch, The Verge, Ars Technica, WIRED, MIT Technology Review, Hugging Face, Ollama and more → a configurable LLM researches and drafts the script → choose a TTS provider and voice → HyperFrames renders an MP4 that fits the Xiaohongshu, Douyin and YouTube Shorts 9:16 safe zones.',
  'empty.step1': 'Aggregates 18 overseas tech and open-source AI sources plus multiple model leaderboards (LiveBench, LMArena, Artificial Analysis, SWE-bench and OpenCompass)',
  'config.voiceHint': 'TTS provider',
  'config.voiceLanguage': 'Voiceover language',
  'config.voiceLanguageHint': 'Can differ from the screen text language',
  'config.bilingual': 'Bilingual subtitles (show both languages)',
  'config.audio': 'Music & sound effects',
  'config.sfx': 'Intro chime & transition whooshes',
  'audio.none': 'No background music',
  'audio.techPulse': 'Tech pulse',
  'audio.calmPad': 'Calm pad',
  'audio.minimalBeat': 'Minimal beat',
  'news.sortRecommended': 'Sort: Recommended',
  'news.sortLatest': 'Sort: Latest',
  'news.batchSelect': 'Batch select',
  'news.batchExit': 'Exit batch select',
  'news.batchGenerate': 'Generate selected',
  'news.autoPick': 'Auto-pick & generate',
  'news.batchClear': 'Clear',
  'news.selectedCount': '{n} selected',
  'news.score': '{n} pts',
  'voice.cloned': 'Cloned',
  'toast.translationFailed': 'Script ready, but bilingual subtitle translation failed: {msg}',
  'toast.scriptNeedsFactCheck': 'Tick the fact-check confirmation before rendering',
  'toast.batchStarted': 'Batch started — progress appears in the queue below',
  'toast.batchFailed': 'Could not start the batch: {msg}',
  'toast.exportReady': 'Bundle is ready — download started',
  'toast.settingsSaved': 'Settings saved',
  'scene.kind.compare': 'Comparison',
  'scene.kind.timeline': 'Timeline',
  'scene.kind.quote': 'Quote',
  'scene.kindLabel': 'Visual layout',
  'scene.itemsLabel': 'Layout items',
  'scene.itemsHint': 'compare: 2 lines · timeline: 3–4 lines',
  'scene.itemsPlaceholder': 'One item per line (used by compare / timeline layouts)',
  'scene.altLabel': 'Translated caption',
  'scene.voiceText': 'Translated voiceover',
  'scene.missingText': 'Enter voiceover text for scene {n} first.',
  'scene.refsLabel': 'Linked sources',
  'scene.noRefs': 'No linked source',
  'script.factCheckLabel': 'Before rendering, I have verified the facts, numbers, quotes and linked sources in this script.',
  'risk.label': 'Content risk: {level}',
  'risk.low': 'Low',
  'risk.medium': 'Medium',
  'risk.high': 'High',
  'risk.flags': 'Detected: {flags}',
  'rendering.cancel': 'Cancel render',
  'rendering.cancelling': 'Cancelling…',
  'rendering.retryJob': 'Retry this render job',
  'rendering.steps.audio': 'Mixing background music and subtitles',
  'rendering.cancelledTitle': 'Render cancelled',
  'rendering.interruptedTitle': 'Render was interrupted by a server restart',
  'result.downloadSrt': 'Subtitles .srt',
  'result.downloadPublish': 'Publish JSON',
  'result.downloadBundle': 'Download bundle (.zip)',
  'result.exportingBundle': 'Packing bundle…',
  'result.variantsLabel': 'Platform-specific copy',
  'result.copyVariant': 'Copy this platform copy',
  'result.copyVariantOk': 'Copied this platform copy',
  'result.factChecked': 'Facts check confirmed',
  'result.factNotChecked': 'Facts check not confirmed',
  'result.scenesRef': 'Scenes {list}',
  'board.title': 'Model Leaderboards',
  'board.refresh': 'Refresh boards',
  'board.loading': 'Loading leaderboards…',
  'board.unavailable': 'Leaderboards are unavailable',
  'board.loadFailed': 'Could not load leaderboards',
  'board.retry': 'Retry',
  'board.count': '{count} models · {release}',
  'board.historyTitle': 'Top-model score history',
  'board.topModel': 'Top model',
  'board.noModels': 'No models available for this source.',
  'board.source.livebench': 'LiveBench',
  'board.source.lmarena': 'LMArena',
  'board.source.artificialanalysis': 'Artificial Analysis',
  'board.source.swebench': 'SWE-bench',
  'board.source.opencompass': 'OpenCompass',
  'model.kicker': 'OPEN MODELS',
  'model.title': 'Open model info card',
  'model.sub': 'Parameters, license, context length, quantization formats and VRAM estimates from Hugging Face',
  'model.empty': 'Trending open models will appear here.',
  'model.loading': 'Loading model info…',
  'model.load': 'Load model card',
  'model.error': 'Could not load model info',
  'model.params': 'Parameters',
  'model.license': 'License',
  'model.context': 'Context length',
  'model.downloads': 'Downloads',
  'model.likes': 'Likes',
  'model.quantization': 'Quantization',
  'model.vram': 'VRAM estimates',
  'model.baseModel': 'Base model',
  'model.created': 'Created',
  'model.ggufFiles': 'GGUF files',
  'model.trendTitle': 'Download snapshots',
  'model.unknown': 'Unknown',
  'model.trendEmpty': 'No download history recorded yet. It is saved locally as this card is loaded again.',
  'model.pipeline': 'Pipeline',
  'queue.kicker': 'QUEUE',
  'queue.title': 'Batch queue & scheduled generation',
  'queue.refresh': 'Refresh queue',
  'queue.runAutomation': 'Auto-pick & generate',
  'queue.autoOn': 'Daily schedule on · {time} · next {next}',
  'queue.autoOff': 'Daily scheduled generation is off (enable in Settings → Automation)',
  'queue.lastRun': 'Last run {time}',
  'queue.active': '{n} active batch',
  'queue.noBatches': 'No batches yet. Use batch select on the news list or Auto-pick & generate.',
  'queue.noJobs': 'No render jobs yet.',
  'queue.batch': 'Batch · {n} items',
  'queue.trigger.manual': 'Manual',
  'queue.trigger.schedule': 'Scheduled',
  'queue.starting': 'Starting batch…',
  'queue.started': 'Batch started',
  'queue.cancelled': 'Batch cancelled',
  'queue.cancel': 'Cancel batch',
  'queue.retry': 'Retry',
  'queue.open': 'Open',
  'queue.cancelJob': 'Cancel',
  'queue.jobCancelled': 'Job cancelled',
  'queue.retryStarted': 'Retrying render job',
  'queue.pending': 'Pending',
  'queue.running': 'Running',
  'queue.rendering': 'Rendering',
  'queue.done': 'Done',
  'queue.partial': 'Partially completed',
  'queue.error': 'Error',
  'queue.cancelledStatus': 'Cancelled',
  'queue.interrupted': 'Interrupted',
  'queue.noVoice': 'No voice selected — set a voice in Settings or select one in Studio.',
  'queue.lastError': 'Last error: {msg}',
  'queue.pickTitle': 'Auto-pick & generate',
  'settings.kicker': 'CONFIGURATION',
  'settings.title': 'Settings',
  'settings.save': 'Save settings',
  'settings.saving': 'Saving…',
  'settings.saved': 'Settings saved',
  'settings.close': 'Close',
  'settings.tabs.llm': 'LLM',
  'settings.tabs.tts': 'TTS',
  'settings.tabs.brand': 'Brand',
  'settings.tabs.audio': 'Audio',
  'settings.tabs.automation': 'Automation',
  'settings.tabs.storage': 'Storage',
  'settings.tabs.tools': 'Tools',
  'settings.toolsHelp': 'External binaries used by the pipeline. Leave a field empty to fall back to the environment variable, then to the default shown in the placeholder.',
  'settings.tool.blBin': 'Bailian CLI (bl)',
  'settings.tool.hyperframesBin': 'HyperFrames CLI',
  'settings.tool.ffmpegBin': 'ffmpeg',
  'settings.tool.ffprobeBin': 'ffprobe',
  'settings.tool.edgeTtsBin': 'Edge TTS CLI',
  'settings.tool.pythonBin': 'Python',
  'settings.openRouterSiteUrl': 'OpenRouter site URL (HTTP-Referer)',
  'settings.openRouterTitle': 'OpenRouter app title',
  'settings.anthropicVersion': 'Anthropic API version',
  'settings.anthropicBeta': 'Anthropic beta header',
  'settings.llmHelp': 'Script-writing provider and web research. Stored keys stay on this machine in data/settings.json; environment variables are still supported as a fallback.',
  'settings.provider': 'Provider',
  'settings.model': 'Model',
  'settings.modelPlaceholder': 'Provider default: {model}',
  'settings.baseUrl': 'Base URL',
  'settings.baseUrlPlaceholder': 'Provider default: {url}',
  'settings.apiKey': 'API key',
  'settings.keySavedSaved': 'Saved key present — leave blank to keep',
  'settings.keySavedEnv': 'Using environment key {env} — leave blank to keep',
  'settings.keyNone': 'Enter an API key',
  'settings.keyNotNeeded': 'No API key required',
  'settings.keyOptional': 'Optional — overrides the CLI login / environment key',
  'settings.clearKey': 'Clear the saved key for this provider',
  'settings.searchProvider': 'Web search',
  'settings.testConnection': 'Test connection',
  'settings.testing': 'Testing…',
  'settings.testOk': 'Connection OK · {provider} · {model} · {latency} ms',
  'settings.testFail': 'Connection failed: {error}',
  'settings.ollamaFetch': 'Fetch Ollama models',
  'settings.ollamaFetching': 'Fetching models…',
  'settings.ollamaPick': 'Pick a model',
  'settings.ollamaNone': 'No Ollama models found at this base URL.',
  'settings.search.auto': 'Auto (provider native, else off)',
  'settings.search.none': 'Off',
  'settings.search.bailian': 'Bailian MCP web search',
  'settings.search.openai': 'OpenAI native web search',
  'settings.search.anthropic': 'Anthropic native web search',
  'settings.search.openrouter': 'OpenRouter web plugin',
  'settings.ttsHelp': 'Voice synthesis provider. Voice list, previews, single-scene synthesis, fallback and cloning follow this provider. Save first, then refresh voices.',
  'settings.fallbackProvider': 'Fallback TTS provider',
  'settings.fallbackProviderNone': 'No fallback',
  'settings.fallbackVoice': 'Fallback voice ID',
  'settings.fallbackVoicePh': 'Optional; uses provider default',
  'settings.fishModel': 'Fish Audio model',
  'settings.piperBin': 'Piper binary',
  'settings.piperModel': 'Piper model path (.onnx file or folder)',
  'settings.piperPathPh': '/path/to/voice.onnx or folder',
  'settings.cloneTitle': 'Voice cloning from reference audio',
  'settings.cloneHint': 'Upload a short clean voice clip. Cloning works with providers marked “clone” in the catalog (Bailian Qwen/CosyVoice, ElevenLabs, Fish Audio, or a local server exposing a clone endpoint). Save TTS settings first so the active provider and key are used.',
  'settings.cloneName': 'Voice name',
  'settings.cloneLanguage': 'Reference language',
  'settings.cloneFile': 'Reference audio (mp3 / wav / m4a / ogg / webm, max 25 MB)',
  'settings.cloneDesc': 'Description (optional)',
  'settings.cloneButton': 'Clone this voice',
  'settings.cloning': 'Cloning…',
  'settings.cloneOk': 'Cloned voice is ready: {name}. It is now in the voice list.',
  'settings.brandHelp': 'Colors, heading font, logo mark and watermark are written into every scene and the auto-generated cover. Leave color fields empty to use each platform palette.',
  'settings.accentColor': 'Accent color',
  'settings.secondaryColor': 'Secondary color',
  'settings.colorPh': '#ff3b5c (platform default)',
  'settings.logoText': 'Logo / brand mark text',
  'settings.watermark': 'Watermark text',
  'settings.watermarkPh': 'Leave empty to hide',
  'settings.font': 'Heading font',
  'settings.font.sans': 'Noto Sans SC (sans)',
  'settings.font.serif': 'Noto Serif / Songti (serif)',
  'settings.audioHelp': 'Background music is generated procedurally on this machine (no copyrighted library), mixed under the voiceover with sidechain ducking. SFX adds an intro chime and transition whooshes.',
  'settings.bgm': 'Background music',
  'settings.sfx': 'Enable SFX',
  'settings.bgmVolume': 'BGM volume (0.05–0.45)',
  'settings.automationHelp': 'Rules and defaults for Auto-pick & generate and the daily schedule. Keyword rules are any-match; categories are any-match; an empty category list accepts all topics.',
  'settings.enabled': 'Enable daily schedule',
  'settings.time': 'Daily time (24h local)',
  'settings.count': 'Items per run (1–10)',
  'settings.minScore': 'Minimum topic score (0–100)',
  'settings.categories': 'Allowed categories',
  'settings.keywords': 'Keyword rules',
  'settings.keywordsPh': 'e.g. open-source, local, benchmark (comma separated)',
  'settings.platform': 'Platform',
  'settings.duration': 'Duration',
  'settings.language': 'Script / screen language',
  'settings.voiceLanguage': 'Voiceover language',
  'settings.voice': 'Voice (optional)',
  'settings.voiceAuto': 'Auto-pick best matching voice',
  'settings.rate': 'Speaking speed',
  'settings.bilingual': 'Bilingual subtitles',
  'settings.extra': 'Extra instructions',
  'settings.storageHelp': 'Old renders can be deleted from output/ here. Active jobs are never removed. The zip bundles are recreated on demand.',
  'settings.storeInfo': '{count} renders · outputs {outputs} · data {data}',
  'settings.keep': 'Keep newest renders',
  'settings.concurrency': 'Simultaneous renders',
  'settings.discard': 'Discard unsaved settings changes?',
  'voice.retry': 'Retry',
  'settings.cleanup': 'Clean old renders',
  'settings.cleaning': 'Cleaning…',
  'settings.cleanupOk': 'Removed {n} renders · freed {size}',
  'settings.saveHint': 'Changes save to data/settings.json on this machine.',
  'settings.loadFail': 'Could not load settings: {msg}',
  'settings.keyStatus': 'Key source: {source}',
});
Object.assign(I18N.zh, {
  'header.settings': '设置',
  'hero.eyebrow': '多模型脚本 · 多 TTS 配音 · HyperFrames 1080×1920',
  'hero.sub':
    '聚合 TechCrunch、The Verge、Ars Technica、WIRED、MIT、Hugging Face、Ollama 等海外科技媒体与开源社区当天消息 → 可配置的大模型检索并撰写分镜口播稿 → 选择 TTS 提供方与音色配音 → HyperFrames 渲染 MP4，适配小红书、抖音与 YouTube Shorts 的竖屏安全区。',
  'empty.step1': '聚合 18 个海外科技与开源 AI 信息源，并接入多个模型榜单（LiveBench、LMArena、Artificial Analysis、SWE-bench、OpenCompass）',
  'config.voiceHint': 'TTS 提供方',
  'config.voiceLanguage': '配音语言',
  'config.voiceLanguageHint': '可与屏幕文字语言不同',
  'config.bilingual': '双语字幕（同时显示中英文）',
  'config.audio': '配乐与音效',
  'config.sfx': '片头提示音与转场音效',
  'audio.none': '不配背景音乐',
  'audio.techPulse': '科技脉冲',
  'audio.calmPad': '舒缓铺底',
  'audio.minimalBeat': '极简节拍',
  'news.sortRecommended': '排序：推荐',
  'news.sortLatest': '排序：最新',
  'news.batchSelect': '批量选择',
  'news.batchExit': '退出批量选择',
  'news.batchGenerate': '生成所选',
  'news.autoPick': '自动选题并生成',
  'news.batchClear': '清空',
  'news.selectedCount': '已选 {n} 条',
  'news.score': '{n} 分',
  'voice.cloned': '克隆音色',
  'toast.translationFailed': '脚本已生成，但双语字幕翻译失败：{msg}',
  'toast.scriptNeedsFactCheck': '请先勾选事实核对确认，再生成视频',
  'toast.batchStarted': '批量任务已启动，进度见下方队列',
  'toast.batchFailed': '批量任务启动失败：{msg}',
  'toast.exportReady': '打包完成，已开始下载',
  'toast.settingsSaved': '设置已保存',
  'scene.kind.compare': '对比',
  'scene.kind.timeline': '时间线',
  'scene.kind.quote': '引语',
  'scene.kindLabel': '画面版式',
  'scene.itemsLabel': '版式条目',
  'scene.itemsHint': '对比写 2 行 · 时间线写 3–4 行',
  'scene.itemsPlaceholder': '每行一条（仅对比 / 时间线版式使用）',
  'scene.voiceText': '配音译文',
  'scene.missingText': '请先填写第 {n} 个场景的配音文案。',
  'scene.altLabel': '翻译字幕（双语字幕）',
  'scene.refsLabel': '关联来源',
  'scene.noRefs': '未关联来源',
  'script.factCheckLabel': '生成视频前，我已核对本脚本中的事实、数字、引语和关联来源。',
  'risk.label': '内容风险：{level}',
  'risk.low': '低',
  'risk.medium': '中',
  'risk.high': '高',
  'risk.flags': '检测到：{flags}',
  'rendering.cancel': '取消渲染',
  'rendering.cancelling': '正在取消…',
  'rendering.retryJob': '重试该渲染任务',
  'rendering.steps.audio': '混入背景音乐并生成字幕',
  'rendering.cancelledTitle': '渲染已取消',
  'rendering.interruptedTitle': '服务重启导致渲染中断',
  'result.downloadSrt': '下载 SRT 字幕',
  'result.downloadPublish': '下载发布信息 JSON',
  'result.downloadBundle': '下载完整打包 (.zip)',
  'result.exportingBundle': '正在打包…',
  'result.variantsLabel': '各平台发布文案',
  'result.copyVariant': '复制该平台文案',
  'result.copyVariantOk': '已复制该平台文案',
  'result.factChecked': '已确认事实核对',
  'result.factNotChecked': '未确认事实核对',
  'result.scenesRef': '场景 {list}',
  'board.title': '模型榜单',
  'board.refresh': '刷新榜单',
  'board.loading': '正在加载榜单…',
  'board.unavailable': '榜单暂时不可用',
  'board.loadFailed': '榜单加载失败',
  'board.retry': '重试',
  'board.count': '{count} 个模型 · {release}',
  'board.historyTitle': '榜首模型分数走势',
  'board.topModel': '榜首模型',
  'board.noModels': '该榜单暂无可用模型。',
  'board.source.livebench': 'LiveBench',
  'board.source.lmarena': 'LMArena',
  'board.source.artificialanalysis': 'Artificial Analysis',
  'board.source.swebench': 'SWE-bench',
  'board.source.opencompass': 'OpenCompass',
  'model.kicker': '开源模型',
  'model.title': '开源模型信息卡',
  'model.sub': '来自 Hugging Face 的参数、许可证、上下文长度、量化格式与显存估算',
  'model.empty': '热门开源模型会显示在这里。',
  'model.loading': '正在加载模型信息…',
  'model.load': '加载模型卡片',
  'model.error': '模型信息加载失败',
  'model.params': '参数量',
  'model.license': '许可证',
  'model.context': '上下文长度',
  'model.downloads': '下载量',
  'model.likes': '点赞',
  'model.quantization': '量化格式',
  'model.vram': '显存估算',
  'model.baseModel': '基座模型',
  'model.created': '创建时间',
  'model.ggufFiles': 'GGUF 文件',
  'model.trendTitle': '下载量快照',
  'model.unknown': '未知',
  'model.trendEmpty': '尚未记录下载量历史，之后再次加载会保存在本地。',
  'model.pipeline': '任务类型',
  'queue.kicker': '队列',
  'queue.title': '批量队列与定时生成',
  'queue.refresh': '刷新队列',
  'queue.runAutomation': '自动选题并生成',
  'queue.autoOn': '每日定时已开启 · {time} · 下次 {next}',
  'queue.autoOff': '每日定时生成未开启（可在 设置 → 自动化 中开启）',
  'queue.lastRun': '上次运行 {time}',
  'queue.active': '{n} 个批量任务进行中',
  'queue.noBatches': '暂无批量任务。可在新闻列表使用“批量选择”，或点击“自动选题并生成”。',
  'queue.noJobs': '暂无渲染任务。',
  'queue.batch': '批量 · {n} 条',
  'queue.trigger.manual': '手动',
  'queue.trigger.schedule': '定时',
  'queue.starting': '正在启动批量任务…',
  'queue.started': '批量任务已启动',
  'queue.cancelled': '批量任务已取消',
  'queue.cancel': '取消批量任务',
  'queue.retry': '重试',
  'queue.open': '打开',
  'queue.cancelJob': '取消',
  'queue.jobCancelled': '任务已取消',
  'queue.retryStarted': '已重新提交渲染任务',
  'queue.pending': '等待中',
  'queue.running': '运行中',
  'queue.rendering': '渲染中',
  'queue.done': '完成',
  'queue.partial': '部分完成',
  'queue.error': '失败',
  'queue.cancelledStatus': '已取消',
  'queue.interrupted': '已中断',
  'queue.noVoice': '未选择音色，请在设置中选择或在创作台选中音色。',
  'queue.lastError': '最近错误：{msg}',
  'queue.pickTitle': '自动选题并生成',
  'settings.kicker': '配置',
  'settings.title': '设置',
  'settings.save': '保存设置',
  'settings.saving': '保存中…',
  'settings.saved': '设置已保存',
  'settings.close': '关闭',
  'settings.tabs.llm': 'LLM',
  'settings.tabs.tts': 'TTS',
  'settings.tabs.brand': '品牌',
  'settings.tabs.audio': '音频',
  'settings.tabs.automation': '自动化',
  'settings.tabs.storage': '存储',
  'settings.tabs.tools': '工具',
  'settings.toolsHelp': '渲染流水线使用的外部可执行文件。留空则依次回退到环境变量、输入框占位符里的默认值。',
  'settings.tool.blBin': '百炼 CLI（bl）',
  'settings.tool.hyperframesBin': 'HyperFrames CLI',
  'settings.tool.ffmpegBin': 'ffmpeg',
  'settings.tool.ffprobeBin': 'ffprobe',
  'settings.tool.edgeTtsBin': 'Edge TTS CLI',
  'settings.tool.pythonBin': 'Python',
  'settings.openRouterSiteUrl': 'OpenRouter 站点 URL（HTTP-Referer）',
  'settings.openRouterTitle': 'OpenRouter 应用名称',
  'settings.anthropicVersion': 'Anthropic API 版本',
  'settings.anthropicBeta': 'Anthropic beta 请求头',
  'settings.llmHelp': '脚本撰写模型与联网检索方式。保存的密钥仅存放在本机 data/settings.json，也继续兼容环境变量。',
  'settings.provider': '提供方',
  'settings.model': '模型',
  'settings.modelPlaceholder': '提供方默认：{model}',
  'settings.baseUrl': 'Base URL',
  'settings.baseUrlPlaceholder': '提供方默认：{url}',
  'settings.apiKey': 'API Key',
  'settings.keySavedSaved': '已保存密钥，留空保持不变',
  'settings.keySavedEnv': '使用环境变量 {env}，留空保持不变',
  'settings.keyNone': '请输入 API Key',
  'settings.keyNotNeeded': '无需 API Key',
  'settings.keyOptional': '可选——会覆盖 CLI 登录与环境变量中的 Key',
  'settings.clearKey': '清除该提供方已保存的密钥',
  'settings.searchProvider': '联网检索',
  'settings.testConnection': '测试连接',
  'settings.testing': '测试中…',
  'settings.testOk': '连接成功 · {provider} · {model} · {latency} ms',
  'settings.testFail': '连接失败：{error}',
  'settings.ollamaFetch': '获取 Ollama 模型',
  'settings.ollamaFetching': '获取中…',
  'settings.ollamaPick': '选择模型',
  'settings.ollamaNone': '该 Base URL 下没有找到 Ollama 模型。',
  'settings.search.auto': '自动（优先提供方原生，否则关闭）',
  'settings.search.none': '关闭',
  'settings.search.bailian': '百炼 MCP 联网搜索',
  'settings.search.openai': 'OpenAI 原生联网搜索',
  'settings.search.anthropic': 'Anthropic 原生联网搜索',
  'settings.search.openrouter': 'OpenRouter 联网插件',
  'settings.ttsHelp': '配音合成提供方。音色列表、试听、分场景合成、失败回退与音色克隆都跟随该提供方。保存后刷新音色列表生效。',
  'settings.fallbackProvider': '备用 TTS 提供方',
  'settings.fallbackProviderNone': '不回退',
  'settings.fallbackVoice': '备用音色 ID',
  'settings.fallbackVoicePh': '可选；留空使用提供方默认音色',
  'settings.fishModel': 'Fish Audio 模型',
  'settings.piperBin': 'Piper 可执行文件',
  'settings.piperModel': 'Piper 模型路径（.onnx 文件或目录）',
  'settings.piperPathPh': '/path/to/voice.onnx 或目录',
  'settings.cloneTitle': '参考音频克隆音色',
  'settings.cloneHint': '上传一段清晰简短的参考音频。目录中标记支持克隆的提供方（百炼 Qwen/CosyVoice、ElevenLabs、Fish Audio，或暴露克隆接口的本地服务）可用。请先保存 TTS 设置，以便使用当前提供方与密钥。',
  'settings.cloneName': '音色名称',
  'settings.cloneLanguage': '参考音频语言',
  'settings.cloneFile': '参考音频（mp3 / wav / m4a / ogg / webm，≤25 MB）',
  'settings.cloneDesc': '描述（可选）',
  'settings.cloneButton': '克隆此音色',
  'settings.cloning': '克隆中…',
  'settings.cloneOk': '音色克隆完成：{name}，已加入音色列表。',
  'settings.brandHelp': '品牌色、标题字体、Logo 文字与水印会写入每个场景和自动生成的封面。颜色留空则使用各平台默认配色。',
  'settings.accentColor': '主色',
  'settings.secondaryColor': '辅助色',
  'settings.colorPh': '#ff3b5c（平台默认）',
  'settings.logoText': 'Logo / 品牌标识文字',
  'settings.watermark': '水印文字',
  'settings.watermarkPh': '留空则不显示',
  'settings.font': '标题字体',
  'settings.font.sans': 'Noto Sans SC（黑体）',
  'settings.font.serif': 'Noto Serif / 宋体',
  'settings.audioHelp': '背景音乐由本机程序化合成（无版权曲库），通过 sidechain ducking 自动压低在人声下；音效包含片头提示音与转场音效。',
  'settings.bgm': '背景音乐',
  'settings.sfx': '启用音效',
  'settings.bgmVolume': '配乐音量（0.05–0.45）',
  'settings.automationHelp': '“自动选题并生成”和每日定时的规则与默认参数。关键词为任意匹配，分类为任意匹配，清空分类表示不限主题。',
  'settings.enabled': '开启每日定时',
  'settings.time': '每日时间（本地 24 小时制）',
  'settings.count': '每次生成条数（1–10）',
  'settings.minScore': '最低选题分（0–100）',
  'settings.categories': '允许的分类',
  'settings.keywords': '关键词规则',
  'settings.keywordsPh': '例如 open-source, local, benchmark（逗号分隔）',
  'settings.platform': '发布平台',
  'settings.duration': '视频时长',
  'settings.language': '脚本 / 屏幕语言',
  'settings.voiceLanguage': '配音语言',
  'settings.voice': '音色（可选）',
  'settings.voiceAuto': '自动选择匹配音色',
  'settings.rate': '语速',
  'settings.bilingual': '双语字幕',
  'settings.extra': '补充要求',
  'settings.storageHelp': '可在此清理 output/ 中的旧成片，正在运行的任务不会被删除；zip 打包会在需要时重新生成。',
  'settings.storeInfo': '{count} 个成片 · outputs {outputs} · data {data}',
  'settings.keep': '保留最新成片数',
  'settings.concurrency': '同时渲染任务数',
  'settings.discard': '设置有未保存的修改，确定放弃吗？',
  'voice.retry': '重试',
  'settings.cleanup': '清理旧成片',
  'settings.cleaning': '清理中…',
  'settings.cleanupOk': '已删除 {n} 个成片，释放 {size}',
  'settings.saveHint': '修改会保存到本机 data/settings.json。',
  'settings.loadFail': '设置加载失败：{msg}',
  'settings.keyStatus': '密钥来源：{source}',
});

const ACTIVE_JOB_KEY = 'news2frame.activeJob.v1';

const state = {
  language: 'en',
  news: [],
  sources: [],
  failed: [],
  dateLabel: '',
  dateLabelEn: '',
  dateISO: '',
  updatedAt: '',
  stale: false,
  newsLoading: true,
  newsError: null,
  category: 'all',
  search: '',
  newsVisible: NEWS_PAGE_SIZE,
  selectedNewsId: null,
  newsSort: 'recommended',
  batchMode: false,
  batchSelected: [],
  modelInfoCache: {},
  modelInfoLoading: null,
  modelInfoError: null,
  modelNewsId: null,
  modelPanelId: '',
  modelTrending: [],
  modelPanelLoading: false,

  voices: [],
  voicesLoading: true,
  voicesError: null,
  voiceByLang: { zh: '', en: '' },
  platform: 'xiaohongshu',
  duration: 45,
  rate: 1,
  preview: null,
  voiceLanguage: 'en',
  bilingual: false,
  bgm: 'tech-pulse',
  sfx: true,
  brand: { accentColor: '', secondaryColor: '', logoText: 'News2Frame', watermark: 'News2Frame', font: 'sans' },
  factChecked: false,
  activeJobLoaded: false,
  scenePreview: null,
  sceneAudioUrl: null,

  script: null,
  scriptResult: null,
  scriptLanguage: null,
  scriptLoading: false,

  view: 'config',
  jobId: null,
  job: null,
  jobError: null,
  renderStartedAt: 0,
  polling: false,
  pollTimer: null,
  elapsedTimer: null,

  result: null,
  resultVariantPlatform: '',
  history: [],
  board: null,
  boards: [],
  boardSource: 'livebench',
  boardLoading: true,
  boardError: null,
  renderingStarting: false,
  newsDebounce: null,
  lastEffectiveView: null,

  remote: null,
  settingsOpen: false,
  settingsTab: 'llm',
  settingsDraft: null,
  settingsBusy: false,
  settingsStatus: '',
  settingsTestResult: null,
  ollamaModels: [],
  cloneStatus: '',
  storageInfo: null,
  cleanupResult: '',

  batches: [],
  queueJobs: [],
  automation: null,
  queueLoading: false,
  queueTimer: null,
  queueRefreshing: false,
};

const $ = (id) => document.getElementById(id);

function t(key, vars) {
  const dict = I18N[state.language] || I18N.zh;
  let text = dict[key] ?? I18N.zh[key] ?? key;
  if (vars) {
    for (const [name, value] of Object.entries(vars)) {
      text = text.replaceAll(`{${name}}`, String(value));
    }
  }
  return text;
}

function esc(value) {
  return String(value ?? '').replace(/[&<>"']/g, (ch) => {
    return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[ch];
  });
}

function safeUrl(value) {
  const text = String(value || '').trim();
  return /^https?:\/\//i.test(text) ? text : '';
}

function pad2(n) {
  return String(n).padStart(2, '0');
}

function formatRate(rate) {
  return `${Number(rate).toFixed(2).replace(/0$/, '')}x`;
}

function formatTime(iso) {
  if (!iso) return '—';
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return '—';
  return date.toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit', hour12: false });
}

function formatClock(iso) {
  if (!iso) return '';
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return '';
  return date.toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit', second: '2-digit', hour12: false });
}

function formatDate(iso) {
  if (!iso) return '';
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return '';
  if (state.language === 'en') {
    return date.toLocaleString('en-US', {
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
      hour12: false,
    });
  }
  return `${pad2(date.getMonth() + 1)}-${pad2(date.getDate())} ${pad2(date.getHours())}:${pad2(date.getMinutes())}`;
}

function formatElapsed(ms) {
  const total = Math.max(0, Math.floor(ms / 1000));
  return `${pad2(Math.floor(total / 60))}:${pad2(total % 60)}`;
}

function formatDuration(seconds) {
  const value = Number(seconds);
  if (!Number.isFinite(value) || value <= 0) return '—';
  if (state.language === 'en') {
    if (value < 60) return `${Math.round(value)}s`;
    const m = Math.floor(value / 60);
    const s = Math.round(value % 60);
    return s ? `${m}m ${s}s` : `${m}m`;
  }
  if (value < 60) return `${Math.round(value)} 秒`;
  const m = Math.floor(value / 60);
  const s = Math.round(value % 60);
  return s ? `${m} 分 ${s} 秒` : `${m} 分钟`;
}

function formatBytes(bytes) {
  const value = Number(bytes);
  if (!Number.isFinite(value) || value <= 0) return '—';
  return `${(value / 1024 / 1024).toFixed(2)} MB`;
}

function formatCompact(value) {
  const n = Number(value);
  if (!Number.isFinite(n) || n <= 0) return '0';
  if (n >= 1000) return `${(n / 1000).toFixed(1).replace(/\.0$/, '')}k`;
  return String(Math.round(n));
}

function formatRelative(iso) {
  if (!iso) return '';
  const time = new Date(iso).getTime();
  if (!Number.isFinite(time)) return '';
  const diff = Date.now() - time;
  if (diff < 0) return '';
  const minutes = Math.floor(diff / 60000);
  if (minutes < 1) return t('time.justNow');
  if (minutes < 60) return t('time.minsAgo', { n: minutes });
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return t('time.hoursAgo', { n: hours });
  const days = Math.floor(hours / 24);
  return t('time.daysAgo', { n: days });
}

function deepCopy(value) {
  return JSON.parse(JSON.stringify(value));
}

let toastTimer = null;
function showToast(message, type = 'info', duration = 3200) {
  const toast = $('toast');
  toast.textContent = message;
  toast.classList.toggle('error', type === 'error');
  toast.classList.add('show');
  if (toastTimer) clearTimeout(toastTimer);
  toastTimer = setTimeout(() => toast.classList.remove('show'), duration);
}

async function copyText(text, okMessage) {
  try {
    await navigator.clipboard.writeText(text);
    showToast(okMessage || t('toast.copied'));
    return;
  } catch {
    // fallback for non-secure contexts
  }
  try {
    const area = document.createElement('textarea');
    area.value = text;
    area.style.position = 'fixed';
    area.style.opacity = '0';
    document.body.appendChild(area);
    area.select();
    try {
      if (!document.execCommand('copy')) throw new Error('Copy denied');
    } finally {
      area.remove();
    }
    showToast(okMessage || t('toast.copied'));
  } catch {
    showToast(t('toast.copyFailed'), 'error');
  }
}

function platformName(platform) {
  const entry = PLATFORM_NAMES[platform];
  if (!entry) return platform || '';
  return entry[state.language] || entry.zh;
}

function localizeVoice(voice, lang) {
  if (!voice) return null;
  if (lang === 'en') {
    const rawId = String(voice.id || '').split('::').pop();
    const key = rawId
      .replace(/_v[\d.]+$/i, '')
      .toLowerCase();
    const mapped = voice.cloned ? null : VOICE_EN[key];
    const name = mapped?.name || voice.name || rawId;
    const desc = mapped?.desc || voice.desc || '';
    const langLabel = String(voice.lang || '')
      .replace(/中文/g, 'Chinese')
      .replace(/英文/g, 'English')
      .replace(/\//g, ' / ');
    return { name, desc, langLabel };
  }
  return { name: voice.name || String(voice.id || '').split('::').pop(), desc: voice.desc || '', langLabel: voice.lang || '' };
}

/* ---------- Language & static chrome ---------- */

function applyStaticI18n() {
  document.documentElement.lang = state.language === 'zh' ? 'zh-CN' : 'en';
  document.title = t('page.title');
  const meta = $('metaDesc');
  if (meta) meta.setAttribute('content', t('page.desc'));
  document.querySelectorAll('[data-i18n]').forEach((el) => {
    el.textContent = t(el.dataset.i18n);
  });
  document.querySelectorAll('[data-i18n-html]').forEach((el) => {
    el.innerHTML = t(el.dataset.i18nHtml);
  });
  document.querySelectorAll('[data-i18n-placeholder]').forEach((el) => {
    el.placeholder = t(el.dataset.i18nPlaceholder);
  });
  document.querySelectorAll('#langSwitch [data-lang]').forEach((btn) => {
    btn.classList.toggle('active', btn.dataset.lang === state.language);
  });
}

function updateDateHeader() {
  const dateEl = $('dateLabel');
  const updatedEl = $('updatedAt');
  if (!dateEl || !updatedEl) return;
  if (!state.dateISO && !state.dateLabel) {
    dateEl.textContent = t('header.dateLoading');
    updatedEl.textContent = t('header.connecting');
    return;
  }
  dateEl.textContent = state.language === 'en' ? state.dateLabelEn || state.dateLabel : state.dateLabel;
  if (state.updatedAt) {
    updatedEl.textContent =
      t('header.updated', { time: formatTime(state.updatedAt) }) + (state.stale ? t('header.cached') : '');
  } else {
    updatedEl.textContent = t('header.connecting');
  }
}

function setLanguage(lang) {
  if (!['zh', 'en'].includes(lang) || state.language === lang) return;
  if (state.view === 'rendering' && state.jobId) {
    showToast(t('toast.langBusy'));
    return;
  }
  if (state.scriptLoading || state.renderingStarting) return showToast(t('toast.langBusy'));
  const oldLang = state.language;
  state.language = lang;
  if ((!state.script && state.voiceLanguage === oldLang) || !state.voiceLanguage) state.voiceLanguage = lang;
  saveSettings();
  stopPreview();
  applyStaticI18n();
  updateDateHeader();
  updateRefreshButton();
  renderNewsList();
  renderRecent();
  renderLeaderboard();
  renderModelSection();
  renderQueue();
  renderStudio();
  if (state.settingsOpen) renderSettingsModal();
}

/* ---------- Settings persistence ---------- */

function restoreSettings() {
  let hasSavedVoiceLanguage = false;
  try {
    let saved = JSON.parse(localStorage.getItem(SETTINGS_KEY) || 'null');
    if (!saved) {
      const legacy = JSON.parse(localStorage.getItem(LEGACY_SETTINGS_KEY) || 'null');
      if (legacy) {
        saved = {
          language: legacy.language || 'en',
          platform: legacy.platform,
          duration: legacy.duration,
          rate: legacy.rate,
          voiceByLang: {
            zh: legacy.language === 'en' ? '' : legacy.voiceId || '',
            en: legacy.language === 'en' ? legacy.voiceId || '' : '',
          },
        };
      }
    }
    if (!saved) return;
    state.localAudio = typeof saved.sfx === 'boolean' || Boolean(saved.bgm);
    if (saved.language === 'en' || saved.language === 'zh') state.language = saved.language;
    if (PLATFORM_NAMES[saved.platform]) state.platform = saved.platform;
    if ([30, 45, 60].includes(Number(saved.duration))) state.duration = Number(saved.duration);
    if (Number.isFinite(Number(saved.rate))) state.rate = Math.min(1.2, Math.max(0.8, Number(saved.rate)));
    if (saved.voiceByLang && typeof saved.voiceByLang === 'object') {
      if (typeof saved.voiceByLang.zh === 'string') state.voiceByLang.zh = saved.voiceByLang.zh;
      if (typeof saved.voiceByLang.en === 'string') state.voiceByLang.en = saved.voiceByLang.en;
    }
    if (saved.voiceLanguage === 'zh' || saved.voiceLanguage === 'en') {
      state.voiceLanguage = saved.voiceLanguage;
      hasSavedVoiceLanguage = true;
    }
    if (typeof saved.bilingual === 'boolean') state.bilingual = saved.bilingual;
    if (['none', 'tech-pulse', 'calm-pad', 'minimal-beat'].includes(saved.bgm)) state.bgm = saved.bgm;
    if (typeof saved.sfx === 'boolean') state.sfx = saved.sfx;
    if (saved.newsSort === 'latest' || saved.newsSort === 'recommended') state.newsSort = saved.newsSort;
    if (saved.brand && typeof saved.brand === 'object') {
      state.brand = { ...state.brand, ...saved.brand };
    }
  } catch {
    // ignore invalid storage
  }
  if (!hasSavedVoiceLanguage) state.voiceLanguage = state.language || 'en';
  if (!state.voiceLanguage) state.voiceLanguage = 'en';
}

function saveSettings() {
  try {
    localStorage.setItem(
      SETTINGS_KEY,
      JSON.stringify({
        language: state.language,
        platform: state.platform,
        duration: state.duration,
        rate: state.rate,
        voiceByLang: state.voiceByLang,
        voiceLanguage: state.voiceLanguage,
        bilingual: state.bilingual,
        bgm: state.bgm,
        sfx: state.sfx,
        newsSort: state.newsSort,
        brand: state.brand,
      }),
    );
  } catch {
    // ignore storage failures
  }
}

/* ---------- News ---------- */

function selectedNews() {
  return state.historySource || state.news.find((item) => item.id === state.selectedNewsId) || null;
}

function currentNews() {
  return selectedNews() || state.result?.news || null;
}

function pickNewsPayload(item) {
  if (!item) return null;
  return {
    title: item.title,
    sourceLabel: item.sourceLabel || '',
    summary: item.summary || '',
    details: item.details || '',
    url: item.url || '',
  };
}

function getFilteredNews() {
  const keyword = state.search.trim().toLowerCase();
  const filtered = state.news.filter((item) => {
    if (state.category !== 'all') {
      const cats =
        Array.isArray(item.categories) && item.categories.length ? item.categories : [item.category];
      if (!cats.includes(state.category)) return false;
    }
    if (keyword) {
      const haystack = `${item.title} ${item.summary || ''} ${item.sourceLabel || ''}`.toLowerCase();
      if (!haystack.includes(keyword)) return false;
    }
    return true;
  });
  const timeOf = (item) => (item.publishedAt ? new Date(item.publishedAt).getTime() || 0 : 0);
  return filtered.slice().sort((a, b) => {
    if (state.newsSort === 'recommended') {
      const diff = Number(b.score || 0) - Number(a.score || 0);
      if (diff !== 0) return diff;
      return timeOf(b) - timeOf(a);
    }
    return timeOf(b) - timeOf(a);
  });
}

function updateNewsToolbar() {
  const sortBtn = $('newsSortBtn');
  if (sortBtn) sortBtn.textContent = state.newsSort === 'latest' ? t('news.sortLatest') : t('news.sortRecommended');
  const batchBtn = $('batchModeBtn');
  if (batchBtn) {
    batchBtn.textContent = state.batchMode ? t('news.batchExit') : t('news.batchSelect');
    batchBtn.classList.toggle('active', state.batchMode);
  }
  const bar = $('batchBar');
  if (bar) bar.classList.toggle('hidden', !state.batchMode);
  const count = $('batchSelectedCount');
  if (count) count.textContent = t('news.selectedCount', { n: state.batchSelected.length });
}

function toggleBatchMode(force) {
  if (state.view === 'rendering') {
    showToast(t('toast.videoRendering'), 'error');
    return;
  }
  state.batchMode = typeof force === 'boolean' ? force : !state.batchMode;
  if (!state.batchMode) state.batchSelected = [];
  renderNewsList();
}

function toggleBatchSelect(id) {
  if (!id) return;
  const index = state.batchSelected.indexOf(id);
  if (index >= 0) state.batchSelected.splice(index, 1);
  else state.batchSelected.push(id);
  renderNewsList();
}

function selectedBatchNews() {
  const ids = new Set(state.batchSelected);
  return state.news.filter((item) => ids.has(item.id));
}

function buildBatchConfigFromUI() {
  const auto = state.remote?.settings?.automation || {};
  return {
    platform: state.platform,
    duration: state.duration,
    language: state.language,
    voiceLanguage: voiceLanguage(),
    voice: activeVoiceId() || '',
    rate: state.rate,
    bilingual: state.bilingual,
    bgm: state.bgm,
    sfx: state.sfx,
    extra: ($('extraInput')?.value || '').trim(),
    categories: Array.isArray(auto.categories) ? auto.categories : [],
    keywords: auto.keywords || '',
    minScore: Number.isFinite(Number(auto.minScore)) ? Number(auto.minScore) : 0,
    brand: state.brand,
  };
}

async function startBatchFromSelection() {
  const news = selectedBatchNews();
  if (!news.length) {
    showToast(t('toast.selectNews'), 'error');
    return;
  }
  const btn = $('batchStartBtn');
  if (btn) btn.disabled = true;
  try {
    const res = await fetch('/api/batch', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        news: news.map((item) => ({
          id: item.id,
          title: item.title,
          summary: item.summary,
          details: item.details,
          url: item.url,
          sourceLabel: item.sourceLabel,
          sourceId: item.sourceId,
          publishedAt: item.publishedAt,
          score: item.score,
        })),
        config: buildBatchConfigFromUI(),
      }),
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.error || 'Batch failed');
    state.batchSelected = [];
    state.batchMode = false;
    renderNewsList();
    showToast(t('toast.batchStarted'), 'info', 4200);
    await loadQueue();
    $('queueSection')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  } catch (err) {
    showToast(t('toast.batchFailed', { msg: err.message || '' }), 'error', 4800);
  } finally {
    if (btn) btn.disabled = false;
  }
}

async function runAutoBatch() {
  const btn = $('runAutomationBtn');
  const barBtn = $('autoBatchBtn');
  const cfg = buildBatchConfigFromUI();
  if (!cfg.voice && !state.remote?.settings?.automation?.voice) {
    const voicesLoaded = state.voices.length > 0;
    if (voicesLoaded && !activeVoiceId()) {
      showToast(t('queue.noVoice'), 'error', 4200);
      return;
    }
  }
  if (btn) btn.disabled = true;
  if (barBtn) barBtn.disabled = true;
  showToast(t('queue.starting'));
  try {
    const res = await fetch('/api/batch/auto', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(cfg),
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.error || 'Batch failed');
    showToast(t('queue.started'), 'info', 3600);
    await loadQueue();
    $('queueSection')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  } catch (err) {
    showToast(t('toast.batchFailed', { msg: err.message || '' }), 'error', 5000);
  } finally {
    if (btn) btn.disabled = false;
    if (barBtn) barBtn.disabled = false;
  }
}

function renderSkeletons(count = 6) {
  return Array.from({ length: count })
    .map(
      () => `<div class="skeleton-card">
        <div class="sk-rank"></div>
        <div class="sk-lines">
          <div class="sk-line short"></div>
          <div class="sk-line long"></div>
          <div class="sk-line mid"></div>
        </div>
      </div>`,
    )
    .join('');
}

function renderNewsList() {
  const list = $('newsList');
  const countLabel = $('newsCount');
  const loadMore = $('loadMoreNews');
  updateNewsToolbar();

  if (state.newsLoading && !state.news.length) {
    countLabel.textContent = t('news.loading');
    list.innerHTML = renderSkeletons(6);
    loadMore.classList.add('hidden');
    return;
  }

  if (state.newsError && !state.news.length) {
    countLabel.textContent = t('news.unavailable');
    list.innerHTML = `<div class="news-empty">
      <strong>${esc(t('news.fetchFailedTitle'))}</strong>
      ${esc(state.newsError)}
      <div style="margin-top: 14px">
        <button type="button" class="secondary-btn" data-retry-news style="display:inline-flex;width:auto;padding:8px 18px">${esc(t('news.retry'))}</button>
      </div>
    </div>`;
    loadMore.classList.add('hidden');
    return;
  }

  const filtered = getFilteredNews();
  const sourceCount = state.sources.filter((s) => s.count > 0).length;
  if (state.search.trim() || state.category !== 'all') {
    countLabel.textContent = t('news.filtered', { shown: filtered.length, total: state.news.length });
  } else {
    countLabel.textContent = t(state.newsError ? 'news.countPartial' : 'news.count', {
      items: state.news.length,
      sources: sourceCount,
    });
  }

  if (!filtered.length) {
    list.innerHTML = `<div class="news-empty">
      <strong>${esc(t('news.emptyFilteredTitle'))}</strong>
      ${esc(t('news.emptyFilteredSub'))}
    </div>`;
    loadMore.classList.add('hidden');
    return;
  }

  const visible = filtered.slice(0, state.newsVisible);
  const isRendering = state.view === 'rendering' && !state.jobError;
  updateNewsToolbar();

  list.innerHTML = visible
    .map((item) => {
      const sourceClass = SOURCE_CLASS[item.sourceId] || 'src-techcrunch';
      const url = safeUrl(item.url);
      const categoryLabel = t(`category.${item.category}`);
      const relative = formatRelative(item.publishedAt);
      const hot =
        item.hotValue > 0
          ? `<span class="hot-pill">${esc(t('news.points', { n: formatCompact(item.hotValue) }))}</span>`
          : '';
      const score = Number.isFinite(Number(item.score))
        ? `<span class="score-pill" title="${esc((item.scoreReasons || []).join(', '))}">${esc(t('news.score', { n: item.score }))}</span>`
        : '';
      const selected = item.id === state.selectedNewsId;
      const batchPicked = state.batchSelected.includes(item.id);
      const cardClass = [
        'news-card',
        state.batchMode ? (batchPicked ? 'batch-selected' : '') : selected ? 'selected' : '',
        isRendering ? 'disabled-select' : '',
      ]
        .filter(Boolean)
        .join(' ');
      const footLeft = relative || t(`category.${item.category}`);
      const checkMarkup = state.batchMode
        ? `<div class="news-check batch-check" aria-hidden="true">✓</div>`
        : `<div class="news-check" aria-hidden="true">✓</div>`;
      return `<article class="${cardClass}" data-id="${esc(item.id)}" tabindex="0" role="button" aria-pressed="${state.batchMode ? batchPicked : selected}">
        <div class="news-rank plain">${esc(item.sourceShort || (item.sourceLabel || '').slice(0, 2))}</div>
        <div class="news-main">
          <div class="news-meta">
            <span class="source-tag ${sourceClass}">${esc(item.sourceLabel)}</span>
            ${hot}
            ${score}
            <span class="hot-pill neutral">${esc(categoryLabel)}</span>
          </div>
          <h3>${esc(item.title)}</h3>
          ${item.summary ? `<p class="news-summary">${esc(item.summary)}</p>` : ''}
          <div class="news-foot">
            <span>${esc(footLeft)}</span>
            ${url ? `<a class="news-link" href="${esc(url)}" target="_blank" rel="noopener noreferrer">${esc(t('news.viewOriginal'))} ↗</a>` : ''}
          </div>
        </div>
        ${checkMarkup}
      </article>`;
    })
    .join('');

  const remaining = filtered.length - visible.length;
  if (remaining > 0) {
    loadMore.textContent = t('news.loadMore', { n: remaining });
    loadMore.classList.remove('hidden');
  } else {
    loadMore.classList.add('hidden');
  }
}

async function loadNews({ force = false } = {}) {
  const request = state.newsRequest = Symbol();
  state.newsLoading = true;
  state.newsError = null;
  if (!state.news.length) renderNewsList();
  updateRefreshButton();
  try {
    const res = await fetch(`/api/news${force ? '?refresh=1' : ''}`, { cache: 'no-store' });
    const data = await res.json();
    if (!res.ok) throw new Error(data.error || 'Failed to load news');
    if (request !== state.newsRequest) return;
    const selected = selectedNews();
    state.news = data.items || [];
    // Keep the source of an in-progress draft even after it rolls off the feed.
    if (selected && !state.historySource && (state.script || state.scriptLoading || state.renderingStarting)) {
      state.news = [selected, ...state.news.filter(item => item.id !== selected.id)];
    }
    state.sources = data.sources || [];
    state.failed = data.failed || [];
    state.dateLabel = data.dateLabel || '';
    state.dateLabelEn = data.dateLabelEn || '';
    state.dateISO = data.dateISO || '';
    state.updatedAt = data.updatedAt || '';
    state.stale = Boolean(data.stale);
    updateDateHeader();
    if (state.batchSelected.length) {
      const ids = new Set(state.news.map((item) => item.id));
      state.batchSelected = state.batchSelected.filter((id) => ids.has(id));
    }
    if (state.selectedNewsId && !state.news.some((item) => item.id === state.selectedNewsId)) {
      state.selectedNewsId = null;
      state.script = null;
      state.scriptResult = null;
      state.scriptLanguage = null;
      if (state.view !== 'rendering' && state.view !== 'result') state.view = 'config';
    }
    if (force) {
      if (data.failed?.length) {
        showToast(t('toast.newsPartial', { sources: data.failed.map((f) => f.label).join(', ') }));
      } else {
        showToast(t('toast.newsRefreshed'));
      }
    }
  } catch (err) {
    if (request !== state.newsRequest) return;
    state.newsError = err.message || 'Failed to load news';
    if (force) showToast(t('toast.newsRefreshFailed', { msg: state.newsError }), 'error', 4800);
  } finally {
    if (request !== state.newsRequest) return;
    state.newsLoading = false;
    renderNewsList();
    updateRefreshButton();
    if (state.view === 'config') renderStudio();
  }
}

function updateRefreshButton() {
  const btn = $('refreshNewsBtn');
  btn.disabled = state.newsLoading;
  btn.textContent = state.newsLoading ? t('header.refreshing') : t('header.refresh');
}

function selectNews(id) {
  if (state.renderingStarting || (state.view === 'rendering' && !state.jobError)) {
    showToast(t('toast.videoRendering'));
    return;
  }
  if (id === state.selectedNewsId && !state.jobError) return;
  const item = state.news.find((n) => n.id === id);
  if (!item) return;
  stopPreview();
  stopResultVideo();
  state.historySource = null;
  state.selectedNewsId = id;
  clearScriptState();
  state.result = null;
  state.job = null;
  state.jobId = null;
  state.jobError = null;
  state.newsVisible = Math.max(state.newsVisible, NEWS_PAGE_SIZE);
  state.view = 'config';
  renderNewsList();
  renderStudio();
  syncModelCardForSelected();
  requestAnimationFrame(() => focusStudio());
}

/* ---------- Voices ---------- */

function contentLanguage() {
  if (state.script && state.scriptLanguage) return state.scriptLanguage;
  return state.language;
}

function voiceLanguage() {
  return state.voiceLanguage === 'zh' ? 'zh' : state.voiceLanguage === 'en' ? 'en' : state.language;
}

function voiceSupports(voice, lang) {
  return lang === 'en' ? Boolean(voice.english) : Boolean(voice.chinese);
}

function activeVoices() {
  const lang = voiceLanguage();
  let list = state.voices.filter((voice) => voiceSupports(voice, lang));
  if (!list.length) list = state.voices.slice();
  if (lang === 'en') {
    list = [...list.filter((v) => v.english && !v.chinese), ...list.filter((v) => v.english && v.chinese)];
  }
  return list;
}

function activeVoiceId() {
  const lang = voiceLanguage();
  const preferred = state.voiceByLang[lang];
  const list = activeVoices();
  if (preferred && list.some((voice) => voice.id === preferred)) return preferred;
  return list[0]?.id || '';
}

function activeVoice() {
  const id = activeVoiceId();
  return state.voices.find((voice) => voice.id === id) || null;
}

function voiceDisplayName(voice) {
  if (!voice) return '';
  return localizeVoice(voice, state.language)?.name || voice.name || voice.id;
}

function voiceLabel(id) {
  const voice = state.voices.find((v) => v.id === id);
  if (!voice) return id || '—';
  const display = localizeVoice(voice, state.language);
  return display.desc ? `${display.name} · ${display.desc}` : display.name;
}

function ensureVoices() {
  const all = state.voices;
  if (!all.length) return;
  for (const lang of ['zh', 'en']) {
    const supported = all.filter((voice) => voiceSupports(voice, lang));
    const pool = supported.length ? supported : all;
    if (state.voiceByLang[lang] && pool.some((voice) => voice.id === state.voiceByLang[lang])) continue;
    let preferred = null;
    if (lang === 'zh') {
      preferred =
        pool.find((voice) => /longanlingxin/i.test(`${voice.id} ${voice.name}`)) ||
        pool.find((voice) => voice.chinese) ||
        pool[0];
    } else {
      preferred =
        pool.find((voice) => !voice.chinese && /emily/i.test(voice.id)) ||
        pool.find((voice) => !voice.chinese && voice.english) ||
        pool.find((voice) => voice.english) ||
        pool[0];
    }
    if (preferred) state.voiceByLang[lang] = preferred.id;
  }
}

async function loadVoices({ force = false } = {}) {
  state.voicesLoading = true;
  state.voicesError = null;
  if (state.view === 'config') renderVoiceList();
  try {
    const res = await fetch(`/api/voices${force ? '?refresh=1' : ''}`, { cache: 'no-store' });
    const data = await res.json();
    if (!res.ok) throw new Error(data.error || 'Failed to load voices');
    state.voices = data.voices || [];
    ensureVoices();
    saveSettings();
  } catch (err) {
    state.voicesError = err.message || 'Failed to load voices';
  } finally {
    state.voicesLoading = false;
    if (state.view === 'config') {
      renderVoiceList();
      updateVoiceHint();
      renderConfig();
    }
  }
}

function renderVoiceList() {
  const container = $('voiceList');
  if (state.voicesLoading && !state.voices.length) {
    container.innerHTML = `<div class="news-empty" style="padding: 22px 10px">${esc(t('voice.loading'))}</div>`;
    return;
  }
  if (state.voicesError && !state.voices.length) {
    container.innerHTML = `<div class="news-empty" style="padding: 22px 10px">${esc(state.voicesError)}<br /><button type="button" class="secondary-btn small">${esc(t('voice.retry'))}</button></div>`;
    container.querySelector('button').onclick = () => loadVoices({ force: true });
    return;
  }
  const list = activeVoices();
  if (!list.length) {
    container.innerHTML = `<div class="news-empty" style="padding: 22px 10px">${esc(t('voice.empty'))}</div>`;
    return;
  }
  const currentId = activeVoiceId();
  container.innerHTML = list
    .map((voice) => {
      const active = voice.id === currentId;
      const display = localizeVoice(voice, state.language);
      let previewLabel = t('config.preview');
      let previewClass = '';
      if (state.preview?.voiceId === voice.id) {
        if (state.preview.status === 'loading') {
          previewLabel = t('config.previewLoading');
          previewClass = ' loading';
        } else if (state.preview.status === 'playing') {
          previewLabel = t('config.previewStop');
          previewClass = ' playing';
        }
      }
      return `<div class="voice-item${active ? ' active' : ''}" data-voice-id="${esc(voice.id)}" role="button" tabindex="0" aria-pressed="${active}">
        <span class="voice-radio" aria-hidden="true"></span>
        <div class="voice-info">
          <span class="voice-name">${esc(display.name)}</span>
          <span class="voice-desc">${esc(display.desc)}</span>
          ${display.langLabel ? `<span class="voice-lang">${esc(display.langLabel)}</span>` : ''}
          ${voice.cloned ? `<span class="voice-lang">${esc(t('voice.cloned'))}</span>` : ''}
        </div>
        <button type="button" class="voice-play${previewClass}" data-preview-voice="${esc(voice.id)}">${esc(previewLabel)}</button>
      </div>`;
    })
    .join('');
}

function updateVoiceHint() {
  const el = $('selectedVoiceHint');
  if (!el) return;
  const id = activeVoiceId();
  el.textContent = id ? voiceLabel(id) : '—';
}

function selectVoice(id) {
  if (!id || id === activeVoiceId()) return;
  state.voiceByLang[voiceLanguage()] = id;
  saveSettings();
  if (state.preview) stopPreview();
  renderVoiceList();
  updateVoiceHint();
  if (state.view === 'script') renderScriptEditor();
}

function stopPreview() {
  const audio = $('previewAudio');
  if (state.preview) {
    state.preview = null;
    try {
      audio.pause();
      audio.removeAttribute('src');
      audio.load();
    } catch {
      // ignore
    }
    if (state.view === 'config') renderVoiceList();
  }
}

function stopSceneAudio(resetStatus = true) {
  const audio = $('sceneAudio');
  if (audio) {
    try {
      audio.pause();
      audio.removeAttribute('src');
      audio.load();
    } catch {
      // ignore
    }
  }
  if (state.sceneAudioUrl) {
    try {
      URL.revokeObjectURL(state.sceneAudioUrl);
    } catch {
      // ignore
    }
    state.sceneAudioUrl = null;
  }
  if (state.scenePreview) {
    const prev = state.scenePreview;
    state.scenePreview = null;
    if (resetStatus && prev.statusEl) prev.statusEl.textContent = '';
  }
}

async function previewSceneVoice(index, rerecord = false) {
  const audio = $('sceneAudio');
  if (!audio) return;
  if (state.scenePreview?.index === index && state.scenePreview.loading && !rerecord) return;
  if (state.scenePreview?.index === index && state.scenePreview.playing && !rerecord) {
    stopSceneAudio();
    return;
  }
  const seq = (state.scenePreviewSeq || 0) + 1;
  state.scenePreviewSeq = seq;
  stopSceneAudio();
  collectScriptEdits();
  const scene = state.script?.scenes?.[index];
  if (!scene) return;
  const voiceId = activeVoiceId();
  if (!voiceId) {
    showToast(t('toast.selectVoice'), 'error');
    return;
  }
  const text = voiceLanguage() === contentLanguage() ? scene.narration : scene.narrationAlt;
  if (!text?.trim()) return showToast(t('scene.missingText', { n: index + 1 }), 'error');
  const statusEl = $(`scene-voice-status-${index}`);
  const setStatus = (text, error = false) => {
    if (!statusEl) return;
    statusEl.textContent = text;
    statusEl.classList.toggle('error', Boolean(error));
  };
  state.scenePreview = { index, loading: true, playing: false, statusEl, seq };
  setStatus(t('scene.voiceLoading'));
  try {
    const res = await fetch('/api/tts/scene-preview', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        text,
        voice: voiceId,
        rate: Number(scene.rate) || state.rate,
        instruction: scene.instruction || '',
        language: voiceLanguage(),
      }),
    });
    if (!res.ok) {
      let msg = `HTTP ${res.status}`;
      try {
        const data = await res.json();
        msg = data.error || msg;
      } catch {
        // ignore parse error
      }
      throw new Error(msg);
    }
    const blob = await res.blob();
    if (!state.scenePreview || state.scenePreview.seq !== seq) return;
    const url = URL.createObjectURL(blob);
    state.sceneAudioUrl = url;
    audio.src = url;
    state.scenePreview = { index, loading: false, playing: true, statusEl, seq };
    await audio.play();
    if (state.scenePreview?.seq === seq) setStatus(t('scene.voicePlaying'));
  } catch (err) {
    if (state.scenePreview?.seq !== seq) return;
    stopSceneAudio(false);
    setStatus(t('scene.voiceFailed', { msg: err.message || '' }), true);
    showToast(t('scene.voiceFailed', { msg: err.message || '' }), 'error', 4200);
  }
}

function voicePreviewLang(voice) {
  const lang = voiceLanguage();
  if (!voice) return lang;
  if (voiceSupports(voice, lang)) return lang;
  return voice.english ? 'en' : 'zh';
}

async function toggleVoicePreview(voiceId) {
  const audio = $('previewAudio');
  if (state.preview?.voiceId === voiceId) {
    stopPreview();
    return;
  }
  const voice = state.voices.find((item) => item.id === voiceId);
  const previewLang = voicePreviewLang(voice);
  try {
    audio.pause();
  } catch {
    // ignore
  }
  state.preview = { voiceId, status: 'loading' };
  renderVoiceList();
  audio.src = `/api/voice-preview?voice=${encodeURIComponent(voiceId)}&rate=${state.rate}&lang=${previewLang}`;
  try {
    await audio.play();
  } catch {
    if (state.preview?.voiceId === voiceId) {
      state.preview = null;
      renderVoiceList();
      showToast(t('toast.previewFailed'), 'error', 4200);
    }
  }
}

/* ---------- Studio views ---------- */

function focusStudio() {
  const panel = $('studioPanel');
  if (!panel) return;
  panel.scrollTop = 0;
  const rect = panel.getBoundingClientRect();
  const needsScroll =
    window.innerWidth <= 1020 || rect.top < 76 || rect.top > window.innerHeight - 140;
  if (needsScroll) {
    panel.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }
}

function setView(view) {
  if (state.view === 'result' && view !== 'result') stopResultVideo();
  if (view !== 'script') stopSceneAudio();
  if (view !== 'config') stopPreview();
  state.view = view;
  renderStudio();
}

function renderStudio() {
  const hasNews = Boolean(selectedNews());
  let effective = state.view;
  if (effective === 'config' && !hasNews) effective = 'empty';
  if (effective === 'script' && !state.script) effective = hasNews ? 'config' : 'empty';
  if (effective === 'result' && !state.result) effective = hasNews ? 'config' : 'empty';

  const viewEls = {
    empty: $('studioEmpty'),
    config: $('configView'),
    script: $('scriptView'),
    rendering: $('renderingView'),
    result: $('resultView'),
  };
  Object.entries(viewEls).forEach(([key, el]) => {
    el?.classList.toggle('hidden', key !== effective);
  });

  $('studioTitle').textContent = t(`studio.title.${effective}`);
  $('studioStep').textContent = t(`studio.step.${effective}`);

  const previous = state.lastEffectiveView;
  state.lastEffectiveView = effective;
  if (effective === 'config') renderConfig();
  else if (effective === 'script') renderScriptEditor();
  else if (effective === 'rendering') renderRendering();
  else if (effective === 'result') renderResult(state.result);

  if (previous !== null && previous !== effective && effective !== 'empty') {
    requestAnimationFrame(() => focusStudio());
  }
}

function renderSelectedNews() {
  const box = $('selectedNews');
  const item = selectedNews();
  if (!item) {
    box.innerHTML = '';
    return;
  }
  const url = safeUrl(item.url);
  const relative = formatRelative(item.publishedAt);
  const metaRight =
    item.hotValue > 0
      ? t('news.points', { n: formatCompact(item.hotValue) })
      : relative || t(`category.${item.category}`);
  box.innerHTML = `<div class="sn-meta">
      <span class="sn-tag">${esc(item.sourceLabel || '')}</span>
      <span>${esc(metaRight)}</span>
    </div>
    <h3>${esc(item.title)}</h3>
    ${url ? `<a href="${esc(url)}" target="_blank" rel="noopener noreferrer">${esc(t('news.viewOriginal'))} ↗</a>` : ''}`;
}

function renderConfig() {
  renderSelectedNews();

  document.querySelectorAll('#platformOptions [data-platform]').forEach((btn) => {
    btn.classList.toggle('active', btn.dataset.platform === state.platform);
  });
  document.querySelectorAll('#durationOptions [data-duration]').forEach((btn) => {
    btn.classList.toggle('active', Number(btn.dataset.duration) === state.duration);
  });

  const rateRange = $('rateRange');
  rateRange.value = String(state.rate);
  $('rateLabel').textContent = formatRate(state.rate);

  document.querySelectorAll('#voiceLanguageOptions [data-voice-lang]').forEach((btn) => {
    btn.classList.toggle('active', btn.dataset.voiceLang === voiceLanguage());
  });
  const bilingualToggle = $('bilingualToggle');
  if (bilingualToggle) bilingualToggle.checked = Boolean(state.bilingual);
  const bgmSelect = $('bgmSelect');
  if (bgmSelect) bgmSelect.value = state.bgm;
  const sfxToggle = $('sfxToggle');
  if (sfxToggle) sfxToggle.checked = Boolean(state.sfx);

  const ttsInfo = state.remote?.tts;
  const providerHint = $('voiceProviderHint');
  if (providerHint) {
    providerHint.textContent =
      ttsInfo?.configured && ttsInfo.label
        ? `${ttsInfo.label}${ttsInfo.model ? ` · ${ttsInfo.model}` : ''}`
        : t('config.voiceHint');
  }

  renderVoiceList();
  updateVoiceHint();
  syncModelCardForSelected();

  const btn = $('generateScriptBtn');
  btn.disabled = state.scriptLoading;
  btn.textContent = state.scriptLoading
    ? t('config.generating')
    : state.script
      ? t('config.regenerate')
      : t('config.generate');
  const resumeBtn = $('resumeScriptBtn');
  resumeBtn.textContent = t('config.resume');
  resumeBtn.classList.toggle('hidden', !state.script);
  resumeBtn.disabled = state.scriptLoading;
}

function renderKindBadge(kind) {
  return `<span class="kind-badge kind-${esc(kind)}">${esc(t(`scene.kind.${kind}`))}</span>`;
}

function renderRiskBox(el, risk) {
  if (!el) return;
  if (!risk || typeof risk !== 'object') {
    el.classList.add('hidden');
    el.innerHTML = '';
    return;
  }
  const level = ['low', 'medium', 'high'].includes(risk.level) ? risk.level : 'low';
  el.className = `risk-box risk-${level}`;
  const flags = Array.isArray(risk.flags) && risk.flags.length
    ? `<div>${esc(t('risk.flags', { flags: risk.flags.join(', ') }))}</div>`
    : '';
  el.innerHTML = `<b>${esc(t('risk.label', { level: t(`risk.${level}`) }))}</b>${flags}<div>${esc(risk.note || '')}</div>`;
}

function renderScriptEditor() {
  const script = state.script;
  if (!script) return;
  const contentLang = state.scriptLanguage || state.language;
  const limits = LIMITS_UI[contentLang] || LIMITS_UI.zh;
  const voice = activeVoice();
  const voiceName = voice ? voiceDisplayName(voice) : activeVoiceId() || '—';
  const meta = state.scriptResult?.meta || {};
  const target = meta.targetDuration || state.duration;

  $('scriptMetaChip').textContent = [
    platformName(state.platform),
    t('script.target', { duration: target }),
    t('script.scenesCount', { n: script.scenes.length }),
  ].join(' · ');

  const titleInput = $('editTitle');
  titleInput.maxLength = limits.title;
  titleInput.value = script.title || '';
  const captionInput = $('editCaption');
  captionInput.maxLength = limits.caption;
  captionInput.value = script.caption || '';
  $('editHashtags').value = (script.hashtags || []).join(' ');

  const refs = state.scriptResult?.research?.length || 0;
  $('tipsBox').innerHTML = `<b>${esc(t('script.tipsLabel'))}</b>　${esc(script.tips || '—')}${
    refs ? `　<span style="color:var(--muted)">${esc(t('script.researchRefs', { n: refs }))}</span>` : ''
  }`;

  renderRiskBox($('riskBox'), script.risk || meta.risk || null);
  const factToggle = $('factCheckToggle');
  if (factToggle) factToggle.checked = Boolean(state.factChecked);

  const research = Array.isArray(state.scriptResult?.research) ? state.scriptResult.research : [];
  const kindChoices = ['hook', 'point', 'data', 'compare', 'timeline', 'quote', 'ending'];
  $('scenesEditor').innerHTML = script.scenes
    .map((scene, index) => {
      const count = (scene.narration || '').length;
      const kindOptions = kindChoices
        .map((kind) => `<option value="${kind}"${scene.kind === kind ? ' selected' : ''}>${esc(t(`scene.kind.${kind}`))}</option>`)
        .join('');
      const refLinks = (scene.refs || [])
        .map((n) => {
          const ref = research[n - 1];
          if (!ref) return '';
          const refUrl = safeUrl(ref.url);
          const label = ref.title || ref.hostname || refUrl || `#${n}`;
          return refUrl
            ? `<a href="${esc(refUrl)}" target="_blank" rel="noopener noreferrer">[${n}] ${esc(label)} ↗</a>`
            : `<span>[${n}] ${esc(label)}</span>`;
        })
        .filter(Boolean);
      const refsHtml = research.length
        ? `<div class="scene-refs"><span>${esc(t('scene.refsLabel'))}</span>${
            refLinks.length ? refLinks.join('') : `<span style="color:var(--muted)">${esc(t('scene.noRefs'))}</span>`
          }</div>`
        : '';
      const voiceStatusId = `scene-voice-status-${index}`;
      const sceneVoiceControls = `<div class="settings-grid">
          <div class="field">
            <label>${esc(t('scene.toneLabel'))} <span class="hint">${esc(t('scene.toneHint'))}</span></label>
            <input type="text" data-field="instruction" maxlength="120" value="${esc(scene.instruction || '')}" placeholder="${esc(t('scene.tonePlaceholder'))}" />
          </div>
          <div class="field">
            <label>${esc(t('scene.rateLabel'))} <span class="hint">${esc(t('scene.rateHint', { rate: formatRate(state.rate) }))}</span></label>
            <input type="number" data-field="rate" min="0.7" max="1.4" step="0.05" value="${scene.rate ? esc(scene.rate) : ''}" placeholder="${esc(formatRate(state.rate))}" />
          </div>
        </div>
        <div class="scene-voice-row">
          <button type="button" class="mini-btn" data-scene-preview="${index}">${esc(t('scene.previewTts'))}</button>
          <button type="button" class="mini-btn" data-scene-rerecord="${index}">${esc(t('scene.rerecordTts'))}</button>
          <span class="scene-voice-status" id="${voiceStatusId}"></span>
        </div>`;
      const altLimit = LIMITS_UI[contentLang === 'zh' ? 'en' : 'zh'].narration;
      const translatedVoice = voiceLanguage() !== contentLang;
      const altField = translatedVoice || state.bilingual
        ? `<div class="field">
          <label>${esc(t(translatedVoice ? 'scene.voiceText' : 'scene.altLabel'))} <span class="hint">${esc(t('scene.narrationHint', { n: altLimit }))}</span></label>
          <textarea rows="2" data-field="narrationAlt" maxlength="${altLimit}">${esc(scene.narrationAlt || '')}</textarea>
        </div>`
        : '';
      return `<div class="scene-edit-card" data-index="${index}">
        <div class="scene-edit-head">
          <label class="scene-kind-label">${esc(t('scene.kindLabel'))}
            <select class="scene-kind-select" data-field="kind" aria-label="${esc(t('scene.kindLabel'))}">${kindOptions}</select>
          </label>
          <span class="scene-count">${esc(t('scene.card', { n: pad2(index + 1) }))}</span>
          <span class="scene-char" data-char-index="${index}">${count}/${limits.narration}</span>
        </div>
        <div class="field">
          <label>${esc(t('scene.headline'))} <span class="hint">${esc(t('scene.headlineHint', { n: limits.headline }))}</span></label>
          <input type="text" data-field="headline" maxlength="${limits.headline}" value="${esc(scene.headline || '')}" />
        </div>
        <div class="field">
          <label>${esc(t('scene.body'))} <span class="hint">${esc(t('scene.bodyHint', { n: limits.body }))}</span></label>
          <textarea rows="2" data-field="body" maxlength="${limits.body}">${esc(scene.body || '')}</textarea>
        </div>
        <div class="field">
          <label>${esc(t('scene.highlight'))} <span class="hint">${esc(t('scene.highlightHint'))}</span></label>
          <input type="text" data-field="highlight" maxlength="${limits.highlight}" value="${esc(scene.highlight || '')}" />
        </div>
        <div class="field">
          <label>${esc(t('scene.itemsLabel'))} <span class="hint">${esc(t('scene.itemsHint'))}</span></label>
          <textarea rows="2" data-field="items" placeholder="${esc(t('scene.itemsPlaceholder'))}">${esc((scene.items || []).join('\n'))}</textarea>
        </div>
        <div class="field">
          <label>${esc(t('scene.narration'))} <span class="hint">${esc(t('scene.narrationHint', { n: limits.narration }))}</span></label>
          <textarea rows="3" data-field="narration" maxlength="${limits.narration}">${esc(scene.narration || '')}</textarea>
        </div>
        ${sceneVoiceControls}
        ${altField}
        ${refsHtml}
      </div>`;
    })
    .join('');

  $('renderSummary').textContent = t('script.summary', {
    voice: voiceName,
    rate: formatRate(state.rate),
    scenes: script.scenes.length,
  });

  setScriptBusy(state.scriptLoading);
}

function setScriptBusy(busy) {
  busy = busy || state.renderingStarting;
  const renderBtn = $('renderBtn');
  const regenBtn = $('regenerateBtn');
  if (renderBtn) {
    renderBtn.disabled = busy || !state.factChecked;
    renderBtn.textContent = state.renderingStarting ? t('rendering.steps.prepare') : busy ? t('script.regenerating') : t('script.confirmRender');
  }
  if (regenBtn) {
    regenBtn.disabled = busy;
    regenBtn.textContent = busy ? t('script.regenerating') : t('script.regenerate');
  }
}

function collectScriptEdits() {
  const script = state.script;
  if (!script) return;
  if (!$('scriptView').classList.contains('hidden')) {
    script.title = $('editTitle').value.trim();
    script.caption = $('editCaption').value.trim();
    script.hashtags = $('editHashtags')
      .value.split(/[\s,，]+/)
      .map((item) => item.trim())
      .filter(Boolean);
    document.querySelectorAll('#scenesEditor .scene-edit-card').forEach((card) => {
      const index = Number(card.dataset.index);
      const scene = script.scenes[index];
      if (!scene) return;
      card.querySelectorAll('[data-field]').forEach((el) => {
        const field = el.dataset.field;
        if (field === 'items') {
          const items = el.value
            .split(/\n+/)
            .map((item) => item.trim())
            .filter(Boolean);
          if (items.length) scene.items = items;
          else delete scene.items;
        } else if (field === 'kind') {
          scene.kind = el.value;
        } else if (field === 'narrationAlt') {
          const alt = el.value.trim();
          if (alt) scene.narrationAlt = alt;
          else delete scene.narrationAlt;
        } else if (field === 'instruction') {
          const instruction = el.value.trim();
          if (instruction) scene.instruction = instruction;
          else delete scene.instruction;
        } else if (field === 'rate') {
          const rate = Number(el.value);
          if (el.value !== '' && Number.isFinite(rate)) scene.rate = Math.min(1.4, Math.max(0.7, Math.round(rate * 100) / 100));
          else delete scene.rate;
        } else if (field === 'headline' || field === 'highlight' || field === 'body' || field === 'narration') {
          scene[field] = el.value.trim();
        }
      });
    });
  }
}

function clearScriptState() {
  if (state.scriptRequest && $('scriptView')) $('scriptView').inert = false;
  state.scriptRequest?.abort();
  state.scriptRequest = null;
  state.scriptLoading = false;
  state.factChecked = false;
  stopSceneAudio();
  state.script = null;
  state.scriptResult = null;
  state.scriptLanguage = null;
}

async function generateScript(isRegenerate = false) {
  if (state.scriptLoading || state.renderingStarting) return;
  const news = currentNews();
  if (!news) {
    showToast(t('toast.selectNews'), 'error');
    return;
  }
  const request = state.scriptRequest = new AbortController();
  state.scriptLoading = true;
  if (isRegenerate) {
    $('scriptView').inert = true;
    setScriptBusy(true);
  } else {
    renderConfig();
  }
  try {
    const res = await fetch('/api/script', {
      signal: request.signal,
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        news: pickNewsPayload(news),
        platform: state.platform,
        targetDuration: state.duration,
        extra: $('extraInput').value.trim(),
        language: state.language,
        voiceLanguage: voiceLanguage(),
        bilingual: Boolean(state.bilingual),
      }),
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.error || t('toast.scriptFailed'));
    if (request.signal.aborted) return;
    state.scriptResult = data;
    state.script = deepCopy(data.script);
    state.scriptLanguage = data.meta?.language || state.language;
    state.factChecked = false;
    state.result = null;
    state.job = null;
    state.jobId = null;
    state.jobError = null;
    state.scriptLoading = false;
    state.view = 'script';
    renderStudio();
    requestAnimationFrame(() => focusStudio());
    if (data.meta?.researchError) {
      showToast(t('toast.scriptResearchFailed'), 'info', 4200);
    } else if (data.meta?.translationError || (data.meta?.bilingual && !data.meta?.bilingualApplied)) {
      showToast(t('toast.translationFailed', { msg: data.meta.translationError || '' }), 'info', 5200);
    } else {
      showToast(isRegenerate ? t('toast.scriptRegenerated') : t('toast.scriptGenerated'));
    }
  } catch (err) {
    if (request.signal.aborted) return;
    state.scriptLoading = false;
    if (isRegenerate) {
      setScriptBusy(false);
    } else {
      renderConfig();
    }
    showToast(`${t('toast.scriptFailed')}: ${err.message || ''}`, 'error', 5200);
  } finally {
    if (request === state.scriptRequest) {
      state.scriptRequest = null;
      if (isRegenerate) $('scriptView').inert = false;
    }
  }
}

/* ---------- Render job ---------- */

function stopPolling() {
  if (state.pollTimer) clearInterval(state.pollTimer);
  if (state.elapsedTimer) clearInterval(state.elapsedTimer);
  state.pollTimer = null;
  state.elapsedTimer = null;
  state.polling = false;
  state.reconnecting = false;
}

function updateElapsed() {
  const el = $('progressElapsed');
  if (!el) return;
  const elapsed = state.renderStartedAt ? Date.now() - state.renderStartedAt : 0;
  el.textContent = formatElapsed(elapsed);
}

function rememberActiveJob(id, startedAt) {
  try {
    localStorage.setItem(ACTIVE_JOB_KEY, JSON.stringify({ id, startedAt: startedAt || Date.now() }));
  } catch {
    // ignore storage failure
  }
}

function clearActiveJob() {
  try {
    localStorage.removeItem(ACTIVE_JOB_KEY);
  } catch {
    // ignore
  }
}

async function startRender() {
  if (state.renderingStarting) return;
  const news = currentNews();
  if (!news) {
    showToast(t('toast.selectNews'), 'error');
    return;
  }
  const voiceId = activeVoiceId();
  if (!voiceId) {
    showToast(t('toast.selectVoice'), 'error');
    return;
  }
  if (!state.script) {
    showToast(t('toast.noScript'), 'error');
    return;
  }
  if (!state.factChecked) {
    showToast(t('toast.scriptNeedsFactCheck'), 'error', 3600);
    return;
  }
  collectScriptEdits();

  state.renderingStarting = true;
  $('scriptView').inert = true;
  setScriptBusy(true);
  try {
    const res = await fetch('/api/render', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        news: pickNewsPayload(news),
        platform: state.platform,
        voice: voiceId,
        rate: state.rate,
        script: state.script,
        research: state.scriptResult?.research || [],
        language: state.scriptLanguage || state.language,
        voiceLanguage: voiceLanguage(),
        bilingual: Boolean(state.bilingual),
        brand: state.brand,
        audio: { bgm: state.bgm, sfx: state.sfx },
        factChecked: true,
      }),
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.error || t('toast.renderCreateFailed'));
    state.jobId = data.jobId;
    state.job = data.job || { id: data.jobId, status: 'running', step: 'prepare', progress: 2, logs: [] };
    state.jobError = null;
    state.result = null;
    state.renderStartedAt = Date.now();
    rememberActiveJob(data.jobId, state.renderStartedAt);
    stopSceneAudio();
    stopPreview();
    stopResultVideo();
    state.view = 'rendering';
    renderStudio();
    startPolling();
    loadQueue({ silent: true });
  } catch (err) {
    showToast(`${t('toast.renderCreateFailed')}: ${err.message || ''}`, 'error', 5200);
  } finally {
    state.renderingStarting = false;
    $('scriptView').inert = false;
    if (state.view === 'script') setScriptBusy(false);
    if (state.view === 'config') renderConfig();
  }
}

function startPolling() {
  stopPolling();
  updateElapsed();
  pollJob();
  state.pollTimer = setInterval(pollJob, 1000);
  state.elapsedTimer = setInterval(updateElapsed, 500);
}

async function pollJob() {
  if (state.polling || !state.jobId) return;
  state.polling = true;
  const jobId = state.jobId;
  try {
    const res = await fetch(`/api/jobs/${encodeURIComponent(jobId)}`, { cache: 'no-store', signal: AbortSignal.timeout(15000) });
    if (jobId !== state.jobId) return;
    if (res.status === 404) {
      stopPolling();
      clearActiveJob();
      state.jobId = null;
      state.jobError = t('toast.jobMissing');
      renderRendering();
      return;
    }
    if (!res.ok) throw new Error();
    const data = await res.json();
    if (jobId !== state.jobId) return;
    state.reconnecting = false;
    state.job = data;
    const status = data.status || data.jobStatus;
    if (status === 'done' && data.result) {
      stopPolling();
      clearActiveJob();
      state.jobId = null;
      applyResult(data.result, { fromHistory: !state.selectedNewsId });
      loadHistory();
      loadQueue();
      showToast(t('toast.renderDone'));
      return;
    }
    if (['error', 'cancelled', 'interrupted'].includes(status)) {
      stopPolling();
      clearActiveJob();
      state.jobError =
        data.error ||
        (status === 'cancelled'
          ? t('rendering.cancelledTitle')
          : status === 'interrupted'
            ? t('rendering.interruptedTitle')
            : t('toast.renderFailed'));
      state.job = data;
      if (state.view === 'rendering') renderRendering();
      showToast(state.jobError, status === 'cancelled' ? 'info' : 'error', 4800);
      loadQueue();
      return;
    }
    if (state.view === 'rendering') renderRendering();
  } catch (err) {
    if (jobId !== state.jobId) return;
    state.reconnecting = true;
    if (state.view === 'rendering') renderRendering();
  } finally {
    if (jobId === state.jobId) state.polling = false;
  }
}

function renderRendering() {
  const job = state.job;
  const rawStep = state.jobError ? 'error' : job?.step || 'prepare';
  const step = ['cancelled', 'interrupted'].includes(rawStep) && !state.jobError ? 'error' : rawStep;
  const progress = state.jobError ? Math.max(job?.progress || 0, 2) : job?.progress ?? 4;
  const detail = state.reconnecting ? t('toast.reconnecting') : state.jobError || job?.detail || t('rendering.subDefault');

  const head = $('renderingHead');
  const spinner = $('renderSpinner');
  const errorBox = $('renderError');
  if (step === 'error') {
    head.classList.add('hidden');
    spinner.classList.add('hidden');
    errorBox.classList.remove('hidden');
    const errorTitle = errorBox.querySelector('h4');
    if (errorTitle) {
      const status = job?.status || job?.jobStatus || '';
      errorTitle.textContent =
        status === 'cancelled'
          ? t('rendering.cancelledTitle')
          : status === 'interrupted'
            ? t('rendering.interruptedTitle')
            : t('toast.renderFailed');
    }
    $('renderErrorText').textContent = state.jobError || t('rendering.errorTitle');
  } else {
    head.classList.remove('hidden');
    spinner.classList.remove('hidden');
    errorBox.classList.add('hidden');
    $('renderingTitle').textContent = t(`rendering.steps.${step}`) || t('rendering.steps.prepare');
    $('renderingSub').textContent = detail;
  }

  const cancelBtn = $('cancelRenderBtn');
  if (cancelBtn) {
    const isRunning = job && (job.status === 'running' || job.jobStatus === 'running') && !state.jobError;
    cancelBtn.classList.toggle('hidden', !isRunning);
    cancelBtn.disabled = Boolean(job?.cancelRequested);
    cancelBtn.textContent = job?.cancelRequested ? t('rendering.cancelling') : t('rendering.cancel');
  }
  const retryBtn = $('retryFailedJobBtn');
  if (retryBtn) retryBtn.classList.toggle('hidden', !(state.jobError && state.jobId));

  $('progressFill').setAttribute('aria-valuenow', String(Math.round(progress)));
  $('progressFill').style.width = `${Math.max(0, Math.min(100, progress))}%`;
  $('progressPercent').textContent = `${Math.round(progress)}%`;
  updateElapsed();

  const mappedStep = step === 'audio' ? 'render' : step;
  const activeIndex = STEPS.indexOf(mappedStep === 'finalize' ? 'finalize' : mappedStep === 'done' ? 'done' : mappedStep);
  $('stepsList').querySelectorAll('li').forEach((li, index) => {
    const liStep = li.dataset.step;
    const isDone =
      mappedStep === 'done' ||
      (activeIndex >= 0 && index < activeIndex) ||
      (mappedStep === 'finalize' && liStep !== 'finalize');
    const isActive = !state.jobError && (liStep === mappedStep || (mappedStep === 'render' && liStep === 'render'));
    li.classList.toggle('done', isDone);
    li.classList.toggle('active', isActive && !isDone);
  });

  const logBox = $('logBox');
  const logs = job?.logs || [];
  const signature = `${logs.length}|${logs[logs.length - 1]?.message || ''}|${state.jobError || ''}`;
  if (logBox.dataset.signature !== signature) {
    logBox.dataset.signature = signature;
    logBox.innerHTML = logs
      .map((line) => `<div class="log-line"><b>${esc(formatClock(line.time))}</b>${esc(line.message)}</div>`)
      .join('');
    logBox.scrollTop = logBox.scrollHeight;
  }
}

/* ---------- Result ---------- */

function stopResultVideo() {
  const video = $('resultVideo');
  if (!video) return;
  try {
    video.pause();
  } catch {
    // ignore
  }
}

function normalizeResult(meta) {
  if (!meta) return null;
  const id = meta.id;
  const fallbackBase = id ? `/output/${id}` : '';
  return {
    ...meta,
    language: meta.language || meta.meta?.language || 'en',
    videoUrl: meta.videoUrl || meta.video?.url || `${fallbackBase}/video.mp4`,
    coverUrl: meta.coverUrl ?? meta.video?.coverUrl ?? null,
    downloadUrl: meta.downloadUrl || `${fallbackBase}/video.mp4?download=1`,
    subtitlesUrl: meta.subtitlesUrl || meta.subtitles?.url || meta.video?.subtitlesUrl || `${fallbackBase}/subtitles.srt`,
    publishUrl: meta.publishUrl || meta.video?.publishUrl || `${fallbackBase}/publish.json`,
    bundleUrl: meta.bundleUrl || `${fallbackBase}/bundle.zip`,
    duration: meta.duration ?? meta.video?.duration ?? 0,
    sizeBytes: meta.sizeBytes ?? meta.video?.sizeBytes ?? 0,
    risk: meta.risk || meta.script?.risk || null,
    publish: meta.publish || null,
  };
}

function fallbackVariants(script, language = 'en') {
  const title = String(script.title || '').trim();
  const caption = String(script.caption || '').trim();
  const tags = Array.isArray(script.hashtags) ? script.hashtags.slice() : [];
  const trim = (text, max) => (text.length > max ? text.slice(0, max).trim() : text);
  return {
    xiaohongshu: { title: trim(title, language === 'zh' ? 30 : 90), caption, hashtags: tags.slice(0, 6) },
    douyin: { title: trim(title, language === 'zh' ? 22 : 70), caption: trim(caption, language === 'zh' ? 160 : 280), hashtags: tags.slice(0, 4) },
    youtube: { title: trim(title, 90), caption, hashtags: [...new Set([...tags.slice(0, 4), '#Shorts'])].slice(0, 6) },
  };
}

function resultVariants(result) {
  if (!result) return {};
  const script = result.script || state.script || {};
  const fallback = fallbackVariants(script, result.language || state.language);
  const platforms = result.publish?.platforms || script.variants || {};
  const out = {};
  for (const key of ['xiaohongshu', 'douyin', 'youtube']) {
    const src = platforms[key];
    out[key] = {
      title: src?.title || fallback[key].title,
      caption: src?.caption || fallback[key].caption,
      hashtags: Array.isArray(src?.hashtags) && src.hashtags.length ? src.hashtags : fallback[key].hashtags,
    };
  }
  return out;
}

function renderResultVariants(result) {
  const block = $('variantBlock');
  const tabsEl = $('variantTabs');
  if (!block || !tabsEl || !result) return;
  const variants = resultVariants(result);
  const platforms = ['xiaohongshu', 'douyin', 'youtube'];
  if (!state.resultVariantPlatform || !platforms.includes(state.resultVariantPlatform)) {
    state.resultVariantPlatform = PLATFORM_NAMES[result.platform] ? result.platform : 'xiaohongshu';
  }
  tabsEl.innerHTML = platforms
    .map((key) => `<button type="button" class="variant-tab${state.resultVariantPlatform === key ? ' active' : ''}" data-variant-platform="${key}">${esc(platformName(key))}</button>`)
    .join('');
  const current = variants[state.resultVariantPlatform] || variants.xiaohongshu;
  $('variantTitle').textContent = current.title || '';
  $('variantCaption').textContent = current.caption || '';
  $('variantHashtags').innerHTML = (current.hashtags || [])
    .map((tag) => `<span class="hash-chip">${esc(tag)}</span>`)
    .join('');
}

function renderResult(result) {
  if (!result) return;
  const script = result.script || state.script;
  if (!script) return;

  const video = $('resultVideo');
  if (video.dataset.resultId !== result.id) {
    video.dataset.resultId = result.id;
    video.src = result.videoUrl || result.video?.url || '';
    video.poster = result.coverUrl || '';
    try {
      video.load();
    } catch {
      // ignore
    }
  }

  const scenes = script.scenes?.length || 0;
  const metaParts = [
    platformName(result.platform),
    formatDuration(result.duration ?? result.video?.duration),
    '1080×1920',
    t('result.scenes', { n: scenes }),
    formatBytes(result.sizeBytes ?? result.video?.sizeBytes),
  ];
  if (result.elapsedSeconds) metaParts.push(t('result.elapsed', { n: result.elapsedSeconds }));
  if (result.voice) {
    const voiceName =
      localizeVoice({ id: result.voice.id, name: result.voice.name, desc: result.voice.desc, cloned: result.voice.cloned }, state.language)
        ?.name || result.voice.name;
    if (voiceName) metaParts.push(t('result.voice', { name: voiceName }));
  }
  metaParts.push(result.factChecked ? t('result.factChecked') : t('result.factNotChecked'));
  $('resultMeta').textContent = metaParts.filter(Boolean).join(' · ');

  renderRiskBox($('resultRisk'), result.risk || script.risk || null);

  const downloadVideo = $('downloadVideoBtn');
  downloadVideo.href = result.downloadUrl || `${result.videoUrl}?download=1`;
  downloadVideo.setAttribute('download', `news2frame-${result.id}.mp4`);

  const coverBtn = $('downloadCoverBtn');
  if (result.coverUrl) {
    coverBtn.classList.remove('hidden');
    coverBtn.href = `${result.coverUrl}?download=1`;
    coverBtn.setAttribute('download', `news2frame-${result.id}.jpg`);
  } else {
    coverBtn.classList.add('hidden');
  }

  const srtBtn = $('downloadSrtBtn');
  if (srtBtn && result.subtitlesUrl) {
    srtBtn.href = `${result.subtitlesUrl}?download=1`;
    srtBtn.setAttribute('download', `news2frame-${result.id}.srt`);
  }
  const publishBtn = $('downloadPublishBtn');
  if (publishBtn && result.publishUrl) {
    publishBtn.href = `${result.publishUrl}?download=1`;
    publishBtn.setAttribute('download', `news2frame-${result.id}-publish.json`);
  }
  const bundleBtn = $('downloadBundleBtn');
  if (bundleBtn) {
    bundleBtn.dataset.resultId = result.id || '';
    bundleBtn.disabled = false;
    bundleBtn.textContent = t('result.downloadBundle');
  }

  $('resultCopyTitle').textContent = script.title || '';
  $('resultCaptionText').textContent = script.caption || '';
  $('resultHashtags').innerHTML = (script.hashtags || [])
    .map((tag) => `<span class="hash-chip">${esc(tag)}</span>`)
    .join('');

  renderResultVariants(result);

  $('resultTips').innerHTML = `<b>${esc(t('result.tipsLabel'))}</b>　${esc(script.tips || '—')}`;

  const command = `cd "${result.projectPath || ''}" && npm run dev`;
  $('projectPath').textContent = command;

  const researchDetails = $('researchDetails');
  const research = Array.isArray(result.research) ? result.research : [];
  if (research.length) {
    researchDetails.classList.remove('hidden');
    const sceneRefs = (idx) =>
      (script.scenes || [])
        .map((scene, sceneIndex) => ((scene.refs || []).includes(idx) ? sceneIndex + 1 : null))
        .filter(Boolean);
    $('researchList').innerHTML = research
      .map((item, index) => {
        const url = safeUrl(item.url);
        const title = item.title || item.url || 'Reference';
        const used = Array.isArray(item.usedInScenes) && item.usedInScenes.length ? item.usedInScenes : sceneRefs(index + 1);
        return `<li>${
          url
            ? `<a href="${esc(url)}" target="_blank" rel="noopener noreferrer">${esc(title)}</a>`
            : esc(title)
        }${item.hostname ? ` <span>· ${esc(item.hostname)}</span>` : ''}${
          used.length ? ` <span>· ${esc(t('result.scenesRef', { list: used.join(', ') }))}</span>` : ''
        }</li>`;
      })
      .join('');
  } else {
    researchDetails.classList.add('hidden');
  }
}

function applyResult(meta, { fromHistory = false } = {}) {
  if (state.renderingStarting || (state.view === 'rendering' && !state.jobError && state.jobId)) {
    showToast(t('toast.openHistoryBusy'));
    return;
  }
  const result = normalizeResult(meta);
  if (!result?.script) {
    showToast(t('toast.scriptDataMissing'), 'error');
    return;
  }
  stopPreview();
  stopResultVideo();
  stopPolling();
  clearScriptState();
  state.historySource = fromHistory ? result.news : null;
  if (fromHistory) {
    state.selectedNewsId = null;
    renderNewsList();
  }
  const lang = result.language || state.language;
  state.result = result;
  state.resultVariantPlatform = PLATFORM_NAMES[result.platform] ? result.platform : 'xiaohongshu';
  state.job = null;
  state.jobId = null;
  state.jobError = null;
  state.script = deepCopy(result.script);
  state.scriptLanguage = lang;
  state.voiceLanguage = result.voiceLanguage || lang;
  state.bilingual = Boolean(result.bilingual ?? result.script.scenes.some(scene => scene.narrationAlt));
  state.factChecked = Boolean(result.factChecked);
  state.scriptResult = {
    script: deepCopy(result.script),
    research: result.research || [],
    meta: {
      platform: result.platform,
      platformLabel: result.platformLabel,
      targetDuration: result.duration ? Math.round(result.duration) : undefined,
      sceneCount: result.script.scenes.length,
      language: lang,
    },
  };
  if (result.platform && PLATFORM_NAMES[result.platform]) state.platform = result.platform;
  if (result.voice?.id) state.voiceByLang[state.voiceLanguage] = result.voice.id;
  if (Number.isFinite(Number(result.rate))) state.rate = Math.min(1.2, Math.max(0.8, Number(result.rate)));
  clearActiveJob();
  saveSettings();
  state.view = 'result';
  renderStudio();
  requestAnimationFrame(() => focusStudio());
}

/* ---------- Recent works ---------- */

async function loadHistory() {
  try {
    const res = await fetch('/api/jobs', { cache: 'no-store' });
    const data = await res.json();
    if (!res.ok) return;
    state.history = data.jobs || [];
  } catch {
    state.history = [];
  }
  renderRecent();
}

// The queue polls every few seconds: leave the DOM alone when nothing changed,
// so covers do not reload and buttons keep focus.
function setHtml(el, html) {
  if (el.lastHtml === html) return;
  el.lastHtml = html;
  el.innerHTML = html;
}

function renderRecent() {
  const section = $('recentSection');
  const grid = $('recentGrid');
  if (!state.history.length) {
    section.classList.add('hidden');
    setHtml(grid, '');
    return;
  }
  const visibleHistory = state.history.filter((job) => {
    const status = job.status || job.jobStatus || 'done';
    return status === 'done' && (job.script || job.videoUrl);
  });
  if (!visibleHistory.length) {
    section.classList.add('hidden');
    setHtml(grid, '');
    return;
  }
  section.classList.remove('hidden');
  setHtml(grid, visibleHistory
    .map((job) => {
      const title = job.script?.title || job.news?.title || 'Untitled';
      const cover = job.coverUrl || job.video?.coverUrl || '';
      return `<article class="recent-card" data-result-id="${esc(job.id)}" tabindex="0" role="button">
        <div class="recent-cover-wrap">
          ${cover ? `<img src="${esc(cover)}" alt="${esc(title)} cover" loading="lazy" />` : `<div class="recent-cover-placeholder">News2Frame</div>`}
          <span class="recent-play" aria-hidden="true">▶</span>
        </div>
        <div class="recent-body">
          <div class="recent-platform">
            <span class="plat">${esc(platformName(job.platform))}</span>
            <span>${esc(formatDate(job.createdAt))}</span>
          </div>
          <div class="recent-title">${esc(title)}</div>
        </div>
      </article>`;
    })
    .join(''));
}

/* ---------- LLM leaderboards ---------- */

function boardCatKey(cat) {
  return cat && typeof cat === 'object' ? cat.key || cat.name || '' : String(cat || '');
}

function boardCatLabel(cat) {
  const raw = boardCatKey(cat);
  const key = `board.cat.${String(raw).toLowerCase().replace(/[^a-z0-9]+/g, '_')}`;
  const dict = I18N[state.language] || I18N.zh;
  return dict[key] || I18N.zh[key] || raw;
}

function sourceLabel(id, fallback) {
  const dict = I18N[state.language] || I18N.en;
  return dict[`board.source.${id}`] || I18N.en[`board.source.${id}`] || fallback || id;
}

function renderLeaderboard() {
  const body = $('boardBody');
  const sub = $('boardSub');
  const btn = $('boardRefreshBtn');
  const tabsEl = $('boardTabs');
  const sourceLink = $('boardSourceLink');
  if (!body || !sub || !btn) return;
  btn.disabled = state.boardLoading;
  btn.textContent = state.boardLoading ? t('board.refreshing') : t('board.refresh');

  const sources = Array.isArray(state.boards) ? state.boards : [];
  if (!state.boardSource && sources.length) state.boardSource = sources[0].id;
  let active = sources.find((source) => source.id === state.boardSource) || sources[0] || null;
  if (active && state.boardSource !== active.id) state.boardSource = active.id;
  if (tabsEl) {
    tabsEl.innerHTML = sources
      .map(
        (source) =>
          `<button type="button" class="board-tab${source.id === state.boardSource ? ' active' : ''}${source.ok === false ? ' failed' : ''}" data-board-source="${esc(source.id)}" role="tab" aria-selected="${source.id === state.boardSource}">${esc(sourceLabel(source.id, source.label))}</button>`,
      )
      .join('');
  }
  if (sourceLink) {
    const href = safeUrl(active?.url) || 'https://livebench.ai/';
    sourceLink.href = href;
    sourceLink.textContent = `${sourceLabel(active?.id || 'livebench', active?.label)} ↗`;
  }

  if (state.boardLoading && !sources.length) {
    sub.textContent = t('board.loading');
    body.innerHTML = `<div class="board-empty">${esc(t('board.loading'))}</div>`;
    return;
  }
  if (state.boardError && !sources.length) {
    sub.textContent = t('board.unavailable');
    body.innerHTML = `<div class="board-empty"><strong>${esc(t('board.loadFailed'))}</strong>${esc(state.boardError)}<div style="margin-top:12px"><button type="button" class="secondary-btn" data-board-retry style="display:inline-flex;width:auto;padding:8px 16px">${esc(t('board.retry'))}</button></div></div>`;
    return;
  }
  if (!active) {
    sub.textContent = t('board.unavailable');
    body.innerHTML = `<div class="board-empty">${esc(t('board.noModels'))}</div>`;
    return;
  }
  if (active.ok === false) {
    sub.textContent = active.error || t('board.unavailable');
    body.innerHTML = `<div class="board-empty"><strong>${esc(sourceLabel(active.id, active.label))}</strong>${esc(active.error || t('board.unavailable'))}<div style="margin-top:12px"><button type="button" class="secondary-btn" data-board-retry style="display:inline-flex;width:auto;padding:8px 16px">${esc(t('board.retry'))}</button></div></div>`;
    return;
  }
  const models = Array.isArray(active.models) ? active.models : [];
  const cats = Array.isArray(active.categories) ? active.categories : [];
  sub.textContent = t('board.count', {
    count: models.length,
    release: active.releaseLabel || (active.updatedAt ? formatDate(active.updatedAt) : ''),
  }).trim();
  if (!models.length) {
    body.innerHTML = `<div class="board-empty">${esc(t('board.noModels'))}</div>`;
    return;
  }
  const scoreText = (value) => {
    const n = Number(value);
    return Number.isFinite(n) ? n.toFixed(1) : '—';
  };
  const modelName = (model) => model.model || model.name || model.id || '';
  const modelSub = (model) => [model.org, model.id && model.id !== modelName(model) ? model.id : '', model.license].filter(Boolean).join(' · ');
  const vramStub = cats.map((cat) => {
    const key = boardCatKey(cat);
    return `<th>${esc(boardCatLabel(cat))}</th>`;
  }).join('');
  const rows = models
    .map((model) => {
      const scores = model.scores || {};
      const cells = cats
        .map((cat) => {
          const key = boardCatKey(cat);
          return `<td>${esc(scoreText(scores[key] ?? model.scores?.[cat.key] ?? model.scores?.[cat.name]))}</td>`;
        })
        .join('');
      const subline = modelSub(model);
      return `<tr>
      <td class="board-rank${Number(model.rank) <= 3 ? ' top' : ''}">${esc(model.rank)}</td>
      <td class="board-model"><div class="board-model-name">${esc(modelName(model))}</div>${subline ? `<div class="board-model-id">${esc(subline)}</div>` : ''}</td>
      <td><span class="board-overall">${esc(scoreText(model.overall))}</span></td>
      ${cells}
    </tr>`;
    })
    .join('');
  let html = `<div class="board-scroll"><table class="board-table">
    <thead><tr>
      <th class="board-rank">${esc(t('board.colRank'))}</th>
      <th class="board-model-col">${esc(t('board.colModel'))}</th>
      <th>${esc(t('board.colOverall'))}</th>
      ${vramStub}
    </tr></thead>
    <tbody>${rows}</tbody>
  </table></div>`;
  const history = Array.isArray(active.history) ? active.history : [];
  if (history.length) {
    const maxScore = Math.max(...history.map((item) => Number(item.topScore) || 0), 1);
    html += `<div class="board-history"><h4>${esc(t('board.historyTitle'))}</h4>${history
      .map((item) => {
        const pct = Math.max(4, Math.round(((Number(item.topScore) || 0) / maxScore) * 100));
        return `<div class="board-history-row">
          <span>${esc(item.label || '')}</span>
          <div class="board-history-bar" title="${esc(item.topModel || '')}"><span style="width:${pct}%"></span></div>
          <span>${esc(scoreText(item.topScore))} · ${esc(item.topModel || '')}</span>
        </div>`;
      })
      .join('')}</div>`;
  }
  body.innerHTML = html;
}

async function loadLeaderboard({ force = false } = {}) {
  state.boardLoading = true;
  state.boardError = null;
  renderLeaderboard();
  try {
    const res = await fetch(`/api/leaderboards${force ? '?refresh=1' : ''}`, { cache: 'no-store' });
    const data = await res.json();
    if (!res.ok) throw new Error(data.error || 'Failed to load leaderboards');
    state.boards = Array.isArray(data.sources) ? data.sources : [];
    if (!state.boards.some((source) => source.id === state.boardSource) && state.boards[0]) {
      state.boardSource = state.boards[0].id;
    }
    if (force) showToast(t('toast.boardRefreshed'));
  } catch (err) {
    state.boardError = err.message || 'Failed to load leaderboards';
    if (force) showToast(t('toast.boardRefreshFailed', { msg: state.boardError }), 'error', 4200);
  } finally {
    state.boardLoading = false;
    renderLeaderboard();
  }
}

Object.assign(I18N.en, {
  'scene.toneLabel': 'Emotion / tone guidance',
  'scene.toneHint': 'optional, passed to TTS instruction',
  'scene.tonePlaceholder': 'e.g. calm, serious, energetic...',
  'scene.rateLabel': 'Scene speed',
  'scene.rateHint': 'blank = global {rate}',
  'scene.previewTts': 'Audition scene',
  'scene.rerecordTts': 'Re-record scene',
  'scene.voiceLoading': 'Synthesizing scene voice…',
  'scene.voicePlaying': 'Playing scene voice',
  'scene.voiceFailed': 'Scene preview failed: {msg}',
});
Object.assign(I18N.zh, {
  'scene.toneLabel': '情绪 / 语气指导',
  'scene.toneHint': '可选，传给 TTS 的 instruction',
  'scene.tonePlaceholder': '例如：平静、严肃、有活力…',
  'scene.rateLabel': '本段语速',
  'scene.rateHint': '留空使用全局 {rate}',
  'scene.previewTts': '试听本段',
  'scene.rerecordTts': '重录本段',
  'scene.voiceLoading': '正在合成该段配音…',
  'scene.voicePlaying': '正在播放该段配音',
  'scene.voiceFailed': '本段试听失败：{msg}',
});

/* ---------- Open model info ---------- */

function modelIdFromNews(item) {
  if (!item) return '';
  const url = String(item.url || '');
  const direct = url.match(/^https?:\/\/huggingface\.co\/([^/?#]+\/[^/?#]+)\/?(?:[?#].*)?$/i);
  if (direct) return decodeURIComponent(direct[1]);
  if (item.sourceId === 'hftrend') {
    const fromTitle = String(item.title || '').match(/^(.+?) is trending on Hugging Face$/i);
    if (fromTitle) return fromTitle[1].trim();
  }
  const any = url.match(/huggingface\.co\/([^/?#]+\/[^/?#]+)/i);
  return any ? decodeURIComponent(any[1]) : '';
}

async function fetchJsonSafe(url, options = {}) {
  try {
    const res = await fetch(url, options);
    let data = null;
    try {
      data = await res.json();
    } catch {
      data = null;
    }
    return { ok: res.ok, status: res.status, data: data || {} };
  } catch (err) {
    return { ok: false, status: 0, data: { error: err?.message || 'Network error' } };
  }
}

function metaItem(label, value) {
  return `<div class="model-meta-item"><span>${esc(label)}</span><b>${esc(value || t('model.unknown'))}</b></div>`;
}

function modelInfoHtml(info, { compact = false } = {}) {
  if (!info) return '';
  const unknown = t('model.unknown');
  const params = info.paramsLabel || (Number(info.params) ? `${(Number(info.params) / 1e9).toFixed(1)}B` : unknown);
  const license = info.license || unknown;
  const context = info.contextLength ? `${Number(info.contextLength).toLocaleString()} tokens` : unknown;
  const quantizations = Array.isArray(info.quantizations) ? info.quantizations : [];
  const vram = Array.isArray(info.vramEstimates) ? info.vramEstimates : [];
  const ggufFiles = Array.isArray(info.gguf?.files) ? info.gguf.files : [];
  const tags = (Array.isArray(info.tags) ? info.tags : [])
    .filter((tag) => typeof tag === 'string' && !tag.startsWith('license:') && !tag.startsWith('base_model:'))
    .slice(0, 10);
  const trend = Array.isArray(info.downloadTrend) ? info.downloadTrend.filter((point) => Number.isFinite(Number(point?.downloads))) : [];
  let trendHtml = `<div class="settings-help">${esc(t('model.trendEmpty'))}</div>`;
  if (trend.length >= 2) {
    const values = trend.map((point) => Number(point.downloads) || 0);
    const min = Math.min(...values);
    const max = Math.max(...values);
    const span = max - min || 1;
    const points = values
      .map((value, index) => `${((index / (values.length - 1)) * 100).toFixed(1)},${(40 - ((value - min) / span) * 32).toFixed(1)}`)
      .join(' ');
    const first = trend[0];
    const last = trend[trend.length - 1];
    trendHtml = `<svg viewBox="0 0 100 42" preserveAspectRatio="none" style="width:100%;height:48px;display:block" aria-hidden="true">
        <polyline fill="none" stroke="var(--accent)" stroke-width="1.8" stroke-linejoin="round" stroke-linecap="round" points="${points}" />
      </svg>
      <div class="settings-help">${esc(formatCompact(first.downloads))} (${esc(formatDate(first.at))}) → ${esc(formatCompact(last.downloads))} (${esc(formatDate(last.at))}) · ${trend.length} snapshots</div>`;
  }
  const vramChips = vram
    .map((item) => `<span class="model-tag">${esc(item.quantization || '')} ${esc(item.label || '')}</span>`)
    .join('');
  const quantChips = quantizations
    .map((item) => {
      const label = typeof item === 'string' ? item : `${item.quantization || item.format || 'GGUF'}${item.sizeLabel ? ` · ${item.sizeLabel}` : item.size ? ` · ${formatBytes(item.size)}` : ''}`;
      return `<span class="model-tag">${esc(label)}</span>`;
    })
    .join('');
  const tagChips = tags.map((tag) => `<span class="model-tag">${esc(tag)}</span>`).join('');
  const baseModels = Array.isArray(info.baseModels) && info.baseModels.length ? info.baseModels.join(', ') : '';
  const ggufLine = ggufFiles.length
    ? `<div class="settings-help">${esc(t('model.ggufFiles'))}: ${esc(ggufFiles.slice(0, compact ? 2 : 4).map((file) => `${file.file} (${file.sizeLabel || formatBytes(file.size)})`).join(', '))}</div>`
    : '';
  return `<div class="model-card${compact ? ' compact' : ''}">
    <h4><a href="https://huggingface.co/${esc(info.id)}" target="_blank" rel="noopener noreferrer">${esc(info.id)} ↗</a></h4>
    <div class="model-meta-grid">
      ${metaItem(t('model.params'), params)}
      ${metaItem(t('model.license'), license)}
      ${metaItem(t('model.context'), context)}
      ${metaItem(t('model.downloads'), formatCompact(info.downloads))}
      ${metaItem(t('model.likes'), formatCompact(info.likes))}
      ${metaItem(t('model.pipeline'), info.pipelineTag || unknown)}
      ${baseModels ? metaItem(t('model.baseModel'), baseModels) : ''}
      ${info.createdAt ? metaItem(t('model.created'), formatDate(info.createdAt)) : ''}
    </div>
    ${vramChips ? `<div class="model-vram-row"><strong style="font-size:12px">${esc(t('model.vram'))}:</strong>${vramChips}</div>` : ''}
    ${quantChips ? `<div class="model-vram-row"><strong style="font-size:12px">${esc(t('model.quantization'))}:</strong>${quantChips}</div>` : ''}
    ${ggufLine}
    ${tagChips ? `<div class="model-tags">${tagChips}</div>` : ''}
    ${compact ? '' : `<div class="settings-help" style="margin-top:10px"><strong>${esc(t('model.trendTitle'))}</strong></div>${trendHtml}`}
  </div>`;
}

async function fetchModelInfo(modelId, { force = false } = {}) {
  if (!modelId) throw new Error(t('model.error'));
  const key = modelId;
  if (!force && state.modelInfoCache[key]) return state.modelInfoCache[key];
  state.modelInfoLoading = key;
  state.modelInfoError = null;
  try {
    const result = await fetchJsonSafe(`/api/model-info?model=${encodeURIComponent(modelId)}${force ? '&refresh=1' : ''}`, { cache: 'no-store' });
    if (!result.ok) throw new Error(result.data.error || t('model.error'));
    state.modelInfoCache[key] = result.data;
    return result.data;
  } catch (err) {
    state.modelInfoError = err.message || t('model.error');
    throw err;
  } finally {
    if (state.modelInfoLoading === key) state.modelInfoLoading = null;
  }
}

function syncModelCardForSelected() {
  const card = $('modelInfoCard');
  if (!card) return;
  const item = selectedNews();
  const modelId = modelIdFromNews(item);
  if (!modelId) {
    state.modelNewsId = null;
    card.classList.add('hidden');
    card.innerHTML = '';
    return;
  }
  card.classList.remove('hidden');
  const cached = state.modelInfoCache[modelId];
  if (cached) {
    card.innerHTML = modelInfoHtml(cached, { compact: true });
    return;
  }
  if (state.modelNewsId === modelId && state.modelInfoLoading === modelId) {
    card.innerHTML = `<div class="settings-help">${esc(t('model.loading'))}</div>`;
    return;
  }
  state.modelNewsId = modelId;
  card.innerHTML = `<div class="settings-help">${esc(t('model.loading'))}</div>`;
  fetchModelInfo(modelId)
    .then((info) => {
      if (state.modelNewsId !== modelId) return;
      card.innerHTML = modelInfoHtml(info, { compact: true });
    })
    .catch((err) => {
      if (state.modelNewsId !== modelId) return;
      card.innerHTML = `<div class="settings-help">${esc(t('model.error'))}: ${esc(err.message || '')}</div>`;
    });
}

function populateTrendingSelect() {
  const select = $('modelTrendingSelect');
  if (!select) return;
  const models = state.modelTrending || [];
  if (!models.length) {
    select.innerHTML = `<option value="">${esc(t('model.empty'))}</option>`;
    return;
  }
  if (!state.modelPanelId || !models.some((model) => model.id === state.modelPanelId)) {
    state.modelPanelId = models[0].id;
  }
  select.innerHTML = models
    .map((model) => `<option value="${esc(model.id)}"${model.id === state.modelPanelId ? ' selected' : ''}>${esc(model.id)}</option>`)
    .join('');
}

function renderModelSection() {
  populateTrendingSelect();
  const body = $('modelCardBody');
  if (!body) return;
  const id = state.modelPanelId;
  if (!id) {
    body.innerHTML = `<div class="board-empty">${esc(t('model.empty'))}</div>`;
    return;
  }
  const cached = state.modelInfoCache[id];
  if (cached && !state.modelPanelLoading) {
    body.innerHTML = modelInfoHtml(cached, { compact: false });
    return;
  }
  if (state.modelPanelLoading || state.modelInfoLoading === id) {
    body.innerHTML = `<div class="board-empty">${esc(t('model.loading'))}</div>`;
    return;
  }
  if (state.modelInfoError) {
    body.innerHTML = `<div class="board-empty"><strong>${esc(t('model.error'))}</strong>${esc(state.modelInfoError)}</div>`;
    return;
  }
  body.innerHTML = `<div class="board-empty">${esc(t('model.empty'))}</div>`;
}

async function loadModelInfoForPanel(modelId, { force = false } = {}) {
  if (!modelId) return;
  state.modelPanelId = modelId;
  state.modelPanelLoading = true;
  state.modelInfoError = null;
  renderModelSection();
  try {
    await fetchModelInfo(modelId, { force });
  } catch {
    // state.modelInfoError set in fetchModelInfo
  } finally {
    state.modelPanelLoading = false;
    renderModelSection();
  }
}

async function loadTrendingModels({ force = false } = {}) {
  const result = await fetchJsonSafe(`/api/models/trending${force ? '?refresh=1' : ''}`, { cache: 'no-store' });
  if (!result.ok) return;
  state.modelTrending = Array.isArray(result.data.models) ? result.data.models : [];
  populateTrendingSelect();
  renderModelSection();
  if (state.modelPanelId && !state.modelInfoCache[state.modelPanelId]) {
    loadModelInfoForPanel(state.modelPanelId);
  }
}

/* ---------- Queue, batches & automation ---------- */

function queueStatusLabel(status) {
  const map = {
    running: 'queue.running',
    rendering: 'queue.rendering',
    pending: 'queue.pending',
    done: 'queue.done',
    partial: 'queue.partial',
    error: 'queue.error',
    cancelled: 'queue.cancelledStatus',
    interrupted: 'queue.interrupted',
  };
  return t(map[status] || 'queue.pending');
}

function triggerLabel(trigger) {
  return t(trigger === 'schedule' ? 'queue.trigger.schedule' : 'queue.trigger.manual');
}

function renderQueue() {
  const statusEl = $('automationStatus');
  const batchesEl = $('batchList');
  const jobsEl = $('jobQueueList');
  if (!statusEl || !batchesEl || !jobsEl) return;
  const auto = state.automation;
  if (!auto) {
    statusEl.textContent = state.queueLoading ? t('board.loading') : '';
  } else {
    const parts = [];
    if (auto.enabled) {
      parts.push(
        t('queue.autoOn', {
          time: auto.time || '—',
          next: auto.nextRun ? formatDate(auto.nextRun) : '—',
        }),
      );
    } else {
      parts.push(t('queue.autoOff'));
    }
    if (auto.lastRunAt) parts.push(t('queue.lastRun', { time: formatDate(auto.lastRunAt) }));
    if (Array.isArray(auto.activeBatches) && auto.activeBatches.length) {
      parts.push(t('queue.active', { n: auto.activeBatches.length }));
    }
    if (auto.lastError) parts.push(t('queue.lastError', { msg: auto.lastError }));
    statusEl.textContent = parts.join(' · ');
  }

  const batches = state.batches || [];
  if (!batches.length) {
    setHtml(batchesEl, `<div class="queue-empty">${esc(state.queueLoading ? t('board.loading') : t('queue.noBatches'))}</div>`);
  } else {
    setHtml(batchesEl, batches
      .map((batch) => {
        const batchStatus = batch.status || 'running';
        const items = Array.isArray(batch.items) ? batch.items : [];
        const cancelBtn =
          batchStatus === 'running'
            ? `<button type="button" class="secondary-btn small" data-batch-cancel="${esc(batch.id)}">${esc(t('queue.cancel'))}</button>`
            : '';
        const itemRows = items
          .map((item) => {
            const status = item.status || 'pending';
            const openBtn =
              status === 'done' && item.jobId
                ? `<button type="button" class="mini-btn" data-open-job="${esc(item.jobId)}">${esc(t('queue.open'))}</button>`
                : '';
            const retryBtn =
              ['error', 'cancelled'].includes(status) && item.jobId
                ? `<button type="button" class="mini-btn" data-retry-job="${esc(item.jobId)}">${esc(t('queue.retry'))}</button>`
                : '';
            const err = item.error ? ` <span style="color:var(--muted)">· ${esc(item.error)}</span>` : '';
            return `<div class="batch-item-row">
              <span class="status-pill ${esc(status)}">${esc(queueStatusLabel(status))}</span>
              <span>${esc(item.title || item.newsId || '—')}</span>
              ${openBtn}${retryBtn}${err}
            </div>`;
          })
          .join('');
        return `<div class="batch-card">
          <div class="batch-head">
            <div>
              <div class="batch-title">${esc(t('queue.batch', { n: items.length }))} <span class="status-pill ${esc(batchStatus)}">${esc(queueStatusLabel(batchStatus))}</span></div>
              <div class="batch-meta">${esc(triggerLabel(batch.trigger))} · ${esc(formatDate(batch.createdAt))}${
                batch.config?.platform ? ` · ${esc(platformName(batch.config.platform))}` : ''
              }${batch.config?.duration ? ` · ${esc(batch.config.duration)}s` : ''}${batch.error ? ` · ${esc(batch.error)}` : ''}</div>
            </div>
            <div class="queue-job-actions">${cancelBtn}</div>
          </div>
          <div class="batch-items">${itemRows}</div>
        </div>`;
      })
      .join(''));
  }

  const jobs = state.queueJobs || [];
  if (!jobs.length) {
    setHtml(jobsEl, `<div class="queue-empty">${esc(state.queueLoading ? t('board.loading') : t('queue.noJobs'))}</div>`);
    return;
  }
  setHtml(jobsEl, jobs
    .slice(0, 16)
    .map((job) => {
      const status = job.jobStatus || job.status || 'done';
      const title = job.script?.title || job.news?.title || job.id;
      const progressValue = Number(job.progress);
      const progressText = Number.isFinite(progressValue) ? ` · ${Math.round(progressValue)}%` : '';
      const detail = job.error || job.detail || '';
      const actions = [];
      if (status === 'running') {
        actions.push(`<button type="button" class="secondary-btn small" data-cancel-job="${esc(job.id)}">${esc(t('queue.cancelJob'))}</button>`);
      }
      if (['error', 'cancelled', 'interrupted'].includes(status)) {
        actions.push(`<button type="button" class="secondary-btn small" data-retry-job="${esc(job.id)}">${esc(t('queue.retry'))}</button>`);
      }
      if (status === 'done' && (job.script || job.videoUrl)) {
        actions.push(`<button type="button" class="mini-btn" data-open-job="${esc(job.id)}">${esc(t('queue.open'))}</button>`);
      }
      const logs = Array.isArray(job.logs) ? job.logs.filter((line) => line?.message) : [];
      const lastLogs = logs.slice(-2).map((line) => `<div>${esc(line.message)}</div>`).join('');
      return `<div class="queue-job-card">
        <div class="queue-job-head">
          <div class="queue-job-title">${esc(title)}</div>
          <span class="status-pill ${esc(status)}">${esc(queueStatusLabel(status))}</span>
        </div>
        <div class="queue-job-meta">${esc(job.id)} · ${esc(platformName(job.platform))} · ${esc(formatDate(job.createdAt))}${esc(progressText)}${
          job.step ? ` · ${esc(job.step)}` : ''
        }${detail ? ` · ${esc(detail)}` : ''}</div>
        ${lastLogs ? `<div class="queue-job-logs">${lastLogs}</div>` : ''}
        ${actions.length ? `<div class="queue-job-actions">${actions.join('')}</div>` : ''}
      </div>`;
    })
    .join(''));
}

async function loadQueue({ silent = false, force = false } = {}) {
  if (state.queueRefreshing) return;
  state.queueRefreshing = true;
  if (!silent) {
    state.queueLoading = true;
    renderQueue();
  }
  try {
    const [jobsResult, batchesResult, autoResult] = await Promise.all([
      fetchJsonSafe('/api/jobs?limit=30', { cache: 'no-store' }),
      fetchJsonSafe('/api/batches?limit=15', { cache: 'no-store' }),
      fetchJsonSafe('/api/automation', { cache: 'no-store' }),
    ]);
    if (jobsResult.ok) {
      state.queueJobs = jobsResult.data.jobs || [];
      state.history = jobsResult.data.jobs || [];
    }
    if (batchesResult.ok) state.batches = batchesResult.data.batches || [];
    if (autoResult.ok) state.automation = autoResult.data;
  } catch {
    // ignore transient queue errors
  } finally {
    state.queueRefreshing = false;
    state.queueLoading = false;
    renderRecent();
    renderQueue();
  }
}

async function openJobResult(jobId) {
  if (!jobId) return;
  const result = await fetchJsonSafe(`/api/jobs/${encodeURIComponent(jobId)}`, { cache: 'no-store' });
  if (!result.ok) {
    showToast(result.data.error || t('toast.pollFailed'), 'error');
    return;
  }
  const data = result.data;
  const status = data.status || data.jobStatus;
  if (status !== 'done') {
    showToast(queueStatusLabel(status), 'info');
    return;
  }
  const meta = data.result || data;
  if (!meta?.script) {
    showToast(t('toast.scriptDataMissing'), 'error');
    return;
  }
  applyResult(meta, { fromHistory: true });
}

async function retryJobById(jobId) {
  if (!jobId || state.renderingStarting) return;
  if (state.view === 'rendering' && !state.jobError) return showToast(t('toast.videoRendering'));
  state.renderingStarting = true;
  const result = await fetchJsonSafe(`/api/jobs/${encodeURIComponent(jobId)}/retry`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: '{}',
  });
  state.renderingStarting = false;
  if (!result.ok) {
    showToast(result.data.error || t('toast.renderCreateFailed'), 'error', 4800);
    return;
  }
  const { jobId: newId, job } = result.data;
  stopPolling();
  stopResultVideo();
  clearScriptState();
  state.historySource = null;
  state.selectedNewsId = null;
  state.jobId = newId;
  state.job = job || { id: newId, status: 'running', step: 'prepare', progress: 2, logs: [] };
  state.jobError = null;
  state.result = null;
  state.renderStartedAt = Date.now();
  rememberActiveJob(newId, state.renderStartedAt);
  state.view = 'rendering';
  renderStudio();
  startPolling();
  showToast(t('queue.retryStarted'), 'info', 3200);
  loadQueue({ silent: true });
}

async function cancelJobById(jobId) {
  if (!jobId) return;
  const result = await fetchJsonSafe(`/api/jobs/${encodeURIComponent(jobId)}/cancel`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: '{}',
  });
  if (!result.ok) {
    showToast(result.data.error || t('toast.pollFailed'), 'error');
    return;
  }
  showToast(t('queue.jobCancelled'));
  await loadQueue({ silent: true });
  if (state.jobId === jobId) pollJob();
}

async function cancelBatchById(batchId) {
  if (!batchId) return;
  const result = await fetchJsonSafe(`/api/batches/${encodeURIComponent(batchId)}/cancel`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: '{}',
  });
  if (!result.ok) {
    showToast(result.data.error || t('toast.pollFailed'), 'error');
    return;
  }
  showToast(t('queue.cancelled'));
  await loadQueue({ silent: true });
}


Object.assign(I18N.en, {
  'settings.cloneFileRequired': 'Choose a reference audio file first',
  'settings.cloneFail': 'Clone failed: {msg}',
  'settings.cleanupFail': 'Cleanup failed: {msg}',
  'settings.ollamaFound': 'Found {count} Ollama models — pick one',
  'settings.saveFail': 'Save failed: {msg}',
  'settings.testError': 'Request failed: {error}',
});
Object.assign(I18N.zh, {
  'settings.cloneFileRequired': '请先选择参考音频文件',
  'settings.cloneFail': '克隆失败：{msg}',
  'settings.cleanupFail': '清理失败：{msg}',
  'settings.ollamaFound': '找到 {count} 个 Ollama 模型，请选择',
  'settings.saveFail': '保存失败：{msg}',
  'settings.testError': '请求失败：{error}',
});
/* ---------- Settings modal ---------- */

function sortedProviders(list) {
  return (Array.isArray(list) ? list.slice() : []).sort(
    (a, b) => Number(a.id === 'bailian') - Number(b.id === 'bailian') || String(a.label || '').localeCompare(String(b.label || '')),
  );
}

function providerSpec(kind, providerId) {
  const list = sortedProviders(kind === 'llm' ? state.remote?.llmProviders : state.remote?.ttsProviders);
  return list.find((item) => item.id === providerId) || {};
}

function providerOptionsHtml(kind, selected) {
  return sortedProviders(kind === 'llm' ? state.remote?.llmProviders : state.remote?.ttsProviders)
    .map((item) => `<option value="${esc(item.id)}"${item.id === selected ? ' selected' : ''}>${esc(item.label)}</option>`)
    .join('');
}

function makeSettingsDraft(settings) {
  const s = settings || {};
  const llm = s.llm || {};
  const tts = s.tts || {};
  return {
    llm: {
      provider: llm.provider || llm.effectiveProvider || 'bailian',
      model: llm.model || '',
      baseUrl: llm.baseUrl || '',
      apiKey: '',
      clearKey: false,
      searchProvider: llm.searchProvider || 'auto',
      openRouterSiteUrl: llm.openRouterSiteUrl || '',
      openRouterTitle: llm.openRouterTitle || '',
      anthropicVersion: llm.anthropicVersion || '',
      anthropicBeta: llm.anthropicBeta || '',
    },
    tools: { ...(s.tools || {}) },
    tts: {
      provider: tts.provider || tts.effectiveProvider || 'bailian',
      model: tts.model || '',
      baseUrl: tts.baseUrl || '',
      apiKey: '',
      clearKey: false,
      fallbackProvider: tts.fallbackProvider || '',
      fallbackVoice: tts.fallbackVoice || '',
      piperBin: tts.piperBin || '',
      piperModel: tts.piperModel || '',
      fishModel: tts.fishModel || '',
    },
    brand: { ...(s.brand || state.brand) },
    audio: { ...(s.audio || { bgm: 'tech-pulse', sfx: true, bgmVolume: 0.18 }) },
    automation: { ...(s.automation || {}) },
    outputs: { ...(s.outputs || { keep: 12 }) },
  };
}

function keyAvailability(kind, providerId) {
  const settings = state.remote?.settings;
  const map = kind === 'llm' ? settings?.llm?.keyAvailability : settings?.tts?.keyAvailability;
  return map?.[providerId] || {};
}

function keyPlaceholder(kind, providerId) {
  const spec = providerSpec(kind, providerId);
  const avail = keyAvailability(kind, providerId);
  if (!spec.needsKey && !spec.apiKeyEnv) return t('settings.keyNotNeeded');
  if (avail.saved) return t('settings.keySavedSaved');
  if (avail.env) return t('settings.keySavedEnv', { env: avail.envName });
  return spec.needsKey ? t('settings.keyNone') : t('settings.keyOptional');
}

function settingsModelPlaceholder(kind, providerId) {
  const spec = providerSpec(kind, providerId);
  const model = spec.defaultModel || (providerId === 'bailian' ? 'CLI default' : '');
  return model ? t('settings.modelPlaceholder', { model }) : t('settings.model');
}

function settingsBaseUrlPlaceholder(kind, providerId) {
  const spec = providerSpec(kind, providerId);
  return spec.defaultBaseUrl ? t('settings.baseUrlPlaceholder', { url: spec.defaultBaseUrl }) : t('settings.baseUrl');
}

function updateTestResultEl() {
  const el = $('testLlmResult');
  if (!el) return;
  const r = state.settingsTestResult;
  el.textContent = r?.text || '';
  el.className = `settings-test-result${r?.type === 'ok' ? ' ok' : r?.type === 'fail' ? ' fail' : ''}`;
}

function updateSettingsFooter() {
  const btn = $('settingsSaveBtn');
  if (btn) {
    btn.disabled = Boolean(state.settingsBusy) || !state.settingsDraft;
    btn.textContent = state.settingsBusy ? t('settings.saving') : t('settings.save');
  }
  const status = $('settingsStatus');
  if (status) {
    status.textContent = state.settingsStatus || t('settings.saveHint');
    status.classList.toggle('error', Boolean(state.settingsStatusError));
  }
}

function renderSettingsTabHtml() {
  const draft = state.settingsDraft;
  const remote = state.remote;
  if (!draft || !remote) return `<div class="board-empty">${esc(t('board.loading'))}</div>`;
  const tab = state.settingsTab;

  if (tab === 'llm') {
    const d = draft.llm;
    const spec = providerSpec('llm', d.provider);
    const avail = keyAvailability('llm', d.provider);
    const searches = Array.isArray(remote.meta?.searchProviders) && remote.meta.searchProviders.length
      ? remote.meta.searchProviders
      : ['auto', 'none', 'bailian', 'openai', 'anthropic', 'openrouter'];
    const searchOptions = searches
      .map((id) => `<option value="${esc(id)}"${d.searchProvider === id ? ' selected' : ''}>${esc(t(`settings.search.${id}`))}</option>`)
      .join('');
    const keyHint = keyPlaceholder('llm', d.provider);
    const clearRow = avail.saved
      ? `<label class="check-row" for="llmClearKey"><input type="checkbox" id="llmClearKey"${d.clearKey ? ' checked' : ''} /><span>${esc(t('settings.clearKey'))}</span></label>`
      : '';
    const providerExtras = d.provider === 'openrouter'
      ? `<div class="settings-grid">
          <label class="settings-field">${esc(t('settings.openRouterSiteUrl'))}
            <input id="llmOpenRouterSiteUrl" type="text" value="${esc(d.openRouterSiteUrl || '')}" placeholder="http://localhost:8787" autocomplete="off" />
          </label>
          <label class="settings-field">${esc(t('settings.openRouterTitle'))}
            <input id="llmOpenRouterTitle" type="text" value="${esc(d.openRouterTitle || '')}" placeholder="News2Frame" autocomplete="off" />
          </label>
        </div>`
      : d.provider === 'anthropic'
        ? `<div class="settings-grid">
            <label class="settings-field">${esc(t('settings.anthropicVersion'))}
              <input id="llmAnthropicVersion" type="text" value="${esc(d.anthropicVersion || '')}" placeholder="2023-06-01" autocomplete="off" />
            </label>
            <label class="settings-field">${esc(t('settings.anthropicBeta'))}
              <input id="llmAnthropicBeta" type="text" value="${esc(d.anthropicBeta || '')}" placeholder="optional" autocomplete="off" />
            </label>
          </div>`
        : '';
    const ollamaSelect = d.provider === 'ollama' && state.ollamaModels.length
      ? `<div class="settings-inline"><select id="ollamaModelSelect"><option value="">${esc(t('settings.ollamaPick'))}</option>${state.ollamaModels
          .map((model) => `<option value="${esc(model.id)}"${model.id === d.model ? ' selected' : ''}>${esc(model.name || model.id)}</option>`)
          .join('')}</select></div>`
      : '';
    return `<div class="settings-section">
      <p class="settings-help">${esc(t('settings.llmHelp'))}</p>
      <div class="settings-grid">
        <label class="settings-field">${esc(t('settings.provider'))}
          <select id="llmProvider">${providerOptionsHtml('llm', d.provider)}</select>
        </label>
        <label class="settings-field">${esc(t('settings.model'))}
          <input id="llmModel" type="text" value="${esc(d.model)}" placeholder="${esc(settingsModelPlaceholder('llm', d.provider))}" autocomplete="off" />
        </label>
        <label class="settings-field">${esc(t('settings.baseUrl'))}
          <input id="llmBaseUrl" type="text" value="${esc(d.baseUrl)}" placeholder="${esc(settingsBaseUrlPlaceholder('llm', d.provider))}" autocomplete="off" />
        </label>
        <label class="settings-field">${esc(t('settings.apiKey'))} <span class="settings-help">${esc(keyHint)}</span>
          <input id="llmApiKey" type="password" value="${esc(d.apiKey)}" placeholder="${esc(keyHint)}" autocomplete="new-password" />
        </label>
        <label class="settings-field">${esc(t('settings.searchProvider'))}
          <select id="llmSearchProvider">${searchOptions}</select>
        </label>
      </div>
      ${providerExtras}
      ${clearRow}
      <div class="settings-inline">
        <button type="button" class="secondary-btn small" id="testLlmBtn">${esc(t('settings.testConnection'))}</button>
        ${d.provider === 'ollama' ? `<button type="button" class="secondary-btn small" id="ollamaFetchBtn">${esc(t('settings.ollamaFetch'))}</button>` : ''}
      </div>
      ${ollamaSelect}
      <div id="testLlmResult" class="settings-test-result${state.settingsTestResult?.type === 'ok' ? ' ok' : state.settingsTestResult?.type === 'fail' ? ' fail' : ''}">${esc(state.settingsTestResult?.text || '')}</div>
      <p class="settings-help">${spec.apiKeyEnv ? `ENV: ${esc(spec.apiKeyEnv)} · ` : ''}${esc(t('settings.keyStatus', { source: avail.saved ? 'saved' : avail.env ? 'env' : spec.needsKey ? 'none' : 'optional' }))}</p>
    </div>`;
  }

  if (tab === 'tts') {
    const d = draft.tts;
    const spec = providerSpec('tts', d.provider);
    const avail = keyAvailability('tts', d.provider);
    const fallbackOptions = `<option value="">${esc(t('settings.fallbackProviderNone'))}</option>${sortedProviders(remote.ttsProviders)
      .filter((item) => item.id !== d.provider)
      .map((item) => `<option value="${esc(item.id)}"${d.fallbackProvider === item.id ? ' selected' : ''}>${esc(item.label)}</option>`)
      .join('')}`;
    const keyHint = keyPlaceholder('tts', d.provider);
    const clearRow = avail.saved
      ? `<label class="check-row" for="ttsClearKey"><input type="checkbox" id="ttsClearKey"${d.clearKey ? ' checked' : ''} /><span>${esc(t('settings.clearKey'))}</span></label>`
      : '';
    return `<div class="settings-section">
      <p class="settings-help">${esc(t('settings.ttsHelp'))}</p>
      <div class="settings-grid">
        <label class="settings-field">${esc(t('settings.provider'))}
          <select id="ttsProvider">${providerOptionsHtml('tts', d.provider)}</select>
        </label>
        <label class="settings-field">${esc(t('settings.model'))}
          <input id="ttsModel" type="text" value="${esc(d.model)}" placeholder="${esc(settingsModelPlaceholder('tts', d.provider))}" autocomplete="off" />
        </label>
        <label class="settings-field">${esc(t('settings.baseUrl'))}
          <input id="ttsBaseUrl" type="text" value="${esc(d.baseUrl)}" placeholder="${esc(settingsBaseUrlPlaceholder('tts', d.provider))}" autocomplete="off" />
        </label>
        <label class="settings-field">${esc(t('settings.apiKey'))} <span class="settings-help">${esc(keyHint)}</span>
          <input id="ttsApiKey" type="password" value="${esc(d.apiKey)}" placeholder="${esc(keyHint)}" autocomplete="new-password" />
        </label>
        <label class="settings-field">${esc(t('settings.fallbackProvider'))}
          <select id="ttsFallbackProvider">${fallbackOptions}</select>
        </label>
        <label class="settings-field">${esc(t('settings.fallbackVoice'))}
          <input id="ttsFallbackVoice" type="text" value="${esc(d.fallbackVoice)}" placeholder="${esc(t('settings.fallbackVoicePh'))}" autocomplete="off" />
        </label>
        <label class="settings-field">${esc(t('settings.fishModel'))}
          <input id="ttsFishModel" type="text" value="${esc(d.fishModel)}" placeholder="s1" autocomplete="off" />
        </label>
        <label class="settings-field">${esc(t('settings.piperBin'))}
          <input id="ttsPiperBin" type="text" value="${esc(d.piperBin)}" placeholder="piper" autocomplete="off" />
        </label>
        <label class="settings-field">${esc(t('settings.piperModel'))}
          <input id="ttsPiperModel" type="text" value="${esc(d.piperModel)}" placeholder="${esc(t('settings.piperPathPh'))}" autocomplete="off" />
        </label>
      </div>
      ${clearRow}
      <div class="settings-inline">
        <span class="settings-help">${spec.apiKeyEnv ? `ENV: ${esc(spec.apiKeyEnv)} · ` : ''}${esc(t('settings.keyStatus', { source: avail.saved ? 'saved' : avail.env ? 'env' : spec.needsKey ? 'none' : 'n/a' }))}${spec.clone ? '' : ` · clone unavailable`}</span>
      </div>
      <div class="settings-section" style="margin-top:6px">
        <h4>${esc(t('settings.cloneTitle'))}</h4>
        <p class="settings-help">${esc(t('settings.cloneHint'))}</p>
        <div class="settings-grid">
          <label class="settings-field">${esc(t('settings.cloneName'))}
            <input id="cloneName" type="text" maxlength="60" autocomplete="off" />
          </label>
          <label class="settings-field">${esc(t('settings.cloneLanguage'))}
            <select id="cloneLanguage">
              <option value="en">English</option>
              <option value="zh">中文</option>
            </select>
          </label>
          <label class="settings-field">${esc(t('settings.cloneFile'))}
            <input id="cloneFile" type="file" accept="audio/*,.mp3,.wav,.m4a,.ogg,.webm,.flac" />
          </label>
          <label class="settings-field">${esc(t('settings.cloneDesc'))}
            <input id="cloneDesc" type="text" maxlength="120" autocomplete="off" />
          </label>
        </div>
        <div class="settings-inline">
          <button type="button" class="secondary-btn small" id="ttsCloneBtn">${esc(t('settings.cloneButton'))}</button>
        </div>
        <div id="cloneStatus" class="settings-test-result${state.cloneStatusError ? ' fail' : state.cloneStatus ? ' ok' : ''}">${esc(state.cloneStatus || '')}</div>
      </div>
    </div>`;
  }

  if (tab === 'brand') {
    const b = draft.brand;
    return `<div class="settings-section">
      <p class="settings-help">${esc(t('settings.brandHelp'))}</p>
      <div class="settings-grid">
        <div class="settings-field">${esc(t('settings.accentColor'))}
          <div class="color-row">
            <input type="color" id="brandAccentPicker" value="${esc(b.accentColor || '#ff3b5c')}" aria-label="${esc(t('settings.accentColor'))}" />
            <input id="brandAccent" type="text" value="${esc(b.accentColor || '')}" placeholder="${esc(t('settings.colorPh'))}" autocomplete="off" />
          </div>
        </div>
        <div class="settings-field">${esc(t('settings.secondaryColor'))}
          <div class="color-row">
            <input type="color" id="brandSecondaryPicker" value="${esc(b.secondaryColor || '#ff8a3d')}" aria-label="${esc(t('settings.secondaryColor'))}" />
            <input id="brandSecondary" type="text" value="${esc(b.secondaryColor || '')}" placeholder="${esc(t('settings.colorPh'))}" autocomplete="off" />
          </div>
        </div>
        <label class="settings-field">${esc(t('settings.logoText'))}
          <input id="brandLogoText" type="text" maxlength="40" value="${esc(b.logoText || '')}" autocomplete="off" />
        </label>
        <label class="settings-field">${esc(t('settings.watermark'))}
          <input id="brandWatermark" type="text" maxlength="60" value="${esc(b.watermark || '')}" placeholder="${esc(t('settings.watermarkPh'))}" autocomplete="off" />
        </label>
        <label class="settings-field">${esc(t('settings.font'))}
          <select id="brandFont">
            <option value="sans"${b.font !== 'serif' ? ' selected' : ''}>${esc(t('settings.font.sans'))}</option>
            <option value="serif"${b.font === 'serif' ? ' selected' : ''}>${esc(t('settings.font.serif'))}</option>
          </select>
        </label>
      </div>
    </div>`;
  }

  if (tab === 'audio') {
    const a = draft.audio;
    const bgms = ['none', 'tech-pulse', 'calm-pad', 'minimal-beat'];
    return `<div class="settings-section">
      <p class="settings-help">${esc(t('settings.audioHelp'))}</p>
      <div class="settings-grid">
        <label class="settings-field">${esc(t('settings.bgm'))}
          <select id="setAudioBgm">${bgms
            .map((id) => `<option value="${id}"${a.bgm === id ? ' selected' : ''}>${esc(t(id === 'none' ? 'audio.none' : id === 'tech-pulse' ? 'audio.techPulse' : id === 'calm-pad' ? 'audio.calmPad' : 'audio.minimalBeat'))}</option>`)
            .join('')}</select>
        </label>
        <label class="settings-field">${esc(t('settings.bgmVolume'))}
          <input id="setAudioVolume" type="number" min="0.05" max="0.45" step="0.01" value="${esc(a.bgmVolume ?? 0.18)}" />
        </label>
      </div>
      <label class="check-row" for="setAudioSfx"><input type="checkbox" id="setAudioSfx"${a.sfx !== false ? ' checked' : ''} /><span>${esc(t('settings.sfx'))}</span></label>
    </div>`;
  }

  if (tab === 'automation') {
    const a = draft.automation || {};
    const cats = Array.isArray(remote.meta?.topicCategories) ? remote.meta.topicCategories : ['open', 'local', 'benchmark', 'ai', 'hardware', 'software', 'business', 'science'];
    const selectedCats = Array.isArray(a.categories) ? a.categories : [];
    const categoryChecks = cats
      .map((cat) => `<label><input type="checkbox" data-settings-category value="${esc(cat)}"${selectedCats.includes(cat) ? ' checked' : ''} />${esc(t(`category.${cat}`) || cat)}</label>`)
      .join('');
    const voiceOptions = [`<option value="">${esc(t('settings.voiceAuto'))}</option>`]
      .concat(
        state.voices.map((voice) => {
          const name = localizeVoice(voice, state.language)?.name || voice.name || voice.id;
          return `<option value="${esc(voice.id)}"${a.voice === voice.id ? ' selected' : ''}>${esc(name)}${voice.cloned ? ` (${esc(t('voice.cloned'))})` : ''}</option>`;
        }),
      );
    if (a.voice && !state.voices.some((voice) => voice.id === a.voice)) {
      voiceOptions.push(`<option value="${esc(a.voice)}" selected>${esc(a.voice)}</option>`);
    }
    const platforms = Object.entries(PLATFORM_NAMES)
      .map(([id, names]) => `<option value="${id}"${a.platform === id ? ' selected' : ''}>${esc(names[state.language] || names.en)}</option>`)
      .join('');
    const durations = [30, 45, 60].map((n) => `<option value="${n}"${Number(a.duration) === n ? ' selected' : ''}>${n}s</option>`).join('');
    const bgmOptions = ['none', 'tech-pulse', 'calm-pad', 'minimal-beat']
      .map((id) => `<option value="${id}"${a.bgm === id ? ' selected' : ''}>${esc(t(id === 'none' ? 'audio.none' : id === 'tech-pulse' ? 'audio.techPulse' : id === 'calm-pad' ? 'audio.calmPad' : 'audio.minimalBeat'))}</option>`)
      .join('');
    return `<div class="settings-section">
      <p class="settings-help">${esc(t('settings.automationHelp'))}</p>
      <label class="check-row" for="autoEnabled"><input type="checkbox" id="autoEnabled"${a.enabled ? ' checked' : ''} /><span>${esc(t('settings.enabled'))}</span></label>
      <div class="settings-grid">
        <label class="settings-field">${esc(t('settings.time'))}
          <input id="autoTime" type="time" value="${esc(a.time || '08:00')}" />
        </label>
        <label class="settings-field">${esc(t('settings.count'))}
          <input id="autoCount" type="number" min="1" max="10" step="1" value="${esc(a.count ?? 3)}" />
        </label>
        <label class="settings-field">${esc(t('settings.minScore'))}
          <input id="autoMinScore" type="number" min="0" max="100" step="1" value="${esc(a.minScore ?? 55)}" />
        </label>
        <label class="settings-field">${esc(t('settings.keywords'))}
          <input id="autoKeywords" type="text" value="${esc(a.keywords || '')}" placeholder="${esc(t('settings.keywordsPh'))}" autocomplete="off" />
        </label>
      </div>
      <div class="settings-field">${esc(t('settings.categories'))}
        <div class="settings-checks">${categoryChecks}</div>
      </div>
      <div class="settings-grid">
        <label class="settings-field">${esc(t('settings.platform'))}<select id="autoPlatform">${platforms}</select></label>
        <label class="settings-field">${esc(t('settings.duration'))}<select id="autoDuration">${durations}</select></label>
        <label class="settings-field">${esc(t('settings.language'))}
          <select id="autoLanguage">
            <option value="en"${a.language === 'en' ? ' selected' : ''}>English</option>
            <option value="zh"${a.language === 'zh' ? ' selected' : ''}>中文</option>
          </select>
        </label>
        <label class="settings-field">${esc(t('settings.voiceLanguage'))}
          <select id="autoVoiceLanguage">
            <option value="en"${a.voiceLanguage === 'en' ? ' selected' : ''}>English</option>
            <option value="zh"${a.voiceLanguage === 'zh' ? ' selected' : ''}>中文</option>
          </select>
        </label>
        <label class="settings-field">${esc(t('settings.voice'))}<select id="autoVoice">${voiceOptions.join('')}</select></label>
        <label class="settings-field">${esc(t('settings.rate'))}
          <input id="autoRate" type="number" min="0.7" max="1.4" step="0.05" value="${esc(a.rate ?? 1)}" />
        </label>
        <label class="settings-field">${esc(t('settings.bgm'))}<select id="autoBgm">${bgmOptions}</select></label>
      </div>
      <label class="check-row" for="autoBilingual"><input type="checkbox" id="autoBilingual"${a.bilingual ? ' checked' : ''} /><span>${esc(t('settings.bilingual'))}</span></label>
      <label class="check-row" for="autoSfx"><input type="checkbox" id="autoSfx"${a.sfx !== false ? ' checked' : ''} /><span>${esc(t('settings.sfx'))}</span></label>
      <label class="settings-field">${esc(t('settings.extra'))}
        <textarea id="autoExtra" rows="2" maxlength="300">${esc(a.extra || '')}</textarea>
      </label>
    </div>`;
  }

  if (tab === 'tools') {
    const tools = draft.tools || {};
    const metas = Array.isArray(remote.meta?.tools) && remote.meta.tools.length
      ? remote.meta.tools
      : [
          { id: 'blBin', env: 'BL_BIN', default: 'bl' },
          { id: 'hyperframesBin', env: 'HYPERFRAMES_BIN', default: 'hyperframes' },
          { id: 'ffmpegBin', env: 'FFMPEG_BIN', default: 'ffmpeg' },
          { id: 'ffprobeBin', env: 'FFPROBE_BIN', default: 'ffprobe' },
          { id: 'edgeTtsBin', env: 'EDGE_TTS_BIN', default: 'edge-tts' },
          { id: 'pythonBin', env: 'PYTHON_BIN', default: 'python3' },
        ];
    return `<div class="settings-section">
      <p class="settings-help">${esc(t('settings.toolsHelp'))}</p>
      <div class="settings-grid">
        ${metas
          .map(
            (tool) => `<label class="settings-field">${esc(t(`settings.tool.${tool.id}`) || tool.id)}
              <input id="tool-${esc(tool.id)}" type="text" value="${esc(tools[tool.id] || '')}" placeholder="${esc(tool.default)} · ENV: ${esc(tool.env)}" autocomplete="off" />
            </label>`,
          )
          .join('')}
      </div>
    </div>`;
  }

  if (tab === 'storage') {
    const info = state.storageInfo;
    const summary = info
      ? t('settings.storeInfo', {
          count: info.outputsCount ?? 0,
          outputs: formatBytes(info.outputsBytes),
          data: formatBytes(info.dataBytes),
        })
      : t('board.loading');
    return `<div class="settings-section">
      <p class="settings-help">${esc(t('settings.storageHelp'))}</p>
      <div class="settings-section">
        <p class="settings-help" id="storageSummary">${esc(summary)}</p>
        <div class="settings-grid">
          <label class="settings-field">${esc(t('settings.keep'))}
            <input id="outputsKeep" type="number" min="1" max="200" step="1" value="${esc(draft.outputs?.keep ?? 12)}" />
          </label>
          <label class="settings-field">${esc(t('settings.concurrency'))}
            <input id="outputsConcurrency" type="number" min="1" max="4" step="1" value="${esc(draft.outputs?.concurrency || '')}" placeholder="1 · ENV: NEWS2FRAME_RENDER_CONCURRENCY" />
          </label>
        </div>
        <div class="settings-inline">
          <button type="button" class="secondary-btn small" id="settingsCleanupBtn">${esc(t('settings.cleanup'))}</button>
        </div>
        <div id="cleanupResult" class="settings-test-result${state.cleanupError ? ' fail' : state.cleanupResult ? ' ok' : ''}">${esc(state.cleanupResult || '')}</div>
      </div>
    </div>`;
  }

  return '';
}

function renderSettingsModal() {
  const modal = $('settingsModal');
  if (!modal) return;
  if (!state.settingsOpen) {
    modal.classList.add('hidden');
    return;
  }
  modal.classList.remove('hidden');
  const tabs = ['llm', 'tts', 'brand', 'audio', 'automation', 'tools', 'storage'];
  const tabsEl = $('settingsTabs');
  if (tabsEl) {
    tabsEl.innerHTML = tabs
      .map(
        (tab) =>
          `<button type="button" class="settings-tab${state.settingsTab === tab ? ' active' : ''}" data-settings-tab="${tab}">${esc(t(`settings.tabs.${tab}`))}</button>`,
      )
      .join('');
  }
  const body = $('settingsBody');
  if (body) body.innerHTML = state.settingsDraft && state.remote ? renderSettingsTabHtml() : `<div class="board-empty">${esc(t('board.loading'))}</div>`;
  updateSettingsFooter();
}

function collectSettingsTab() {
  const draft = state.settingsDraft;
  if (!draft) return;
  const val = (id) => $(id)?.value ?? '';
  const checked = (id) => Boolean($(id)?.checked);
  if (state.settingsTab === 'llm') {
    draft.llm.provider = val('llmProvider') || draft.llm.provider;
    draft.llm.model = val('llmModel').trim();
    draft.llm.baseUrl = val('llmBaseUrl').trim();
    draft.llm.apiKey = val('llmApiKey');
    draft.llm.clearKey = checked('llmClearKey');
    draft.llm.searchProvider = val('llmSearchProvider') || 'auto';
    if ($('llmOpenRouterSiteUrl')) draft.llm.openRouterSiteUrl = val('llmOpenRouterSiteUrl').trim();
    if ($('llmOpenRouterTitle')) draft.llm.openRouterTitle = val('llmOpenRouterTitle').trim();
    if ($('llmAnthropicVersion')) draft.llm.anthropicVersion = val('llmAnthropicVersion').trim();
    if ($('llmAnthropicBeta')) draft.llm.anthropicBeta = val('llmAnthropicBeta').trim();
  } else if (state.settingsTab === 'tts') {
    draft.tts.provider = val('ttsProvider') || draft.tts.provider;
    draft.tts.model = val('ttsModel').trim();
    draft.tts.baseUrl = val('ttsBaseUrl').trim();
    draft.tts.apiKey = val('ttsApiKey');
    draft.tts.clearKey = checked('ttsClearKey');
    draft.tts.fallbackProvider = val('ttsFallbackProvider');
    draft.tts.fallbackVoice = val('ttsFallbackVoice').trim();
    draft.tts.fishModel = val('ttsFishModel').trim();
    draft.tts.piperBin = val('ttsPiperBin').trim();
    draft.tts.piperModel = val('ttsPiperModel').trim();
  } else if (state.settingsTab === 'brand') {
    draft.brand.accentColor = val('brandAccent').trim();
    draft.brand.secondaryColor = val('brandSecondary').trim();
    draft.brand.logoText = val('brandLogoText').trim() || 'News2Frame';
    draft.brand.watermark = val('brandWatermark').trim();
    draft.brand.font = val('brandFont') || 'sans';
  } else if (state.settingsTab === 'audio') {
    draft.audio.bgm = val('setAudioBgm') || draft.audio.bgm;
    draft.audio.sfx = checked('setAudioSfx');
    const vol = Number(val('setAudioVolume'));
    if (Number.isFinite(vol)) draft.audio.bgmVolume = Math.min(0.45, Math.max(0.05, Math.round(vol * 100) / 100));
  } else if (state.settingsTab === 'automation') {
    draft.automation.enabled = checked('autoEnabled');
    draft.automation.time = val('autoTime') || draft.automation.time || '08:00';
    const count = Number(val('autoCount'));
    if (Number.isFinite(count)) draft.automation.count = Math.min(10, Math.max(1, Math.round(count)));
    const minScore = Number(val('autoMinScore'));
    if (Number.isFinite(minScore)) draft.automation.minScore = Math.min(100, Math.max(0, Math.round(minScore)));
    draft.automation.categories = [...document.querySelectorAll('#settingsBody [data-settings-category]:checked')].map((el) => el.value);
    draft.automation.keywords = val('autoKeywords').trim();
    draft.automation.platform = val('autoPlatform') || draft.automation.platform || 'xiaohongshu';
    draft.automation.duration = Number(val('autoDuration')) || draft.automation.duration || 45;
    draft.automation.language = val('autoLanguage') || draft.automation.language || 'en';
    draft.automation.voiceLanguage = val('autoVoiceLanguage') || draft.automation.voiceLanguage || 'en';
    draft.automation.voice = val('autoVoice');
    const rate = Number(val('autoRate'));
    if (Number.isFinite(rate)) draft.automation.rate = Math.min(1.4, Math.max(0.7, Math.round(rate * 100) / 100));
    draft.automation.bilingual = checked('autoBilingual');
    draft.automation.bgm = val('autoBgm') || draft.automation.bgm || 'tech-pulse';
    draft.automation.sfx = checked('autoSfx');
    draft.automation.extra = val('autoExtra').trim();
  } else if (state.settingsTab === 'tools') {
    const metas = Array.isArray(state.remote?.meta?.tools) ? state.remote.meta.tools : [];
    for (const tool of metas) {
      if ($(`tool-${tool.id}`)) draft.tools[tool.id] = val(`tool-${tool.id}`).trim();
    }
  } else if (state.settingsTab === 'storage') {
    const keep = Number(val('outputsKeep'));
    if (Number.isFinite(keep)) draft.outputs.keep = Math.min(200, Math.max(1, Math.round(keep)));
    const concurrency = Number(val('outputsConcurrency'));
    draft.outputs.concurrency = concurrency > 0 ? Math.min(4, Math.round(concurrency)) : 0;
  }
}

function resetProviderDraft(kind, nextProvider) {
  const draft = state.settingsDraft;
  if (!draft) return;
  const map = kind === 'llm' ? state.remote?.settings?.llm : state.remote?.settings?.tts;
  const target = draft[kind];
  const cache = target.pending ??= new Map();
  cache.set(target.provider, {
    model: target.model, baseUrl: target.baseUrl, apiKey: target.apiKey, clearKey: target.clearKey,
  });
  target.provider = nextProvider;
  if (cache.has(nextProvider)) {
    Object.assign(target, cache.get(nextProvider));
    return;
  }
  target.model = map?.modelByProvider?.[nextProvider] || '';
  target.baseUrl = map?.baseUrlByProvider?.[nextProvider] || '';
  target.apiKey = '';
  target.clearKey = false;
}

function handleSettingsInput(event) {
  if (!state.settingsOpen || !state.settingsDraft) return;
  const target = event.target;
  const id = target.id;
  if (target.tagName === 'SELECT' || target.type === 'checkbox' || target.type === 'file' || target.tagName === 'BUTTON') return;
  if (id === 'brandAccent' && $('brandAccentPicker')) {
    $('brandAccentPicker').value = /^#[0-9a-fA-F]{6}$/.test(target.value.trim()) ? target.value.trim() : '#ff3b5c';
  } else if (id === 'brandAccentPicker' && $('brandAccent')) {
    $('brandAccent').value = target.value;
  } else if (id === 'brandSecondary' && $('brandSecondaryPicker')) {
    $('brandSecondaryPicker').value = /^#[0-9a-fA-F]{6}$/.test(target.value.trim()) ? target.value.trim() : '#ff8a3d';
  } else if (id === 'brandSecondaryPicker' && $('brandSecondary')) {
    $('brandSecondary').value = target.value;
  }
  collectSettingsTab();
  if (!['cloneName', 'cloneDesc', 'autoKeywords'].includes(id)) {
    state.settingsTestResult = null;
    updateTestResultEl();
  }
  state.settingsStatus = '';
  updateSettingsFooter();
}

function handleSettingsChange(event) {
  if (!state.settingsOpen || !state.settingsDraft) return;
  const target = event.target;
  const id = target.id;
  if (id === 'settingsBody' || target === $('settingsBody')) return;
  if (state.settingsTab === 'llm' && id === 'llmProvider' && target.value !== state.settingsDraft.llm.provider) {
    resetProviderDraft('llm', target.value);
    state.settingsTestResult = null;
    state.ollamaModels = [];
    renderSettingsModal();
    return;
  }
  if (state.settingsTab === 'tts' && id === 'ttsProvider' && target.value !== state.settingsDraft.tts.provider) {
    resetProviderDraft('tts', target.value);
    state.settingsTestResult = null;
    renderSettingsModal();
    return;
  }
  if (id === 'ollamaModelSelect') {
    collectSettingsTab();
    if (target.value) {
      state.settingsDraft.llm.model = target.value;
      if ($('llmModel')) $('llmModel').value = target.value;
    }
    state.settingsTestResult = null;
    updateTestResultEl();
    return;
  }
  if (id === 'cloneFile') return;
  collectSettingsTab();
  state.settingsTestResult = null;
  updateTestResultEl();
  state.settingsStatus = '';
  updateSettingsFooter();
}

async function testLlmFromSettings() {
  if (!state.settingsDraft) return;
  collectSettingsTab();
  const d = state.settingsDraft.llm;
  const btn = $('testLlmBtn');
  if (btn) {
    btn.disabled = true;
    btn.textContent = t('settings.testing');
  }
  const pending = state.settingsTestResult = { type: 'info', text: t('settings.testing') };
  updateTestResultEl();
  const llm = {
    provider: d.provider, model: d.model, baseUrl: d.baseUrl, searchProvider: d.searchProvider,
    openRouterSiteUrl: d.openRouterSiteUrl, openRouterTitle: d.openRouterTitle,
    anthropicVersion: d.anthropicVersion, anthropicBeta: d.anthropicBeta,
  };
  if (d.clearKey) llm.apiKey = null;
  else if (d.apiKey) llm.apiKey = d.apiKey;
  const result = await fetchJsonSafe('/api/llm/test', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ llm }),
  });
  if (btn) {
    btn.disabled = false;
    btn.textContent = t('settings.testConnection');
  }
  if (state.settingsTestResult !== pending) return;
  if (result.status === 0) {
    state.settingsTestResult = { type: 'fail', text: t('settings.testError', { error: result.data.error || 'network error' }) };
  } else if (result.ok && result.data.ok) {
    state.settingsTestResult = {
      type: 'ok',
      text: t('settings.testOk', {
        provider: result.data.label || result.data.provider || '',
        model: result.data.model || '—',
        latency: result.data.latencyMs ?? '—',
      }),
    };
  } else {
    state.settingsTestResult = {
      type: 'fail',
      text: t('settings.testFail', { error: result.data.error || 'Unknown error' }),
    };
  }
  updateTestResultEl();
}

async function fetchOllamaFromSettings() {
  if (!state.settingsDraft) return;
  collectSettingsTab();
  const btn = $('ollamaFetchBtn');
  if (btn) {
    btn.disabled = true;
    btn.textContent = t('settings.ollamaFetching');
  }
  state.settingsTestResult = { type: 'info', text: t('settings.ollamaFetching') };
  updateTestResultEl();
  const result = await fetchJsonSafe('/api/ollama/models', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ baseUrl: state.settingsDraft.llm.baseUrl || '' }),
  });
  if (result.ok && Array.isArray(result.data.models) && result.data.models.length) {
    state.ollamaModels = result.data.models;
    state.settingsTestResult = { type: 'ok', text: t('settings.ollamaFound', { count: result.data.models.length }) };
    renderSettingsModal();
  } else {
    state.ollamaModels = [];
    state.settingsTestResult = {
      type: 'fail',
      text: `${t('settings.ollamaNone')}${result.data.error ? ` (${result.data.error})` : ''}`,
    };
    if (btn) {
      btn.disabled = false;
      btn.textContent = t('settings.ollamaFetch');
    }
    updateTestResultEl();
  }
}

function setCloneStatus(text, isError) {
  state.cloneStatus = text;
  state.cloneStatusError = Boolean(isError);
  const el = $('cloneStatus');
  if (el) {
    el.textContent = text;
    el.className = `settings-test-result${isError ? ' fail' : ' ok'}`;
  }
}

async function cloneVoiceFromSettings() {
  if (!state.settingsDraft) return;
  collectSettingsTab();
  const file = $('cloneFile')?.files?.[0];
  const name = ($('cloneName')?.value || '').trim();
  const description = ($('cloneDesc')?.value || '').trim();
  const language = $('cloneLanguage')?.value === 'zh' ? 'zh' : 'en';
  const provider = state.settingsDraft.tts.provider;
  if (!file) {
    setCloneStatus(t('settings.cloneFileRequired'), true);
    return;
  }
  const btn = $('ttsCloneBtn');
  if (btn) {
    btn.disabled = true;
    btn.textContent = t('settings.cloning');
  }
  setCloneStatus(t('settings.cloning'), false);
  try {
    const dataUrl = await new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => resolve(String(reader.result || ''));
      reader.onerror = () => reject(new Error('Could not read the audio file'));
      reader.readAsDataURL(file);
    });
    const result = await fetchJsonSafe('/api/voices/clone', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        name: name || 'Cloned voice',
        audio: dataUrl,
        filename: file.name,
        mime: file.type,
        description,
        language,
        provider,
      }),
    });
    if (!result.ok) throw new Error(result.data.error || 'Clone failed');
    setCloneStatus(t('settings.cloneOk', { name: result.data.voice?.name || name || 'Cloned voice' }), false);
    if ($('cloneName')) $('cloneName').value = '';
    if ($('cloneFile')) $('cloneFile').value = '';
    if ($('cloneDesc')) $('cloneDesc').value = '';
    await loadVoices({ force: true });
  } catch (err) {
    setCloneStatus(t('settings.cloneFail', { msg: err.message || '' }), true);
  } finally {
    if (btn) {
      btn.disabled = false;
      btn.textContent = t('settings.cloneButton');
    }
  }
}

async function cleanupFromSettings() {
  if (!state.settingsDraft) return;
  collectSettingsTab();
  const btn = $('settingsCleanupBtn');
  if (btn) {
    btn.disabled = true;
    btn.textContent = t('settings.cleaning');
  }
  state.cleanupError = false;
  state.cleanupResult = t('settings.cleaning');
  const el = $('cleanupResult');
  if (el) {
    el.textContent = state.cleanupResult;
    el.className = 'settings-test-result';
  }
  const result = await fetchJsonSafe('/api/cleanup', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ keep: state.settingsDraft.outputs?.keep ?? 12 }),
  });
  if (result.ok) {
    state.cleanupResult = t('settings.cleanupOk', {
      n: Array.isArray(result.data.removed) ? result.data.removed.length : 0,
      size: result.data.freedBytes ? formatBytes(result.data.freedBytes) : '0 MB',
    });
    if (result.data.storage) state.storageInfo = result.data.storage;
    state.cleanupError = false;
    await loadQueue({ silent: true });
  } else {
    state.cleanupResult = t('settings.cleanupFail', { msg: result.data.error || '' });
    state.cleanupError = true;
  }
  if (btn) {
    btn.disabled = false;
    btn.textContent = t('settings.cleanup');
  }
  renderSettingsModal();
}

async function saveSettingsModal() {
  if (!state.settingsDraft || state.settingsBusy) return;
  collectSettingsTab();
  const d = state.settingsDraft;
  state.settingsBusy = true;
  $('settingsBody').inert = true;
  $('settingsTabs').inert = true;
  state.settingsStatus = t('settings.saving');
  state.settingsStatusError = false;
  updateSettingsFooter();
  const patch = {
    llm: {
      provider: d.llm.provider,
      model: d.llm.model,
      baseUrl: d.llm.baseUrl,
      searchProvider: d.llm.searchProvider,
      openRouterSiteUrl: d.llm.openRouterSiteUrl,
      openRouterTitle: d.llm.openRouterTitle,
      anthropicVersion: d.llm.anthropicVersion,
      anthropicBeta: d.llm.anthropicBeta,
    },
    tts: {
      provider: d.tts.provider,
      model: d.tts.model,
      baseUrl: d.tts.baseUrl,
      fallbackProvider: d.tts.fallbackProvider,
      fallbackVoice: d.tts.fallbackVoice,
      piperBin: d.tts.piperBin,
      piperModel: d.tts.piperModel,
      fishModel: d.tts.fishModel,
    },
    brand: d.brand,
    audio: d.audio,
    automation: d.automation,
    outputs: d.outputs,
    tools: d.tools,
  };
  if (d.llm.clearKey) patch.llm.apiKey = null;
  else if (d.llm.apiKey) patch.llm.apiKey = d.llm.apiKey;
  if (d.tts.clearKey) patch.tts.apiKey = null;
  else if (d.tts.apiKey) patch.tts.apiKey = d.tts.apiKey;
  try {
    const res = await fetch('/api/settings', {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(patch),
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.error || 'Save failed');
    state.remote = data;
    state.settingsDraft = makeSettingsDraft(data.settings);
    state.settingsDirty = false;
    state.brand = { ...state.brand, ...data.settings.brand };
    state.bgm = data.settings.audio?.bgm || state.bgm;
    state.sfx = data.settings.audio?.sfx !== false;
    saveSettings();
    state.settingsStatus = t('settings.saved');
    state.settingsStatusError = false;
    state.settingsTestResult = null;
    state.ollamaModels = [];
    state.cloneStatus = '';
    showToast(t('toast.settingsSaved'));
    renderSettingsModal();
    renderConfig();
    loadVoices({ force: false });
    loadQueue({ silent: true });
  } catch (err) {
    state.settingsStatus = t('settings.saveFail', { msg: err.message || '' });
    state.settingsStatusError = true;
    updateSettingsFooter();
    showToast(state.settingsStatus, 'error', 4800);
  } finally {
    state.settingsBusy = false;
    $('settingsBody').inert = false;
    $('settingsTabs').inert = false;
    updateSettingsFooter();
  }
}

async function openSettings(tab = 'llm') {
  if (state.settingsOpen) return;
  state.settingsOpener = document.activeElement;
  const request = state.settingsRequest = Symbol();
  state.settingsOpen = true;
  state.settingsTab = tab;
  state.settingsStatus = '';
  state.settingsStatusError = false;
  state.settingsTestResult = null;
  state.ollamaModels = [];
  state.cloneStatus = '';
  state.cloneStatusError = false;
  state.cleanupResult = '';
  state.cleanupError = false;
  state.settingsDirty = false;
  document.body.style.overflow = 'hidden';
  renderSettingsModal();
  $('settingsCloseBtn').focus();
  for (const el of document.querySelectorAll('body > header, body > main')) el.inert = true;
  try {
    const [settingsResult, storageResult] = await Promise.all([
      fetchJsonSafe('/api/settings', { cache: 'no-store' }),
      fetchJsonSafe('/api/storage', { cache: 'no-store' }),
    ]);
    if (state.settingsRequest !== request) return;
    if (!settingsResult.ok) throw new Error(settingsResult.data.error || 'Settings failed');
    state.remote = settingsResult.data;
    if (storageResult.ok) state.storageInfo = storageResult.data;
    state.brand = { ...state.brand, ...settingsResult.data.settings.brand };
    state.settingsDraft = makeSettingsDraft(settingsResult.data.settings);
    if (!state.voices.length) loadVoices();
    if (state.settingsOpen) renderSettingsModal();
  } catch (err) {
    if (state.settingsRequest !== request) return;
    state.settingsStatus = t('settings.loadFail', { msg: err.message || '' });
    state.settingsStatusError = true;
    updateSettingsFooter();
  }
}

function closeSettings() {
  if (state.settingsBusy) return;
  if (state.settingsDirty && !window.confirm(t('settings.discard'))) return;
  state.settingsDirty = false;
  state.settingsRequest = null;
  $('settingsBody').replaceChildren();
  state.settingsOpen = false;
  state.settingsDraft = null;
  state.settingsTestResult = null;
  state.ollamaModels = [];
  state.cloneStatus = '';
  state.settingsStatus = '';
  state.settingsBusy = false;
  document.body.style.overflow = '';
  const modal = $('settingsModal');
  if (modal) modal.classList.add('hidden');
  for (const el of document.querySelectorAll('body > header, body > main')) el.inert = false;
  state.settingsOpener?.focus();
  renderConfig();
  renderLeaderboard();
  renderModelSection();
  renderQueue();
}

async function loadRemoteSettings() {
  const result = await fetchJsonSafe('/api/settings', { cache: 'no-store' });
  if (!result.ok) return;
  state.remote = result.data;
  if (!state.localAudio && result.data.settings?.audio) {
    state.bgm = result.data.settings.audio.bgm;
    state.sfx = result.data.settings.audio.sfx;
  }
  if (result.data.settings?.brand) state.brand = { ...state.brand, ...result.data.settings.brand };
  saveSettings();
  renderConfig();
}

/* ---------- Event binding ---------- */

function bindEvents() {
  $('refreshNewsBtn').addEventListener('click', () => loadNews({ force: true }));

  $('boardRefreshBtn').addEventListener('click', () => loadLeaderboard({ force: true }));
  $('boardBody').addEventListener('click', (event) => {
    if (event.target.closest('[data-board-retry]')) loadLeaderboard();
  });
  $('boardTabs').addEventListener('click', (event) => {
    const tab = event.target.closest('[data-board-source]');
    if (!tab) return;
    state.boardSource = tab.dataset.boardSource;
    renderLeaderboard();
  });

  $('langSwitch').addEventListener('click', (event) => {
    const btn = event.target.closest('[data-lang]');
    if (btn) setLanguage(btn.dataset.lang);
  });

  $('newsList').addEventListener('click', (event) => {
    const retry = event.target.closest('[data-retry-news]');
    if (retry) {
      loadNews();
      return;
    }
    const link = event.target.closest('.news-link');
    if (link) {
      event.stopPropagation();
      return;
    }
    const card = event.target.closest('.news-card');
    if (card) {
      if (state.batchMode) toggleBatchSelect(card.dataset.id);
      else selectNews(card.dataset.id);
    }
  });

  $('newsList').addEventListener('keydown', (event) => {
    if (event.key !== 'Enter' && event.key !== ' ') return;
    if (event.target.closest('a')) return;
    const card = event.target.closest('.news-card');
    if (!card) return;
    event.preventDefault();
    if (state.batchMode) toggleBatchSelect(card.dataset.id);
    else selectNews(card.dataset.id);
  });

  $('loadMoreNews').addEventListener('click', () => {
    state.newsVisible += NEWS_PAGE_SIZE;
    renderNewsList();
  });

  $('categoryChips').addEventListener('click', (event) => {
    const chip = event.target.closest('.chip');
    if (!chip) return;
    state.category = chip.dataset.cat || 'all';
    state.newsVisible = NEWS_PAGE_SIZE;
    $('categoryChips').querySelectorAll('.chip').forEach((el) => {
      el.classList.toggle('active', el === chip);
    });
    renderNewsList();
  });

  $('newsSearch').addEventListener('input', (event) => {
    state.search = event.target.value;
    state.newsVisible = NEWS_PAGE_SIZE;
    if (state.newsDebounce) clearTimeout(state.newsDebounce);
    state.newsDebounce = setTimeout(() => renderNewsList(), 120);
  });

  $('platformOptions').addEventListener('click', (event) => {
    const btn = event.target.closest('[data-platform]');
    if (!btn) return;
    const platform = btn.dataset.platform;
    if (!PLATFORM_NAMES[platform] || platform === state.platform) return;
    state.platform = platform;
    if (state.script || state.scriptLoading) {
      clearScriptState();
      state.result = null;
    }
    saveSettings();
    renderConfig();
  });

  $('durationOptions').addEventListener('click', (event) => {
    const btn = event.target.closest('[data-duration]');
    if (!btn) return;
    const duration = Number(btn.dataset.duration);
    if (![30, 45, 60].includes(duration) || duration === state.duration) return;
    state.duration = duration;
    if (state.script || state.scriptLoading) {
      clearScriptState();
      state.result = null;
    }
    saveSettings();
    renderConfig();
  });

  $('voiceList').addEventListener('click', (event) => {
    const previewBtn = event.target.closest('[data-preview-voice]');
    if (previewBtn) {
      event.stopPropagation();
      toggleVoicePreview(previewBtn.dataset.previewVoice);
      return;
    }
    const item = event.target.closest('[data-voice-id]');
    if (item) selectVoice(item.dataset.voiceId);
  });

  $('voiceList').addEventListener('keydown', (event) => {
    if (event.key !== 'Enter' && event.key !== ' ') return;
    const item = event.target.closest('[data-voice-id]');
    if (!item || event.target.closest('[data-preview-voice]')) return;
    event.preventDefault();
    selectVoice(item.dataset.voiceId);
  });

  const previewAudio = $('previewAudio');
  previewAudio.addEventListener('playing', () => {
    if (state.preview && state.preview.status !== 'playing') {
      state.preview.status = 'playing';
      if (state.view === 'config') renderVoiceList();
    }
  });
  previewAudio.addEventListener('ended', () => {
    if (state.preview) {
      state.preview = null;
      if (state.view === 'config') renderVoiceList();
    }
  });
  previewAudio.addEventListener('error', () => {
    if (state.preview) {
      state.preview = null;
      if (state.view === 'config') renderVoiceList();
      showToast(t('toast.previewAudioFailed'), 'error', 3600);
    }
  });

  $('rateRange').addEventListener('input', (event) => {
    const value = Number(event.target.value);
    if (!Number.isFinite(value)) return;
    if (state.preview) stopPreview();
    state.rate = Math.min(1.2, Math.max(0.8, Math.round(value * 100) / 100));
    saveSettings();
    $('rateLabel').textContent = formatRate(state.rate);
  });

  $('generateScriptBtn').addEventListener('click', () => generateScript(false));
  $('resumeScriptBtn').addEventListener('click', () => {
    if (state.script) setView('script');
  });

  $('backToConfigBtn').addEventListener('click', () => {
    if (!selectedNews()) {
      showToast(t('toast.backToConfigHint'));
      $('newsList').closest('.panel')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
      return;
    }
    setView('config');
  });

  $('scriptView').addEventListener('input', (event) => {
    if (!state.factChecked || !event.target.matches('#editTitle, #editCaption, #editHashtags, [data-field]')) return;
    if (['rate', 'instruction'].includes(event.target.dataset.field)) return;
    state.factChecked = false;
    $('factCheckToggle').checked = false;
    setScriptBusy(state.scriptLoading);
  });
  $('editTitle').addEventListener('input', (event) => {
    if (state.script) state.script.title = event.target.value;
  });
  $('editCaption').addEventListener('input', (event) => {
    if (state.script) state.script.caption = event.target.value;
  });
  $('editHashtags').addEventListener('input', (event) => {
    if (state.script) {
      state.script.hashtags = event.target.value
        .split(/[\s,，]+/)
        .map((item) => item.trim())
        .filter(Boolean);
    }
  });

  const handleSceneEditorEvent = (event) => {
    const fieldEl = event.target.closest('[data-field]');
    const card = event.target.closest('.scene-edit-card');
    if (!fieldEl || !card || !state.script) return;
    const index = Number(card.dataset.index);
    const scene = state.script.scenes[index];
    if (!scene) return;
    const field = fieldEl.dataset.field;
    if (field === 'kind') {
      scene.kind = fieldEl.value;
      return;
    }
    if (field === 'items') {
      const items = fieldEl.value
        .split(/\n+/)
        .map((item) => item.trim())
        .filter(Boolean);
      if (items.length) scene.items = items;
      else delete scene.items;
      return;
    }
    if (field === 'narrationAlt') {
      const alt = fieldEl.value.trim();
      if (alt) scene.narrationAlt = alt;
      else delete scene.narrationAlt;
      return;
    }
    if (field === 'instruction') {
      const instruction = fieldEl.value.trim();
      if (instruction) scene.instruction = instruction;
      else delete scene.instruction;
      return;
    }
    if (field === 'rate') {
      const rate = Number(fieldEl.value);
      if (fieldEl.value !== '' && Number.isFinite(rate)) scene.rate = Math.min(1.4, Math.max(0.7, Math.round(rate * 100) / 100));
      else delete scene.rate;
      return;
    }
    if (!['headline', 'body', 'highlight', 'narration'].includes(field)) return;
    scene[field] = fieldEl.value;
    if (field === 'narration') {
      const counter = card.querySelector('.scene-char');
      if (counter) {
        const limits = LIMITS_UI[state.scriptLanguage || state.language] || LIMITS_UI.zh;
        const len = fieldEl.value.length;
        counter.textContent = `${len}/${limits.narration}`;
        counter.classList.toggle('over', len > limits.narration);
      }
    }
  };
  $('scenesEditor').addEventListener('input', handleSceneEditorEvent);
  $('scenesEditor').addEventListener('change', handleSceneEditorEvent);
  $('scenesEditor').addEventListener('click', (event) => {
    const previewBtn = event.target.closest('[data-scene-preview]');
    if (previewBtn) {
      event.preventDefault();
      previewSceneVoice(Number(previewBtn.dataset.scenePreview), false);
      return;
    }
    const rerecordBtn = event.target.closest('[data-scene-rerecord]');
    if (rerecordBtn) {
      event.preventDefault();
      previewSceneVoice(Number(rerecordBtn.dataset.sceneRerecord), true);
    }
  });
  const sceneAudio = $('sceneAudio');
  if (sceneAudio) {
    sceneAudio.addEventListener('ended', () => {
      const statusEl = state.scenePreview?.statusEl;
      stopSceneAudio(false);
      if (statusEl) {
        statusEl.textContent = '';
        statusEl.classList.remove('error');
      }
    });
    sceneAudio.addEventListener('error', () => {
      const statusEl = state.scenePreview?.statusEl;
      stopSceneAudio(false);
      if (statusEl) {
        statusEl.textContent = t('scene.voiceFailed', { msg: 'audio playback failed' });
        statusEl.classList.add('error');
      }
      showToast(t('scene.voiceFailed', { msg: 'audio playback failed' }), 'error', 3600);
    });
  }

  $('regenerateBtn').addEventListener('click', () => {
    collectScriptEdits();
    generateScript(true);
  });
  $('renderBtn').addEventListener('click', startRender);

  $('retryRenderBtn').addEventListener('click', () => {
    if (state.script) setView('script');
    else setView('config');
  });
  $('backToScriptErrorBtn').addEventListener('click', () => {
    if (state.script) {
      setView('script');
      generateScript(true);
    } else {
      setView('config');
    }
  });

  $('copyAllBtn').addEventListener('click', () => {
    if (!state.result) return;
    const script = state.result.script || state.script;
    const text = [script.title, script.caption, (script.hashtags || []).join(' ')]
      .filter(Boolean)
      .join('\n\n');
    copyText(text, t('toast.copyAllOk'));
  });

  $('copyProjectCmdBtn').addEventListener('click', () => {
    copyText($('projectPath').textContent, t('toast.copyCmdOk'));
  });

  $('newVideoBtn').addEventListener('click', () => {
    stopPolling();
    stopResultVideo();
    stopSceneAudio();
    stopPreview();
    state.historySource = null;
    state.selectedNewsId = null;
    clearScriptState();
    state.result = null;
    state.job = null;
    state.jobId = null;
    state.jobError = null;
    state.view = 'config';
    renderNewsList();
    renderStudio();
    $('newsList').closest('.panel')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    showToast(t('toast.newVideo'));
  });

  $('backToScriptBtn').addEventListener('click', () => {
    if (!state.script) {
      showToast(t('toast.scriptDataMissing'), 'error');
      return;
    }
    setView('script');
  });

  $('recentGrid').addEventListener('click', (event) => {
    const card = event.target.closest('.recent-card');
    if (!card) return;
    openJobResult(card.dataset.resultId);
  });

  $('recentGrid').addEventListener('keydown', (event) => {
    if (event.key !== 'Enter' && event.key !== ' ') return;
    const card = event.target.closest('.recent-card');
    if (!card) return;
    event.preventDefault();
    openJobResult(card.dataset.resultId);
  });

  document.addEventListener('keydown', (event) => {
    if (event.key !== 'Escape') return;
    if (state.settingsOpen) closeSettings();
    else if (state.scenePreview) stopSceneAudio();
    else stopPreview();
  });

  /* ---------- v3 feature events ---------- */
  $('settingsBtn')?.addEventListener('click', () => openSettings('llm'));
  $('settingsCloseBtn')?.addEventListener('click', closeSettings);
  for (const type of ['input', 'change']) {
    $('settingsBody')?.addEventListener(type, (event) => {
      // Voice-clone fields are an upload form, not saved settings.
      if (!String(event.target.id || '').startsWith('clone')) state.settingsDirty = true;
    });
  }
  $('settingsModal')?.addEventListener('click', (event) => {
    if (event.target === $('settingsModal')) closeSettings();
  });
  $('settingsTabs')?.addEventListener('click', (event) => {
    const tab = event.target.closest('[data-settings-tab]');
    if (!tab) return;
    collectSettingsTab();
    state.settingsTab = tab.dataset.settingsTab;
    $('settingsBody').scrollTop = 0;
    state.settingsTestResult = null;
    renderSettingsModal();
  });
  $('settingsBody')?.addEventListener('input', handleSettingsInput);
  $('settingsBody')?.addEventListener('change', handleSettingsChange);
  $('settingsBody')?.addEventListener('click', (event) => {
    if (event.target.closest('#testLlmBtn')) {
      testLlmFromSettings();
      return;
    }
    if (event.target.closest('#ollamaFetchBtn')) {
      fetchOllamaFromSettings();
      return;
    }
    if (event.target.closest('#ttsCloneBtn')) {
      cloneVoiceFromSettings();
      return;
    }
    if (event.target.closest('#settingsCleanupBtn')) {
      cleanupFromSettings();
    }
  });
  $('settingsSaveBtn')?.addEventListener('click', saveSettingsModal);

  $('newsSortBtn')?.addEventListener('click', () => {
    state.newsSort = state.newsSort === 'recommended' ? 'latest' : 'recommended';
    state.newsVisible = NEWS_PAGE_SIZE;
    saveSettings();
    renderNewsList();
  });
  $('batchModeBtn')?.addEventListener('click', () => toggleBatchMode());
  $('batchStartBtn')?.addEventListener('click', startBatchFromSelection);
  $('autoBatchBtn')?.addEventListener('click', runAutoBatch);
  $('batchClearBtn')?.addEventListener('click', () => {
    state.batchSelected = [];
    renderNewsList();
  });

  $('voiceLanguageOptions')?.addEventListener('click', (event) => {
    const btn = event.target.closest('[data-voice-lang]');
    if (!btn || state.view === 'rendering') return;
    const next = btn.dataset.voiceLang === 'zh' ? 'zh' : 'en';
    if (next === voiceLanguage()) return;
    if (state.scriptLoading) clearScriptState();
    state.factChecked = false;
    state.voiceLanguage = next;
    saveSettings();
    stopPreview();
    renderConfig();
    if (state.script) renderScriptEditor();
  });
  $('bilingualToggle')?.addEventListener('change', (event) => {
    state.bilingual = Boolean(event.target.checked);
    if (state.script || state.scriptLoading) {
      clearScriptState();
      state.result = null;
      state.factChecked = false;
    }
    saveSettings();
    renderConfig();
  });
  $('bgmSelect')?.addEventListener('change', (event) => {
    state.localAudio = true;
    state.bgm = ['none', 'tech-pulse', 'calm-pad', 'minimal-beat'].includes(event.target.value) ? event.target.value : 'tech-pulse';
    saveSettings();
  });
  $('sfxToggle')?.addEventListener('change', (event) => {
    state.localAudio = true;
    state.sfx = Boolean(event.target.checked);
    saveSettings();
  });

  $('factCheckToggle')?.addEventListener('change', (event) => {
    state.factChecked = Boolean(event.target.checked);
    if (state.script) setScriptBusy(state.scriptLoading);
  });

  $('cancelRenderBtn')?.addEventListener('click', async () => {
    if (!state.jobId || !state.job) return;
    state.job.cancelRequested = true;
    renderRendering();
    const result = await fetchJsonSafe(`/api/jobs/${encodeURIComponent(state.jobId)}/cancel`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: '{}',
    });
    if (!result.ok) showToast(result.data.error || t('toast.pollFailed'), 'error');
    pollJob();
  });
  $('retryFailedJobBtn')?.addEventListener('click', () => {
    if (state.jobId) retryJobById(state.jobId);
  });

  $('downloadBundleBtn')?.addEventListener('click', async () => {
    const id = $('downloadBundleBtn')?.dataset.resultId || state.result?.id;
    if (!id) return;
    const btn = $('downloadBundleBtn');
    btn.disabled = true;
    btn.textContent = t('result.exportingBundle');
    try {
      const result = await fetchJsonSafe(`/api/jobs/${encodeURIComponent(id)}/export`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: '{}',
      });
      if (!result.ok) throw new Error(result.data.error || t('toast.pollFailed'));
      const url = result.data.bundleUrl || `/output/${id}/bundle.zip`;
      const link = document.createElement('a');
      link.href = `${url}?download=1`;
      link.download = `news2frame-${id}.zip`;
      document.body.appendChild(link);
      link.click();
      link.remove();
      showToast(t('toast.exportReady'));
    } catch (err) {
      showToast(err.message || t('toast.pollFailed'), 'error', 4800);
    } finally {
      btn.disabled = false;
      btn.textContent = t('result.downloadBundle');
    }
  });

  $('variantTabs')?.addEventListener('click', (event) => {
    const tab = event.target.closest('[data-variant-platform]');
    if (!tab) return;
    state.resultVariantPlatform = tab.dataset.variantPlatform;
    renderResultVariants(state.result);
  });
  $('copyVariantBtn')?.addEventListener('click', () => {
    if (!state.result) return;
    const variants = resultVariants(state.result);
    const current = variants[state.resultVariantPlatform] || variants.xiaohongshu;
    const text = [current?.title, current?.caption, (current?.hashtags || []).join(' ')].filter(Boolean).join('\n\n');
    copyText(text, t('result.copyVariantOk'));
  });

  $('modelTrendingSelect')?.addEventListener('change', (event) => {
    const modelId = event.target.value;
    if (modelId) loadModelInfoForPanel(modelId);
  });
  $('modelLookupBtn')?.addEventListener('click', () => {
    const select = $('modelTrendingSelect');
    const modelId = select?.value || state.modelPanelId;
    if (modelId) loadModelInfoForPanel(modelId, { force: true });
  });

  $('queueRefreshBtn')?.addEventListener('click', () => loadQueue({ force: true }));
  $('runAutomationBtn')?.addEventListener('click', runAutoBatch);
  $('queueSection')?.addEventListener('click', (event) => {
    const cancelBatchBtn = event.target.closest('[data-batch-cancel]');
    if (cancelBatchBtn) {
      cancelBatchById(cancelBatchBtn.dataset.batchCancel);
      return;
    }
    const retryBtn = event.target.closest('[data-retry-job]');
    if (retryBtn) {
      retryJobById(retryBtn.dataset.retryJob);
      return;
    }
    const cancelBtn = event.target.closest('[data-cancel-job]');
    if (cancelBtn) {
      cancelJobById(cancelBtn.dataset.cancelJob);
      return;
    }
    const openBtn = event.target.closest('[data-open-job]');
    if (openBtn) {
      openJobResult(openBtn.dataset.openJob);
    }
  });
}

async function restoreActiveJobOnInit() {
  let saved = null;
  try {
    saved = JSON.parse(localStorage.getItem(ACTIVE_JOB_KEY) || 'null');
  } catch {
    saved = null;
  }
  if (!saved?.id) return;
  const result = await fetchJsonSafe(`/api/jobs/${encodeURIComponent(saved.id)}`, { cache: 'no-store' });
  if (state.view !== 'config' || state.selectedNewsId || state.renderingStarting) return;
  if (!result.ok && result.status === 404) {
    clearActiveJob();
    return;
  }
  const data = result.ok && (result.data.status || result.data.jobStatus) ? result.data : { id: saved.id, status: 'running', detail: t('toast.reconnecting') };
  const status = data.status || data.jobStatus;
  if (status === 'done') {
    clearActiveJob();
    const meta = data.result || data;
    if (meta?.script) {
      state.resultVariantPlatform = PLATFORM_NAMES[meta.platform] ? meta.platform : 'xiaohongshu';
      applyResult(meta, { fromHistory: true });
    }
    return;
  }
  state.jobId = saved.id;
  state.job = data;
  state.jobError = null;
  state.renderStartedAt =
    saved.startedAt || (data.createdAt ? new Date(data.createdAt).getTime() : Date.now());
  if (status === 'running' || status === 'queued') {
    state.view = 'rendering';
    renderStudio();
    startPolling();
    return;
  }
  state.jobError =
    data.error || (status === 'cancelled' ? t('rendering.cancelledTitle') : t('rendering.interruptedTitle'));
  state.view = 'rendering';
  renderStudio();
  clearActiveJob();
}

async function init() {
  restoreSettings();
  applyStaticI18n();
  bindEvents();
  updateDateHeader();
  renderStudio();
  renderNewsList();
  updateRefreshButton();
  renderLeaderboard();
  renderModelSection();
  renderQueue();
  await Promise.allSettled([
    restoreActiveJobOnInit(),
    loadRemoteSettings(),
    loadNews(),
    loadVoices(),
    loadHistory(),
    loadLeaderboard(),
    loadQueue({ silent: true }),
    loadTrendingModels(),
  ]);
  if (!state.queueTimer) {
    state.queueTimer = setInterval(() => {
      if (!document.hidden && !state.queueRefreshing) loadQueue({ silent: true });
    }, 4000);
  }
}

init();
