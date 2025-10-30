#!/usr/bin/env python
"""
Install simple dependencies for the working API
"""
import subprocess
import sys

def install_package(package):
    """Install a package using pip"""
    try:
        subprocess.check_call([sys.executable, "-m", "pip", "install", package])
        print(f"OK - {package} installed successfully")
        return True
    except subprocess.CalledProcessError as e:
        print(f"FAILED - Failed to install {package}: {e}")
        return False

def main():
    print("Installing simple API dependencies...")
    
    packages = [
        "flask",
        "flask-cors",
        "opencv-python",
        "pillow",
        "numpy"
    ]
    
    success_count = 0
    for package in packages:
        if install_package(package):
            success_count += 1
    
    print(f"\nInstalled {success_count}/{len(packages)} packages")
    
    if success_count == len(packages):
        print("SUCCESS - All dependencies installed! You can now run the simple API.")
    else:
        print("ERROR - Some packages failed to install. Check the errors above.")

if __name__ == "__main__":
    main()
