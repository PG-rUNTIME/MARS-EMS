# NH263 (Health263) integration

Single-module REST client for the Health263 / NH263 central system.

## What it does

| Call | NH263 path |
|------|------------|
| OAuth token | `POST {IAM}/oauth2/token` |
| Member lookup | `POST {API}/api/member/lookup` |
| Claim process | `POST {API}/api/claim/process` |

`{IAM}` = `NH263_IAM_BASE_URL`, `{API}` = `NH263_API_BASE_URL`.

Django exposes these via JWT-protected routes under `/api/nh263/`:

- `GET /api/nh263/token` — NH263 OAuth access token (`?refresh=true` to force refresh)

## Configuration

Set variables in `backend/.env` (see `backend/.env.example`):

- `NH263_IAM_BASE_URL` — OAuth host (e.g. `https://iams.peek.health263.co.zw`), **not** the Nexus API host
- `NH263_API_BASE_URL` — REST host (e.g. `https://nexus.peek.health263.co.zw`)
- OAuth: `NH263_BASIC_AUTH_TOKEN` (preferred when set), or `NH263_CLIENT_ID` + `NH263_CLIENT_SECRET`
- `NH263_USERNAME`, `NH263_PASSWORD`, `NH263_SCOPE`
- `NH263_NEXUS_ORG` — sent as `X-Nexus-Org` on member/claim API calls (defaults to `NH263_VENDOR_CODE`)
- Request defaults: `NH263_PRACTICE_NUMBER`, `NH263_SYSTEM_IDENTIFIER`, `NH263_AUTH_KEY`, `NH263_FUND_CODE`, etc.
- `NH263_HTTP_TIMEOUT`, `NH263_TOKEN_REFRESH_BUFFER`

Tokens are cached in Django's cache under `nh263:access_token`. For multi-worker deployments, use Redis or Memcached in `CACHES`.

## Usage

```python
from integrations.nh263 import NH263Client

client = NH263Client()

member = client.lookup_member("123456", "01", fund_code="ABC")
claim = client.submit_claim({"transaction": {...}, "provider": {...}, ...})

# lookup, merge member fields into claim, then submit
result = client.process_claim_with_lookup("123456", claim_payload, member_suffix="01")
# result: {"member", "claim", "submittedPayload"}
```

## Errors

All failures raise `NH263Error` with a readable message (token, network, or upstream HTTP).

## Postman

See [postman/README.md](postman/README.md) for a local test collection.
