"""
Performance tests for Supermarket AI Pro using Locust
"""

from locust import HttpUser, task, between
import random
import json


class SupermarketAIUser(HttpUser):
    """Simulated user for performance testing"""
    
    wait_time = between(1, 3)  # Wait 1-3 seconds between tasks
    
    def on_start(self):
        """Called when a user starts"""
        self.client.verify = False  # Disable SSL verification for testing
    
    @task(3)
    def get_rayons(self):
        """Test rayons endpoint (most frequent)"""
        self.client.get("/api/products/rayons/")
    
    @task(3)
    def get_products(self):
        """Test products endpoint"""
        self.client.get("/api/products/products/")
    
    @task(2)
    def get_stocks(self):
        """Test stocks endpoint"""
        self.client.get("/api/products/stocks/")
    
    @task(2)
    def get_stocks_summary(self):
        """Test stocks summary endpoint"""
        self.client.get("/api/products/stocks/summary/")
    
    @task(1)
    def get_rayons_stats(self):
        """Test rayons stats endpoint"""
        self.client.get("/api/products/rayons/stats/")
    
    @task(1)
    def test_product_recognition(self):
        """Test product recognition endpoint"""
        # Simulate image upload (without actual image data)
        test_data = {
            'image': 'test_image_data',
            'use_ocr': 'false'
        }
        self.client.post("/api/detections/recognize-products-yolo/", data=test_data)
    
    @task(1)
    def update_stock(self):
        """Test stock update endpoint"""
        # Simulate stock update
        stock_id = random.randint(1, 10)  # Assume we have stocks with IDs 1-10
        update_data = {
            'quantity': random.randint(50, 200)
        }
        self.client.put(
            f"/api/products/stocks/{stock_id}/",
            data=json.dumps(update_data),
            headers={'Content-Type': 'application/json'}
        )


class HighLoadUser(HttpUser):
    """High load user for stress testing"""
    
    wait_time = between(0.1, 0.5)  # Very short wait times
    
    @task(10)
    def rapid_requests(self):
        """Make rapid requests to test system under load"""
        endpoints = [
            "/api/products/rayons/",
            "/api/products/products/",
            "/api/products/stocks/",
            "/api/products/stocks/summary/",
        ]
        endpoint = random.choice(endpoints)
        self.client.get(endpoint)
    
    @task(2)
    def concurrent_updates(self):
        """Simulate concurrent stock updates"""
        stock_id = random.randint(1, 10)
        update_data = {
            'quantity': random.randint(10, 100)
        }
        self.client.put(
            f"/api/products/stocks/{stock_id}/",
            data=json.dumps(update_data),
            headers={'Content-Type': 'application/json'}
        )


class APILoadUser(HttpUser):
    """API load testing user"""
    
    wait_time = between(0.5, 2)
    
    @task(5)
    def get_dashboard_data(self):
        """Simulate dashboard data loading"""
        self.client.get("/api/products/stocks/summary/")
        self.client.get("/api/products/rayons/stats/")
    
    @task(3)
    def get_catalog_data(self):
        """Simulate catalog data loading"""
        self.client.get("/api/products/products/")
        self.client.get("/api/products/rayons/")
    
    @task(2)
    def get_stock_management_data(self):
        """Simulate stock management data loading"""
        self.client.get("/api/products/stocks/")
    
    @task(1)
    def perform_recognition(self):
        """Simulate product recognition"""
        test_data = {
            'image': 'test_image_data',
            'use_ocr': 'true'
        }
        self.client.post("/api/detections/recognize-products-yolo/", data=test_data)
