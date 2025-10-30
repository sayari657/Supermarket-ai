from rest_framework import viewsets, status
from rest_framework.decorators import action
from rest_framework.response import Response
from django.db.models import Count, Sum, F
from django.http import JsonResponse
from django.utils import timezone
from datetime import timedelta
from .models import Rayon, Product, Stock, Planogram, PlanogramItem, Detection, StockMovement
from .serializers import RayonSerializer, ProductSerializer, StockSerializer, PlanogramSerializer, PlanogramItemSerializer


class RayonViewSet(viewsets.ModelViewSet):
    queryset = Rayon.objects.all()
    serializer_class = RayonSerializer
    
    @action(detail=True, methods=['get'])
    def products(self, request, pk=None):
        rayon = self.get_object()
        products = rayon.products.all()
        serializer = ProductSerializer(products, many=True)
        return Response(serializer.data)
    
    @action(detail=False, methods=['get'])
    def stats(self, request):
        stats = Rayon.objects.annotate(
            product_count=Count('products')
        ).values('code', 'name', 'product_count')
        return Response(stats)


class ProductViewSet(viewsets.ModelViewSet):
    queryset = Product.objects.select_related('rayon').all()
    serializer_class = ProductSerializer
    filterset_fields = ['rayon', 'is_active']
    search_fields = ['name', 'description', 'barcode']
    
    @action(detail=False, methods=['get'])
    def low_stock(self, request):
        products = Product.objects.filter(
            stock__quantity__lte=F('stock__min_quantity')
        )
        serializer = self.get_serializer(products, many=True)
        return Response(serializer.data)
    
    @action(detail=False, methods=['get'])
    def by_rayon(self, request):
        rayon_id = request.query_params.get('rayon_id')
        if rayon_id:
            products = Product.objects.filter(rayon_id=rayon_id)
            serializer = self.get_serializer(products, many=True)
            return Response(serializer.data)
        return Response({'error': 'rayon_id parameter required'}, status=400)


class StockViewSet(viewsets.ModelViewSet):
    queryset = Stock.objects.select_related('product').all()
    serializer_class = StockSerializer
    
    @action(detail=False, methods=['get'])
    def summary(self, request):
        total_products = Product.objects.count()
        total_stock = Stock.objects.aggregate(total=Sum('quantity'))['total'] or 0
        low_stock_count = Stock.objects.filter(
            quantity__lte=F('min_quantity')
        ).count()
        
        return Response({
            'total_products': total_products,
            'total_stock': total_stock,
            'low_stock_count': low_stock_count
        })


class PlanogramViewSet(viewsets.ModelViewSet):
    queryset = Planogram.objects.all()
    serializer_class = PlanogramSerializer
    
    @action(detail=True, methods=['post'])
    def add_item(self, request, pk=None):
        planogram = self.get_object()
        data = request.data.copy()
        data['planogram'] = planogram.id
        
        serializer = PlanogramItemSerializer(data=data)
        if serializer.is_valid():
            serializer.save()
            return Response(serializer.data, status=status.HTTP_201_CREATED)
        return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)


# Dynamic stock endpoints
def get_dynamic_stock_stats(request):
    """Get dynamic stock statistics based on YOLO detections"""
    try:
        # Get total stock from all products
        total_stock = Stock.objects.aggregate(total=Sum('quantity'))['total'] or 0
        
        # Get stock by rayon
        stock_by_rayon = []
        for rayon in Rayon.objects.all():
            rayon_stock = Stock.objects.filter(product__rayon=rayon).aggregate(
                total=Sum('quantity')
            )['total'] or 0
            stock_by_rayon.append({
                'rayon_code': rayon.code,
                'rayon_name': rayon.name,
                'total_stock': rayon_stock
            })
        
        # Get recent detections (last 24 hours)
        recent_detections = Detection.objects.filter(
            detected_at__gte=timezone.now() - timedelta(hours=24)
        ).count()
        
        # Get most detected products
        most_detected = Detection.objects.values('product_name').annotate(
            count=Count('id')
        ).order_by('-count')[:10]
        
        # Get low stock products
        low_stock_products = Stock.objects.filter(
            quantity__lte=F('min_quantity')
        ).select_related('product')
        
        low_stock_count = low_stock_products.count()
        
        return JsonResponse({
            'status': 'success',
            'total_stock': total_stock,
            'stock_by_rayon': stock_by_rayon,
            'recent_detections_24h': recent_detections,
            'most_detected_products': list(most_detected),
            'low_stock_count': low_stock_count,
            'low_stock_products': [
                {
                    'name': stock.product.name,
                    'current_stock': stock.quantity,
                    'min_quantity': stock.min_quantity
                }
                for stock in low_stock_products
            ]
        })
        
    except Exception as e:
        return JsonResponse({
            'status': 'error',
            'message': str(e)
        }, status=500)


def get_detection_stats(request):
    """Get YOLO detection statistics"""
    try:
        # Total detections
        total_detections = Detection.objects.count()
        
        # Detections by product
        detections_by_product = Detection.objects.values('product_name').annotate(
            count=Count('id'),
            avg_confidence=Sum('confidence') / Count('id')
        ).order_by('-count')
        
        # Recent detections timeline (last 7 days)
        timeline = []
        for i in range(7):
            date = timezone.now() - timedelta(days=i)
            count = Detection.objects.filter(
                detected_at__date=date.date()
            ).count()
            timeline.append({
                'date': date.date().isoformat(),
                'detections': count
            })
        
        return JsonResponse({
            'status': 'success',
            'total_detections': total_detections,
            'detections_by_product': list(detections_by_product),
            'timeline_7_days': timeline
        })
        
    except Exception as e:
        return JsonResponse({
            'status': 'error',
            'message': str(e)
        }, status=500)
