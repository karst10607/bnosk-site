import type {ReactNode} from 'react';
import Link from '@docusaurus/Link';
import useDocusaurusContext from '@docusaurus/useDocusaurusContext';
import Layout from '@theme/Layout';
import Heading from '@theme/Heading';

import styles from './index.module.css';

type Pillar = {
  title: string;
  description: string;
  meta: string;
};

const PILLARS: Pillar[] = [
  {
    title: 'Docs as Code & Technical Writing',
    description:
      '以 Git、Markdown/MDX、Mermaid 架構圖與 CI/CD 斷鏈檢查建構可版本控管的技術文件與知識體系，涵蓋繁中、日文與英文跨語系溝通。',
    meta: 'Docusaurus · Mermaid · GitHub Actions',
  },
  {
    title: 'Self-Hosted AI & Knowledge Systems',
    description:
      '設計低成本、高隱私的自架多模態檢索與個人/團隊 AI 助理（SQLite-vec、FTS5 中文分詞、MCP Server、24H Telegram Gateway）。',
    meta: 'SQLite-vec · Gemini API · MCP · ARM VPS',
  },
  {
    title: 'Workflow & Project Infrastructure',
    description:
      '整合專案追蹤（Plane / Jira）、跨裝置知識庫（Joplin）與自動化流程，讓文件、任務與 AI 代理形成可持續推進的閉環。',
    meta: 'Plane · Docker · Caddy · Automation',
  },
];

export default function Home(): ReactNode {
  const {siteConfig} = useDocusaurusContext();

  return (
    <Layout
      title={siteConfig.title}
      description="BnosK 個人履歷、接案作品集與 Docs as Code 技術文件站"
    >
      <header className={styles.heroSection}>
        <div className={styles.heroInner}>
          <span className={styles.badge}>Docs as Code · Portfolio & Technical Notes</span>
          <Heading as="h1" className={styles.heroTitle}>
            把複雜系統寫成清晰文件，
            <br />
            把日常工作流建成可複用架構。
          </Heading>
          <p className={styles.heroLead}>
            這裡整理了我的技術文件實戰、自架 AI 知識庫架構案例、專案管理流程改造，以及個人履歷與接案合作資訊。本站本身即以
            Docusaurus + Mermaid + GitHub Actions CI 打造。
          </p>
          <div className={styles.ctaGroup}>
            <Link className="button button--primary button--lg" to="/docs/intro">
              瀏覽架構與作品集
            </Link>
            <Link className="button button--secondary button--lg" to="/blog">
              閱讀技術筆記
            </Link>
            <Link className="button button--outline button--primary button--lg" to="/resume">
              履歷與合作方式
            </Link>
          </div>
        </div>
      </header>

      <main>
        <section className={styles.section}>
          <div className={styles.sectionInner}>
            <Heading as="h2" className={styles.sectionHeading}>
              核心能力與專長領域
            </Heading>
            <div className={styles.cardGrid}>
              {PILLARS.map((item) => (
                <article key={item.title} className={styles.card}>
                  <Heading as="h3" className={styles.cardTitle}>
                    {item.title}
                  </Heading>
                  <p className={styles.cardBody}>{item.description}</p>
                  <span className={styles.cardMeta}>{item.meta}</span>
                </article>
              ))}
            </div>
          </div>
        </section>

        <section className={styles.section}>
          <div className={styles.sectionInner}>
            <Heading as="h2" className={styles.sectionHeading}>
              精選實戰案例
            </Heading>
            <div className={styles.spotlight}>
              <Heading as="h3" className={styles.cardTitle}>
                單台 ARM VPS 打造 24H 多模態個人知識庫：SQLite-vec + Joplin Postgres 直連 + Hermes Agent
              </Heading>
              <p className={styles.cardBody}>
                從痛點分析到真實落地：如何用 3072 維多模態向量 + 中英日 2-gram FTS5 索引 4,700+ 篇筆記與近 20,000
                張圖片，省下 17 GB 磁碟重複儲存，並透過 MCP 讓 Telegram 助理直接檢索筆記與回傳原圖。
              </p>
              <div className={styles.tagRow}>
                <span className={styles.tag}>SQLite-vec</span>
                <span className={styles.tag}>Gemini Embedding 2</span>
                <span className={styles.tag}>MCP Server</span>
                <span className={styles.tag}>Hermes Agent</span>
                <span className={styles.tag}>Mermaid</span>
              </div>
              <div className={styles.ctaGroup}>
                <Link
                  className="button button--primary"
                  to="/docs/case-studies/vps-sqlite-vec-hermes"
                >
                  閱讀 VPS 完整架構
                </Link>
                <Link
                  className="button button--secondary"
                  to="/docs/case-studies/mcp-streamable-http-design"
                >
                  Streamable HTTP 設計規格
                </Link>
                <Link
                  className="button button--outline button--primary"
                  to="/blog/mcp-stdio-vs-streamable-http"
                >
                  技術筆記文章
                </Link>
              </div>
            </div>
          </div>
        </section>
      </main>
    </Layout>
  );
}
