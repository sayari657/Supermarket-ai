from django.contrib import admin
from .models import Detection, DetectedProduct


@admin.register(Detection)
class DetectionAdmin(admin.ModelAdmin):
    list_display = ['id', 'total_detections', 'yolo_detections', 'opencv_detections', 'created_at']
    list_filter = ['created_at', 'total_detections']
    readonly_fields = ['created_at']


@admin.register(DetectedProduct)
class DetectedProductAdmin(admin.ModelAdmin):
    list_display = ['name', 'detection', 'confidence', 'method', 'zone']
    list_filter = ['method', 'zone', 'detection__created_at']
    search_fields = ['name', 'detection__id']
    readonly_fields = ['bbox_x1', 'bbox_y1', 'bbox_x2', 'bbox_y2']
