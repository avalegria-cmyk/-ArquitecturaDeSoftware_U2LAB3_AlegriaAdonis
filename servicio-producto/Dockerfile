FROM python:3.12-slim
WORKDIR /app
ENV PYTHONDONTWRITEBYTECODE=1
ENV PYTHONUNBUFFERED=1
COPY requirements.txt .
RUN pip install --no-cache-dir -r requirements.txt
COPY . .
# Usuario sin privilegios; solo puede escribir en la carpeta de la base SQLite
RUN useradd --uid 1000 --no-create-home appuser && mkdir -p data && chown appuser:appuser data
USER appuser
EXPOSE 3002
CMD ["uvicorn", "main:app", "--host", "0.0.0.0", "--port", "3002"]
