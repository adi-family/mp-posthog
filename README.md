# PostHog MCP

Connect ADI agents and assistants to [PostHog](https://posthog.com/docs/model-context-protocol) through PostHog's official remote Model Context Protocol (MCP) server. Query product analytics, funnels, HogQL insights, feature flags, experiments, and error tracking.

| kind | name | what it is |
| --- | --- | --- |
| mcp | `posthog` | PostHog's official Streamable HTTP MCP server (`https://mcp.posthog.com/mcp`) |

## What it does

- **Analytics & HogQL** — Query events, funnels, trends, dashboards, and custom HogQL.
- **Flags & experiments** — Inspect feature flags, rollout conditions, and A/B test results.
- **Product insights** — Turn raw product telemetry into summaries and action items.

## Install it

```sh
adi-mono marketplace install adi/posthog
```

This registers the `posthog` MCP server definition (`https://mcp.posthog.com/mcp`, Streamable HTTP transport) in your ADI MCP store.

Attach it to any ADI agent in **Settings → Agents** or via CLI:

```sh
adi-mono agents save <your-agent> --mcp posthog
```

Verify the server definition:

```sh
adi-mono mcp show posthog
```

## Authentication

- **Transport**: Streamable HTTP (`https://mcp.posthog.com/mcp`)
- **Auth**: OAuth 2.1 — sign in with your PostHog account when prompted.

## Verify

Once connected and authenticated, try asking your agent:

> "Show my top product events and active experiments in PostHog this week."

## Links

- Official MCP documentation: https://posthog.com/docs/model-context-protocol
