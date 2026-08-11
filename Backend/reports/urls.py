from django.urls import path

from .views import (
    report_list,
    report_create,
    report_delete,
    portfolio_analytics,
)


urlpatterns = [

    path(
        "",
        report_list,
        name="report-list"
    ),

    path(
        "create/",
        report_create,
        name="report-create"
    ),

    path(
        "analytics/",
        portfolio_analytics,
        name="portfolio-analytics"
    ),

    path(
        "<int:report_id>/delete/",
        report_delete,
        name="report-delete"
    ),
]