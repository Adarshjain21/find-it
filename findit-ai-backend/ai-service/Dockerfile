FROM python:3.11-slim-bookworm

ENV PYTHONDONTWRITEBYTECODE=1 \
    PYTHONUNBUFFERED=1 \
    PIP_NO_CACHE_DIR=1 \
    HF_HOME=/app/hf_cache \
    TRANSFORMERS_CACHE=/app/hf_cache \
    TZ=Asia/Kolkata

WORKDIR /app

RUN apt-get update \
 && apt-get install -y --no-install-recommends \
      build-essential \
      tini \
      libgl1 \
      libglib2.0-0 \
      ca-certificates \
 && rm -rf /var/lib/apt/lists/*

COPY requirements.txt .

# Install CPU-only torch wheel (smaller and consistent). Override at build time with --build-arg if GPU is desired.
ARG TORCH_INDEX_URL=https://download.pytorch.org/whl/cpu
RUN pip install --upgrade pip \
 && pip install --extra-index-url ${TORCH_INDEX_URL} -r requirements.txt

COPY app ./app

RUN mkdir -p ${HF_HOME} && \
    addgroup --system --gid 1001 ai && \
    adduser --system --uid 1001 --gid 1001 ai && \
    chown -R ai:ai /app

USER ai

EXPOSE 8000
ENTRYPOINT ["/usr/bin/tini", "--"]
CMD ["uvicorn", "app.main:app", "--host", "0.0.0.0", "--port", "8000"]
