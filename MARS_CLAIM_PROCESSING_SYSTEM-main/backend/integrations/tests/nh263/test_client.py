"""Placeholder tests for the NH263 client.

Real tests will be added once the client is implemented (eligibility first).
"""

from __future__ import annotations


def test_nh263_scaffold_imports() -> None:
    """Smoke test: the package imports cleanly."""
    from integrations.nh263 import NH263Client  # noqa: F401
