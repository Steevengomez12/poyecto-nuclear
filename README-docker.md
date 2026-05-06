# Docker — Instrucciones rápidas

Antes de ejecutar, crea un archivo `.env` con estas variables:

```bash
GEMINI_API_KEY=TU_API_KEY
GEMINI_MODEL=gemini-1.5-flash
CLASE=gomez1055890166
PORT=3000
```

Construir la imagen:

```bash
docker build -t proyecto-nuclear .
```

Ejecutar contenedor:

```bash
docker run -p 3000:3000 --env-file .env --rm proyecto-nuclear
```

Con Docker Compose:

```bash
docker compose up --build -d
docker compose logs -f
docker compose down
```

Prueba rápida del chat:

```bash
curl -X POST http://localhost:3000/chat \
	-H "Content-Type: application/json" \
	-d "{\"message\":\"Hola Laura\"}"
```

Verifica en: http://localhost:3000
