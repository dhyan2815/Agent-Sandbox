---
name: notion-skill-creator
description: Creates or improves a reusable skill for Notion AI from a workflow, an example or an old draft, with a clear trigger, short instructions and test requests. Use when the user wants a new Notion skill, wants a Notion page turned into a skill, or says a Notion skill is not working well. For skills that live only in Claude, use a general skill creator.
compatibility: Uses the Notion MCP connector when it is available. Also works on pasted text.
metadata:
  source: https://www.notion.com/templates/skill-creator
  original-creator: Eduard
---

# Notion skill creator

Write the shortest set of instructions that makes the assistant do the job right each time.

## Look first

With the Notion MCP connected:

- Read Notion's own guide: `notion-fetch` with `id: "notion://docs/skills"`.
- See what exists: `notion-get-enabled-skills`. If one overlaps, suggest improving it, or state how the two differ.
- To improve a skill, read the current one with `notion-download-skill` and its page `id` before you suggest anything.

## Steps

1. Settle whether this is a new skill or a change to one.
2. Take the requirements from the conversation and examples. Ask one question at a time, and only when the answer changes the result: scope, inputs, output, what success looks like, what needs approval.
3. Ask for one to three real requests that the skill should handle.
4. Draft three parts:
   - **Name:** short, and says the action.
   - **Description:** what it does, when to use it, when not to. The assistant chooses a skill by this text, so put the triggers here.
   - **Instructions:** inputs, steps, output format, exceptions, limits.
5. Cut every line that would not change what the assistant does.
6. Be strict where a mistake is costly and loose where several ways work. Say what to do when an input or a tool is missing.
7. Add a script or an extra file only if it saves repeated work.
8. Write two or three test requests with the result you expect, and one request where the skill should stay out.
9. When improving, run the old and new version on the same requests. Fix the cause and not the one example.

## Save

Show the name, description, full instructions and the place first. Save after a yes:

- New: `notion-create-pages` with `"is_skill": true` on the page, and a `parent` or `creation_mode: "draft"`.
- An existing page that is ready as it is: `notion-convert-page-to-skill` with `page_url`.
- A change: `notion-update-page` with `command: "update_content"`, and leave the rest of the page alone.

## Rules

- Do not run a test that changes live pages, costs money or messages someone without a yes.
- Report what changed, what was really tested and what was not. A planned test is not a test.

## Without the Notion MCP

Ask for the current skill as pasted text. Return the name, description and instructions in chat, and tell the user to paste them into a Notion page and turn that page into a skill in Notion.

## Source

Adapted from [Skill Creator](https://www.notion.com/templates/skill-creator) by Eduard in the Notion Marketplace. The method is theirs; the wording here is new, and the Notion MCP steps were added. Renamed from Skill Creator so that it does not clash with the skill-creator that many Claude users already have.
