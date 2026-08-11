from django.urls import path

from .views import (
    watchlist,
    add_to_watchlist,
    remove_from_watchlist,
)


urlpatterns = [
    path("", watchlist),
    path("add/", add_to_watchlist),
    path("remove/<int:item_id>/", remove_from_watchlist),
]