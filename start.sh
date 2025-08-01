#!/bin/bash

echo "🚨 Starting Disaster Alert System..."
echo

echo "📦 Checking dependencies..."
if [ ! -d "node_modules" ]; then
    echo "Installing dependencies..."
    npm install
fi

echo
echo "🌍 Starting MongoDB (if not running)..."
echo "Note: Make sure MongoDB is installed and running on your system"
echo

echo "🚀 Starting the server..."
echo "Backend will be available at: http://localhost:3000"
echo "Frontend will be available at: http://localhost:8000"
echo

npm start 