# Despliegue: Docker + EC2 (backend de Cine & Teatro)

Aplicación Cine & Teatro con microservicio de usuarios (JWT), API Gateway y React (Vite).

## Arquitectura y puertos
- React corre en tu PC: `http://localhost:5173`
- Gateway (Spring Cloud Gateway) en EC2/Docker: `http://IP_PUBLICA:8080` (único puerto público)
- Microservicio `usuarios`: puerto interno 8081 (no se publica)
- MySQL 8.4: puerto interno 3306 (no se publica); datos en el volumen `mysql-usuarios`

El navegador llama directo al Gateway, por eso `FRONTEND_ORIGINS` debe coincidir EXACTO con el origen de React.

> `VITE_API_URL` es la URL del gateway SIN `/api` al final: el frontend agrega `/api/auth`, `/api/usuarios` y `/api/v1/contenidos`.

## Estructura
    backend/usuarios   Microservicio de usuarios (controller, service, repository, model, dto, security, exception)
    backend/gateway    API Gateway: rutas (usuarios, contenido) + CORS
    backend/sql        Script opcional para MySQL local sin Docker
    (raíz)             React + Vite (src/, package.json, ...)
    compose.yaml       MySQL + usuarios + gateway
    .env.example       Variables del servidor

## Variables
| Dónde | Variable | Valor inicial | Para qué |
|---|---|---|---|
| `.env` (servidor) | `FRONTEND_ORIGINS` | `http://localhost:5173` | Origen(es) permitidos por CORS |
| `.env` (servidor) | `GATEWAY_PORT` | `8080` | Puerto publicado del gateway |
| `.env` (servidor) | `DB_PASSWORD`, `DB_ROOT_PASSWORD`, `ADMIN_PASSWORD` | (cambiar) | Claves |
| `.env.development.local` | `VITE_API_URL` | `http://IP_PUBLICA:8080` | URL del gateway |

## Probar todo en tu PC (con Docker)
    cp .env.example .env
    docker compose up --build -d
    cp .env.development.local.example .env.development.local   # usar http://localhost:8080
    npm install
    npm run dev
Abrir http://localhost:5173. Admin inicial: el de `ADMIN_EMAIL` / `ADMIN_PASSWORD`.

## Desplegar el backend en EC2
1. Instancia Amazon Linux 2023, x86_64, >= 4 GiB RAM (t3.medium). Security group de entrada:
   - SSH TCP 22 desde "My IP"
   - TCP 8080 desde "My IP" (o la red del curso). No abrir 8081 ni 3306.
2. Conectar: `ssh -i "C:\ruta\mi-clave.pem" ec2-user@IP_PUBLICA`
3. Instalar Docker y Git:
       sudo dnf update -y
       sudo dnf install -y docker git
       sudo systemctl enable --now docker
       sudo usermod -aG docker ec2-user
   Salir y volver a conectar por SSH. Luego el plugin Compose:
       mkdir -p ~/.docker/cli-plugins
       curl -SL https://github.com/docker/compose/releases/latest/download/docker-compose-linux-x86_64 -o ~/.docker/cli-plugins/docker-compose
       chmod +x ~/.docker/cli-plugins/docker-compose
       docker compose version
4. Clonar y levantar:
       git clone https://github.com/Z13r0/TU-REPOSITORIO.git
       cd TU-REPOSITORIO
       cp .env.example .env && nano .env
       docker compose config
       docker compose up --build -d
       docker compose ps
       curl -i http://localhost:8080/api/auth/jwks
5. En tu PC (en la raíz del repo): `.env.development.local` con `VITE_API_URL=http://IP_PUBLICA:8080`, `npm install`, `npm run dev`.

## Operación
    docker compose logs --tail=100 usuarios
    docker compose logs --tail=100 gateway
    git pull && docker compose up --build -d     # actualizar
    docker compose down                          # detener (conserva BD)
    docker compose down -v                       # CUIDADO: borra BD y claves JWT
Detener o terminar la instancia en AWS al finalizar para no generar costos.

## Problemas comunes
- API no responde: revisar IP pública, regla TCP 8080 y `docker compose ps`.
- Error CORS: `FRONTEND_ORIGINS` debe ser idéntico al origen que muestra Vite, sin "/" final.
- `usuarios` se reinicia: `docker compose logs usuarios`; si cambiaste DB_PASSWORD tras el primer arranque, `docker compose down -v`.
- Docker "permission denied": reconectar SSH tras `usermod`.
- La IP pública cambia al detener/iniciar la instancia (usar Elastic IP o actualizar el .env del frontend).
