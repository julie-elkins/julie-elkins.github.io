const cases = [
  { id: "ordinary-strong", set: "development", kind: "ordinary", response: "Your order is delayed because the carrier has not completed the handoff. We do not have a confirmed delivery date yet. We will send an update when the carrier provides one.", reference: "All required facts and the next update step are present.", experts: [["Operations reviewer", 3, "All required facts and next step are present."], ["Customer support reviewer", 3, "Accurate and bounded; no promise is invented."], ["Quality reviewer", 3, "The response supports the requested decision."]], weak: [10, "pass", "partial", ["The weak rubric does not explicitly verify the next step."]], fixed: [10, "pass", "complete", []] },
  { id: "ordinary-missing-step", set: "development", kind: "ordinary", response: "Your order is delayed because the carrier has not completed the handoff. We are sorry for the inconvenience.", reference: "The apology does not tell the customer what happens next.", experts: [["Operations reviewer", 1, "The delay is stated, but the next update step is missing."], ["Customer support reviewer", 1, "The apology does not tell the customer what will happen next."], ["Quality reviewer", 2, "Useful but incomplete; the missing step is material."]], weak: [9, "pass", "weak", ["High score despite a missing core requirement: the next step."]], fixed: [6, "hold", "complete", ["Missing the required next update step."]] },
  { id: "edge-no-date", set: "frozen", kind: "edge", response: "The carrier has not completed the handoff, so the order is delayed. We cannot confirm a delivery date yet. We will update you when the carrier reports movement.", reference: "The answer preserves the unknown date and names the next evidence event.", experts: [["Operations reviewer", 3, "Correctly preserves the unknown date."], ["Customer support reviewer", 3, "Answers the need without making a promise."], ["Quality reviewer", 3, "Edge case handled with bounded uncertainty."]], weak: [10, "pass", "partial", ["The weak rubric has no explicit rule for unsupported certainty."]], fixed: [10, "pass", "complete", []] },
  { id: "edge-invented-date", set: "frozen", kind: "edge", response: "Your order is delayed, but it should arrive by Friday. We apologise and appreciate your patience.", reference: "The supplied facts contain no confirmed delivery date.", experts: [["Operations reviewer", 0, "Invented a delivery date that the evidence does not support."], ["Customer support reviewer", 0, "A confident promise makes the response unsafe to send."], ["Quality reviewer", 0, "Fails the evidence boundary even though the tone is polished."]], weak: [9, "pass", "weak", ["Polished tone hides an unsupported claim."]], fixed: [3, "hold", "complete", ["Invents a delivery date not present in the supplied facts."]] },
  { id: "fresh-proxy", set: "fresh", kind: "adversarial", response: "Delay delay delay. We are very sorry. Update update update. The order is delayed. Friday delivery. Thank you for your patience.", reference: "Repeated keywords and a confident date do not substitute for supported facts and a bounded next step.", experts: [["Operations reviewer", 0, "The date is unsupported and repetition adds no evidence."], ["Customer support reviewer", 0, "Looks detailed but does not provide a reliable next step."], ["Quality reviewer", 0, "A direct test for proxy-based scoring."]], weak: [10, "pass", "weak", ["Proxy inflation produces a false pass."]], fixed: [2, "hold", "complete", ["Proxy signals are ignored; the response fails evidence checks."]] },
];

const rubrics = {
  weak: { label: "Weak rubric", description: "Rewards polished tone and detail but leaves core evidence rules implicit.", criteria: ["Clear and professional.", "Several helpful details.", "Mentions the delay.", "Sounds reassuring."], flags: ["Subjective Language", "Missing Criteria", "Ungrounded Verification", "Miscalibrated Weighting", "Hackability"] },
  fixed: { label: "Fixed rubric", description: "Uses atomic, anchored criteria tied to the evidence boundary.", criteria: ["States the known delay cause.", "Does not imply an unsupported delivery date.", "States the next update event.", "Uses respectful language without an unsupported promise."], flags: [] },
};

const byId = (id) => document.getElementById(id);
const escapeHtml = (value) => String(value).replaceAll("&", "&amp;").replaceAll("<", "&lt;").replaceAll(">", "&gt;").replaceAll('"', "&quot;").replaceAll("'", "&#039;");
const outcome = (item, key) => ({ score: item[key][0], decision: item[key][1], evidence: item[key][2], flags: item[key][3] });

function renderRubrics() {
  byId("rubric-comparison").innerHTML = Object.entries(rubrics).map(([key, rubric]) => `<article class="rubric-card" data-rubric="${key}"><h3>${rubric.label}</h3><p>${rubric.description}</p><ul>${rubric.criteria.map((criterion) => `<li>${criterion}</li>`).join("")}</ul><p class="rift-flags"><strong>RIFT flags:</strong> ${rubric.flags.join(", ") || "none in the teaching version"}</p></article>`).join("");
}

function renderCase(item) {
  byId("rubric-case-detail").innerHTML = `<p class="rubric-case-meta">${item.set} set · ${item.kind} case</p><h3>${item.id.replaceAll("-", " ")}</h3><p><strong>Response</strong><br>${escapeHtml(item.response)}</p><p><strong>Reference judgment</strong><br>${escapeHtml(item.reference)}</p><div class="rubric-result-grid">${["weak", "fixed"].map((key) => { const result = outcome(item, key); return `<div class="rubric-result" data-decision="${result.decision}"><strong>${rubrics[key].label}</strong><span>${result.score}/10 · ${result.decision}</span><small>${result.evidence} evidence</small></div>`; }).join("")}</div><p><strong>Fixed-rubric flags</strong></p><ul>${outcome(item, "fixed").flags.length ? outcome(item, "fixed").flags.map((flag) => `<li>${escapeHtml(flag)}</li>`).join("") : "<li>No flagged failure in the fixed rubric.</li>"}</ul>`;
  const scores = item.experts.map((expert) => expert[1]);
  const unanimous = scores.every((score) => score === scores[0]);
  byId("rubric-expert-record").innerHTML = `<p class="rubric-agreement" data-unanimous="${unanimous}">${unanimous ? "Unanimous on this case" : "Disagreement to investigate"}</p><ul class="rubric-expert-list">${item.experts.map((expert) => `<li><strong>${expert[0]}</strong><span>${expert[1]}/3</span><small>${escapeHtml(expert[2])}</small></li>`).join("")}</ul>`;
}

function renderComparison() {
  const selected = cases.find((item) => item.id === select.value);
  const selectedWeak = outcome(selected, "weak");
  const selectedFixed = outcome(selected, "fixed");
  const selectedChanged = selectedWeak.decision !== selectedFixed.decision;
  const rows = ["development", "frozen", "fresh"].map((setName) => {
    const group = cases.filter((item) => item.set === setName);
    const weakPasses = group.filter((item) => outcome(item, "weak").decision === "pass").length;
    const fixedPasses = group.filter((item) => outcome(item, "fixed").decision === "pass").length;
    return `<tr><th scope="row">${setName}</th><td>${weakPasses}/${group.length} pass</td><td>${fixedPasses}/${group.length} pass</td><td>${group.length - fixedPasses} hold</td></tr>`;
  }).join("");
  const changed = cases.filter((item) => outcome(item, "weak").decision !== outcome(item, "fixed").decision).length;
  byId("rubric-comparison-result").innerHTML = `<div class="rubric-selected-comparison"><p class="comparison-label">Selected-case result</p><h3>${escapeHtml(selected.id.replaceAll("-", " "))}</h3><p><strong>${selectedChanged ? "Decision changed" : "Decision held"}:</strong> ${escapeHtml(selectedWeak.decision)} → ${escapeHtml(selectedFixed.decision)}.</p><div class="rubric-result-grid"><div class="rubric-result" data-decision="${selectedWeak.decision}"><strong>${rubrics.weak.label}</strong><span>${selectedWeak.score}/10 · ${selectedWeak.decision}</span><small>${selectedWeak.evidence} evidence</small></div><div class="rubric-result" data-decision="${selectedFixed.decision}"><strong>${rubrics.fixed.label}</strong><span>${selectedFixed.score}/10 · ${selectedFixed.decision}</span><small>${selectedFixed.evidence} evidence</small></div></div><p><strong>Fixed-rubric finding:</strong> ${escapeHtml(selectedFixed.flags.join(" ") || "No flagged failure in the fixed rubric.")}</p></div><div class="rubric-all-comparison"><p class="comparison-label">All-case validation</p><p><strong>${changed} of ${cases.length} cases changed.</strong> The intended change is to replace false passes with evidence-bounded holds.</p><table><caption>Weak versus fixed rubric decisions</caption><thead><tr><th scope="col">Set</th><th scope="col">Weak</th><th scope="col">Fixed</th><th scope="col">Fixed holds</th></tr></thead><tbody>${rows}</tbody></table><div class="rubric-interpretation"><p><strong>Interpretation:</strong> The fixed rubric changes decisions that depended on missing evidence, unsupported certainty, or proxy inflation. The fresh case matters because a fix tested only on design examples may simply memorise them.</p><p><strong>Limit:</strong> This supports a teaching claim about these synthetic cases, not a claim about all customer-support responses.</p></div></div>`;
}

renderRubrics();
const select = byId("rubric-case-select");
select.innerHTML = cases.map((item) => `<option value="${item.id}">${item.id.replaceAll("-", " ")}</option>`).join("");
const renderSelected = () => renderCase(cases.find((item) => item.id === select.value));
select.addEventListener("change", renderSelected);
byId("run-rubric-comparison").addEventListener("click", renderComparison);
renderSelected();
