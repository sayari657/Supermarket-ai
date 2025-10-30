from rest_framework.decorators import api_view
from rest_framework.response import Response
from django.conf import settings
import os


@api_view(['GET'])
def health_check(request):
    """Health check endpoint"""
    model_path = getattr(settings, 'YOLO_MODEL_PATH', None)
    model_exists = model_path and os.path.exists(model_path)
    
    return Response({
        'status': 'ok',
        'message': 'Supermarket AI Pro API is running',
        'model_available': model_exists,
        'model_path': model_path,
        'database': 'SQLite',
        'version': '1.0.0'
    })
