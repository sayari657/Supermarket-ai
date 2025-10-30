#!/usr/bin/env python3
"""
Smoke tests for Supermarket AI Pro
Quick tests to verify basic functionality after deployment
"""

import requests
import json
import sys
import time
from typing import Dict, Any


class SmokeTester:
    """Smoke test runner"""
    
    def __init__(self, base_url: str = "http://localhost:8000"):
        self.base_url = base_url
        self.session = requests.Session()
        self.session.timeout = 10
        
    def test_backend_health(self) -> bool:
        """Test backend health endpoint"""
        try:
            response = self.session.get(f"{self.base_url}/api/products/rayons/")
            return response.status_code == 200
        except Exception as e:
            print(f"Backend health check failed: {e}")
            return False
    
    def test_api_endpoints(self) -> bool:
        """Test critical API endpoints"""
        endpoints = [
            "/api/products/rayons/",
            "/api/products/products/",
            "/api/products/stocks/",
            "/api/products/stocks/summary/",
        ]
        
        for endpoint in endpoints:
            try:
                response = self.session.get(f"{self.base_url}{endpoint}")
                if response.status_code != 200:
                    print(f"Endpoint {endpoint} returned {response.status_code}")
                    return False
            except Exception as e:
                print(f"Endpoint {endpoint} failed: {e}")
                return False
        
        return True
    
    def test_database_connection(self) -> bool:
        """Test database connection"""
        try:
            response = self.session.get(f"{self.base_url}/api/products/stocks/summary/")
            if response.status_code == 200:
                data = response.json()
                return isinstance(data, dict) and 'total_products' in data
            return False
        except Exception as e:
            print(f"Database connection test failed: {e}")
            return False
    
    def test_yolo_model_availability(self) -> bool:
        """Test YOLO model availability"""
        try:
            # Test with a simple image upload
            test_data = {
                'image': 'test_image_data',
                'use_ocr': 'false'
            }
            response = self.session.post(
                f"{self.base_url}/api/detections/recognize-products-yolo/",
                data=test_data
            )
            # Should return 400 (bad request) but not 500 (server error)
            return response.status_code in [400, 415, 422]
        except Exception as e:
            print(f"YOLO model test failed: {e}")
            return False
    
    def test_cors_headers(self) -> bool:
        """Test CORS headers"""
        try:
            response = self.session.options(f"{self.base_url}/api/products/rayons/")
            return 'Access-Control-Allow-Origin' in response.headers
        except Exception as e:
            print(f"CORS test failed: {e}")
            return False
    
    def run_all_tests(self) -> Dict[str, bool]:
        """Run all smoke tests"""
        tests = {
            "Backend Health": self.test_backend_health,
            "API Endpoints": self.test_api_endpoints,
            "Database Connection": self.test_database_connection,
            "YOLO Model": self.test_yolo_model_availability,
            "CORS Headers": self.test_cors_headers,
        }
        
        results = {}
        for test_name, test_func in tests.items():
            print(f"Running {test_name}...")
            results[test_name] = test_func()
            time.sleep(1)  # Small delay between tests
        
        return results
    
    def print_results(self, results: Dict[str, bool]) -> None:
        """Print test results"""
        print("\n" + "="*50)
        print("SMOKE TEST RESULTS")
        print("="*50)
        
        passed = 0
        total = len(results)
        
        for test_name, passed_test in results.items():
            status = "✅ PASS" if passed_test else "❌ FAIL"
            print(f"{test_name:<20} {status}")
            if passed_test:
                passed += 1
        
        print("="*50)
        print(f"Tests passed: {passed}/{total}")
        
        if passed == total:
            print("🎉 All smoke tests passed!")
            return True
        else:
            print("⚠️  Some smoke tests failed!")
            return False


def main():
    """Main function"""
    print("🚀 Starting Supermarket AI Pro Smoke Tests...")
    
    # Allow custom base URL
    base_url = sys.argv[1] if len(sys.argv) > 1 else "http://localhost:8000"
    
    tester = SmokeTester(base_url)
    results = tester.run_all_tests()
    
    success = tester.print_results(results)
    
    if success:
        print("\n✅ Deployment verification successful!")
        sys.exit(0)
    else:
        print("\n❌ Deployment verification failed!")
        sys.exit(1)


if __name__ == "__main__":
    main()
