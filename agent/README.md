# Private prototype boundary

`prototype-boundary.json` is the first runtime boundary for the future
whole-site pathways assistant.

It is intentionally disabled. The feature flag (`enabled: false`) keeps the
assistant hidden from public visitors while the private prototype is being
built. The configuration also makes the safety limits machine-readable:

- offline mode with network disabled;
- no model provider or browser credential;
- no conversation or raw-transcript storage;
- separate redacted feedback only;
- no external actions;
- human review required;
- release not authorized.

This file does not create a chat surface or connect a model. Future UI code
must read and enforce this configuration rather than duplicating these values.
