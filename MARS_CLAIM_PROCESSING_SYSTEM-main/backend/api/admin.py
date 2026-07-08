from django.contrib import admin

from .models import AuditLog, Claim, MarsUser, Member, Notification, Setting, Tariff

admin.site.register(MarsUser)
admin.site.register(Claim)
admin.site.register(Member)
admin.site.register(Notification)
admin.site.register(Setting)
admin.site.register(Tariff)
admin.site.register(AuditLog)
