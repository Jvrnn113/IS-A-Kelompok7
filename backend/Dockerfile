FROM python:3.10-slim

# Library sistem yang dibutuhkan Pillow / ONNX / rembg
RUN apt-get update && apt-get install -y \
    libgl1 \
    libglib2.0-0 \
    && rm -rf /var/lib/apt/lists/*

# User non-root wajib untuk Hugging Face Spaces
RUN useradd -m -u 1000 user
USER user
ENV PATH="/home/user/.local/bin:$PATH" \
    PYTHONUNBUFFERED=1 \
    U2NET_HOME="/home/user/.u2net"

WORKDIR /app

COPY --chown=user ./requirements.txt /app/requirements.txt
RUN pip install --no-cache-dir --upgrade pip \
    && pip install --no-cache-dir --upgrade -r /app/requirements.txt

COPY --chown=user . /app

# Pre-download model rembg saat build agar inferensi pertama cepat
RUN python -c "from rembg import new_session; new_session('u2netp')"

EXPOSE 7860
CMD ["uvicorn", "app.main:app", "--host", "0.0.0.0", "--port", "7860"]
