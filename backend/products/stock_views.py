from django.http import JsonResponse
from django.db.models import Sum, Count, F
from .models import Product, Stock, Detection, StockMovement, Rayon
from django.utils import timezone
from datetime import timedelta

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

def get_product_stock_history(request, product_id):
    """Get stock history for a specific product"""
    try:
        product = Product.objects.get(id=product_id)
        movements = StockMovement.objects.filter(product=product).order_by('-created_at')[:50]
        
        history = []
        for movement in movements:
            history.append({
                'date': movement.created_at.isoformat(),
                'type': movement.movement_type,
                'change': movement.quantity_change,
                'previous_quantity': movement.previous_quantity,
                'new_quantity': movement.new_quantity,
                'detection_confidence': movement.detection.confidence if movement.detection else None
            })
        
        return JsonResponse({
            'status': 'success',
            'product_name': product.name,
            'current_stock': product.stock.quantity,
            'history': history
        })
        
    except Product.DoesNotExist:
        return JsonResponse({
            'status': 'error',
            'message': 'Product not found'
        }, status=404)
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
        from datetime import datetime, timedelta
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
