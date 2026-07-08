# Integrations

Outbound third-party integrations for the MARS backend. Each vendor lives in its
own subpackage.

Current vendors:

- `nh263/` - Health263 / NH263 central system (member lookup, claim submission).
  One client module: `integrations.nh263.NH263Client`.
- `dispatcher_module/` - MARS EMS dispatch webhooks (`ticket.raised`, `ticket.closed`),
  claim enrichment APIs. See `dispatcher_module/README.md`.

See each vendor's README for configuration and usage.
