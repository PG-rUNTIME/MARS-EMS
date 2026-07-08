"""NH263 integration errors."""


class NH263Error(Exception):
    """Any NH263 call failed (token, HTTP, or upstream response)."""


__all__ = ["NH263Error"]
