---
name: build-apps
description: Make, change, publish and look after OpenCloud apps with the OpenCloud tools. Use when someone asks to build an app with OpenCloud, change or fix one of their OpenCloud apps, check how an OpenCloud app is doing, or connect OpenCloud.
---

# Build apps with OpenCloud

OpenCloud hosts full-stack web apps for teams and organisations and keeps
them running, each with its own database, sign-in and storage. This plugin
connects you to OpenCloud's hosted tools at `https://mcp.opencloud.ai`. The
tools, their results and the server's own instructions are the source of
truth. When the client can read MCP resources, read the `opencloud-skill`
resource: it is the current, complete version of this workflow, and it wins
wherever it differs from this summary.

## Choose how to work

- **A terminal is available** (for example Codex, Claude Code, or Cowork with
  a shell): read `https://opencloud.ai/SKILL.md` and follow its CLI path. It
  pins the current OpenCloud CLI release and its checksum-verified installer.
  Use the CLI even when the OpenCloud tools are also connected, and don't
  complete the connector's sign-in while the CLI works. If the CLI can't be
  installed or run there, use the OpenCloud tools instead.
- **No terminal** (for example ChatGPT, Claude on the web, desktop or mobile,
  or Cowork without a shell): use the OpenCloud tools from this plugin.
- **Neither**: a prompt can't add a connector. Tell the person the one setup
  step: turn on the OpenCloud plugin's connector, or add
  `https://mcp.opencloud.ai` as a custom connector where their client allows
  it, then start a new chat.

## Talk with the person

Many people building on OpenCloud are not developers. Use plain words, ask
one question at a time and don't repeat questions they've already answered.
Before building, agree on who the app is for, the one main thing it must do,
and whether it is private or public.

## Connect

1. Call `list_apps`, or `get_app` when you know the app. Every tool on
   `https://mcp.opencloud.ai` uses OAuth: if OpenCloud asks for sign-in, the
   client opens OpenCloud's sign-in page where returning users sign in and new
   users create their account and workspace. An empty list is fine.
2. If `create_app` returns `WORKSPACE_REQUIRED`, call `list_workspaces`, show
   the person the choices, ask which workspace to use, and retry with its
   `workspaceId`. Never choose a workspace for them.
3. To reconnect an existing account, call `connect_opencloud`.
4. `plan_limit_reached` names the limit and may include an `upgradeUrl`.
   `organisation_subscription_required` means the organisation can't build
   until one of its admins acts, and says where. Pass these on and continue
   only after the person or their admin acts.

## Build or change an app

1. For a new app, call `create_app` with the agreed name and visibility. To
   change an app, use its ID from `list_apps`.
2. Call `get_app_starter` with the app ID and every capability the request
   needs: `auth`, `data`, `files`, `functions`, `jobs`, `ai`, `email`,
   `notifications`, `realtime`, `telemetry`, `cron` or `integrations`.
   Implement every `resolvedCapabilities` and `capabilityChecklist` entry,
   and call it again if the plan grows.
3. Call `create_draft`, then `list_files` and `read_files`. A draft starts
   from the live release; keep the work that is already there.
4. Call `apply_file_changes` with the current `expectedRevision` and each
   file's `baseSha256`. Never guess either value. The first batch must
   include `opencloud.yaml` and the frontend.
5. Call `validate_draft` and fix every error. Each diagnostic names a `path`
   and often a `suggestedFix`.
6. Call `start_dev_session` for that validated revision. After each later
   change, validate again and call `apply_dev_revision`.
7. Check the preview with `request_dev_app`. Add made-up test data with
   `create_dev_data_rows`, `update_dev_data_row` and `delete_dev_data_row`.
   Use every Function the way the app uses it, then check
   `list_dev_invocations`. For email, use `list_dev_email_captures` and
   `get_dev_email_capture`. For notifications, use
   `list_dev_notification_captures`.
8. When the person wants to look before anything goes live, give them
   `browserPreviewUrl`, never the raw `previewUrl`. It opens the app in a
   window marked **Not live**, with made-up data. If they asked not to
   publish, stop there: a preview does not authorize going live.
9. Call `verify_dev_session` for the exact current revision.

## Publish only what passed

1. Only when the person wants it live, and with a passing receipt, call
   `promote_dev_revision`.
2. Follow the returned operation with `get_operation` until it succeeds,
   fails or is cancelled.
3. Call `verify_app`, then follow `get_verification_run` until every
   required check has finished.
4. Call `get_app`. Give the app's HTTPS address only when the new release is
   active and verification passed.
5. Call `stop_dev_session` once the release has succeeded.

A preview, a queued deployment, elapsed time or a partly finished
verification is not a published app. Never say it is.

## Look after a live app

- To see how an app is doing, use `get_app`, `get_agent_feed`,
  `list_deployments`, `get_deployment`, `get_usage`, `list_alert_rules`,
  `query_logs`, `list_cron_invocations`, `list_background_jobs` and
  `get_background_job`. They change nothing.
- To roll back to an earlier release when explicitly asked, use `rollback_app`,
  follow `get_operation` to completion, then run `verify_app` and follow
  `get_verification_run` until it finishes.

## Keep people and their data safe

- Never ask for, accept or reveal a password, email link, code, cookie,
  token, database credential or secret value. Use `generate_secret` for
  values OpenCloud can create, `create_secret_entry_link` when the person
  must enter one themselves, and `list_secrets` to show which secrets exist.
  `generate_secret` replaces any value already stored under that name, so
  check `list_secrets` first and say so before replacing one.
- Dev sessions hold only made-up data. Never read or change the live app to
  work around something the dev session can't do.
- Roll back (`rollback_app`), delete a secret (`delete_secret`), or change who
  can use an app (`configure_app`) only when the person asks for that exact
  change.
- Work only on apps the signed-in person can open. When OpenCloud refuses
  access, say so and don't look for another way in.

## When something goes wrong

| What happened                               | What to do                                                                                    |
| ------------------------------------------- | --------------------------------------------------------------------------------------------- |
| `expectedRevision` or `baseSha256` conflict | Read the draft and files again and reapply only the intended change.                          |
| `ACTIVE_DEPLOYMENT_CHANGED`                 | Someone published after your copy. Start from the latest release and reapply your change.     |
| Validation diagnostic                       | Fix the named file. Call `get_app_starter` when the manifest or SDK pattern is missing.       |
| Expired or stale receipt                    | Apply the current revision again, repeat the dev checks and verify again.                     |
| Failed operation                            | Report the failure and its diagnostic. Don't publish, and don't say it worked.                |

If work can't continue, say whether the OpenCloud tools are missing or signed
out, which is a setup step for the person, or OpenCloud reported a validation
or deployment failure. Then give one clear next step.
