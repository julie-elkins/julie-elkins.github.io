export function prototypeEntryState(boundary, { invite = false } = {}) {
  const feature = boundary?.feature ?? {};
  const enabled = feature.enabled === true;
  const publicRelease = feature.public_release === true;
  const invited = feature.visibility === "invite_only" && invite;
  const visible = enabled && (publicRelease || invited);

  return {
    visible,
    buttonDisabled: !visible,
    reason: visible ? "authorized" : "boundary_not_open",
  };
}

export function applyPrototypeEntryBoundary(
  entry,
  boundary,
  options = {},
) {
  const state = prototypeEntryState(boundary, options);
  const button = entry?.querySelector?.("[data-agent-prototype-open]");

  if (!entry || !button) {
    return {
      ...state,
      reason: "entry_markup_missing",
    };
  }

  entry.hidden = !state.visible;
  button.disabled = state.buttonDisabled;
  button.setAttribute("aria-disabled", String(state.buttonDisabled));
  return state;
}
