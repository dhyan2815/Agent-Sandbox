# Agent Workbench

> **Experimental CLI tools & AI agents workspace.** Tests capabilities of Claude Code, Gemini CLI, n8n, and integrations for content creation, automation, and AI-assisted development.

<p align="center">
  <img src="https://img.shields.io/badge/Claude-Code-purple?style=flat-square&logo=anthropic" alt="Claude Code">
  <img src="https://img.shields.io/badge/Gemini-CLI-blue?style=flat-square&logo=google" alt="Gemini CLI">
  <img src="https://img.shields.io/badge/Codex-CLI-orange?style=flat-square&logo=openai" alt="Codex CLI">
  <img src="https://img.shields.io/badge/n8n-Workflow%20Automation-ff6e4c?style=flat-square&logo=n8n" alt="n8n">
  <img src="https://img.shields.io/badge/Status-Experimental-orange?style=flat-square" alt="Status">
</p>

**Website:** <https://dhyan-agent-workbench.vercel.app> (PIN protected, source in [`site-next/`](site-next/README.md))

## What is This?

A structured playground for experimenting with AI agents and CLI automation tools. Built for rapid prototyping, content generation, machine learning practice, and workflow automation using Claude Code, Gemini CLI, Codex CLI, and n8n.

### Core Focus Areas

| Tool / Directory | Purpose | Docs / Path |
|------------------|---------|-------------|
| **Claude Code** | Agentic AI for code generation, refactoring, automation | [CLAUDE.md](./CLAUDE.md) |
| **Gemini CLI** | Workflow automation via Google Gemini models | [GEMINI.md](./GEMINI.md) |
| **Codex CLI** | OpenAI's CLI for code tasks and agentic workflows | [`.codex/`](./.codex/) |
| **n8n Workflows** | Event-driven API & service automations | [`n8n-workflows/`](./n8n-workflows/) |
| **Higgsfield AI** | AI image, video, 3D, audio, and full-stack web generation | [`.agents/skills/`](./.agents/skills/) |
| **HyperFrames** | HTML-to-video: compositions, motion, captions, rendering | [`.agents/skills/`](./.agents/skills/) |
| **Security Audit** | Source-first vulnerability review ([cloudflare/security-audit-skill](https://github.com/cloudflare/security-audit-skill)) | [`.claude/skills/security-audit/`](./.claude/skills/security-audit/) |
| **Hyper-RAG** | Agentic RAG (LangGraph, hybrid retrieval, citations) with a measured evaluation harness | [`hyper-rag/`](./hyper-rag/) |
| **ML & Python Playground** | Jupyter notebooks & scripts for ML, Pandas, NumPy, and algorithms | [`playground/`](./playground/) |
| **Excalidraw & Visuals** | Architecture & workflow diagrams | [`visuals/`](./visuals/) |
| **DESIGN.md** | Brand-consistent UI generation system | [`designs/DESIGN.md`](./designs/DESIGN.md) |

---

## Directory Structure & Workspace Layout

```
Agent-Workbench/
├── .agents/skills/      # Higgsfield AI, HyperFrames video & design skills (27 skills)
├── .claude/skills/      # Modular AI instruction skills (54 own; 22 symlinked from .agents)
├── .codex/ .opencode/   # Codex CLI & OpenCode configuration
├── architecture/        # Architecture notes
├── assets/ data/        # Static assets & datasets
├── content/ researches/ # Content drafts & research notes
├── designs/             # DESIGN.md brand UI specifications & templates
├── docs/                # Experiment logs, MCP server specs & technical documentation
├── hyper-rag/           # Agentic RAG system with eval harness (Python project, own README)
├── linkedin-data/       # Cached analytics & reference data for LinkedIn automation
├── mcp/                 # Custom Model Context Protocol (MCP) server implementations
├── n8n-workflows/       # Exported n8n workflow blueprints (Chatbots, Document Assistants)
├── notebooks/           # Jupyter notebooks for NLP (Empathy Detection), ML intro, and practice
├── openwiki/            # Open source repo documentation agent workspace
├── playground/          # Machine learning (Pandas/NumPy) & Python interview notebooks
├── references/          # Reference material
├── scripts/             # Automation scripts (GitHub profile quote updater, CLI utilities)
└── visuals/             # Excalidraw architecture & cross-tool workflow diagrams
```

---

## Skills System

> Invoke via `/skill-name` or agent CLI tools

Skills are modular AI instruction sets stored in [`.claude/skills/`](./.claude/skills/) and [`.agents/skills/`](./.agents/skills/). Each skill contains specialized workflows, prompts, and references for specific tasks.

81 unique skills in 6 categories (22 are shared between both roots via symlinks):

### Content Creation

| Skill | Function |
|-------|----------|
| `voice-builder` | Build personal voice profile from samples |
| `post-writer` | Write in your authentic voice (requires voice.md) |
| `post-formatter` | Apply PAS/AIDA/STAR/SLAY frameworks |
| `hook-generator` | 6 viral hook variations |
| `post-scorer` | Score against performance data |
| `content-matrix` | 32 post ideas from content pillars |
| `graphic-designer` | HTML/CSS, AI-generated visuals, and SVG vector graphics |
| `gemini-carousel` | LinkedIn carousels (1080×1350) |
| `gemini-infographic` | Whiteboard-style images |
| `quote-post` | Quote graphics + Gemini prompts |
| `youtube-thumbnail` | CTR-optimized thumbnails |
| `reels-scripting` | Reel scripts from reference content |
| `newsletter-voice` | Newsletter-specific voice profiling |
| `humanizer` | Remove signs of AI-generated writing from text |
| `canvas-design` | Create visual art in .png and .pdf using design philosophy |
| `chatgpt-image-ad` | Meta ad creative generation for Arcads & GPT-Image-2 |

### LinkedIn Tools

| Skill | Function |
|-------|----------|
| `linkedin-profile-optimizer` | Rewrite profile for conversions (URL-based extraction) |
| `linkedin-comment-generator` | Non-generic engagement comments (15 variants: mood, humor & Analytical Connector) |
| `pinned-comment` | Signature pinned comments |
| `analytics-dashboard` | Interactive performance dashboard |
| `niche-research` | 20 trending stories (7 days) |
| `profile-optimizer` | Full profile rebuild with image prompts |
| `writing-linkedin-posts` | LinkedIn post creation |
| `linkedin-sequence` | 2-message DM sequence after connection accepted |
| `media-type-suggestor` | Suggest LinkedIn media types based on post content |

### Developer Tools

| Skill | Function |
|-------|----------|
| `notion-skills` | Collection of 24 writing, research, meeting and planning skills for Notion |
| `visual-explainer` | HTML diagrams, slides, diff/plan reviews, data tables |
| `skills-mcp-builder` | Build MCP servers ([reference](https://modelcontextprotocol.io/)) |
| `skills-md-to-pdf-converter` | Markdown → PDF reports |
| `design-doc-mermaid` | Mermaid diagrams |
| `excalidraw-diagram-generator` | Excalidraw diagrams |
| `web-design-reviewer` | UI/UX audit & automated fixes |
| `use-tinyfish` | Web scraping and automation with natural language |
| `project-idea-validator` | Research project ideas against live data |
| `creating-pr` | GitHub PR creation workflow |
| `issue-workflow` | GitHub Issues management |
| `gh-issues` | Auto-fix GitHub issues using parallel sub-agents |
| `pr-comment` | Post comments on PRs |
| `ai-wrapper-product` | AI wrapper product development guide |
| `gog` | Google Workspace CLI for Gmail, Calendar, Drive, Contacts, Sheets, and Docs |
| `pdf-reading` | Read, inspect, or extract content from PDF files |
| `pdf` | Comprehensive PDF processing (merge, split, OCR, forms, watermark) |
| `readme-generator` | Generates comprehensive README.md files by analyzing codebase structure |
| `ui-design-system` | UI design system toolkit with design token generation |
| `humanize-code` | Remove robotic AI structures and patterns from code and text |
| `code-refactoring` | Automated code refactoring & clean code transformations |
| `security-audit` | Source-first security review; full audit writes REPORT.md + findings.json (sandboxed, never probes live systems) |
| `product-brainstorming` | Brainstorm and shape product ideas |
| `figma` | Figma design-to-code workflows |

### Graphics, Video & Higgsfield AI

| Skill | Function |
|-------|----------|
| `higgsfield-generate` | Generate images, videos, 3D assets, and audio via Higgsfield AI |
| `higgsfield-marketplace-cards` | Generate e-commerce compliant product cards & A+ content |
| `higgsfield-product-photoshoot` | Generate professional brand and studio product photography |
| `higgsfield-soul-id` | Train identity-faithful Soul Character facial models |
| `higgsfield-websites` | Build, edit & deploy full-stack React 19 + TanStack Start web apps |
| `website-to-hyperframes` | Convert websites to HyperFrames videos |
| `pptx` | Generate and validate professional OOXML PowerPoint presentations |
| `hallmark` | Design websites and pages that look designed, not generated |

### HyperFrames Video & Motion

| Skill | Function |
|-------|----------|
| `hyperframes` | Core HTML-to-video entry point |
| `hyperframes-core` | Composition contract: timing, tracks, sub-compositions |
| `hyperframes-cli` | CLI loop: init, lint, preview, render |
| `hyperframes-animation` | Motion rules, blueprints, transitions, runtime adapters |
| `hyperframes-keyframes` | Seek-safe punch-ins, zooms, camera moves |
| `hyperframes-creative` | Palettes, typography, narration, beat planning |
| `hyperframes-audio` | Audio and audio-reactive visuals |
| `hyperframes-registry` / `hyperframes-studio` | Component registry & studio editing |
| `embedded-captions` | Styled caption modes and themes |
| `motion-graphics` | Motion graphics videos |
| `music-to-video` | Turn music into video |
| `faceless-explainer` | Faceless explainer videos |
| `general-video` | General-purpose video creation |
| `product-launch-video` | Product launch videos |
| `pr-to-video` | Turn pull requests into videos |
| `remotion-to-hyperframes` | Convert Remotion projects to HyperFrames |
| `talking-head-recut` | Recut talking-head footage |
| `slideshow` | Slideshow videos |
| `media-use` | Media sourcing and handling |

### Apify Automation

| Skill | Function |
|-------|----------|
| `apify-actor-development` | Build & deploy Apify actors (with full schema references) |
| `apify-content-analysis` | Analyze content using Apify actors |
| `apify-lead-generation` | Automated lead generation via Apify |
| `apify-market-research` | Market research using Apify datasets |
| `apify-trend-analysis` | Trend analysis with Apify actors |

---

### Quick Links

| Resource | Location |
|----------|----------|
| Architecture Docs | [`.claude/docs/ARCHITECTURE.md`](./.claude/docs/ARCHITECTURE.md) |
| Coding Standards | [`.claude/rules/`](./.claude/rules/) |
| n8n Workflows | [`n8n-workflows/`](./n8n-workflows/) |
| Visual Diagrams | [`visuals/`](./visuals/) |
| Brand Designs | [`designs/`](./designs/) |
| ML & NLP Notebooks | [`notebooks/`](./notebooks/) |
| ML & Python Playground | [`playground/`](./playground/) |
| Automation Scripts | [`scripts/`](./scripts/) |

---

## Key Features

- **81 Specialized AI Skills** — Distributed across `.claude/skills/` and `.agents/skills/`, covering content creation, LinkedIn optimization, ad creative generation, developer utilities, security auditing, HyperFrames video, Apify scraping, presentations, and Higgsfield AI generation.
- **Higgsfield AI & Full-Stack Web Suite** — Multi-modal generation for studio product photography, marketplace cards, Soul identity training, and full-stack React 19 + TanStack Start web deployment on Cloudflare Workers.
- **ML, NLP & Python Practice Playground** — Structured notebooks in `notebooks/` (Empathy Detection NLP) and `playground/` for Pandas data manipulation, NumPy arrays, SQL, and Python interview algorithms.
- **Automated Profile & Scripting Workflows** — Native GitHub Actions workflows and PowerShell scripts (`scripts/update-profile-quote.ps1`, `gemini-summarize.ps1`) for daily GitHub profile README quote rotation and headless CLI summarization.
- **Custom MCP Server Suite** — Advanced Model Context Protocol server implementations in `mcp/` featuring persistent memory entries, repository file search, and structured logging.
- **n8n Workflow Automation** — Event-driven automations in `n8n-workflows/` for Telegram chatbots, AI document assistants, and lead generation.
- **Brand Design System** — DESIGN.md templates in `designs/` for brand-consistent UI generation across Apple, Vercel, Spotify, Nike, and more.
- **Visual & Diagrammatic Docs** — Excalidraw and Mermaid architecture diagrams in `visuals/` and `docs/`.

---

## Architecture Highlights

### DESIGN.md System

Inspired by [Google Stitch's design language concept](https://github.com/VoltAgent/awesome-design-md), DESIGN.md files enable brand-consistent UI generation:

> *"A document where an experienced designer explains a brand's visual language to a developer who's seeing it for the first time."*

The system includes 9 standard sections: visual theme, color palette, typography, components, layout, depth, do's/don'ts, responsive behavior, and agent prompts.

### Multi-Root Skill & Agent Structure

The repository organizes AI agent instructions across two customization roots:
- `.claude/skills/` — Task-specific skills for content creation, code manipulation, document processing, and workflows.
- `.agents/skills/` — Higgsfield AI suites, HyperFrames video skills and design skills. Shared skills are symlinked into `.claude/skills/`.
- Both folders are tracked in git.

Each skill follows a consistent pattern:
- `SKILL.md` — Core instructions & workflows with YAML frontmatter
- `references/` & `scripts/` — Supporting templates, prompt references, and automation scripts

---

## References & Credits

| Resource | Link |
|----------|------|
| Claude Code | [claude.ai/code](https://claude.ai/code) |
| Gemini CLI | [ai.google.dev/gemini-api/docs](https://ai.google.dev/gemini-api/docs) |
| n8n | [n8n.io](https://n8n.io) |
| MCP Protocol | [modelcontextprotocol.io](https://modelcontextprotocol.io) |
| DESIGN.md Concept | [awesome-design-md](https://github.com/VoltAgent/awesome-design-md) |
| Excalidraw | [excalidraw.com](https://excalidraw.com) |

---

*Experimental playground. Not production-ready. Built for learning and rapid prototyping.*

---

## Recent Additions

- **Security Audit Skill (`.claude/skills/security-audit`)** — Added Cloudflare's source-first security-audit skill with schema and ledger validators.
- **HyperFrames Video Suite** — Added 20+ video, motion, caption and design skills (HyperFrames, `hallmark`, `figma`, `media-use` and more) in `.agents/skills/`, symlinked into `.claude/skills/`.
- **Tracking `.claude/` and `.agents/`** — Removed both from `.gitignore`; `settings.local.json` stays ignored.
- **ChatGPT Image Ad Skill (`.claude/skills/chatgpt-image-ad`)** — Integrated Arcads / GPT-Image-2 ad creative generation skill for high-converting Meta & paid-social ads.
- **NLP & Machine Learning Notebooks (`notebooks/`)** — Added `LL_Empathy_Detection.ipynb` for NLP empathy detection modeling along with ML introduction and practice notebooks.
- **Native GitHub Action Automation** — Migrated profile README quote rotation natively into GitHub Actions for automated daily execution across repositories.
- **Higgsfield AI Skill Suite (`.agents/skills/`)** — Integrated 5 full-stack Higgsfield skills: `higgsfield-generate`, `higgsfield-marketplace-cards`, `higgsfield-product-photoshoot`, `higgsfield-soul-id`, and `higgsfield-websites` (React 19 + TanStack Start SSR deployment).
- **Skill Suite Expansion (57 skills at the time)** — Added `chatgpt-image-ad`, `code-refactoring`, PowerPoint OOXML generator (`pptx`), full PDF processing suite (`pdf`), AI code de-roboticizer (`humanize-code`), and SVG vector support in `graphic-designer`.

---

<p align="center">
  <a href="https://github.com/dhyan2815">GitHub</a> · 
  <a href="https://linkedin.com/in/dhyan2815">LinkedIn</a>
</p>