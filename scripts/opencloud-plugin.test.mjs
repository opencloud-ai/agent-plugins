import assert from "node:assert/strict";
import { lstat, readFile, readdir } from "node:fs/promises";
import path from "node:path";
import test from "node:test";

import {
  codexIconPath,
  codexPluginRoot,
  codexSkillPath,
  cursorIconPath,
  cursorPluginRoot,
  cursorSkillPath,
  geminiSkillPath,
  openAiListingProblems,
  openAiPackageFiles,
  pluginIconPath,
  pluginRoot,
  readJson,
  repositoryRoot,
  reviewToolNames,
  skillPath,
  skillToolNames,
} from "./plugin-files.mjs";

const repository = "https://github.com/opencloud-ai/agent-plugins";
const endpoint = "https://mcp.opencloud.ai";

async function walkFiles(directory) {
  const files = [];
  for (const entry of await readdir(directory, { withFileTypes: true })) {
    const entryPath = path.join(directory, entry.name);
    files.push(entryPath);
    if (entry.isDirectory()) files.push(...(await walkFiles(entryPath)));
  }
  return files;
}

function frontMatter(markdown) {
  const match = markdown.match(/^---\n([\s\S]*?)\n---\n/);
  assert.ok(match, "SKILL.md starts with YAML front matter");
  return Object.fromEntries(
    match[1].split("\n").map((line) => {
      const separator = line.indexOf(": ");
      return [line.slice(0, separator), line.slice(separator + 2)];
    }),
  );
}

test("the marketplaces list the one OpenCloud plugin for each client", async () => {
  const [
    claudeMarketplace,
    codexMarketplace,
    cursorMarketplace,
    claudeManifest,
    codexManifest,
    cursorManifest,
  ] = await Promise.all([
    readJson(".claude-plugin/marketplace.json"),
    readJson(".agents/plugins/marketplace.json"),
    readJson(".cursor-plugin/marketplace.json"),
    readJson("plugins/opencloud/.claude-plugin/plugin.json"),
    readJson("plugins/opencloud-codex/.codex-plugin/plugin.json"),
    readJson("plugins/opencloud-cursor/.cursor-plugin/plugin.json"),
  ]);

  assert.equal(claudeMarketplace.name, "opencloud-platform");
  assert.equal(claudeMarketplace.owner.name, "OpenCloud");
  assert.equal(claudeMarketplace.plugins.length, 1);
  const [entry] = claudeMarketplace.plugins;
  assert.equal(entry.name, "opencloud");
  assert.equal(entry.name, claudeManifest.name);
  assert.equal(entry.source, "./plugins/opencloud");
  assert.equal(entry.version, undefined, "plugin.json alone sets the version");

  assert.equal(codexMarketplace.name, "opencloud-platform");
  assert.equal(codexMarketplace.plugins.length, 1);
  assert.equal(codexMarketplace.plugins[0].name, "opencloud");
  assert.equal(codexMarketplace.plugins[0].name, codexManifest.name);
  assert.equal(
    codexMarketplace.plugins[0].source.path,
    "./plugins/opencloud-codex",
  );
  assert.deepEqual(codexMarketplace.plugins[0].policy, {
    installation: "AVAILABLE",
    authentication: "ON_INSTALL",
  });

  assert.equal(cursorMarketplace.name, "opencloud-platform");
  assert.equal(cursorMarketplace.owner.name, "OpenCloud");
  assert.equal(cursorMarketplace.metadata.version, cursorManifest.version);
  assert.equal(cursorMarketplace.plugins.length, 1);
  assert.equal(cursorMarketplace.plugins[0].name, "opencloud");
  assert.equal(cursorMarketplace.plugins[0].name, cursorManifest.name);
  assert.equal(cursorMarketplace.plugins[0].source, "./plugins/opencloud-cursor");
  assert.ok(cursorMarketplace.plugins[0].description.length > 0);
});

test("the manifests carry the fields the directory listings read", async () => {
  const [claude, codex, cursor, gemini, mcpRegistry] = await Promise.all([
    readJson("plugins/opencloud/.claude-plugin/plugin.json"),
    readJson("plugins/opencloud-codex/.codex-plugin/plugin.json"),
    readJson("plugins/opencloud-cursor/.cursor-plugin/plugin.json"),
    readJson("gemini-extension.json"),
    readJson("server.json"),
  ]);

  for (const manifest of [claude, codex, cursor]) {
    assert.equal(manifest.name, "opencloud");
    assert.match(manifest.version, /^\d+\.\d+\.\d+$/);
    assert.equal(manifest.license, "MIT");
    assert.equal(manifest.repository, repository);
    assert.equal(manifest.author.name, "OpenCloud");
    assert.ok(manifest.description.length > 0);
  }
  assert.equal(codex.version, claude.version, "Codex ships the same release");
  assert.equal(cursor.version, claude.version, "Cursor ships the same release");
  assert.equal(gemini.version, claude.version, "Gemini ships the same release");
  assert.equal(
    mcpRegistry.version,
    claude.version,
    "Official MCP Registry server.json ships the same release",
  );
  assert.equal(gemini.name, "opencloud");
  assert.ok(gemini.description.length > 0);
  assert.equal(
    mcpRegistry.$schema,
    "https://static.modelcontextprotocol.io/schemas/2025-12-11/server.schema.json",
  );
  assert.equal(mcpRegistry.name, "ai.opencloud/opencloud");
  assert.equal(mcpRegistry.title, "OpenCloud");
  assert.deepEqual(mcpRegistry.repository, {
    url: repository,
    source: "github",
  });
  assert.ok(
    mcpRegistry.description.length > 0 && mcpRegistry.description.length <= 100,
    "server.json description is concise (<= 100 chars)",
  );
  // Without these declarations OpenAI ignores the skill and .mcp.json, and the
  // upload would have no MCP server.
  assert.equal(codex.skills, "./skills/");
  assert.equal(codex.mcpServers, "./.mcp.json");
  assert.equal(cursor.skills, "./skills");
  assert.equal(cursor.mcpServers, "./mcp.json");
  assert.equal(cursor.logo, "assets/icon.png");
  assert.equal(claude.displayName, "OpenCloud");
  assert.equal(cursor.displayName, "OpenCloud");
  assert.equal(claude.defaultEnabled, undefined, "the plugin starts enabled");

  const urls = [
    claude.homepage,
    claude.documentationUrl,
    claude.supportUrl,
    claude.privacyPolicyUrl,
    claude.termsOfServiceUrl,
    codex.homepage,
    codex.interface.websiteURL,
    codex.interface.supportURL,
    codex.interface.privacyPolicyURL,
    codex.interface.termsOfServiceURL,
    cursor.homepage,
    mcpRegistry.websiteUrl,
    mcpRegistry.icons[0].src,
  ];
  for (const value of urls) {
    const url = new URL(value);
    assert.equal(url.protocol, "https:", value);
    assert.match(url.hostname, /(^|\.)opencloud\.ai$/, value);
  }

  assert.equal(claude.icon, "./.claude-plugin/icon.png");
  assert.equal(codex.interface.composerIcon, "./assets/icon.png");
  assert.equal(codex.interface.logo, "./assets/icon.png");

  const [claudeIconBytes, codexIconBytes, cursorIconBytes] = await Promise.all([
    readFile(pluginIconPath),
    readFile(codexIconPath),
    readFile(cursorIconPath),
  ]);
  assert.deepEqual(
    [...claudeIconBytes.subarray(0, 8)],
    [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a],
    "the icon is a PNG",
  );
  assert.ok(
    claudeIconBytes.equals(codexIconBytes),
    "Claude and Codex bundles share the identical icon bytes",
  );
  assert.ok(
    claudeIconBytes.equals(cursorIconBytes),
    "Claude and Cursor bundles share the identical icon bytes",
  );
});

test("the Codex manifest passes OpenAI's directory submission checks", async () => {
  const manifest = await readJson(
    "plugins/opencloud-codex/.codex-plugin/plugin.json",
  );
  assert.deepEqual(await openAiListingProblems(manifest), []);

  const listing = [
    manifest.interface.displayName,
    manifest.interface.shortDescription,
    manifest.interface.longDescription,
    ...manifest.interface.defaultPrompt,
  ].join("\n");
  // The directory rejects listings that advertise prices, trials or offers.
  assert.doesNotMatch(listing, /\b(price|pricing|free|trial|discount|subscri|plan)\w*/i);
  assert.doesNotMatch(manifest.interface.displayName, /\b(MCP|Plugin)\b/);
});

test("the connectors point at the canonical OpenCloud MCP host", async () => {
  // Clients merge a plugin and a connector only when their URLs match, and the
  // setup guide tells people to add this exact URL, not the /mcp alias.
  // Claude's bundle keeps only Anthropic-allowed remote MCP fields.
  assert.deepEqual(await readJson("plugins/opencloud/.mcp.json"), {
    mcpServers: {
      opencloud: {
        type: "http",
        url: endpoint,
      },
    },
  });
  // OpenAI's public directory bundle includes explicit OAuth DCR metadata.
  assert.deepEqual(await readJson("plugins/opencloud-codex/.mcp.json"), {
    mcpServers: {
      opencloud: {
        type: "http",
        url: endpoint,
        extensions: {
          "com.openai": {
            auth: {
              type: "oauth",
              authorizationUrl: "https://auth.opencloud.ai/oauth/authorize",
              tokenUrl: "https://auth.opencloud.ai/oauth/token",
              registrationUrl: "https://auth.opencloud.ai/oauth/register",
              client: {
                mode: "dcr",
              },
              baseScopes: ["mcp:tools", "offline_access"],
            },
          },
        },
      },
    },
  });
  const skillAgent = await readFile(
    path.join(path.dirname(codexSkillPath), "agents", "openai.yaml"),
    "utf8",
  );
  assert.match(skillAgent, new RegExp(`url: "${endpoint}"\\n`));

  // Cursor, Gemini CLI, and Official MCP Registry all point at the same canonical URL.
  assert.deepEqual(await readJson("plugins/opencloud-cursor/mcp.json"), {
    mcpServers: {
      opencloud: {
        url: endpoint,
      },
    },
  });
  assert.deepEqual((await readJson("gemini-extension.json")).mcpServers, {
    opencloud: {
      httpUrl: endpoint,
      oauth: {
        enabled: true,
      },
    },
  });
  assert.deepEqual((await readJson("server.json")).remotes, [
    {
      type: "streamable-http",
      url: endpoint,
    },
  ]);
});

test("the skill names OpenCloud's current tools and stays in sync across bundles", async () => {
  const [skill, codexSkill, cursorSkill, geminiSkill] = await Promise.all([
    readFile(skillPath, "utf8"),
    readFile(codexSkillPath, "utf8"),
    readFile(cursorSkillPath, "utf8"),
    readFile(geminiSkillPath, "utf8"),
  ]);
  assert.equal(
    skill,
    codexSkill,
    "Claude and Codex bundles ship the exact same SKILL.md",
  );
  assert.equal(
    skill,
    cursorSkill,
    "Claude and Cursor bundles ship the exact same SKILL.md",
  );
  assert.equal(
    skill,
    geminiSkill,
    "Claude and Gemini CLI extension ship the exact same SKILL.md",
  );

  const { name, description } = frontMatter(skill);
  assert.equal(name, "build-apps");
  assert.ok(description.length > 0 && description.length <= 1024);
  // Keep client names out of the skill description every client shows.
  assert.doesNotMatch(description, /\b(ChatGPT|Codex|Claude|Cowork|Cursor|Gemini)\b/);

  for (const phrase of [
    "`connect_opencloud`",
    "`browserPreviewUrl`",
    "**Not live**",
    "does not authorize going live",
    "Never ask for, accept or reveal",
  ]) {
    assert.ok(skill.includes(phrase), `SKILL.md mentions ${phrase}`);
  }

  // The plugin must stay self-contained on the declared MCP connector and
  // never fetch remote instructions or download external programs at run time.
  const skillUrls = [...skill.matchAll(/https?:\/\/[^\s`'">)]+/g)].map(
    ([url]) => url,
  );
  assert.ok(skillUrls.length > 0, "SKILL.md names the canonical MCP endpoint");
  assert.deepEqual(
    [...new Set(skillUrls)],
    [endpoint],
    "SKILL.md references only the declared MCP endpoint URL",
  );

  const tools = skillToolNames(skill);

  // Names removed from the curated OAuth-only store root, older 1.0 tools,
  // and Sprout's own identifiers.
  for (const retired of [
    "get_opencloud_session",
    "invoke_dev_function",
    "mutate_dev_data",
    "start_onboarding",
    "complete_onboarding",
    "create_dev_data_row",
    "inject_dev_email",
    "query_metrics",
    "create_backup",
    "list_backups",
    "connect_sprout",
    "sprout-skill",
  ]) {
    assert.ok(
      !tools.includes(retired) && !skill.includes(`\`${retired}\``),
      `SKILL.md does not mention ${retired}`,
    );
  }

  for (const core of [
    "list_apps",
    "list_workspaces",
    "create_app",
    "validate_draft",
    "verify_dev_session",
    "promote_dev_revision",
    "verify_app",
    "get_deployment",
    "query_logs",
  ]) {
    assert.ok(tools.includes(core), `SKILL.md uses ${core}`);
  }

  // Every tool a review case expects is one the skill teaches.
  const manifest = await readJson(
    "plugins/opencloud-codex/.codex-plugin/plugin.json",
  );
  assert.deepEqual(
    reviewToolNames(manifest).filter((tool) => !tools.includes(tool)),
    [],
  );
});

test("all plugin folders follow the directories' file and policy rules", async () => {
  const rootLicense = await readFile(path.join(repositoryRoot, "LICENSE"), "utf8");

  for (const [label, root] of [
    ["Claude", pluginRoot],
    ["Codex", codexPluginRoot],
    ["Cursor", cursorPluginRoot],
  ]) {
    const files = await walkFiles(root);
    assert.ok(files.length <= 512, `${label}: under 512 entries`);

    for (const file of files) {
      const relative = path.relative(root, file);
      const stats = await lstat(file);
      assert.ok(!stats.isSymbolicLink(), `${label}/${relative} is not a symlink`);
      assert.match(path.basename(file), /^[\w.-]+$/, `${label}/${relative}`);
      assert.ok(
        !/^(\.DS_Store|Thumbs\.db|desktop\.ini|__MACOSX)$/.test(
          path.basename(file),
        ),
        `${label}/${relative} is not a system file`,
      );
      if (stats.isFile() && !relative.endsWith(".png")) {
        assert.ok(stats.size < 256 * 1024, `${label}/${relative} is under 256 KiB`);
      }
      assert.ok(stats.size < 5 * 1024 * 1024, `${label}/${relative} is under 5 MiB`);
    }

    // claude.ai and Cowork refuse a plugin with a top-level bin/ directory, and
    // OpenAI's directory refuses hooks and app references.
    for (const refused of ["bin", "hooks", ".app.json"]) {
      assert.ok(!files.includes(path.join(root, refused)), `${label}: no ${refused}`);
    }

    const readme = await readFile(path.join(root, "README.md"), "utf8");
    const prose = readme.replace(/```[\s\S]*?```/g, "");
    assert.ok(
      prose.split(/\s+/).filter(Boolean).length >= 40,
      `${label} README has at least 40 words`,
    );
    assert.equal(
      await readFile(path.join(root, "LICENSE"), "utf8"),
      rootLicense,
      `${label} LICENSE matches root LICENSE`,
    );
  }

  // Claude, Codex, and Cursor READMEs stay identical.
  const claudeReadme = await readFile(path.join(pluginRoot, "README.md"), "utf8");
  assert.equal(
    claudeReadme,
    await readFile(path.join(codexPluginRoot, "README.md"), "utf8"),
    "Claude and Codex bundles ship the exact same README.md",
  );
  assert.equal(
    claudeReadme,
    await readFile(path.join(cursorPluginRoot, "README.md"), "utf8"),
    "Claude and Cursor bundles ship the exact same README.md",
  );

  // Anthropic's automated directory policy rules on plugins/opencloud/:
  // 1. Exact 6-file pure Claude bundle; only .claude-plugin/icon.png is an image/font.
  // 2. No OpenAI/Codex manifests, agent folders, install commands, settings
  //    filenames (such as .mcp.json), shell/download/package-manager terms,
  //    CLI flags, env vars, or non-plain links may appear inside plugins/opencloud/.
  const claudeFiles = await walkFiles(pluginRoot);
  const claudeFilePaths = [];
  const imageOrFontFiles = [];
  for (const file of claudeFiles) {
    const relative = path
      .relative(pluginRoot, file)
      .split(path.sep)
      .join("/");
    const stats = await lstat(file);
    assert.ok(
      !relative.startsWith(".codex-plugin") &&
        !relative.includes("/agents") &&
        relative !== "agents" &&
        !relative.startsWith("assets"),
      `Claude bundle omits OpenAI-only path ${relative}`,
    );
    if (!stats.isFile()) continue;
    claudeFilePaths.push(relative);
    if (/\.(?:png|jpe?g|webp|svg|gif|ico|woff2?|ttf|otf)$/i.test(relative)) {
      imageOrFontFiles.push(relative);
      continue;
    }
    const text = await readFile(file, "utf8");
    if (relative !== ".claude-plugin/plugin.json") {
      assert.doesNotMatch(
        text,
        /\b[\w./-]+\.(?:png|jpe?g|webp|svg|gif|ico|woff2?|ttf|otf)\b/i,
        `${relative} does not name any image or font file`,
      );
    }
    if (relative !== "LICENSE") {
      for (const forbidden of [
        ".mcp.json",
        "CLAUDE.md",
        "SessionStart",
        "install.sh",
        "opencloud-skill",
        "SKILL.md",
        "/plugin install",
        "${",
        "&#",
        "<https://",
        "<http://",
      ]) {
        assert.ok(
          !text.includes(forbidden),
          `plugins/opencloud/${relative} does not contain ${forbidden}`,
        );
      }
      assert.doesNotMatch(
        text,
        /\$[A-Z_][A-Z0-9_]*/,
        `plugins/opencloud/${relative} does not contain shell variables`,
      );
      assert.doesNotMatch(
        text,
        /(?:^|[\s`(])--[a-z]/i,
        `plugins/opencloud/${relative} does not contain CLI flags`,
      );
      assert.doesNotMatch(
        text,
        /\b(?:npm|npx|pnpm|yarn|bun|pip|brew|curl|wget)\b/i,
        `plugins/opencloud/${relative} does not name package managers or downloaders`,
      );
      assert.doesNotMatch(
        text,
        /\b(?:download\w*|install\w*|hooks?|scripts?)\b/i,
        `plugins/opencloud/${relative} avoids directory-policy trigger words`,
      );
      if (relative !== ".claude-plugin/plugin.json") {
        assert.ok(
          !text.includes("docs.opencloud.ai"),
          `plugins/opencloud/${relative} does not reference docs.opencloud.ai`,
        );
      }
    }
  }
  assert.deepEqual(
    claudeFilePaths.sort(),
    [
      ".claude-plugin/icon.png",
      ".claude-plugin/plugin.json",
      ".mcp.json",
      "LICENSE",
      "README.md",
      "skills/build-apps/SKILL.md",
    ],
    "plugins/opencloud/ ships only the exact 6 Claude bundle files",
  );
  assert.deepEqual(
    imageOrFontFiles,
    [".claude-plugin/icon.png"],
    "only .claude-plugin/icon.png ships as an image/font inside plugins/opencloud/",
  );
});

test("the OpenAI ZIP holds the exact Codex bundle without .claude-plugin/", async () => {
  const files = await openAiPackageFiles();
  assert.deepEqual(files, [
    ".codex-plugin/plugin.json",
    ".mcp.json",
    "LICENSE",
    "README.md",
    "assets/icon.png",
    "skills/build-apps/SKILL.md",
    "skills/build-apps/agents/openai.yaml",
  ]);
  assert.ok(files.every((file) => !file.startsWith(".claude-plugin/")));
});
