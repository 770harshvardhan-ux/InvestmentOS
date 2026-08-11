from django.urls import path

from .views import ai_advisor, ai_context


urlpatterns = [
    path("", ai_advisor),
    path("context/", ai_context),
]