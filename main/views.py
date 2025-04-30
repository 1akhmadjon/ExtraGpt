from django.shortcuts import render

def home_view(request):

    return render(request,"base.html")

def register_view(request):
    return render(request,"register.html")

def login_view(request):
    return render(request,"login.html")