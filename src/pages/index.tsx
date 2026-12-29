import type {ReactNode} from 'react';
import Link from '@docusaurus/Link';
import Translate, {translate} from '@docusaurus/Translate';
import useDocusaurusContext from '@docusaurus/useDocusaurusContext';
import Layout from '@theme/Layout';
import Heading from '@theme/Heading';

import styles from './index.module.css';

type Pillar = {
  id: string;
  title: string;
  description: string;
  meta: string;
};

function getPillars(): Pillar[] {
  return [
    {
      id: 'docs',
      title: translate({
        id: 'home.pillar.docs.title',
        message: 'Docs as Code & Technical Writing',
      }),
      description: translate({
        id: 'home.pillar.docs.description',
        message:
          'Building version-controlled technical documentation and knowledge architecture with Git, Markdown/MDX, Mermaid diagrams, and CI/CD broken-link checks across English, Japanese, and Traditional Chinese.',
      }),
      meta: 'Docusaurus · Mermaid · GitHub Actions',
    },
    {
      id: 'ai',
      title: translate({
        id: 'home.pillar.ai.title',
        message: 'Self-Hosted AI & Knowledge Systems',
      }),
      description: translate({
        id: 'home.pillar.ai.description',
        message:
          'Designing low-cost, privacy-first multimodal retrieval and 24/7 AI assistants powered by SQLite-vec, CJK 2-gram FTS5, MCP servers, and Telegram gateways.',
      }),
      meta: 'SQLite-vec · Gemini API · MCP · ARM VPS',
    },
    {
      id: 'workflow',
      title: translate({
        id: 'home.pillar.workflow.title',
        message: 'Workflow & Project Infrastructure',
      }),
      description: translate({
        id: 'home.pillar.workflow.description',
        message:
          'Connecting project tracking (Plane / Jira), cross-device knowledge bases (Joplin / Notion), and automation pipelines so docs, tickets, and AI agents form a continuous loop.',
      }),
      meta: 'Plane · Docker · Caddy · Automation',
    },
  ];
}

export default function Home(): ReactNode {
  const {siteConfig} = useDocusaurusContext();
  const pillars = getPillars();

  return (
    <Layout
      title={siteConfig.title}
      description={translate({
        id: 'home.meta.description',
        message:
          'Howard Wu (BnosK) — Technical Writer portfolio, Docs as Code architecture, and self-hosted AI knowledge systems',
      })}
    >
      <header className={styles.heroSection}>
        <div className={styles.heroInner}>
          <span className={styles.badge}>
            <Translate id="home.hero.badge">
              Docs as Code · Portfolio & Technical Notes
            </Translate>
          </span>
          <Heading as="h1" className={styles.heroTitle}>
            <Translate id="home.hero.title.line1">
              Turn complex systems into clear docs,
            </Translate>
            <br />
            <Translate id="home.hero.title.line2">
              turn daily workflows into reusable architecture.
            </Translate>
          </Heading>
          <p className={styles.heroLead}>
            <Translate id="home.hero.lead">
              Technical writing case studies, self-hosted AI knowledge base architectures, workflow modernization notes, and consulting services by Howard Wu. Built with Docusaurus, Mermaid, and GitHub Actions CI.
            </Translate>
          </p>
          <div className={styles.ctaGroup}>
            <Link className="button button--primary button--lg" to="/docs/intro">
              <Translate id="home.hero.cta.docs">
                Explore Architecture & Portfolio
              </Translate>
            </Link>
            <Link className="button button--secondary button--lg" to="/blog">
              <Translate id="home.hero.cta.blog">Read Tech Notes</Translate>
            </Link>
            <Link className="button button--outline button--primary button--lg" to="/resume">
              <Translate id="home.hero.cta.resume">Resume & Consulting</Translate>
            </Link>
          </div>
        </div>
      </header>

      <main>
        <section className={styles.section}>
          <div className={styles.sectionInner}>
            <Heading as="h2" className={styles.sectionHeading}>
              <Translate id="home.pillars.heading">
                Core Capabilities & Focus Areas
              </Translate>
            </Heading>
            <div className={styles.cardGrid}>
              {pillars.map((item) => (
                <article key={item.id} className={styles.card}>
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
              <Translate id="home.spotlight.heading">
                Featured Case Study
              </Translate>
            </Heading>
            <div className={styles.spotlight}>
              <Heading as="h3" className={styles.cardTitle}>
                <Translate id="home.spotlight.title">
                  Building a 24/7 Multimodal Personal Knowledge Hub on a Single ARM VPS: SQLite-vec + Joplin Postgres Direct Read + Hermes Agent
                </Translate>
              </Heading>
              <p className={styles.cardBody}>
                <Translate id="home.spotlight.body">
                  From pain points to production: indexing 4,700+ notes and ~20,000 images with 3072-dim multimodal embeddings and CJK 2-gram FTS5, saving 17 GB of duplicate disk space via read-only Postgres access, and delivering original photos directly in Telegram through MCP.
                </Translate>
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
                  <Translate id="home.spotlight.cta.vps">
                    Read VPS Architecture
                  </Translate>
                </Link>
                <Link
                  className="button button--secondary"
                  to="/docs/case-studies/mcp-streamable-http-design"
                >
                  <Translate id="home.spotlight.cta.mcp">
                    Streamable HTTP Spec
                  </Translate>
                </Link>
                <Link
                  className="button button--outline button--primary"
                  to="/blog/mcp-stdio-vs-streamable-http"
                >
                  <Translate id="home.spotlight.cta.blog">
                    Read Blog Post
                  </Translate>
                </Link>
              </div>
            </div>
          </div>
        </section>
      </main>
    </Layout>
  );
}
