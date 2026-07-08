from django.urls import path

from integrations.dispatcher_module.views import (
    dispatcher_claim_detail,
    dispatcher_health,
    dispatcher_ticket_claims,
    dispatcher_webhook_events,
    mars_webhook,
)

from . import views

urlpatterns = [
    path("docs", views.api_docs),
    path("docs/", views.api_docs),
    path("api/", views.api_root),
    path("api/auth/login", views.auth_login),
    path("api/users", views.users_collection),
    path("api/users/profile", views.users_profile),
    path("api/users/<str:user_id>", views.users_delete),
    path("api/claims", views.claims_collection),
    path("api/claims/<str:claim_id>", views.claims_detail),
    path("api/webhooks/mars", mars_webhook),
    path("api/integrations/dispatcher/health", dispatcher_health),
    path("api/integrations/dispatcher/claims/<str:claim_id>", dispatcher_claim_detail),
    path("api/integrations/dispatcher/tickets/<str:ticket_id>", dispatcher_ticket_claims),
    path("api/integrations/dispatcher/events", dispatcher_webhook_events),
    path("api/notifications/simulate", views.notifications_simulate),
    path("api/notifications/<str:notif_id>", views.notifications_patch),
    path("api/notifications", views.notifications_list),
    path("api/members/verify", views.members_verify),
    path("api/members", views.members_list),
    path("api/settings/<str:key>", views.settings_patch),
    path("api/settings", views.settings_get),
    path("api/tariffs/<str:code>", views.tariffs_by_code),
    path("api/tariffs", views.tariffs_collection),
    path("api/audit-logs", views.audit_collection),
    path("api/nh263/token", views.nh263_token),
    path("api/nh263/members/lookup", views.nh263_member_lookup),
    path("api/nh263/claims/process-with-lookup", views.nh263_claim_process_with_lookup),
    path("api/nh263/claims/process", views.nh263_claim_process),
]
