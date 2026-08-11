from django.http import JsonResponse
from django.views.decorators.csrf import csrf_exempt
import json


@csrf_exempt
def login_view(request):

    if request.method == "POST":

        data = json.loads(request.body)

        email = data.get("email")
        password = data.get("password")

        if email == "770harshvardhan@gmail.com" and password == "9192":
            return JsonResponse({"message": "Login Successful"}, status=200)

        return JsonResponse({"message": "Invalid Credentials"}, status=401)

    return JsonResponse({"message": "Invalid Request"}, status=400)