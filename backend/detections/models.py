from django.db import models
from django.utils import timezone
from products.models import Product


class Detection(models.Model):
    """Detection result model"""
    image = models.ImageField(upload_to='detections/')
    annotated_image = models.TextField(blank=True)  # Base64 encoded
    total_detections = models.IntegerField(default=0)
    yolo_detections = models.IntegerField(default=0)
    opencv_detections = models.IntegerField(default=0)
    created_at = models.DateTimeField(default=timezone.now)
    
    def __str__(self):
        return f"Detection {self.id} - {self.total_detections} products"


class DetectedProduct(models.Model):
    """Individual detected product model"""
    detection = models.ForeignKey(Detection, on_delete=models.CASCADE, related_name='detected_products')
    product = models.ForeignKey(Product, on_delete=models.SET_NULL, null=True, blank=True)
    name = models.CharField(max_length=200)
    confidence = models.FloatField()
    bbox_x1 = models.FloatField()
    bbox_y1 = models.FloatField()
    bbox_x2 = models.FloatField()
    bbox_y2 = models.FloatField()
    zone = models.CharField(max_length=100, blank=True)
    method = models.CharField(max_length=20, default='YOLO')  # YOLO or OpenCV
    cropped_image = models.TextField(blank=True)  # Base64 encoded
    
    class Meta:
        ordering = ['-confidence']
    
    def __str__(self):
        return f"{self.name} ({self.confidence:.2f})"
    
    @property
    def bbox(self):
        return [self.bbox_x1, self.bbox_y1, self.bbox_x2, self.bbox_y2]
