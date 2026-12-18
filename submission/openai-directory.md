# OpenAI plugin directory submission

The OpenAI plugin directory serves ChatGPT and Codex from one listing. Submit
OpenCloud through **With MCP** at `https://platform.openai.com/plugins`, using
the ZIP that `npm run package:openai` builds in `dist/`.

## What the ZIP carries

- **Package:** every committed file in `plugins/opencloud` except the
  `.claude-plugin/` directory, with `.claude-plugin/icon.png` copied into the
  ZIP at `assets/icon.png` and `interface.composerIcon` / `interface.logo`
  injected into the packaged `.codex-plugin/plugin.json`: the Codex manifest
  `.codex-plugin/plugin.json`, `.mcp.json`, the `build-apps` skill and its
  `agents/openai.yaml`, `assets/icon.png`, the README and the MIT License. The
  accepted Sprout package carries only a Claude manifest; this one carries the
  Codex manifest and `agents/openai.yaml` instead. The packager refuses to run
  while `plugins/opencloud` or the packager scripts have uncommitted changes.
- **Listing:** display name, short and long description, category, starter
  prompts, brand color, icon, and the website, support, privacy and terms
  URLs.
- **Review:** the five positive and three negative test cases, the commerce
  declaration (`false`) and the release notes, all under
  `extensions.com.openai`. They import read-only; change them in the
  manifest and upload a new ZIP.
- **MCP server:** `https://mcp.opencloud.ai`, the canonical curated OAuth-only
  store endpoint. Committed `plugins/opencloud/.mcp.json` keeps only `type`
  and `url` so Anthropic's directory validator accepts it cleanly;
  `npm run package:openai` injects `extensions["com.openai"].auth` (`type: "oauth"`,
  `client.mode: "dcr"`, `authorizationUrl`, `tokenUrl`, `registrationUrl`, and
  `baseScopes: ["mcp:tools", "offline_access"]`) into the packaged `.mcp.json`
  for OpenAI public directory uploads, matching discovery metadata at
  `https://auth.opencloud.ai`.

## What the portal needs besides the ZIP

1. **Developer identity.** Publish under the verified business identity. The
   directory shows that name regardless of `developerName`, and the website,
   privacy and terms pages must identify the same publisher.
2. **Domain verification.** The portal shows a token for
   `https://mcp.opencloud.ai/.well-known/openai-apps-challenge`. Serve it as
   plain text through the platform-admin well-known manager (origin `mcp`,
   name `openai-apps-challenge`); no release is needed.
3. **Demo video.** A reviewer-accessible recording that walks through the
   test cases in ChatGPT and/or Codex using the OpenCloud MCP tools. Enter its
   URL in **Review details**, or add `review.demo_recording_url` to the
   manifest.
4. **Reviewer account.** Enter it only in the portal's **Review details**, as
   described in `test-cases.md`. It must work at once: password sign-in, no
   email link, code or second factor.
5. **Attestations.** Confirm the policy attestations when you submit.

Only one version can be in review at a time. After approval, choose
**Publish plugin**. Later changes to the hosted tools reach the directory
through OpenAI's daily scans without a new ZIP; skill and listing changes
need a new version and a new review. The MCP server URL can't change after
submission without OpenAI support, so if the portal already holds an
OpenCloud draft with another URL, such as the old `/mcp` alias, contact
OpenAI support or create a new plugin instead of uploading to that draft.

## Listing rules to keep

- Don't mention prices, plans, trials, discounts or promotions in the
  listing, and don't append "MCP" or "Plugin" to the name.
- Keep starter prompts unique, at most 128 characters and free of
  `@mentions`.
- Name clients in the skill only as examples where the workflow differs
  between them, and keep client names out of its description.
- Never put credentials, reviewer instructions, one-time links, tokens or
  secret values in the package; the manifest rejects `test_credentials` and
  `reviewer_instructions`.

`npm test` checks these limits, and `npm run check:live` confirms that every
tool the skill and the review cases name is live on `https://mcp.opencloud.ai`
with explicit safety annotations.
