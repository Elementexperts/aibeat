import { canonicalUrl } from './site-seo'

export const HOME_LANGUAGES = [
  { language: 'en', label: 'English', path: '/' },
  { language: 'zh-Hans', label: '简体中文', path: '/zh-hans' },
  { language: 'zh-Hant', label: '繁體中文', path: '/zh-hant' },
  { language: 'ja', label: '日本語', path: '/ja' },
] as const

type HomeLanguage = (typeof HOME_LANGUAGES)[number]['language']
export type LocalizedHomeLanguage = Exclude<HomeLanguage, 'en'>

/** Home alternates only. Do not inherit these values on English-only pages. */
export const HOME_LANGUAGE_ALTERNATES = {
  ...(Object.fromEntries(HOME_LANGUAGES.map(({ language, path }) => [language, canonicalUrl(path)])) as Record<HomeLanguage, string>),
  'x-default': canonicalUrl('/'),
}

export const LOCALIZED_HOME_COPY = {
  "zh-Hans": {
    "tag": "AI 工具发现平台",
    "title": "发现值得使用的 AI 工具",
    "body": "探索精选 AI 工具、新兴创业产品和实用场景，找到适合你的工作方式。",
    "links": [
      "浏览 AI 工具",
      "阅读 AI 新闻",
      "提交工具"
    ],
    "section": "按使用场景探索",
    "cards": [
      [
        "写作与研究",
        "查找适合起草文稿、总结资料和探索想法的 AI 助手。"
      ],
      [
        "编程开发",
        "比较用于编写、审查和调试代码的工具。"
      ],
      [
        "音频转写",
        "查找把录音转成文字和字幕的工具。"
      ]
    ],
    "language": "语言",
    "note": "工具目录、新闻和提交表单将打开当前的英文页面。"
  },
  "zh-Hant": {
    "tag": "AI 工具探索平台",
    "title": "探索值得使用的 AI 工具",
    "body": "瀏覽精選 AI 工具、新創產品與實用案例，找到符合你需求的工作方式。",
    "links": [
      "瀏覽 AI 工具",
      "閱讀 AI 新聞",
      "提交工具"
    ],
    "section": "依使用情境探索",
    "cards": [
      [
        "寫作與研究",
        "尋找適合撰寫草稿、摘要資料與探索想法的 AI 助理。"
      ],
      [
        "程式開發",
        "比較用於撰寫、審查與除錯的程式開發工具。"
      ],
      [
        "音訊轉錄",
        "尋找將錄音轉成文字和字幕的工具。"
      ]
    ],
    "language": "語言",
    "note": "工具目錄、新聞與提交表單會開啟目前的英文頁面。"
  },
  "ja": {
    "tag": "AIツールを探す",
    "title": "自分に合うAIツールを見つけよう",
    "body": "厳選したAIツールや新しいサービスを、具体的な活用シーンから探せます。",
    "links": [
      "AIツールを見る",
      "AIニュースを読む",
      "ツールを掲載申請する"
    ],
    "section": "用途から探す",
    "cards": [
      [
        "文章作成・リサーチ",
        "下書きや要約、アイデア出しに役立つAIアシスタントを探せます。"
      ],
      [
        "プログラミング",
        "コードの作成、レビュー、デバッグに使えるツールを比較できます。"
      ],
      [
        "音声文字起こし",
        "録音からテキストや字幕を作成するツールを探せます。"
      ]
    ],
    "language": "言語",
    "note": "ツール一覧、ニュース、掲載申請フォームは現在英語で提供しています。"
  }
} satisfies Record<LocalizedHomeLanguage, {
  tag: string; title: string; body: string; links: [string, string, string];
  section: string; cards: [string, string][]; language: string; note: string;
}>
