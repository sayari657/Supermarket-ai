"""
Supermarket AI Pro - Test Suite
Comprehensive tests for the Django backend
"""

from django.test import TestCase, Client
from django.urls import reverse
from django.contrib.auth.models import User
from rest_framework.test import APITestCase
from rest_framework import status
import json
import os

from products.models import Product, Rayon, Stock
from detections.models import Detection, StockMovement


class ProductAPITestCase(APITestCase):
    """Test cases for Product API endpoints"""
    
    def setUp(self):
        """Set up test data"""
        self.client = Client()
        
        # Create test rayon
        self.rayon = Rayon.objects.create(
            code="R01",
            name="Test Rayon",
            description="Test Description"
        )
        
        # Create test product
        self.product = Product.objects.create(
            name="Test Product",
            description="Test Description",
            rayon=self.rayon,
            barcode="123456789",
            price=10.99,
            is_active=True
        )
        
        # Create test stock
        self.stock = Stock.objects.create(
            product=self.product,
            quantity=100,
            min_quantity=10,
            max_quantity=200
        )
    
    def test_products_list_api(self):
        """Test products list API endpoint"""
        response = self.client.get('/api/products/products/')
        self.assertEqual(response.status_code, 200)
        self.assertContains(response, 'Test Product')
    
    def test_rayons_list_api(self):
        """Test rayons list API endpoint"""
        response = self.client.get('/api/products/rayons/')
        self.assertEqual(response.status_code, 200)
        self.assertContains(response, 'Test Rayon')
    
    def test_stocks_list_api(self):
        """Test stocks list API endpoint"""
        response = self.client.get('/api/products/stocks/')
        self.assertEqual(response.status_code, 200)
        self.assertContains(response, 'Test Product')
    
    def test_stocks_summary_api(self):
        """Test stocks summary API endpoint"""
        response = self.client.get('/api/products/stocks/summary/')
        self.assertEqual(response.status_code, 200)
        data = response.json()
        self.assertIn('total_products', data)
        self.assertIn('total_stock', data)
        self.assertIn('low_stock_count', data)


class DetectionAPITestCase(APITestCase):
    """Test cases for Detection API endpoints"""
    
    def setUp(self):
        """Set up test data"""
        self.client = Client()
        
        # Create test rayon and product
        self.rayon = Rayon.objects.create(
            code="R01",
            name="Test Rayon",
            description="Test Description"
        )
        
        self.product = Product.objects.create(
            name="Test Product",
            description="Test Description",
            rayon=self.rayon,
            barcode="123456789",
            price=10.99,
            is_active=True
        )
        
        self.stock = Stock.objects.create(
            product=self.product,
            quantity=100,
            min_quantity=10,
            max_quantity=200
        )
    
    def test_detection_api_endpoint_exists(self):
        """Test that detection API endpoint exists"""
        response = self.client.get('/api/detections/recognize-products-yolo/')
        # Should return 405 Method Not Allowed for GET request
        self.assertEqual(response.status_code, 405)
    
    def test_detection_api_post_method(self):
        """Test detection API with POST method"""
        # Test with invalid data first
        response = self.client.post('/api/detections/recognize-products-yolo/', {})
        self.assertEqual(response.status_code, 400)


class StockManagementTestCase(TestCase):
    """Test cases for Stock Management functionality"""
    
    def setUp(self):
        """Set up test data"""
        self.client = Client()
        
        # Create test data
        self.rayon = Rayon.objects.create(
            code="R01",
            name="Test Rayon",
            description="Test Description"
        )
        
        self.product = Product.objects.create(
            name="Test Product",
            description="Test Description",
            rayon=self.rayon,
            barcode="123456789",
            price=10.99,
            is_active=True
        )
        
        self.stock = Stock.objects.create(
            product=self.product,
            quantity=100,
            min_quantity=10,
            max_quantity=200
        )
    
    def test_stock_update(self):
        """Test stock quantity update"""
        new_quantity = 150
        response = self.client.put(
            f'/api/products/stocks/{self.stock.id}/',
            {'quantity': new_quantity},
            content_type='application/json'
        )
        self.assertEqual(response.status_code, 200)
        
        # Verify stock was updated
        updated_stock = Stock.objects.get(id=self.stock.id)
        self.assertEqual(updated_stock.quantity, new_quantity)
    
    def test_low_stock_detection(self):
        """Test low stock detection logic"""
        # Set stock below minimum
        self.stock.quantity = 5
        self.stock.save()
        
        # Check if stock is considered low
        self.assertTrue(self.stock.quantity <= self.stock.min_quantity)


class ModelTestCase(TestCase):
    """Test cases for Django models"""
    
    def test_rayon_creation(self):
        """Test Rayon model creation"""
        rayon = Rayon.objects.create(
            code="R01",
            name="Test Rayon",
            description="Test Description"
        )
        self.assertEqual(str(rayon), "Test Rayon")
        self.assertEqual(rayon.code, "R01")
    
    def test_product_creation(self):
        """Test Product model creation"""
        rayon = Rayon.objects.create(
            code="R01",
            name="Test Rayon",
            description="Test Description"
        )
        
        product = Product.objects.create(
            name="Test Product",
            description="Test Description",
            rayon=rayon,
            barcode="123456789",
            price=10.99,
            is_active=True
        )
        
        self.assertEqual(str(product), "Test Product")
        self.assertEqual(product.rayon, rayon)
        self.assertTrue(product.is_active)
    
    def test_stock_creation(self):
        """Test Stock model creation"""
        rayon = Rayon.objects.create(
            code="R01",
            name="Test Rayon",
            description="Test Description"
        )
        
        product = Product.objects.create(
            name="Test Product",
            description="Test Description",
            rayon=rayon,
            barcode="123456789",
            price=10.99,
            is_active=True
        )
        
        stock = Stock.objects.create(
            product=product,
            quantity=100,
            min_quantity=10,
            max_quantity=200
        )
        
        self.assertEqual(stock.product, product)
        self.assertEqual(stock.quantity, 100)
        self.assertFalse(stock.quantity <= stock.min_quantity)  # Not low stock


class APIIntegrationTestCase(TestCase):
    """Integration tests for API endpoints"""
    
    def setUp(self):
        """Set up test data"""
        self.client = Client()
        
        # Create comprehensive test data
        self.rayons = []
        self.products = []
        self.stocks = []
        
        for i in range(3):
            rayon = Rayon.objects.create(
                code=f"R{i+1:02d}",
                name=f"Test Rayon {i+1}",
                description=f"Test Description {i+1}"
            )
            self.rayons.append(rayon)
            
            product = Product.objects.create(
                name=f"Test Product {i+1}",
                description=f"Test Description {i+1}",
                rayon=rayon,
                barcode=f"12345678{i}",
                price=10.99 + i,
                is_active=True
            )
            self.products.append(product)
            
            stock = Stock.objects.create(
                product=product,
                quantity=100 + i * 10,
                min_quantity=10,
                max_quantity=200
            )
            self.stocks.append(stock)
    
    def test_complete_api_workflow(self):
        """Test complete API workflow"""
        # Test rayons endpoint
        response = self.client.get('/api/products/rayons/')
        self.assertEqual(response.status_code, 200)
        rayons_data = response.json()
        self.assertEqual(len(rayons_data), 3)
        
        # Test products endpoint
        response = self.client.get('/api/products/products/')
        self.assertEqual(response.status_code, 200)
        products_data = response.json()
        self.assertEqual(len(products_data), 3)
        
        # Test stocks endpoint
        response = self.client.get('/api/products/stocks/')
        self.assertEqual(response.status_code, 200)
        stocks_data = response.json()
        self.assertEqual(len(stocks_data), 3)
        
        # Test stocks summary endpoint
        response = self.client.get('/api/products/stocks/summary/')
        self.assertEqual(response.status_code, 200)
        summary_data = response.json()
        self.assertIn('total_products', summary_data)
        self.assertIn('total_stock', summary_data)
        self.assertIn('low_stock_count', summary_data)
        self.assertEqual(summary_data['total_products'], 3)
