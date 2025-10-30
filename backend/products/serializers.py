from rest_framework import serializers
from .models import Rayon, Product, Stock, Planogram, PlanogramItem


class RayonSerializer(serializers.ModelSerializer):
    product_count = serializers.SerializerMethodField()
    
    class Meta:
        model = Rayon
        fields = ['id', 'code', 'name', 'description', 'product_count', 'created_at']
    
    def get_product_count(self, obj):
        return obj.products.count()


class ProductSerializer(serializers.ModelSerializer):
    rayon_name = serializers.CharField(source='rayon.name', read_only=True)
    stock_quantity = serializers.SerializerMethodField()
    
    class Meta:
        model = Product
        fields = ['id', 'name', 'description', 'rayon', 'rayon_name', 'barcode', 
                 'price', 'image', 'is_active', 'stock_quantity', 'created_at', 'updated_at']
    
    def get_stock_quantity(self, obj):
        try:
            return obj.stock.quantity
        except Stock.DoesNotExist:
            return 0


class StockSerializer(serializers.ModelSerializer):
    product_name = serializers.CharField(source='product.name', read_only=True)
    
    class Meta:
        model = Stock
        fields = ['id', 'product', 'product_name', 'quantity', 'min_quantity', 
                 'max_quantity', 'last_updated']
        read_only_fields = ['product']


class PlanogramItemSerializer(serializers.ModelSerializer):
    product_name = serializers.CharField(source='product.name', read_only=True)
    
    class Meta:
        model = PlanogramItem
        fields = ['id', 'product', 'product_name', 'x_position', 'y_position', 
                 'width', 'height', 'shelf_level']


class PlanogramSerializer(serializers.ModelSerializer):
    items = PlanogramItemSerializer(many=True, read_only=True)
    item_count = serializers.SerializerMethodField()
    
    class Meta:
        model = Planogram
        fields = ['id', 'name', 'description', 'is_active', 'item_count', 
                 'items', 'created_at']
    
    def get_item_count(self, obj):
        return obj.items.count()
