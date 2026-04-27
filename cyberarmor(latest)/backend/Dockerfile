FROM python:3.12-slim

# System dependencies
RUN apt-get update && apt-get install -y \
    gcc \
    default-libmysqlclient-dev \
    pkg-config \
    curl \
    && rm -rf /var/lib/apt/lists/*

WORKDIR /app

# Install Python dependencies
COPY requirements.txt .
RUN pip install --no-cache-dir -r requirements.txt

COPY . .

# Create staticfiles dir with open permissions
RUN mkdir -p /app/staticfiles && chmod -R 777 /app/staticfiles

# Create non-root user
RUN useradd -m -u 1000 cyberarmor && chown -R cyberarmor:cyberarmor /app
USER cyberarmor

EXPOSE 8000
