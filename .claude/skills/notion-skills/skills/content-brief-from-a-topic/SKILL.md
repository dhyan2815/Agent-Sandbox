---
name: content-brief-from-a-topic
description: Turns a topic into a brief that a writer can start from, with audience, goal, outline, key points, keywords and a working title. Use when the user asks for a content brief or an outline for a blog post, article, video or newsletter. Not for writing the piece itself.
compatibility: Uses the Notion MCP connector when it is available. Also works on pasted text.
metadata:
  source: https://www.notion.com/templates/content-brief-from-a-topic
  original-creator: Notion
---

# Content brief from a topic

Settle who it is for and what it should do before you outline anything.

## Steps

1. Settle the audience and the goal. If the user gave neither, ask once, or suggest one of each and mark them as assumptions.
2. Gather what the user already has. With the Notion MCP, run `notion-search` with the topic as `query`, then `notion-fetch` the best few pages. Link what you use.
3. Choose the one thing that the reader should take away.
4. Outline with headings in the order a reader would ask the questions.
5. Under each heading, list the points to make and the data or example it needs. Mark data that still has to be found.
6. Suggest keywords in the words that the audience would type. Say that they are ideas unless you checked search data.

## Output

1. **Audience and goal**
2. **Outline**
3. **Key points and data to include**
4. **Keywords**
5. **Working title:** one, with two alternatives

## Rules

- Do not make up statistics, quotes or sources.
- Keep the brief to one page. It starts the work and does not replace it.

## Deliver

Answer in chat and leave the source page as it is. Write to Notion only when the user asks for it:

- Add to a page: `notion-update-page` with `page_id`, `command: "insert_content"`, `content` and `position: {"type": "end"}`.
- Make a new page: `notion-create-pages` with `pages: [{"properties": {"title": "..."}, "content": "..."}]` and `parent: {"type": "page_id", "page_id": "..."}`. If no place was named, send `creation_mode: "draft"` in place of `parent` and say that the page is private.
- Before the first write, read `notion://docs/notion-flavored-markdown-spec` with `notion-fetch`. Pass on any `warnings` that the write returns.

## Without the Notion MCP

Ask the user to paste the text or attach a Markdown export of the page, then follow the same steps. Return the result in chat as Markdown that can be pasted into Notion. Never say that a page was read or changed when it was not.

## Source

Adapted from [Content brief from a topic](https://www.notion.com/templates/content-brief-from-a-topic) by Notion in the Notion Marketplace. The method is theirs; the wording here is new, and the Notion MCP steps were added.
