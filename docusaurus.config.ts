import {themes as prismThemes} from 'prism-react-renderer';
import type {Config} from '@docusaurus/types';
import type * as Preset from '@docusaurus/preset-classic';

const config: Config = {
  title: 'Howard Wu · Technical Writing & Docs',
  tagline: 'Docs as Code · Technical Writing · Self-Hosted AI & Knowledge Systems',
  favicon: 'img/favicon.ico',

  future: {
    v4: true,
  },

  // Deployed to GitHub Pages first; change to https://docs.bnosk.co & baseUrl '/' when binding custom domain.
  url: 'https://karst10607.github.io',
  baseUrl: '/bnosk-site/',
  organizationName: 'karst10607',
  projectName: 'bnosk-site',
  trailingSlash: false,

  onBrokenLinks: 'throw',

  markdown: {
    mermaid: true,
    hooks: {
      onBrokenMarkdownLinks: 'throw',
    },
  },

  themes: ['@docusaurus/theme-mermaid'],

  i18n: {
    defaultLocale: 'en',
    locales: ['en', 'ja', 'zh-Hant'],
    localeConfigs: {
      en: {
        label: 'English',
        htmlLang: 'en-US',
      },
      ja: {
        label: '日本語',
        htmlLang: 'ja-JP',
      },
      'zh-Hant': {
        label: '繁體中文',
        htmlLang: 'zh-Hant-TW',
      },
    },
  },

  headTags: [
    {
      tagName: 'meta',
      attributes: {
        name: 'color-scheme',
        content: 'light dark',
      },
    },
  ],

  presets: [
    [
      'classic',
      {
        docs: {
          sidebarPath: './sidebars.ts',
        },
        blog: {
          showReadingTime: true,
          feedOptions: {
            type: ['rss', 'atom'],
            xslt: true,
          },
          onInlineTags: 'warn',
          onInlineAuthors: 'warn',
          onUntruncatedBlogPosts: 'warn',
        },
        theme: {
          customCss: './src/css/custom.css',
        },
      } satisfies Preset.Options,
    ],
  ],

  themeConfig: {
    colorMode: {
      respectPrefersColorScheme: true,
    },
    mermaid: {
      theme: {light: 'neutral', dark: 'dark'},
    },
    navbar: {
      title: 'Howard Wu',
      items: [
        {
          type: 'docSidebar',
          sidebarId: 'tutorialSidebar',
          position: 'left',
          label: 'Architecture & Portfolio',
        },
        {to: '/blog', label: 'Tech Notes', position: 'left'},
        {to: '/resume', label: 'Resume', position: 'left'},
        {
          type: 'localeDropdown',
          position: 'right',
        },
        {
          href: 'https://www.linkedin.com/in/h-wu-tw/',
          label: 'LinkedIn',
          position: 'right',
        },
        {
          href: 'https://github.com/karst10607',
          label: 'GitHub',
          position: 'right',
        },
      ],
    },
    footer: {
      style: 'dark',
      links: [
        {
          title: 'Docs & Case Studies',
          items: [
            {label: 'Architecture Overview', to: '/docs/intro'},
            {
              label: 'ARM VPS Multimodal KB',
              to: '/docs/case-studies/vps-sqlite-vec-hermes',
            },
            {
              label: 'MCP Streamable HTTP Spec',
              to: '/docs/case-studies/mcp-streamable-http-design',
            },
            {
              label: 'AI Governance (ISO 42001)',
              to: '/docs/case-studies/ai-governance-iso42001-control-matrix',
            },
          ],
        },
        {
          title: 'Notes & Resume',
          items: [
            {label: 'Tech Notes', to: '/blog'},
            {label: 'Resume', to: '/resume'},
          ],
        },
        {
          title: 'Connect',
          items: [
            {label: 'LinkedIn', href: 'https://www.linkedin.com/in/h-wu-tw/'},
            {label: 'GitHub', href: 'https://github.com/karst10607'},
          ],
        },
      ],
      copyright: `Copyright © ${new Date().getFullYear()} Howard Wu. Built with Docusaurus & Docs as Code.`,
    },
    prism: {
      theme: prismThemes.github,
      darkTheme: prismThemes.dracula,
      additionalLanguages: ['bash', 'python', 'yaml', 'sql', 'docker', 'json'],
    },
  } satisfies Preset.ThemeConfig,
};

export default config;
