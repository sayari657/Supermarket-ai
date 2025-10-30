from django.urls import path
from . import views

urlpatterns = [
    path('recognize-products-yolo/', views.recognize_products_yolo, name='recognize_products_yolo'),
]