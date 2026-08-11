from django.urls import path
from .views import (
    journal_list,
    journal_create,
    journal_update,
    journal_delete,
)

urlpatterns = [
    path("", journal_list, name="journal-list"),
    path("create/", journal_create, name="journal-create"),
    path("update/<int:entry_id>/", journal_update, name="journal-update"),
    path("delete/<int:entry_id>/", journal_delete, name="journal-delete"),
]