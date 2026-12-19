# PostHog

Connect ADI agents and assistants to [PostHog](https://posthog.com/docs/model-context-protocol) through PostHog's official remote Model Context Protocol (MCP) server, and react automatically to PostHog Webhook Destinations and alerts. Query product analytics, funnels, HogQL insights, feature flags, experiments, and error tracking.

| kind | name | what it is |
| --- | --- | --- |
| mcp | `posthog` | PostHog's official Streamable HTTP MCP server (`https://mcp.posthog.com/mcp`) |
| trigger | `posthog-webhook` | Webhook trigger (`POST /api/hooks/posthog-webhook`) that verifies a shared secret header, emits `posthog.<event>` ADI events, and optionally launches an agent |

## What it does

- **Analytics & HogQL** — Query events, funnels, trends, dashboards, and custom HogQL.
- **Flags & experiments** — Inspect feature flags, rollout conditions, and A/B test results.
- **Product insights** — Turn raw product telemetry into summaries and action items.
- **Webhook automation** — Receive PostHog HTTP Webhook Destinations and alert notifications, verify a shared header secret, emit `posthog.<event>` platform events, and optionally launch an agent to investigate spikes or exceptions.

## Install it

```sh
adi-mono marketplace install adi/posthog
```

This registers:

1. The `posthog` MCP server definition (`https://mcp.posthog.com/mcp`, Streamable HTTP transport) in your ADI MCP store.
2. The `posthog-webhook` webhook trigger (installed **disabled** by default).

Attach the MCP server to any ADI agent in **Settings → Agents** or via CLI:

```sh
adi-mono agents save <your-agent> --mcp posthog
```

Verify both elements:

```sh
adi-mono mcp show posthog
adi-mono triggers show posthog-webhook
```

## Configure the webhook trigger

1. **Register on ADI Relay and enable the trigger**:

```sh
adi-mono triggers save posthog-webhook --enabled true \
  --extra relay=public-eu \
  --extra agent=<your-agent>
```

2. **Create a Webhook Destination in PostHog** — In PostHog (**Data pipeline → Destinations → New destination → HTTP Webhook**), paste your relay URL, filter to the events or actions you care about, and add a header `x-posthog-webhook-secret` with a random secret value.

3. **Store the secret in ADI** so `posthog-webhook` verifies every delivery:

```sh
adi-mono secrets set POSTHOG_WEBHOOK_SECRET "<your-posthog-webhook-secret>"
```

### Trigger settings (`[extra]`)

| key | default | description |
| --- | --- | --- |
| `webhook_secret_env` | `POSTHOG_WEBHOOK_SECRET` | Name of the ADI secret holding your PostHog webhook header secret. |
| `secret_header` | `x-posthog-webhook-secret` | Incoming HTTP header checked against the secret (supports `Authorization: Bearer <secret>` if set to `authorization`). |
| `agent` | `""` | Optional ADI agent id to launch when a matching webhook arrives. |
| `events` | `*` | Comma-separated normalized PostHog event names that launch `agent` (`*` matches all). |
| `emit_events` | `true` | Emit `posthog.<event>` events onto the ADI event bus. |

## Authentication (MCP)

- **Transport**: Streamable HTTP (`https://mcp.posthog.com/mcp`)
- **Auth**: OAuth 2.1 — sign in with your PostHog account when prompted.

## Verify

Once connected and authenticated, try asking your agent:

> "Show my top product events and active experiments in PostHog this week."

## Links

- Official MCP documentation: https://posthog.com/docs/model-context-protocol
- PostHog HTTP Webhook Destination documentation: https://posthog.com/docs/cdp/destinations/webhook
