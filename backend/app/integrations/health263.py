"""
Health263 Membership Verification — Phase 2 stub
Replace with real API call when credentials arrive.
"""


class Health263Client:
    async def verify_membership(self, membership_number: str) -> dict:
        """
        Verify a Health263 membership number.
        TODO: Replace with real Health263 API call when credentials arrive.
        """
        return {
            "verified": True,
            "member_name": "Stub Member",
            "plan": "Gold",
            "provider": "Health263",
            "membership_number": membership_number,
        }


health263_client = Health263Client()
