FROM python:3.9-slim

WORKDIR /app

# Copy requirements and install dependencies
COPY requirements.txt .
RUN pip install --no-cache-dir -r requirements.txt

# Copy all application code
COPY . .

# Set entrypoint to bash to allow running various scripts, or default to single_analysis
CMD ["python", "single_analysis/single_analysis.py"]
