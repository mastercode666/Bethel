
from django.db.models import Q
from django.shortcuts import render, redirect
from django.utils import timezone

from django.contrib import messages
from .models import ContactMessage


from django.core.paginator import Paginator

from .models import Activity




from .models import Announcement, Leader, WordOfTheDay, Event


def home(request):
    today = timezone.localdate()

    # 1. Fetch the latest Word of the Day
    word = (
        WordOfTheDay.objects
        .filter(date__lte=today)
        .order_by("-date")
        .first()
    )

    # 2. Fetch published announcements that have not expired
    announcements = (
        Announcement.objects
        .filter(is_published=True)
        .filter(
            Q(expires_on__isnull=True) |
            Q(expires_on__gte=today)
        )
        .order_by("-is_pinned", "-created_at")[:6]
    )

    # 3. Fetch active church leaders
    leaders = (
        Leader.objects
        .filter(is_active=True)
        .order_by("order", "name")
    )

    # 4. Send database records to the homepage
    context = {
        "today": today,
        "word": word,
        "announcements": announcements,
        "leaders": leaders,
    }

    return render(request, "home.html", context)

def ministries(request):
    return render(request, "ministries.html")

def about(request):
    return render(request, "about.html")


def services(request):
    return render(request, "services.html")


def payment(request):
    return render(request, "payment.html")


def events(request):
    today = timezone.localdate()
    published = Event.objects.filter(is_published=True)

    upcoming = published.filter(date__gte=today).order_by("date", "start_time")
    past = published.filter(date__lt=today).order_by("-date", "-start_time")[:6]

    used = set(upcoming.values_list("category", flat=True))
    categories = [c for c in Event.CATEGORY_CHOICES if c[0] in used]

    return render(request, "events.html", {
        "events": upcoming,
        "next_event": upcoming.first(),
        "past_events": past,
        "categories": categories,
    })





def contact(request):
    if request.method == "POST":
        if request.POST.get("website"):  # spam trap filled in, ignore
            return redirect("contact")

        name = request.POST.get("name", "").strip()
        email = request.POST.get("email", "").strip()
        subject = request.POST.get("subject", "").strip()
        body = request.POST.get("message", "").strip()

        if not (name and email and body):
            messages.error(request, "Please fill in your name, email and message.")
            return render(request, "contact.html", {"form_data": request.POST})

        ContactMessage.objects.create(
            name=name, email=email, subject=subject, message=body
        )
        messages.success(request, "Thank you. Your message has been sent.")
        return redirect("contact")

    return render(request, "contact.html")




def services(request):
    category = request.GET.get("category", "")
    if category not in dict(Activity.CATEGORY_CHOICES):
        category = ""

    activities = Activity.objects.filter(is_published=True).prefetch_related("images")
    if category:
        activities = activities.filter(category=category)

    page_obj = Paginator(activities, 12).get_page(request.GET.get("page"))

    return render(request, "services.html", {
        "page_obj": page_obj,
        "categories": Activity.CATEGORY_CHOICES,
        "active_category": category,
    })


