from typing import Annotated

from fastapi import Depends
from fastapi.security import HTTPAuthorizationCredentials, HTTPBearer
from jose import JWTError
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.exceptions import UnauthorizedError, ForbiddenError
from app.core.security import decode_token
from app.database import get_db

bearer_scheme = HTTPBearer()


async def get_current_user(
    credentials: Annotated[HTTPAuthorizationCredentials, Depends(bearer_scheme)],
    db: Annotated[AsyncSession, Depends(get_db)],
):
    """Validate JWT and return the current authenticated user."""
    from app.models.user import User

    try:
        payload = decode_token(credentials.credentials)
        user_id: str = payload.get("sub")
        if not user_id:
            raise UnauthorizedError("Invalid token payload")
    except JWTError:
        raise UnauthorizedError("Invalid or expired token")

    result = await db.execute(select(User).where(User.id == user_id, User.is_active == True))
    user = result.scalar_one_or_none()
    if not user:
        raise UnauthorizedError("User not found or inactive")

    return user


def require_roles(*roles: str):
    """Role-based access control dependency factory."""
    async def check_role(current_user=Depends(get_current_user)):
        if current_user.role not in roles:
            raise ForbiddenError(
                f"Role '{current_user.role}' is not permitted for this action"
            )
        return current_user
    return check_role


# Typed aliases for common role guards
RequireDispatcher = Depends(require_roles("dispatcher", "admin", "platform_admin"))
RequireAdmin = Depends(require_roles("admin", "platform_admin"))
RequireDriver = Depends(require_roles("driver", "admin", "platform_admin"))
RequireAny = Depends(get_current_user)
