import analyticsPolicy from "./analytics-policy.json" with { type: "json" };

const ALLOWED_PROPERTY_VALUES = {
  focus_area: new Set([
    "accessibility_testing",
    "agent_systems",
    "ai_evaluation",
    "assurance",
    "cloud_architecture",
    "tool_boundaries",
    "trainer_development",
  ]),
  starting_level: new Set([
    "not_specified",
    "new_to_topic",
    "some_experience",
    "ready_to_apply",
  ]),
  path_count: new Set(["1", "2", "3", "4", "5", "6", "7", "8"]),
  signal: new Set(["helpful", "mixed", "not_helpful"]),
  route: new Set([
    "training_coach",
    "learning",
    "trainer",
    "accessibility",
    "work_pathways",
    "portfolio",
    "research",
    "unclear",
  ]),
  boundary: new Set([
    "medical",
    "benefits",
    "legal",
    "employment_guarantee",
    "input_limit",
  ]),
};

function safeProperties(eventName, properties) {
  const allowedKeys = new Set(
    analyticsPolicy.allowed_properties[eventName] ?? [],
  );
  const unknownKeys = Object.keys(properties).filter(
    (key) => !allowedKeys.has(key),
  );
  if (unknownKeys.length) {
    throw new RangeError(
      `analytics properties not allowed: ${unknownKeys.join(", ")}`,
    );
  }

  return Object.fromEntries(
    Object.entries(properties).map(([key, value]) => {
      const normalizedValue = String(value);
      if (!ALLOWED_PROPERTY_VALUES[key]?.has(normalizedValue)) {
        throw new RangeError(`analytics property value not allowed: ${key}`);
      }
      return [key, normalizedValue];
    }),
  );
}

export function trackSiteEvent(eventName, properties = {}) {
  if (!analyticsPolicy.allowed_events.includes(eventName)) {
    throw new RangeError(`analytics event not allowed: ${eventName}`);
  }

  const safe = safeProperties(eventName, properties);
  if (
    typeof window === "undefined" ||
    typeof window.plausible !== "function"
  ) {
    return false;
  }

  window.plausible(eventName, { props: safe });
  return true;
}

export const trackLearningEvent = trackSiteEvent;

export { analyticsPolicy };
