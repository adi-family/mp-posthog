import { timingSafeEqual } from "node:crypto";
import { agents, events, secrets, trigger } from "@adi/sdk";

if (!trigger.hasPayload()) {
  console.log("[posthog-webhook] empty payload (manual test fire) — nothing to process");
  process.exit(0);
}

const rawBytes = await trigger.rawPayload();
const headers = await trigger.headers();

const secretVar = trigger.extra("webhook_secret_env", "POSTHOG_WEBHOOK_SECRET")!;
const secretHeaderName = trigger.extra("secret_header", "x-posthog-webhook-secret")!.toLowerCase();
const webhookSecret = await secrets.get(secretVar);

if (webhookSecret) {
  let provided = headers[secretHeaderName] ?? "";
  if (secretHeaderName === "authorization" && /^bearer\s+/i.test(provided)) {
    provided = provided.replace(/^bearer\s+/i, "").trim();
  }
  const a = Buffer.from(provided, "utf8");
  const b = Buffer.from(webhookSecret, "utf8");
  if (!provided || a.length !== b.length || !timingSafeEqual(a, b)) {
    console.error(`[posthog-webhook] invalid or missing ${secretHeaderName} header`);
    process.exit(1);
  }
} else {
  console.warn(
    `[posthog-webhook] ${secretVar} is not set — skipping ${secretHeaderName} verification`,
  );
}

let payload: Record<string, any>;
try {
  payload = JSON.parse(new TextDecoder().decode(rawBytes));
} catch (err) {
  console.error(`[posthog-webhook] payload is not valid JSON: ${err}`);
  process.exit(1);
}

function clean(v: string): string {
  return v
    .replace(/^\$+/, "")
    .toLowerCase()
    .replace(/[^a-z0-9._-]+/g, "_")
    .replace(/^_+|_+$/g, "");
}

const eventObj = payload.event && typeof payload.event === "object" ? payload.event : payload;
const rawEvent =
  typeof eventObj.event === "string"
    ? eventObj.event
    : typeof payload.hook?.event === "string"
      ? payload.hook.event
      : payload.text
        ? "alert"
        : "event";
const eventKey = clean(rawEvent) || "event";
const distinctId: string =
  eventObj.distinct_id ?? payload.person?.distinct_ids?.[0] ?? payload.data?.distinct_id ?? "";
const url: string =
  eventObj.url ?? eventObj.properties?.$current_url ?? payload.url ?? "";
const text: string = typeof payload.text === "string" ? payload.text : "";
const timestamp: string = eventObj.timestamp ?? payload.timestamp ?? "";

console.log(
  `[posthog-webhook] ${eventKey}${distinctId ? ` distinct_id=${distinctId}` : ""}${text ? `: ${text.slice(0, 160)}` : ""}`,
);

const summary = {
  event: eventKey,
  raw_event: rawEvent,
  ...(distinctId ? { distinct_id: distinctId } : {}),
  ...(url ? { url } : {}),
  ...(text ? { text } : {}),
  ...(timestamp ? { timestamp } : {}),
  ...(eventObj.properties && typeof eventObj.properties === "object"
    ? { properties: eventObj.properties }
    : {}),
};

if (trigger.extraBool("emit_events", true)) {
  const eventName = `posthog.${eventKey}`;
  try {
    await events.emit(eventName, summary);
  } catch (err) {
    console.error(`[posthog-webhook] failed to emit ${eventName}: ${err}`);
  }
}

const agent = trigger.extra("agent");
const eventsRaw = trigger.extra("events", "*")!;
const allowedEvents =
  eventsRaw === "*"
    ? null
    : new Set(
        eventsRaw
          .split(",")
          .map((s) => clean(s.trim()))
          .filter(Boolean),
      );

if (agent && (!allowedEvents || allowedEvents.has(eventKey))) {
  const lines = [
    `PostHog event: ${rawEvent}`,
    distinctId ? `Distinct ID: ${distinctId}` : "",
    url ? `URL: ${url}` : "",
    text ? `Alert: ${text}` : "",
    timestamp ? `Timestamp: ${timestamp}` : "",
    "",
    "Use the posthog MCP server to query related events, user sessions, funnels, or feature flags, then summarize what happened and recommended actions.",
  ].filter((line, idx, arr) => line !== "" || (idx > 0 && idx < arr.length - 1));

  try {
    await agents.run(agent, { message: lines.join("\n") });
  } catch (err) {
    console.error(`[posthog-webhook] failed to launch agent ${agent}: ${err}`);
    process.exit(1);
  }
}
