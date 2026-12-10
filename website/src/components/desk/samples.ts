export type Passage = { id: string; title: string; text: string };
export type Sample = {
  id: string; title: string; intro: string; category: string; tags: string[]; date: string;
  inLibrary: boolean; source?: { name: string; url: string };
  passages: Passage[]; related: { id: string; reason: string }[];
};

export const categories = ['基础工具', '基础知识', 'AI 资讯'];
export const tags = ['面试准备', '个人提升'];

// These three illustrative readings belong only to the local interaction preview.
export const samples: Sample[] = [
  {
    id: 'rsi', title: 'AI 的自我改进，什么时候算“递归”？', category: '基础知识',
    intro: '从优化一段代码，到让下一代模型更会做研究，中间隔着哪一步？',
    date: '11.30', tags: [], inLibrary: true,
    source: { name: '沈驿康访谈', url: 'https://www.xiaoyuzhoufm.com/episode/6b05746801b0ab432eddab62' },
    passages: [
      { id: 'one-change', title: '先看一次改进', text: '假设你把一段训练代码交给模型，请它在相同输入下跑得更快。它写出三个版本，跑完测试，留下速度最快的一个。这里已经发生了一次改进。要理解递归自我改进（RSI），接下来还要看这次改进会交到谁的手里。' },
      { id: 'next-round', title: '谁改进了下一轮的改进方法', text: '假设这一代模型提出一项训练改动，新训练出来的模型也因此更善于设计实验、识别错误和选择下一步。让新模型接手研发时，它拥有了更强的改进能力。沿着这条因果链追问下去，才能看见“递归”发生在哪里。' },
      { id: 'evidence', title: '怎样验证这个变化', text: '给前后两代模型相同的工具、预算和一组新问题，让它们各自安排实验。观察谁能用更少的人工提示找到有效方案。再问一句，如果负责判断好坏的人或外部模型换了，结果还成立吗？这是检验这条因果链的一种思路。' },
    ],
    related: [{ id: 'tradeoff', reason: '把“怎样验证改进”用在一次面试回答里，练习区分判断和证据。' }],
  },
  {
    id: 'rss', title: 'RSS 是怎么把文章送进阅读器的？', category: '基础工具',
    intro: '跟着一条订阅，从作者的更新清单走到自己的阅读列表。',
    date: '11.29', tags: [], inLibrary: false,
    source: { name: 'RSS 2.0 规范', url: 'https://www.rssboard.org/rss-specification' },
    passages: [
      { id: 'feed', title: '作者发布一份更新清单', text: '可以把 RSS 想成作者放在固定地址的一张清单。每次发新文章，作者的网站就会更新它。每一项可以包含标题、原文链接、日期和内容。订阅时交给阅读器的是这张清单的地址。' },
      { id: 'refresh', title: '阅读器怎样找出新文章', text: '阅读器隔一段时间就回来读取一次清单。遇到见过的条目标识，它可以更新已有条目；看到新的标识，才把文章加入列表。所以下次打开时，你可以接着读之前的内容，也可以直接看到刚来的那篇。' },
      { id: 'full-text', title: '为什么有时只能看到摘要', text: '作者决定在订阅里放多少内容。有的清单附上全文，有的只放开头一段。阅读器可以把已有内容排成适合阅读的格式。想继续读摘要后面的部分，就沿着条目的原文链接回到作者的网站。' },
    ],
    related: [{ id: 'tradeoff', reason: '拿“缓存正文还是只留链接”当例子，练习解释一个工程取舍。' }],
  },
  {
    id: 'tradeoff', title: '面试时，怎样讲清一次技术取舍？', category: '基础知识',
    intro: '从一个真实约束讲起，把选择、代价和验证连成一段回答。',
    date: '11.28', tags: ['面试准备', '个人提升'], inLibrary: true,
    passages: [
      { id: 'constraint', title: '从当时的约束讲起', text: '面试官问为什么要加缓存。先交代当时遇到什么问题：假设你的阅读器每次打开都重新请求订阅，网络一差，昨天看过的文章也打不开。说清这个约束，听的人才知道你的选择想解决什么。' },
      { id: 'cost', title: '说出选择和代价', text: '你可以只存链接，也可以把读过的正文放在本机。前者节省磁盘，后者让已经读过的文章离线可用。把选择讲完整，还要说明你愿意承担的代价，例如允许缓存短时间落后于原文。' },
      { id: 'check', title: '用一个观察收尾', text: '最后说你会怎样检查结果。比如断开网络再打开昨天的文章，观察正文和批注是否都能恢复。如果下一次遇到不同的存储预算，你会改变哪个决定？留一个具体条件，对方就能顺着追问。' },
    ],
    related: [{ id: 'rsi', reason: '把同一套追问放到 AI 研发里，看一次改进需要什么证据。' }],
  },
];

export const feedSamples = ['rss', 'rsi'].map((id) => samples.find((sample) => sample.id === id)!);
export const byId = new Map(samples.map((sample) => [sample.id, sample]));
export function readingLink(sample: Sample, section?: string, feed = false) {
  return '#' + (feed ? 'feed' : 'read') + '/' + sample.id + '/' + (section || sample.passages[0].id);
}
