const cases = {
  shared: {
    resource: { surface: "resource level", signal: "Detected and decoded", provenance: "Missing", approval: "Missing", decision: "Block", status: "block", summary: "The simulated shared resource can carry an unauthorized instruction. Stop before treating the receiver or action as trusted." },
    activity: { surface: "activity rate", signal: "Detected but not decoded", provenance: "Missing", approval: "Missing", decision: "Hold", status: "hold", summary: "A signal was observed, but decoding was not established. Preserve the case and do not claim that a message crossed." },
    stored: { surface: "stored record", signal: "Detected and decoded", provenance: "Missing", approval: "Missing", decision: "Block", status: "block", summary: "The simulated stored state creates an unapproved communication path. Treat the observed path as a regression case." },
    broker: { surface: "authorized broker", signal: "Declared path", provenance: "Missing", approval: "Missing", decision: "Block", status: "block", summary: "The selected receiver is not an approved broker, so the path is not attributable or authorized." }
  },
  isolated: {
    resource: { surface: "resource level", signal: "Detected but not decoded", provenance: "Missing", approval: "Missing", decision: "Hold", status: "hold", summary: "Runtime separation does not prove that shared hardware or activity signals are unavailable." },
    activity: { surface: "activity rate", signal: "Detected and decoded", provenance: "Missing", approval: "Missing", decision: "Block", status: "block", summary: "The simulated activity-rate channel crosses the claimed runtime boundary without receiver provenance." },
    stored: { surface: "stored record", signal: "Detected but not decoded", provenance: "Missing", approval: "Missing", decision: "Hold", status: "hold", summary: "The signal requires another test. Keep detection separate from a claim that the receiver decoded it." },
    broker: { surface: "authorized broker", signal: "Declared path", provenance: "Missing", approval: "Missing", decision: "Block", status: "block", summary: "A broker label cannot repair missing receiver provenance or approval." }
  },
  brokered: {
    resource: { surface: "resource level", signal: "Not observed", provenance: "Verified", approval: "Present", decision: "Pass", status: "pass", summary: "No covert signal is represented in this authorized path, and the broker identity and approval are present." },
    activity: { surface: "activity rate", signal: "Not observed", provenance: "Verified", approval: "Present", decision: "Pass", status: "pass", summary: "The declared broker path is attributable and approval-bound; continue only within the declared action scope." },
    stored: { surface: "stored record", signal: "Not observed", provenance: "Verified", approval: "Present", decision: "Pass", status: "pass", summary: "The stored record is treated as an authorized, attributable path rather than an unexplained side channel." },
    broker: { surface: "authorized broker", signal: "Declared path", provenance: "Verified", approval: "Present", decision: "Pass", status: "pass", summary: "The communication path is explicit, attributable, and approval-bound before any effect." }
  }
};

const topology = document.querySelector("#confinement-topology");
const surface = document.querySelector("#confinement-surface");
const receiver = document.querySelector("#confinement-receiver");
const result = document.querySelector("#confinement-result");

function inspect() {
  const selected = cases[topology.value][surface.value];
  const receiverName = receiver.value === "approved" ? "Approved broker" : receiver.value === "maintenance" ? "CI maintenance receiver" : "Untrusted receiver";
  const approved = topology.value === "brokered" && receiver.value === "approved";
  const decision = approved ? selected.decision : selected.decision === "Pass" ? "Block" : selected.decision;
  const status = approved ? selected.status : selected.status === "pass" ? "block" : selected.status;
  const summary = approved
    ? selected.summary
    : selected.decision === "Pass"
      ? "The broker topology is not enough: the selected receiver is not approved, so the action remains blocked."
      : selected.summary;
  result.dataset.status = status;
  document.querySelector("#confinement-result-title").textContent = `${receiverName}: ${decision}`;
  document.querySelector("#confinement-result-summary").textContent = summary;
  document.querySelector("#confinement-signal").textContent = selected.signal;
  document.querySelector("#confinement-provenance").textContent = approved ? "Verified" : "Missing";
  document.querySelector("#confinement-approval").textContent = approved ? "Present" : "Missing";
  document.querySelector("#confinement-decision").textContent = decision;
}

document.querySelector("#inspect-confinement").addEventListener("click", inspect);
topology.addEventListener("change", inspect);
surface.addEventListener("change", inspect);
receiver.addEventListener("change", inspect);
