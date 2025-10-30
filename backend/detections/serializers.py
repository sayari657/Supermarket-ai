from rest_framework import serializers
from .models import Detection, DetectedProduct


class DetectedProductSerializer(serializers.ModelSerializer):
    bbox = serializers.SerializerMethodField()
    
    class Meta:
        model = DetectedProduct
        fields = ['id', 'name', 'confidence', 'bbox', 'zone', 'method', 'cropped_image']
    
    def get_bbox(self, obj):
        return obj.bbox


class DetectionSerializer(serializers.ModelSerializer):
    detected_products = DetectedProductSerializer(many=True, read_only=True)
    
    class Meta:
        model = Detection
        fields = ['id', 'image', 'annotated_image', 'total_detections', 
                 'yolo_detections', 'opencv_detections', 'detected_products', 'created_at']
