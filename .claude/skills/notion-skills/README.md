# Notion skills, batch 1

24 skills, adapted from the first page of [Notion's AI Skills catalog](https://www.notion.com/templates/category/ai-skills) as it stood on 1 January 2027. Each one is a `SKILL.md` file that Claude, Claude Code or another assistant that reads this format can use. With the Notion MCP connected they read your pages, and change one only when you ask. Without it they work on pasted text.

## Research and notes

- **extract-whats-worth-keeping:** Sorts notes or logs into what stays useful and what has expired, and gives a short reference to keep. By Akshay Raveendran, [listing](https://www.notion.com/templates/extract-what-s-worth-keeping).
- **connect-the-dots:** Shows how separate facts, decisions and results relate, and labels each link strong or possible. By Akshay Raveendran, [listing](https://www.notion.com/templates/connect-the-dots).
- **summarize:** Gives the main points at a fraction of the length. By Notion, [listing](https://www.notion.com/templates/summarize).
- **create-a-one-minute-read:** Condenses a long page to 150 to 200 words. By Akshay Raveendran, [listing](https://www.notion.com/templates/create-a-one-minute-read).
- **explain:** Explains a term or passage from your notes in simple words. By Notion, [listing](https://www.notion.com/templates/explain).
- **remove-duplicates:** Merges points that are said twice and keeps everything that is said once. By Akshay Raveendran, [listing](https://www.notion.com/templates/remove-duplicates).
- **lecture-notes-cleaner:** Orders messy course notes by topic, with formulas and open questions apart. By RunBook, [listing](https://www.notion.com/templates/lecture-notes-cleaner).
- **notes-to-flashcard-queue:** Ranks what deserves a flashcard before you write any. By RunBook, [listing](https://www.notion.com/templates/notes-to-flashcard-queue).

## Planning and specs

- **find-the-missing-info:** Finds gaps in a plan or spec and turns each into a question. By Akshay Raveendran, [listing](https://www.notion.com/templates/find-the-missing-info).
- **find-what-confuses:** Reads a document as its reader would, and fixes the unclear parts. By Akshay Raveendran, [listing](https://www.notion.com/templates/find-what-confuses).
- **prd-from-raw-notes:** Turns rough notes into a PRD and marks the assumptions. By Notion, [listing](https://www.notion.com/templates/prd-from-raw-notes).
- **meeting-recap:** Pulls decisions, next steps and open questions out of meeting notes. By Notion, [listing](https://www.notion.com/templates/meeting-recap).
- **create-a-reusable-page:** Turns a finished page into a template. By Akshay Raveendran, [listing](https://www.notion.com/templates/create-a-reusable-page).
- **agent-role-designer:** Designs a narrow, safe role for an AI agent. By Neat Drawer, [listing](https://www.notion.com/templates/ai-agent-role-pack-25-ai-teammate-roles).
- **notion-skill-creator:** Creates or improves a skill for Notion AI. By Eduard, [listing](https://www.notion.com/templates/skill-creator).

## Writing and layout

- **improve-writing:** Makes text clearer and shorter with the same meaning. By Notion, [listing](https://www.notion.com/templates/improve-writing).
- **proofread:** Fixes errors only. By Notion, [listing](https://www.notion.com/templates/proofread).
- **reformat:** Fixes layout only, without changing a word. By Notion, [listing](https://www.notion.com/templates/reformat).
- **translate:** Translates and keeps tone, links and layout. By Notion, [listing](https://www.notion.com/templates/translate).
- **colorize-page:** Adds consistent colors and callouts to a Notion page. By Enrique Longoria, [listing](https://www.notion.com/templates/colorize-page).

## Product and marketing

- **content-brief-from-a-topic:** Turns a topic into a brief with outline and key points. By Notion, [listing](https://www.notion.com/templates/content-brief-from-a-topic).
- **find-your-best-marketing-angles:** Finds distinct angles, each with a need, a message and a hook. By Akshay Raveendran, [listing](https://www.notion.com/templates/find-your-best-marketing-angles).
- **find-customer-pain-points:** Finds the problems behind customer feedback, with evidence. By Akshay Raveendran, [listing](https://www.notion.com/templates/find-customer-pain-points).
- **business-model-contradiction-finder:** Finds assumptions in a business model that cannot both hold. By RunBook, [listing](https://www.notion.com/templates/business-model-contradiction-finder).

## Install in Claude (web and desktop app)

1. In Settings > Capabilities, check that code execution and file creation is on.
2. Open **Plugins** in the sidebar, then choose **Add** and **Upload plugin**. If your sidebar shows **Customize** instead, the same button is under Customize > Plugins.
3. Pick `notion-skills-batch-1.zip`. All 24 skills arrive together as one plugin called Notion Skills.

To add only one skill, zip its folder from `skills/` and upload that zip in the same place. Keep the folder name, because it has to match the skill's name.

## Install in Claude Code

- **All 24, in every project:** unzip, and put the `notion-skills-batch-1` folder in `~/.claude/skills/`. On Windows that is `.claude\skills` in your user folder. They load in the next session under names such as `/notion-skills:summarize`.
- **Only some:** copy the folders you want from `skills/` into `~/.claude/skills/`, or into `.claude/skills/` inside one project. The name is then `/summarize`. Run `/reload-skills` if one does not show up.
- **Just to try them:** `claude --plugin-dir ./notion-skills-batch-1`

If you upload them in Claude first, Claude Code 2.1.273 or later brings them in when you sign in with the same account, so there is no need to do both.

The steps come from Anthropic's pages on [skills in Claude](https://support.claude.com/en/articles/12512180-use-skills-in-claude), [skills in Claude Code](https://code.claude.com/docs/en/skills) and [plugins](https://claude.com/docs/plugins/build), read on 1 January 2027.

## Skills that overlap

- **proofread** is a smaller version of **improve-writing**. Use proofread when the wording must stay.
- **create-a-one-minute-read** is **summarize** with a fixed length.
- **find-the-missing-info** looks for facts that are absent, and **find-what-confuses** for wording that is unclear. They often flag the same line.
- **lecture-notes-cleaner** covers part of what **reformat** does.
- **colorize-page** is close to the notion-visualize skills, which go further and add diagrams and new structure.
- Notion AI already has its own Improve Writing, Proofread, Explain and Reformat skills. The files here bring the same jobs to Claude.

## Differences from the catalog

- The page shows 24 entries. One of them, the AI Agent Role Pack, is a database of 25 role templates and not a skill. **agent-role-designer** teaches its method and does not copy the 25 roles.
- **lecture-notes-cleaner** follows the template page, because its listing text describes a different skill, a study guide maker.
- **notion-skill-creator** was called Skill Creator. It has a new name so that it does not clash with the skill-creator you may already have.
- The wording is new in every file. The methods belong to the creators named above, and this is not an official Notion package.

## What was tested

- All 24 files: the header parses, the name matches the folder, the lengths are within the format's limits, and every Notion tool that a file names exists in the connected Notion MCP.
- Claude Code 2.1.358 checked the package, found all 24 skills and loaded it. It gave one warning, that no author is set.
- Four skills were followed by hand on real or sample text: find-the-missing-info, extract-whats-worth-keeping, meeting-recap and reformat. The Notion steps for finding, reading, comments, backlinks, meeting notes and database rows ran without errors; the meeting notes search found nothing in this workspace, so the skill also looks on ordinary pages.
- Not tested: the steps that write to Notion, the upload in the Claude app, the other 20 skills on real work, and whether Claude picks the right skill by itself each time.
