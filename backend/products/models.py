from django.db import models
from django.utils import timezone


class Rayon(models.Model):
    """Rayon (category) model"""
    code = models.CharField(max_length=10, unique=True)
    name = models.CharField(max_length=100)
    description = models.TextField(blank=True)
    created_at = models.DateTimeField(default=timezone.now)
    
    class Meta:
        ordering = ['code']
    
    def __str__(self):
        return f"{self.code} - {self.name}"


class Product(models.Model):
    """Product model"""
    name = models.CharField(max_length=200)
    description = models.TextField(blank=True)
    rayon = models.ForeignKey(Rayon, on_delete=models.CASCADE, related_name='products')
    barcode = models.CharField(max_length=50, blank=True, null=True)
    price = models.DecimalField(max_digits=10, decimal_places=2, null=True, blank=True)
    image = models.ImageField(upload_to='products/', blank=True, null=True)
    is_active = models.BooleanField(default=True)
    created_at = models.DateTimeField(default=timezone.now)
    updated_at = models.DateTimeField(auto_now=True)
    
    class Meta:
        ordering = ['name']
    
    def __str__(self):
        return self.name


class Stock(models.Model):
    """Stock management model"""
    product = models.OneToOneField(Product, on_delete=models.CASCADE, related_name='stock')
    quantity = models.IntegerField(default=0)
    min_quantity = models.IntegerField(default=0)
    max_quantity = models.IntegerField(default=1000)
    last_updated = models.DateTimeField(auto_now=True)
    
    def __str__(self):
        return f"{self.product.name} - {self.quantity} units"


class Planogram(models.Model):
    """Planogram (store layout) model"""
    name = models.CharField(max_length=100)
    description = models.TextField(blank=True)
    is_active = models.BooleanField(default=True)
    created_at = models.DateTimeField(default=timezone.now)
    
    def __str__(self):
        return self.name


class PlanogramItem(models.Model):
    """Planogram item (product placement) model"""
    planogram = models.ForeignKey(Planogram, on_delete=models.CASCADE, related_name='items')
    product = models.ForeignKey(Product, on_delete=models.CASCADE)
    x_position = models.FloatField()
    y_position = models.FloatField()
    width = models.FloatField()
    height = models.FloatField()
    shelf_level = models.IntegerField(default=1)
    
    class Meta:
        unique_together = ['planogram', 'product']
    
    def __str__(self):
        return f"{self.planogram.name} - {self.product.name}"


class Detection(models.Model):
    """YOLO detection model for tracking product recognition"""
    product_name = models.CharField(max_length=200)
    confidence = models.FloatField()
    bbox_x1 = models.IntegerField()
    bbox_y1 = models.IntegerField()
    bbox_x2 = models.IntegerField()
    bbox_y2 = models.IntegerField()
    zone = models.CharField(max_length=10, default='R24')
    detected_at = models.DateTimeField(default=timezone.now)
    image_path = models.CharField(max_length=500, blank=True)
    
    class Meta:
        ordering = ['-detected_at']
    
    def __str__(self):
        return f"{self.product_name} ({self.confidence:.2f}) - {self.detected_at}"


class StockMovement(models.Model):
    """Stock movement tracking model"""
    product = models.ForeignKey(Product, on_delete=models.CASCADE, related_name='movements')
    movement_type = models.CharField(max_length=20, choices=[
        ('detection', 'YOLO Detection'),
        ('manual', 'Manual Update'),
        ('sale', 'Sale'),
        ('restock', 'Restock'),
    ])
    quantity_change = models.IntegerField()
    previous_quantity = models.IntegerField()
    new_quantity = models.IntegerField()
    detection = models.ForeignKey(Detection, on_delete=models.SET_NULL, null=True, blank=True)
    created_at = models.DateTimeField(default=timezone.now)
    
    class Meta:
        ordering = ['-created_at']
    
    def __str__(self):
        return f"{self.product.name} - {self.movement_type} - {self.quantity_change:+d}"
