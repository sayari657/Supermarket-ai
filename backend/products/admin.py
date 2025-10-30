from django.contrib import admin
from .models import Rayon, Product, Stock, Planogram, PlanogramItem


@admin.register(Rayon)
class RayonAdmin(admin.ModelAdmin):
    list_display = ['code', 'name', 'created_at']
    list_filter = ['created_at']
    search_fields = ['code', 'name']


@admin.register(Product)
class ProductAdmin(admin.ModelAdmin):
    list_display = ['name', 'rayon', 'price', 'is_active', 'created_at']
    list_filter = ['rayon', 'is_active', 'created_at']
    search_fields = ['name', 'description', 'barcode']
    list_editable = ['price', 'is_active']


@admin.register(Stock)
class StockAdmin(admin.ModelAdmin):
    list_display = ['product', 'quantity', 'min_quantity', 'max_quantity', 'last_updated']
    list_filter = ['last_updated']
    search_fields = ['product__name']


@admin.register(Planogram)
class PlanogramAdmin(admin.ModelAdmin):
    list_display = ['name', 'is_active', 'created_at']
    list_filter = ['is_active', 'created_at']
    search_fields = ['name', 'description']


@admin.register(PlanogramItem)
class PlanogramItemAdmin(admin.ModelAdmin):
    list_display = ['planogram', 'product', 'x_position', 'y_position', 'shelf_level']
    list_filter = ['planogram', 'shelf_level']
    search_fields = ['product__name', 'planogram__name']
