import { readFileSync } from 'node:fs'
import { defineConfig } from 'vitepress'
import { withMermaid } from 'vitepress-plugin-mermaid'

const repo = 'https://github.com/devharshthakur/opencode'
const { version } = JSON.parse(
  readFileSync(new URL('../../package.json', import.meta.url), 'utf8')
)

export default withMermaid(
  defineConfig({
    base: '/opencode/',
    title: 'oc',
    description:
      'A ready-made OpenCode setup that plans before it builds, asks before it ships, and keeps every change local until you say so.',
    lang: 'en-US',
    cleanUrls: true,
    lastUpdated: true,
    // Keep public /concepts/agents and /reference/agents URLs without naming
    // source files agents.md (case-insensitive macOS auto-injects AGENTS.md).
    rewrites: {
      'concepts/agent-roles.md': 'concepts/agents.md',
      'reference/agent-catalog.md': 'reference/agents.md'
    },
    head: [
      ['link', { rel: 'icon', type: 'image/svg+xml', href: '/opencode/favicon.svg' }],
      ['meta', { name: 'theme-color', content: '#4f46e5' }]
    ],
    themeConfig: {
      logo: '/logo.svg',
      siteTitle: false,
      nav: [
        { text: 'Introduction', link: '/introduction/why-oc', activeMatch: '/introduction/' },
        { text: 'Guides', link: '/guides/', activeMatch: '/guides/' },
        { text: 'Concepts', link: '/concepts/agents', activeMatch: '/concepts/' },
        { text: 'Reference', link: '/reference/commands', activeMatch: '/reference/' },
        {
          text: `v${version}`,
          items: [
            { text: 'Changelog', link: '/project/changelog' },
            { text: 'Releases', link: `${repo}/releases` }
          ]
        }
      ],
      sidebar: [
        {
          text: 'Introduction',
          items: [
            { text: 'Why oc', link: '/introduction/why-oc' },
            { text: 'How it works', link: '/introduction/how-it-works' },
            { text: 'Install', link: '/introduction/install' },
            { text: 'Your first task', link: '/introduction/first-task' }
          ]
        },
        {
          text: 'Guides',
          items: [
            { text: 'Choosing a command', link: '/guides/' },
            { text: 'Plan and build a feature', link: '/guides/plan-and-build' },
            { text: 'Fix a bug', link: '/guides/fix-a-bug' },
            { text: 'Quick tasks and questions', link: '/guides/quick-tasks' },
            { text: 'Improve a codebase', link: '/guides/improve-codebase' },
            { text: 'Commit and open a PR', link: '/guides/commit-and-pr' },
            { text: 'Work with GitHub', link: '/guides/github' },
            { text: 'Use workers', link: '/guides/use-workers' },
            { text: 'Customize oc', link: '/guides/customize' }
          ]
        },
        {
          text: 'Concepts',
          items: [
            { text: 'Agents', link: '/concepts/agents' },
            { text: 'Commands and skills', link: '/concepts/commands-and-skills' },
            { text: 'Approval gates', link: '/concepts/approval-gates' },
            { text: 'Isolation', link: '/concepts/isolation' },
            { text: 'Compaction', link: '/concepts/compaction' }
          ]
        },
        {
          text: 'Reference',
          items: [
            { text: 'Commands', link: '/reference/commands' },
            { text: 'Agents', link: '/reference/agents' },
            { text: 'Skills', link: '/reference/skills' },
            { text: 'Plugins', link: '/reference/plugins' },
            { text: 'Configuration', link: '/reference/configuration' }
          ]
        },
        {
          text: 'Project',
          items: [
            { text: 'FAQ', link: '/project/faq' },
            { text: 'Troubleshooting', link: '/project/troubleshooting' },
            { text: 'Changelog', link: '/project/changelog' }
          ]
        }
      ],
      search: { provider: 'local' },
      socialLinks: [{ icon: 'github', link: repo }],
      editLink: {
        pattern: `${repo}/edit/main/docs/:path`,
        text: 'Edit this page on GitHub'
      },
      outline: { level: [2, 3] },
      footer: {
        message: 'Released under the MIT License.',
        copyright: 'Copyright © 2026 Harsh Thakur'
      }
    },
    mermaid: {
      theme: 'neutral'
    },
    // vitepress-plugin-mermaid 2.0.17 predates mermaid's CommonJS `fastdom` dependency;
    // without pre-bundling it, `vitepress dev` renders a blank page.
    vite: {
      optimizeDeps: {
        include: ['mermaid > fastdom', 'mermaid > fastdom/extensions/fastdom-promised.js']
      }
    }
  })
)
