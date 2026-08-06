#!/bin/bash

# Start script for Model-BI application
# Starts the FastAPI backend server

cd backend

# Create virtual environment if it doesn't exist
if [ ! -d "venv" ]; then
    echo "Creating virtual environment..."
    python3 -m venv venv
fi

# Activate virtual environment
echo "Activating virtual environment..."
source venv/bin/activate

# Install dependencies
echo "Installing dependencies..."
pip install -r requirements.txt > /dev/null 2>&1

# Generate dataset if sales.csv doesn't exist
if [ ! -f "sales.csv" ]; then
    echo "Generating sample dataset..."
    python generate_csv.py
fi

# Start FastAPI server
echo "Starting FastAPI server on http://localhost:8000"
python main.py
