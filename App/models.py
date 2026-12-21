
from django.db import models
from django.utils import timezone
from datetime import datetime, time, timedelta


class Leader(models.Model):
    name = models.CharField(max_length=120)
    position = models.CharField(
        max_length=120,
        help_text="e.g. Pastor, Elder, Youth Leader"
    )
    bio = models.TextField(blank=True)
    photo = models.ImageField(
        upload_to="leaders/",
        blank=True
    )
    order = models.PositiveIntegerField(
        default=0,
        help_text="Smaller number shows first"
    )
    is_active = models.BooleanField(default=True)

    class Meta:
        ordering = ["order", "name"]

    def __str__(self):
        return f"{self.name} - {self.position}"

    @property
    def initials(self):
        return "".join(
            part[0] for part in self.name.split()[:2]
        ).upper()


class WordOfTheDay(models.Model):
    date = models.DateField(
        default=timezone.localdate,
        unique=True
    )
    verse_text = models.TextField()
    reference = models.CharField(
        max_length=80,
        help_text="e.g. Psalm 23:1"
    )
    translation = models.CharField(
        max_length=20,
        default="KJV"
    )
    reflection = models.TextField(
        blank=True,
        help_text="Optional note from the pastor"
    )

    class Meta:
        ordering = ["-date"]
        verbose_name_plural = "Words of the day"

    def __str__(self):
        return f"{self.date} - {self.reference}"


class Announcement(models.Model):

    CATEGORIES = [
        ("general", "General"),
        ("event", "Event"),
        ("prayer", "Prayer"),
        ("urgent", "Urgent"),
    ]

    title = models.CharField(max_length=160)
    message = models.TextField()

    category = models.CharField(
        max_length=20,
        choices=CATEGORIES,
        default="general"
    )

    event_date = models.DateField(
        null=True,
        blank=True
    )

    is_pinned = models.BooleanField(default=False)
    is_published = models.BooleanField(default=True)

    expires_on = models.DateField(
        null=True,
        blank=True,
        help_text="Hidden after this date (optional)"
    )

    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ["-is_pinned", "-created_at"]

    def __str__(self):
        return self.title




SW_MONTHS = ["Januari", "Februari", "Machi", "Aprili", "Mei", "Juni",
             "Julai", "Agosti", "Septemba", "Oktoba", "Novemba", "Desemba"]
SW_MONTHS_ABBR = ["JAN", "FEB", "MAC", "APR", "MEI", "JUN",
                  "JUL", "AGO", "SEP", "OKT", "NOV", "DES"]
SW_WEEKDAYS = ["Jumatatu", "Jumanne", "Jumatano", "Alhamisi",
               "Ijumaa", "Jumamosi", "Jumapili"]  # Monday first (Python weekday())


class Event(models.Model):
    CATEGORY_CHOICES = [
        ("service", "Ibada \u00b7 Service"),
        ("prayer", "Maombi \u00b7 Prayer"),
        ("watoto", "Watoto \u00b7 Children"),
        ("vijana", "Vijana \u00b7 Youth"),
        ("wamama", "Wamama \u00b7 Women"),
        ("worship", "Sifa \u00b7 Worship"),
        ("community", "Jamii \u00b7 Community"),
    ]

    title = models.CharField(max_length=160)
    title_sw = models.CharField("Swahili / English title (optional)", max_length=160, blank=True,
                                help_text="A second-language title shown under the main title.")
    description = models.TextField(blank=True)
    category = models.CharField(max_length=20, choices=CATEGORY_CHOICES, default="service")
    date = models.DateField()
    start_time = models.TimeField(null=True, blank=True)
    end_time = models.TimeField(null=True, blank=True)
    location = models.CharField(max_length=160, blank=True)
    image = models.ImageField(upload_to="events/", blank=True, null=True)
    is_featured = models.BooleanField(default=False, help_text="Shows a 'Featured' ribbon.")
    is_published = models.BooleanField(default=True)
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ["date", "start_time"]

    def __str__(self):
        return f"{self.title} ({self.date})"

    # ---- helpers used by the template -------------------------------------
    @property
    def month_key(self):
        return self.date.strftime("%Y-%m")

    @property
    def sw_month(self):
        return SW_MONTHS[self.date.month - 1]

    @property
    def sw_month_abbr(self):
        return SW_MONTHS_ABBR[self.date.month - 1]

    @property
    def sw_weekday(self):
        return SW_WEEKDAYS[self.date.weekday()]

    @property
    def days_left(self):
        from django.utils import timezone
        return (self.date - timezone.localdate()).days

    @property
    def start_iso(self):
        return datetime.combine(self.date, self.start_time or time(0, 0)).isoformat(timespec="seconds")

    @property
    def end_iso(self):
        start = datetime.combine(self.date, self.start_time or time(0, 0))
        if self.end_time:
            end = datetime.combine(self.date, self.end_time)
            if end <= start:
                end += timedelta(days=1)
        else:
            end = start + timedelta(hours=2)
        return end.isoformat(timespec="seconds")    


class ContactMessage(models.Model):
    name = models.CharField(max_length=100)
    email = models.EmailField()
    subject = models.CharField(max_length=150, blank=True)
    message = models.TextField(max_length=3000)
    created_at = models.DateTimeField(auto_now_add=True)
    is_read = models.BooleanField(default=False)

    class Meta:
        ordering = ["-created_at"]
        verbose_name = "Contact message"
        verbose_name_plural = "Contact messages"

    def __str__(self):
        return f"{self.name}: {self.subject or 'No subject'}"


# =============================================================================
# SERVICES / ACTIVITIES GALLERY  -  backend code
# This is a reference file with four sections. Copy each section into the file
# named in its heading (do not run this file as it is).
# =============================================================================


# -----------------------------------------------------------------------------
# 1) models.py
# -----------------------------------------------------------------------------
import re

from django.core.exceptions import ValidationError
from django.db import models
from django.utils import timezone


class Activity(models.Model):
    CATEGORY_CHOICES = [
        ("mkutano", "Mkutano"),
        ("semina", "Semina"),
        ("event", "Event"),
        ("ibada", "Ibada"),
        ("jamii", "Jamii"),
        ("nyumba", "Nyumba kwa nyumba"),
        ("jipau", "JIPAU"),
        ("maombi", "Maombi"),
        ("michezo", "Michezo"),
        ("wafanyakazi", "Wafanyakazi"),
        ("other", "Other")
    ]

    title = models.CharField(max_length=150)
    title_sw = models.CharField("Title (Kiswahili)", max_length=150, blank=True)
    category = models.CharField(max_length=20, choices=CATEGORY_CHOICES, default="event")
    description = models.TextField(blank=True)
    date = models.DateField(default=timezone.localdate)
    location = models.CharField(max_length=150, blank=True)
    cover = models.ImageField("Cover photo", upload_to="activities/covers/%Y/%m/", blank=True)
    video_url = models.URLField(
        "YouTube link", blank=True,
        help_text="Optional. Paste a YouTube link to show a video for this activity.",
    )
    is_featured = models.BooleanField(default=False)
    is_published = models.BooleanField(default=True)
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ["-date", "-id"]
        verbose_name = "Activity"
        verbose_name_plural = "Activities"

    def __str__(self):
        return self.title

    @property
    def youtube_id(self):
        if not self.video_url:
            return ""
        m = re.search(r"(?:youtu\.be/|v=|/embed/|/shorts/|/live/)([A-Za-z0-9_-]{11})", self.video_url)
        return m.group(1) if m else ""

    @property
    def thumbnail_url(self):
        if self.cover:
            return self.cover.url
        if self.youtube_id:
            return f"https://img.youtube.com/vi/{self.youtube_id}/hqdefault.jpg"
        return ""

    @property
    def slide_count(self):
        # len() on .all() uses the prefetched photos, so no extra queries
        return (1 if self.cover else 0) + (1 if self.youtube_id else 0) + len(self.images.all())

    def clean(self):
        if self.video_url and not self.youtube_id:
            raise ValidationError({"video_url": "Please paste a valid YouTube link."})
        if not self.cover and not self.youtube_id:
            raise ValidationError("Please upload a cover photo or add a YouTube link.")


class ActivityImage(models.Model):
    """Extra photos for one activity (shown in the viewer)."""
    activity = models.ForeignKey(Activity, on_delete=models.CASCADE, related_name="images")
    image = models.ImageField(upload_to="activities/photos/%Y/%m/")
    caption = models.CharField(max_length=150, blank=True)
    order = models.PositiveSmallIntegerField(default=0)

    class Meta:
        ordering = ["order", "id"]

    def __str__(self):
        return self.caption or f"Photo {self.pk}"


