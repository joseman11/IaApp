# 1. Compila la web.
FROM node:22-slim AS web
WORKDIR /web
COPY web/package.json web/package-lock.json ./
RUN npm ci
COPY web/ ./
RUN npm run build

# 2. API que además sirve la web compilada.
FROM python:3.12-slim
# Liberation Sans equivale a Arial: las figuras se ven igual que en local.
RUN apt-get update && apt-get install -y --no-install-recommends fonts-liberation \
    && rm -rf /var/lib/apt/lists/*
WORKDIR /app
COPY requirements.txt ./
RUN pip install --no-cache-dir -r requirements.txt
COPY api.py ./
COPY motor ./motor
COPY examples_json ./examples_json
COPY --from=web /web/dist ./web/dist
RUN useradd --create-home iaapp
USER iaapp
ENV PYTHONUNBUFFERED=1
# Deja lista la caché de fuentes para que la primera figura no tarde.
RUN python -c "import matplotlib.pyplot"
EXPOSE 8000
# Un solo worker: las ejecuciones recientes viven en la memoria del proceso.
CMD ["sh", "-c", "exec uvicorn api:app --host 0.0.0.0 --port ${PORT:-8000} --workers 1 --proxy-headers --forwarded-allow-ips='*'"]
