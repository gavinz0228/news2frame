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
      '聚合 18 个海外科技媒体与开源 AI 信息源（含 Hugging Face、The Decoder、MarkTechPost、Ollama、llama.cpp、vLLM 等）和 LiveBench LLM 评分榜，用大模型撰写中文或英文分镜口播稿，选择百炼 TTS 音色，通过 HyperFrames 渲染适合小红书、抖音和 YouTube Shorts 的 1080×1920 竖屏讲解短视频。',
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
      '聚合 TechCrunch、The Verge、Ars Technica、WIRED、MIT、Hugging Face、Ollama 等海外科技媒体与开源社区当天消息 → 大模型检索并撰写分镜口播稿 → 选一个百炼音色配音 → HyperFrames 渲染 MP4，适配小红书、抖音与 YouTube Shorts 的竖屏安全区。',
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
    'config.voiceHint': '阿里百炼 TTS',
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
    'voice.loading': '正在获取百炼音色列表…',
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
    'footer.right': '写稿与配音：阿里云百炼 · 视频渲染：HyperFrames',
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
    'toast.scriptDataMissing': '当前作品缺少脚本数据',
    'toast.newVideo': '从左侧挑下一条科技新闻吧',
    'toast.backToConfigHint': '请先从左侧选择一条新闻，再调整平台、音色等设置',
  },
  en: {
    'page.title': 'News2Frame · Turn global tech headlines into vertical explainer videos',
    'page.desc':
      'Aggregates 18 global tech and open-source AI sources (Hugging Face, The Decoder, MarkTechPost, Ollama, llama.cpp, vLLM and more) plus the LiveBench LLM leaderboard, writes a script in English or Chinese with an LLM, narrates it with Bailian TTS, and renders a 1080×1920 vertical explainer for Xiaohongshu, Douyin and YouTube Shorts with HyperFrames.',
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
      'Aggregates same-day reporting from TechCrunch, The Verge, Ars Technica, WIRED, MIT Technology Review, Hugging Face, Ollama and more → an LLM researches and drafts the script → pick a Bailian TTS voice → HyperFrames renders an MP4 that fits the Xiaohongshu, Douyin and YouTube Shorts 9:16 safe zones.',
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
    'config.voiceHint': 'Bailian TTS',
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
    'voice.loading': 'Loading Bailian voices…',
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
    'footer.right': 'Script & voice: Alibaba Cloud Bailian · Video render: HyperFrames',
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
    'toast.scriptDataMissing': 'This work is missing its script data',
    'toast.newVideo': 'Pick your next tech story on the left',
    'toast.backToConfigHint': 'Pick a news item on the left before changing platform or voice settings',
  },
};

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

  voices: [],
  voicesLoading: true,
  voicesError: null,
  voiceByLang: { zh: '', en: '' },
  platform: 'xiaohongshu',
  duration: 45,
  rate: 1,
  preview: null,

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
  history: [],
  board: null,
  boardLoading: true,
  boardError: null,
  renderingStarting: false,
  newsDebounce: null,
  lastEffectiveView: null,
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
    document.execCommand('copy');
    area.remove();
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
    const key = String(voice.id || '')
      .replace(/_v[\d.]+$/i, '')
      .toLowerCase();
    const mapped = VOICE_EN[key];
    const name = mapped?.name || voice.name || voice.id;
    const desc = mapped?.desc || voice.desc || '';
    const langLabel = String(voice.lang || '')
      .replace(/中文/g, 'Chinese')
      .replace(/英文/g, 'English')
      .replace(/\//g, ' / ');
    return { name, desc, langLabel };
  }
  return { name: voice.name || voice.id, desc: voice.desc || '', langLabel: voice.lang || '' };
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
  state.language = lang;
  saveSettings();
  stopPreview();
  applyStaticI18n();
  updateDateHeader();
  updateRefreshButton();
  renderNewsList();
  renderRecent();
  renderLeaderboard();
  renderStudio();
}

/* ---------- Settings persistence ---------- */

function restoreSettings() {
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
    if (saved.language === 'en' || saved.language === 'zh') state.language = saved.language;
    if (PLATFORM_NAMES[saved.platform]) state.platform = saved.platform;
    if ([30, 45, 60].includes(Number(saved.duration))) state.duration = Number(saved.duration);
    if (Number.isFinite(Number(saved.rate))) state.rate = Math.min(1.2, Math.max(0.8, Number(saved.rate)));
    if (saved.voiceByLang && typeof saved.voiceByLang === 'object') {
      if (typeof saved.voiceByLang.zh === 'string') state.voiceByLang.zh = saved.voiceByLang.zh;
      if (typeof saved.voiceByLang.en === 'string') state.voiceByLang.en = saved.voiceByLang.en;
    }
  } catch {
    // ignore invalid storage
  }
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
      }),
    );
  } catch {
    // ignore storage failures
  }
}

/* ---------- News ---------- */

function selectedNews() {
  return state.news.find((item) => item.id === state.selectedNewsId) || null;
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
    url: item.url || '',
  };
}

function getFilteredNews() {
  const keyword = state.search.trim().toLowerCase();
  return state.news.filter((item) => {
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
  const isRendering = state.view === 'rendering';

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
      const selected = item.id === state.selectedNewsId;
      const footLeft = relative || t(`category.${item.category}`);
      return `<article class="news-card${selected ? ' selected' : ''}${isRendering ? ' disabled-select' : ''}" data-id="${esc(item.id)}" tabindex="0" role="button" aria-pressed="${selected}">
        <div class="news-rank plain">${esc(item.sourceShort || (item.sourceLabel || '').slice(0, 2))}</div>
        <div class="news-main">
          <div class="news-meta">
            <span class="source-tag ${sourceClass}">${esc(item.sourceLabel)}</span>
            ${hot}
            <span class="hot-pill neutral">${esc(categoryLabel)}</span>
          </div>
          <h3>${esc(item.title)}</h3>
          ${item.summary ? `<p class="news-summary">${esc(item.summary)}</p>` : ''}
          <div class="news-foot">
            <span>${esc(footLeft)}</span>
            ${url ? `<a class="news-link" href="${esc(url)}" target="_blank" rel="noopener noreferrer">${esc(t('news.viewOriginal'))} ↗</a>` : ''}
          </div>
        </div>
        <div class="news-check" aria-hidden="true">✓</div>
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
  state.newsLoading = true;
  state.newsError = null;
  if (!state.news.length) renderNewsList();
  updateRefreshButton();
  try {
    const res = await fetch(`/api/news${force ? '?refresh=1' : ''}`, { cache: 'no-store' });
    const data = await res.json();
    if (!res.ok) throw new Error(data.error || 'Failed to load news');
    state.news = data.items || [];
    state.sources = data.sources || [];
    state.failed = data.failed || [];
    state.dateLabel = data.dateLabel || '';
    state.dateLabelEn = data.dateLabelEn || '';
    state.dateISO = data.dateISO || '';
    state.updatedAt = data.updatedAt || '';
    state.stale = Boolean(data.stale);
    updateDateHeader();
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
    state.newsError = err.message || 'Failed to load news';
    if (force) showToast(t('toast.newsRefreshFailed', { msg: state.newsError }), 'error', 4800);
  } finally {
    state.newsLoading = false;
    renderNewsList();
    updateRefreshButton();
    renderStudio();
  }
}

function updateRefreshButton() {
  const btn = $('refreshNewsBtn');
  btn.disabled = state.newsLoading;
  btn.textContent = state.newsLoading ? t('header.refreshing') : t('header.refresh');
}

function selectNews(id) {
  if (state.view === 'rendering') {
    showToast(t('toast.videoRendering'));
    return;
  }
  if (id === state.selectedNewsId) return;
  const item = state.news.find((n) => n.id === id);
  if (!item) return;
  stopPreview();
  stopResultVideo();
  state.selectedNewsId = id;
  state.script = null;
  state.scriptResult = null;
  state.scriptLanguage = null;
  state.result = null;
  state.job = null;
  state.jobId = null;
  state.jobError = null;
  state.newsVisible = Math.max(state.newsVisible, NEWS_PAGE_SIZE);
  state.view = 'config';
  renderNewsList();
  renderStudio();
  requestAnimationFrame(() => focusStudio());
}

/* ---------- Voices ---------- */

function contentLanguage() {
  if (state.script && state.scriptLanguage) return state.scriptLanguage;
  return state.language;
}

function voiceSupports(voice, lang) {
  return lang === 'en' ? Boolean(voice.english) : Boolean(voice.chinese);
}

function activeVoices() {
  const lang = contentLanguage();
  let list = state.voices.filter((voice) => voiceSupports(voice, lang));
  if (!list.length) list = state.voices.slice();
  if (lang === 'en') {
    list = [...list.filter((v) => v.english && !v.chinese), ...list.filter((v) => v.english && v.chinese)];
  }
  return list;
}

function activeVoiceId() {
  const lang = contentLanguage();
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
    container.innerHTML = `<div class="news-empty" style="padding: 22px 10px">${esc(state.voicesError)}</div>`;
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
  state.voiceByLang[contentLanguage()] = id;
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

function voicePreviewLang(voice) {
  const lang = contentLanguage();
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

  renderVoiceList();
  updateVoiceHint();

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

  $('scenesEditor').innerHTML = script.scenes
    .map((scene, index) => {
      const count = (scene.narration || '').length;
      return `<div class="scene-edit-card" data-index="${index}">
        <div class="scene-edit-head">
          ${renderKindBadge(scene.kind)}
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
          <label>${esc(t('scene.narration'))} <span class="hint">${esc(t('scene.narrationHint', { n: limits.narration }))}</span></label>
          <textarea rows="3" data-field="narration" maxlength="${limits.narration}">${esc(scene.narration || '')}</textarea>
        </div>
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
  const renderBtn = $('renderBtn');
  const regenBtn = $('regenerateBtn');
  if (renderBtn) {
    renderBtn.disabled = busy;
    renderBtn.textContent = busy ? t('script.regenerating') : t('script.confirmRender');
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
        if (field === 'headline' || field === 'highlight' || field === 'body' || field === 'narration') {
          scene[field] = el.value.trim();
        }
      });
    });
  }
}

function clearScriptState() {
  state.script = null;
  state.scriptResult = null;
  state.scriptLanguage = null;
}

async function generateScript(isRegenerate = false) {
  if (state.scriptLoading) return;
  const news = currentNews();
  if (!news) {
    showToast(t('toast.selectNews'), 'error');
    return;
  }
  state.scriptLoading = true;
  if (isRegenerate) {
    setScriptBusy(true);
  } else {
    renderConfig();
  }
  try {
    const res = await fetch('/api/script', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        news: pickNewsPayload(news),
        platform: state.platform,
        targetDuration: state.duration,
        extra: $('extraInput').value.trim(),
        language: state.language,
      }),
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.error || t('toast.scriptFailed'));
    state.scriptResult = data;
    state.script = deepCopy(data.script);
    state.scriptLanguage = data.meta?.language || state.language;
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
    } else {
      showToast(isRegenerate ? t('toast.scriptRegenerated') : t('toast.scriptGenerated'));
    }
  } catch (err) {
    state.scriptLoading = false;
    if (isRegenerate) {
      setScriptBusy(false);
    } else {
      renderConfig();
    }
    showToast(`${t('toast.scriptFailed')}: ${err.message || ''}`, 'error', 5200);
  }
}

/* ---------- Render job ---------- */

function stopPolling() {
  if (state.pollTimer) clearInterval(state.pollTimer);
  if (state.elapsedTimer) clearInterval(state.elapsedTimer);
  state.pollTimer = null;
  state.elapsedTimer = null;
  state.polling = false;
}

function updateElapsed() {
  const el = $('progressElapsed');
  if (!el) return;
  const elapsed = state.renderStartedAt ? Date.now() - state.renderStartedAt : 0;
  el.textContent = formatElapsed(elapsed);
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
  collectScriptEdits();

  state.renderingStarting = true;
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
      }),
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.error || t('toast.renderCreateFailed'));
    state.jobId = data.jobId;
    state.job = data.job || { id: data.jobId, status: 'running', step: 'prepare', progress: 2, logs: [] };
    state.jobError = null;
    state.result = null;
    state.renderStartedAt = Date.now();
    stopPreview();
    stopResultVideo();
    state.view = 'rendering';
    renderStudio();
    startPolling();
  } catch (err) {
    showToast(`${t('toast.renderCreateFailed')}: ${err.message || ''}`, 'error', 5200);
  } finally {
    state.renderingStarting = false;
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
    const res = await fetch(`/api/jobs/${encodeURIComponent(jobId)}`, { cache: 'no-store' });
    const data = await res.json();
    if (!res.ok) throw new Error(data.error || 'Job not found');
    if (jobId !== state.jobId) return;
    state.job = data;
    if (data.status === 'done' && data.result) {
      stopPolling();
      state.result = data.result;
      state.job = null;
      state.jobId = null;
      state.jobError = null;
      state.view = 'result';
      renderStudio();
      requestAnimationFrame(() => focusStudio());
      loadHistory();
      showToast(t('toast.renderDone'));
      return;
    }
    if (data.status === 'error') {
      stopPolling();
      state.jobError = data.error || t('toast.renderFailed');
      state.job = data;
      if (state.view === 'rendering') renderRendering();
      showToast(t('toast.renderFailed'), 'error', 4800);
      return;
    }
    if (state.view === 'rendering') renderRendering();
  } catch (err) {
    if (jobId !== state.jobId) return;
    stopPolling();
    state.jobError = err.message || t('toast.pollFailed');
    if (state.view === 'rendering') renderRendering();
    showToast(t('toast.pollFailed'), 'error', 4800);
  } finally {
    state.polling = false;
  }
}

function renderRendering() {
  const job = state.job;
  const step = state.jobError ? 'error' : job?.step || 'prepare';
  const progress = state.jobError ? Math.max(job?.progress || 0, 2) : job?.progress ?? 4;
  const detail = state.jobError || job?.detail || t('rendering.subDefault');

  const head = $('renderingHead');
  const spinner = $('renderSpinner');
  const errorBox = $('renderError');
  if (step === 'error') {
    head.classList.add('hidden');
    spinner.classList.add('hidden');
    errorBox.classList.remove('hidden');
    $('renderErrorText').textContent = state.jobError || t('rendering.errorTitle');
  } else {
    head.classList.remove('hidden');
    spinner.classList.remove('hidden');
    errorBox.classList.add('hidden');
    $('renderingTitle').textContent = t(`rendering.steps.${step}`) || t('rendering.steps.prepare');
    $('renderingSub').textContent = detail;
  }

  $('progressFill').style.width = `${Math.max(0, Math.min(100, progress))}%`;
  $('progressPercent').textContent = `${Math.round(progress)}%`;
  updateElapsed();

  const activeIndex = STEPS.indexOf(step === 'finalize' ? 'finalize' : step === 'done' ? 'done' : step);
  $('stepsList').querySelectorAll('li').forEach((li, index) => {
    const liStep = li.dataset.step;
    const isDone =
      step === 'done' ||
      (activeIndex >= 0 && index < activeIndex) ||
      (step === 'finalize' && liStep !== 'finalize');
    const isActive = !state.jobError && liStep === step;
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
  return {
    ...meta,
    language: meta.language || meta.meta?.language || 'zh',
    videoUrl: meta.videoUrl || meta.video?.url || (meta.id ? `/output/${meta.id}/video.mp4` : ''),
    coverUrl: meta.coverUrl ?? meta.video?.coverUrl ?? null,
    downloadUrl: meta.downloadUrl || `/output/${meta.id}/video.mp4?download=1`,
    duration: meta.duration ?? meta.video?.duration ?? 0,
    sizeBytes: meta.sizeBytes ?? meta.video?.sizeBytes ?? 0,
  };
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
      localizeVoice({ id: result.voice.id, name: result.voice.name, desc: result.voice.desc }, state.language)
        ?.name || result.voice.name;
    if (voiceName) metaParts.push(t('result.voice', { name: voiceName }));
  }
  $('resultMeta').textContent = metaParts.filter(Boolean).join(' · ');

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

  $('resultCopyTitle').textContent = script.title || '';
  $('resultCaptionText').textContent = script.caption || '';
  $('resultHashtags').innerHTML = (script.hashtags || [])
    .map((tag) => `<span class="hash-chip">${esc(tag)}</span>`)
    .join('');

  $('resultTips').innerHTML = `<b>${esc(t('result.tipsLabel'))}</b>　${esc(script.tips || '—')}`;

  const command = `cd "${result.projectPath || ''}" && npm run dev`;
  $('projectPath').textContent = command;

  const researchDetails = $('researchDetails');
  const research = Array.isArray(result.research) ? result.research : [];
  if (research.length) {
    researchDetails.classList.remove('hidden');
    $('researchList').innerHTML = research
      .map((item) => {
        const url = safeUrl(item.url);
        const title = item.title || item.url || 'Reference';
        return `<li>${
          url
            ? `<a href="${esc(url)}" target="_blank" rel="noopener noreferrer">${esc(title)}</a>`
            : esc(title)
        }${item.hostname ? ` <span>· ${esc(item.hostname)}</span>` : ''}</li>`;
      })
      .join('');
  } else {
    researchDetails.classList.add('hidden');
  }
}

function applyResult(meta, { fromHistory = false } = {}) {
  if (state.view === 'rendering' && state.jobId) {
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
  if (fromHistory) {
    state.selectedNewsId = null;
    renderNewsList();
  }
  const lang = result.language || state.language;
  state.result = result;
  state.job = null;
  state.jobId = null;
  state.jobError = null;
  state.script = deepCopy(result.script);
  state.scriptLanguage = lang;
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
  if (result.voice?.id) state.voiceByLang[lang] = result.voice.id;
  if (Number.isFinite(Number(result.rate))) state.rate = Number(result.rate);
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

function renderRecent() {
  const section = $('recentSection');
  const grid = $('recentGrid');
  if (!state.history.length) {
    section.classList.add('hidden');
    grid.innerHTML = '';
    return;
  }
  section.classList.remove('hidden');
  grid.innerHTML = state.history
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
    .join('');
}

/* ---------- LLM leaderboard ---------- */

function boardCatLabel(cat) {
  const key = `board.cat.${cat.key}`;
  const dict = I18N[state.language] || I18N.zh;
  return dict[key] || I18N.zh[key] || cat.name;
}

function renderLeaderboard() {
  const body = $('boardBody');
  const sub = $('boardSub');
  const btn = $('boardRefreshBtn');
  if (!body || !sub || !btn) return;
  btn.disabled = state.boardLoading;
  btn.textContent = state.boardLoading ? t('board.refreshing') : t('board.refresh');

  if (state.boardLoading && !state.board) {
    sub.textContent = t('board.loading');
    body.innerHTML = `<div class="board-empty">${esc(t('board.loading'))}</div>`;
    return;
  }
  if (state.boardError && !state.board) {
    sub.textContent = t('board.unavailable');
    body.innerHTML = `<div class="board-empty"><strong>${esc(t('board.loadFailed'))}</strong>${esc(state.boardError)}<div style="margin-top:12px"><button type="button" class="secondary-btn" data-board-retry style="display:inline-flex;width:auto;padding:8px 16px">${esc(t('board.retry'))}</button></div></div>`;
    return;
  }
  const board = state.board;
  if (!board) return;
  const models = Array.isArray(board.models) ? board.models : [];
  const cats = Array.isArray(board.categories) ? board.categories : [];
  let subtitle = t('board.subtitle', {
    release: board.releaseLabel || board.releaseId || '',
    count: models.length,
    total: board.totalModels || models.length,
  });
  if (board.stale || state.boardError) {
    subtitle += state.boardError ? t('board.refreshFailedSuffix') : t('board.staleSuffix');
  }
  sub.textContent = subtitle;
  if (!models.length) {
    body.innerHTML = `<div class="board-empty">${esc(t('board.empty'))}</div>`;
    return;
  }
  const scoreText = (value) => {
    const n = Number(value);
    return Number.isFinite(n) ? n.toFixed(1) : '—';
  };
  body.innerHTML = `<div class="board-scroll"><table class="board-table">
    <thead><tr>
      <th class="board-rank">${esc(t('board.colRank'))}</th>
      <th class="board-model-col">${esc(t('board.colModel'))}</th>
      <th>${esc(t('board.colOverall'))}</th>
      ${cats.map((cat) => `<th>${esc(boardCatLabel(cat))}</th>`).join('')}
    </tr></thead>
    <tbody>${models
      .map(
        (model) => `<tr>
      <td class="board-rank${Number(model.rank) <= 3 ? ' top' : ''}">${esc(model.rank)}</td>
      <td class="board-model"><div class="board-model-name">${esc(model.name || model.id)}</div><div class="board-model-id">${esc(model.id)}</div></td>
      <td><span class="board-overall">${esc(scoreText(model.overall))}</span></td>
      ${cats.map((cat) => `<td>${esc(scoreText(model.scores?.[cat.key]))}</td>`).join('')}
    </tr>`,
      )
      .join('')}</tbody>
  </table></div>`;
}

async function loadLeaderboard({ force = false } = {}) {
  state.boardLoading = true;
  state.boardError = null;
  renderLeaderboard();
  try {
    const res = await fetch(`/api/leaderboard${force ? '?refresh=1' : ''}`, { cache: 'no-store' });
    const data = await res.json();
    if (!res.ok) throw new Error(data.error || 'Failed to load leaderboard');
    state.board = data;
    if (force) showToast(t('toast.boardRefreshed'));
  } catch (err) {
    state.boardError = err.message || 'Failed to load leaderboard';
    if (force) showToast(t('toast.boardRefreshFailed', { msg: state.boardError }), 'error', 4200);
  } finally {
    state.boardLoading = false;
    renderLeaderboard();
  }
}

/* ---------- Event binding ---------- */

function bindEvents() {
  $('refreshNewsBtn').addEventListener('click', () => loadNews({ force: true }));

  $('boardRefreshBtn').addEventListener('click', () => loadLeaderboard({ force: true }));
  $('boardBody').addEventListener('click', (event) => {
    if (event.target.closest('[data-board-retry]')) loadLeaderboard();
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
    if (card) selectNews(card.dataset.id);
  });

  $('newsList').addEventListener('keydown', (event) => {
    if (event.key !== 'Enter' && event.key !== ' ') return;
    const card = event.target.closest('.news-card');
    if (!card) return;
    event.preventDefault();
    selectNews(card.dataset.id);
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
    if (state.script) {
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
    if (state.script) {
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

  $('scenesEditor').addEventListener('input', (event) => {
    const fieldEl = event.target.closest('[data-field]');
    const card = event.target.closest('.scene-edit-card');
    if (!fieldEl || !card || !state.script) return;
    const index = Number(card.dataset.index);
    const scene = state.script.scenes[index];
    if (!scene) return;
    const field = fieldEl.dataset.field;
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
  });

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
    stopPreview();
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
    const meta = state.history.find((job) => job.id === card.dataset.resultId);
    if (meta) applyResult(meta, { fromHistory: true });
  });

  $('recentGrid').addEventListener('keydown', (event) => {
    if (event.key !== 'Enter' && event.key !== ' ') return;
    const card = event.target.closest('.recent-card');
    if (!card) return;
    event.preventDefault();
    const meta = state.history.find((job) => job.id === card.dataset.resultId);
    if (meta) applyResult(meta, { fromHistory: true });
  });

  document.addEventListener('keydown', (event) => {
    if (event.key === 'Escape') stopPreview();
  });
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
  await Promise.allSettled([loadNews(), loadVoices(), loadHistory(), loadLeaderboard()]);
}

init();
