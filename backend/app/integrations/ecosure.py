"""
Ecosure Membership Verification — Phase 2 stub
Replace with real API call when credentials arrive.
"""


class EcosureClient:
    async def verify_membership(self, membership_number: str) -> dict:
        """
        Verify an Ecosure membership number.
        TODO: Replace with real Ecosure API call when credentials arrive.
        """
        return {
            "verified": True,
            "member_name": "Stub Member",
            "plan": "Standard",
            "provider": "Ecosure",
            "membership_number": membership_number,
        }


ecosure_client = EcosureClient()
