from django.urls import path, include
from rest_framework.routers import DefaultRouter
from . import views

router = DefaultRouter()
router.register(r'rayons', views.RayonViewSet)
router.register(r'products', views.ProductViewSet)
router.register(r'stocks', views.StockViewSet)
router.register(r'planograms', views.PlanogramViewSet)

urlpatterns = [
    path('', include(router.urls)),
    path('stocks/dynamic/', views.get_dynamic_stock_stats, name='dynamic_stock_stats'),
    path('detections/stats/', views.get_detection_stats, name='detection_stats'),
]
