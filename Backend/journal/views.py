import json

from django.http import JsonResponse
from django.views.decorators.csrf import csrf_exempt
from django.contrib.auth.models import User

from .models import JournalEntry


def get_current_user():
    return User.objects.first()


def serialize_entry(entry):
    return {
        "id": entry.id,
        "date": entry.date.strftime("%Y-%m-%d") if entry.date else "",
        "symbol": entry.symbol,
        "company": entry.company,
        "sector": entry.sector,
        "status": entry.status,
        "holding_period": entry.holding_period,
        "buy_reason": entry.buy_reason,
        "thesis": entry.thesis,
        "notes": entry.notes,
        "outcome": entry.outcome,
        "pnl": float(entry.pnl) if entry.pnl is not None else 0,
        "risk_level": entry.risk_level,
        "stop_loss": float(entry.stop_loss) if entry.stop_loss is not None else 0,
        "target": float(entry.target) if entry.target is not None else 0,
        "tags": entry.tags,
        "created_at": entry.created_at.strftime("%d %b %Y %H:%M"),
        "updated_at": entry.updated_at.strftime("%d %b %Y %H:%M"),
    }


def journal_list(request):
    user = get_current_user()

    if user is None:
        return JsonResponse(
            {"error": "No user exists. Please create a user first."},
            status=400
        )

    entries = JournalEntry.objects.filter(
        user=user
    ).order_by("-date", "-created_at")

    data = [serialize_entry(entry) for entry in entries]

    return JsonResponse({
        "entries": data,
        "count": len(data)
    })


@csrf_exempt
def journal_create(request):
    if request.method != "POST":
        return JsonResponse(
            {"error": "POST request required"},
            status=400
        )

    user = get_current_user()

    if user is None:
        return JsonResponse(
            {"error": "No user exists. Please create a user first."},
            status=400
        )

    try:
        data = json.loads(request.body or "{}")
    except json.JSONDecodeError:
        return JsonResponse(
            {"error": "Invalid JSON data"},
            status=400
        )

    try:
        entry = JournalEntry.objects.create(
            user=user,

            date=data.get("date"),

            symbol=str(
                data.get("symbol", "")
            ).upper().strip(),

            company=str(
                data.get("company", "")
            ).strip(),

            sector=str(
                data.get("sector", "")
            ).strip(),

            status=str(
                data.get("status", "Watching")
            ).strip(),

            holding_period=str(
                data.get("holding_period", "")
            ).strip(),

            buy_reason=str(
                data.get("buy_reason", "")
            ).strip(),

            thesis=str(
                data.get("thesis", "")
            ).strip(),

            notes=str(
                data.get("notes", "")
            ).strip(),

            outcome=str(
                data.get("outcome", "")
            ).strip(),

            pnl=data.get("pnl", 0),

            risk_level=str(
                data.get("risk_level", "")
            ).strip(),

            stop_loss=data.get("stop_loss", 0),

            target=data.get("target", 0),

            tags=str(
                data.get("tags", "")
            ).strip(),
        )

    except Exception as e:
        return JsonResponse(
            {
                "error": "Unable to create journal entry",
                "details": str(e)
            },
            status=400
        )

    return JsonResponse({
        "message": "Journal entry created successfully",
        "entry": serialize_entry(entry)
    }, status=201)


@csrf_exempt
def journal_delete(request, entry_id):
    if request.method != "DELETE":
        return JsonResponse(
            {"error": "DELETE request required"},
            status=400
        )

    user = get_current_user()

    try:
        entry = JournalEntry.objects.get(
            id=entry_id,
            user=user
        )
    except JournalEntry.DoesNotExist:
        return JsonResponse(
            {"error": "Journal entry not found"},
            status=404
        )

    entry.delete()

    return JsonResponse({
        "message": "Journal entry deleted successfully"
    })

@csrf_exempt
def journal_update(request, entry_id):
    if request.method not in ["PUT", "PATCH"]:
        return JsonResponse(
            {"error": "PUT or PATCH request required"},
            status=400
        )

    user = get_current_user()

    if user is None:
        return JsonResponse(
            {"error": "No user exists. Please create a user first."},
            status=400
        )

    try:
        entry = JournalEntry.objects.get(
            id=entry_id,
            user=user
        )
    except JournalEntry.DoesNotExist:
        return JsonResponse(
            {"error": "Journal entry not found"},
            status=404
        )

    try:
        data = json.loads(request.body or "{}")
    except json.JSONDecodeError:
        return JsonResponse(
            {"error": "Invalid JSON data"},
            status=400
        )

    try:
        entry.date = data.get("date", entry.date)

        entry.symbol = str(
            data.get("symbol", entry.symbol)
        ).upper().strip()

        entry.company = str(
            data.get("company", entry.company)
        ).strip()

        entry.sector = str(
            data.get("sector", entry.sector)
        ).strip()

        entry.status = str(
            data.get("status", entry.status)
        ).strip()

        entry.holding_period = str(
            data.get("holding_period", entry.holding_period)
        ).strip()

        entry.buy_reason = str(
            data.get("buy_reason", entry.buy_reason)
        ).strip()

        entry.thesis = str(
            data.get("thesis", entry.thesis)
        ).strip()

        entry.notes = str(
            data.get("notes", entry.notes)
        ).strip()

        entry.outcome = str(
            data.get("outcome", entry.outcome)
        ).strip()

        entry.pnl = data.get("pnl", entry.pnl)

        entry.risk_level = str(
            data.get("risk_level", entry.risk_level)
        ).strip()

        entry.stop_loss = data.get(
            "stop_loss",
            entry.stop_loss
        )

        entry.target = data.get(
            "target",
            entry.target
        )

        entry.tags = str(
            data.get("tags", entry.tags)
        ).strip()

        entry.save()

    except Exception as e:
        return JsonResponse(
            {
                "error": "Unable to update journal entry",
                "details": str(e)
            },
            status=400
        )

    return JsonResponse({
        "message": "Journal entry updated successfully",
        "entry": serialize_entry(entry)
    })