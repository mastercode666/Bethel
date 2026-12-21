from django.urls import path
from . import views

urlpatterns = [
    path('', views.home, name='home'),
    path('ministries/', views.ministries, name='ministries'),
    path('about/', views.about, name='about'),
    path('events/', views.events, name='events'),
    path('services/', views.services, name='services'),
    path('contact/', views.contact, name='contact'),
    path('payment/', views.payment, name='payment'),
]