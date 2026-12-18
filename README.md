# OpenCloud plugins

The OpenCloud plugin for ChatGPT, Codex, Claude Code, Cowork, Claude chat,
Cursor, Gemini CLI, and MCP Registry clients (VS Code & GitHub Copilot).
It bundles OpenCloud's hosted connector, `https://mcp.opencloud.ai`, with a
skill that guides the assistant through OpenCloud's build, preview and publish
steps. The Claude plugin bundle lives in [`plugins/opencloud`](plugins/opencloud),
the ChatGPT/Codex bundle lives in [`plugins/opencloud-codex`](plugins/opencloud-codex),
and the Cursor bundle lives in [`plugins/opencloud-cursor`](plugins/opencloud-cursor);
their shared README is what people see when they browse the plugin.

## Install in ChatGPT and Codex

```bash
codex plugin marketplace add opencloud-ai/agent-plugins
```

Restart the ChatGPT desktop app, open **Plugins**, choose **OpenCloud
Platform** and install **OpenCloud**. Start a new chat and sign in when
asked. Once OpenAI's plugin directory lists OpenCloud, people can install it
from there instead.

## Install in Claude Code

```bash
claude plugin marketplace add opencloud-ai/agent-plugins
claude plugin install opencloud@opencloud-platform
```

On Claude Code 2.1.275 or later, one command in a session does both:
`/plugin install opencloud --marketplace opencloud-ai/agent-plugins`.

Start a new session or run `/reload-plugins`. The skill runs by itself for
matching requests and is also available as `/opencloud:build-apps`. Every
Claude Code session uses the plugin's hosted OpenCloud connector directly;
manage sign-in under `/mcp`.

## Claude on the web, desktop and mobile

Add `opencloud-ai/agent-plugins` as a marketplace under **Customize >
Plugins** on claude.ai and install **OpenCloud**. The plugin brings the skill
and lists the connector on its **Connectors** tab, where you connect it.
Plugins installed on claude.ai also reach Claude Code as `opencloud@synced`.

Without the plugin, people can still add `https://mcp.opencloud.ai` under
**Customize > Connectors**. They then get OpenCloud's tools without the skill.

## Install in Gemini CLI

```bash
gemini extensions install https://github.com/opencloud-ai/agent-plugins
```

This repository includes a root `gemini-extension.json` (with OAuth enabled
for dynamic discovery) and `skills/build-apps/SKILL.md` pointing at
`https://mcp.opencloud.ai`. Run `/mcp auth opencloud` in Gemini CLI to sign
in or refresh authentication. Antigravity (`agy`) users can import the
installed Gemini CLI extension via `agy plugin import gemini`, or add
`https://mcp.opencloud.ai` directly as a remote MCP server.

## Install in Cursor

Install **OpenCloud** from the Cursor Marketplace once listed, or try the
Cursor bundle locally by copying or symlinking `plugins/opencloud-cursor`
into `~/.cursor/plugins/local`.

## Official MCP Registry (VS Code & GitHub Copilot)

`server.json` publishes the remote Streamable HTTP MCP server under
`ai.opencloud/opencloud` on `registry.modelcontextprotocol.io`.

## Layout

```text
.claude-plugin/marketplace.json     The "opencloud-platform" marketplace for Claude
.agents/plugins/marketplace.json    The same marketplace for ChatGPT and Codex
.cursor-plugin/marketplace.json     The same marketplace for Cursor
gemini-extension.json               Gemini CLI extension manifest
server.json                         Official MCP Registry manifest (ai.opencloud/opencloud)
skills/build-apps/SKILL.md          Root skill copy for Gemini CLI extensions (byte-identical)
plugins/opencloud/                  The Claude plugin bundle
  .claude-plugin/plugin.json        Claude manifest and directory listing fields
  .claude-plugin/icon.png           Canonical listing icon
  .mcp.json                         The hosted OpenCloud connector (Claude-strict)
  skills/build-apps/SKILL.md        Workflow and safety guide for the assistant
plugins/opencloud-codex/            The ChatGPT and Codex plugin bundle
  .codex-plugin/plugin.json         ChatGPT and Codex manifest, listing and review cases
  .mcp.json                         The hosted OpenCloud connector with OpenAI OAuth DCR metadata
  assets/icon.png                   Listing icon (byte-identical to .claude-plugin/icon.png)
  skills/build-apps/SKILL.md        Shared workflow and safety guide (byte-identical)
  skills/build-apps/agents/         Codex skill interface and MCP dependency metadata
plugins/opencloud-cursor/           The Cursor Marketplace plugin bundle
  .cursor-plugin/plugin.json        Cursor plugin manifest
  mcp.json                          The hosted OpenCloud connector
  assets/icon.png                   Listing icon (byte-identical)
  skills/build-apps/SKILL.md        Shared workflow and safety guide (byte-identical)
scripts/                            Package tests, the live tool check and the OpenAI packager
submission/                         Notes for the OpenAI and Claude directory submissions
```

## Check a change

```bash
npm test
npm run validate
npm run check:live
```

`npm test` checks the manifests, the skill, the package rules of Anthropic's
plugin directory and the listing limits of OpenAI's. `npm run validate` runs
Claude Code's strict validator on the plugin and the marketplace.
`npm run check:live` opens an anonymous MCP session on
`https://mcp.opencloud.ai` and confirms that every tool the skill and the
review cases name still exists with explicit safety annotations. CI runs
all three on pull requests and once a week.

To try a local copy before you push:

```bash
claude plugin marketplace add ./
claude plugin install opencloud@opencloud-platform
```

## Release

1. Raise `version` across all manifests (`plugins/opencloud/.claude-plugin/plugin.json`,
   `plugins/opencloud-codex/.codex-plugin/plugin.json`,
   `plugins/opencloud-cursor/.cursor-plugin/plugin.json`,
   `.cursor-plugin/marketplace.json`, `gemini-extension.json`, and `server.json`)
   and keep shared `SKILL.md`, `README.md`, `LICENSE`, and icon bytes in sync.
   Claude Code installs a new copy only when `version` changes.
2. Merge to `main`, then tag the merge commit `vX.Y.Z`.
3. Point the platform repository's plugin catalogs at the new tag and commit.
4. For OpenAI's plugin directory, run `npm run package:openai` and upload
   `dist/opencloud-X.Y.Z-openai.zip`, as
   [`submission/openai-directory.md`](submission/openai-directory.md)
   describes.
5. For Claude's directory, set the plugin's **Tracked branch or tag** to the
   new tag on its **Settings** tab in the developer portal, then select
   **Publish update** once the scan passes, as
   [`submission/claude-plugin.md`](submission/claude-plugin.md) describes.
6. For the Official MCP Registry (`ai.opencloud/opencloud`), provide the
   hex-encoded Ed25519 private key matching the apex `opencloud.ai` DNS TXT
   record (`v=MCPv1; k=ed25519; p=...`) via the `MCP_PRIVATE_KEY` environment
   variable (or `--private-key-file <path>`, avoiding passing the key directly
   on the command line), then run `mcp-publisher login dns --domain opencloud.ai`
   and `mcp-publisher publish` from the repository root after merging the
   updated `server.json`.
7. For the Cursor Marketplace, submit or update `https://github.com/opencloud-ai/agent-plugins`
   at `https://cursor.com/marketplace/publish` (uses `.cursor-plugin/marketplace.json`
   and `plugins/opencloud-cursor`).

## Support and policies

See [OpenCloud support](https://opencloud.ai/support), the
[privacy policy](https://opencloud.ai/privacy) and the
[terms](https://opencloud.ai/terms). Report security problems privately as
[SECURITY.md](SECURITY.md) describes.

Available under the [MIT License](LICENSE).
