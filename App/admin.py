from django.contrib import admin
from django.utils.html import format_html

from .models import Announcement, Event, Leader, WordOfTheDay, ContactMessage


# ---------------------------------------------------------------------------
# Admin site branding (shown in the admin header, login page and browser tab)
# The classic navy / gold / burgundy styling is loaded from
# templates/admin/base_site.html and static/css/bethel_admin.css
# ---------------------------------------------------------------------------
admin.site.site_header = "Bethel Bible Church"
admin.site.site_title = "Bethel Admin"
admin.site.index_title = "Church Administration"


# ---------------------------------------------------------------------------
# Leadership
# ---------------------------------------------------------------------------
@admin.register(Leader)
class LeaderAdmin(admin.ModelAdmin):
    list_display = ("thumb", "name", "position", "order", "is_active")
    list_editable = ("order", "is_active")
    list_display_links = ("thumb", "name")

    @admin.display(description="Photo")
    def thumb(self, obj):
        if obj.photo:
            return format_html('<img src="{}" style="width:46px;height:58px;object-fit:cover;border-radius:23px 23px 0 0">', obj.photo.url)
        return "-"


# ---------------------------------------------------------------------------
# Word of the Day
# ---------------------------------------------------------------------------
@admin.register(WordOfTheDay)
class WordOfTheDayAdmin(admin.ModelAdmin):
    list_display = ("date", "reference", "translation")
    date_hierarchy = "date"


# ---------------------------------------------------------------------------
# Announcements
# ---------------------------------------------------------------------------
@admin.register(Announcement)
class AnnouncementAdmin(admin.ModelAdmin):
    list_display = ("title", "category", "is_pinned", "is_published", "event_date", "created_at")
    list_editable = ("is_pinned", "is_published")
    list_filter = ("category", "is_published", "is_pinned")
    search_fields = ("title", "message")


# ---------------------------------------------------------------------------
# Events
# ---------------------------------------------------------------------------
@admin.register(Event)
class EventAdmin(admin.ModelAdmin):
    list_display = ("title", "category", "date", "start_time", "location", "is_featured", "is_published")
    list_filter = ("category", "is_published", "is_featured")
    search_fields = ("title", "title_sw", "location")
    date_hierarchy = "date"


# ---------------------------------------------------------------------------
# Contact messages (sent from the website contact form)
# ---------------------------------------------------------------------------
@admin.register(ContactMessage)
class ContactMessageAdmin(admin.ModelAdmin):
    list_display = ("name", "email", "subject", "created_at", "is_read")
    list_filter = ("is_read", "created_at")
    search_fields = ("name", "email", "subject", "message")
    list_editable = ("is_read",)
    readonly_fields = ("name", "email", "subject", "message", "created_at")
    date_hierarchy = "created_at"



from django.contrib import admin
from django.utils.html import format_html

from .models import Activity, ActivityImage


class ActivityImageInline(admin.TabularInline):
    model = ActivityImage
    extra = 3
    fields = ("image", "caption", "order")


@admin.register(Activity)
class ActivityAdmin(admin.ModelAdmin):
    list_display = ("thumb", "title", "category", "date", "location", "is_featured", "is_published")
    list_display_links = ("thumb", "title")
    list_editable = ("is_featured", "is_published")
    list_filter = ("category", "is_published", "is_featured")
    search_fields = ("title", "title_sw", "description", "location")
    date_hierarchy = "date"
    inlines = [ActivityImageInline]
    fieldsets = (
        ("Activity", {"fields": ("title", "title_sw", "category", "date", "location")}),
        ("Content", {"fields": ("description", "cover", "video_url")}),
        ("Visibility", {"fields": ("is_featured", "is_published")}),
    )

    @admin.display(description="Photo")
    def thumb(self, obj):
        if obj.thumbnail_url:
            return format_html(
                '<img src="{}" style="width:72px;height:54px;object-fit:cover;border-radius:2px">',
                obj.thumbnail_url,
            )
        return "-"
    