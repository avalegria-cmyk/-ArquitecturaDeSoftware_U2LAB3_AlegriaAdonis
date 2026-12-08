# Prácticas 3 y 4: microservicios con contenedores y documentación de APIs

Sistema para gestionar clientes, productos y facturas.

| Componente | Tecnología | Base de datos | Puerto | Acceso |
|---|---|---|---|---|
| frontend | React, Vite y Nginx | - | 8080 | Público |
| api-gateway | Spring Boot y Spring Cloud Gateway | - | 3000 | Público |
| servicio-cliente | Bun, Fastify y Sequelize | PostgreSQL | 3001 | Red privada |
| servicio-producto | Python, FastAPI y SQLAlchemy | SQLite | 3002 | Red privada |
| servicio-factura | NestJS y Prisma 8 | MongoDB | 3003 | Red privada |

El diseño visual del frontend (barra lateral, colores, íconos de lucide-react y tarjetas de factura) se tomó de la interfaz de la compañera de grupo: https://github.com/Pam-ela-13/2P_Practica_Microservicios. Se adaptó a la lógica de este proyecto.

## Ejecutar con Docker

Necesitas Docker Desktop, Bun y Java 17 o superior.

1. Crea las claves, los archivos `.env` y el certificado HTTPS (solo la primera vez). El segundo comando necesita OpenSSL, que ya viene en macOS, Linux y Git Bash:

   ```bash
   bun scripts/generar-secretos.ts
   ```

   ```bash
   bun scripts/generar-certificados.ts
   ```

2. Genera el JAR del gateway. En Windows usa `.\mvnw.cmd clean package -DskipTests`.

   ```bash
   cd api-gateway && ./mvnw clean package -DskipTests && cd ..
   ```

3. Levanta todo:

   ```bash
   docker compose up -d --build
   ```

4. Abre https://localhost:8080. Se abre la tienda: cualquiera ve los productos con su foto, precio y stock y puede llenar el carrito sin iniciar sesión. Para comprar o entrar al sistema, pulsa **Iniciar sesión** arriba a la derecha y usa el correo y la contraseña de una cuenta de `secrets/credenciales_demo.txt`.

   El certificado lo firma una CA local, así que el navegador lo marca como no confiable. Tienes dos opciones: aceptar la advertencia en https://localhost:8080 y en https://localhost:3000, o importar `secrets/tls_ca.pem` como autoridad de confianza solo en el navegador de pruebas. No compartas esa CA.

Para detener todo usa `docker compose down`. No agregues `-v`, porque borra los datos.

## Ejecutar sin Docker (paso 9)

Docker solo levanta las bases. Detén antes la arquitectura completa, porque usa los mismos puertos.

```bash
docker compose -f docker-compose.dev.yml up -d
```

Después ejecuta cada comando en una terminal distinta, dentro de la carpeta indicada:

| Carpeta | Preparación | Ejecución |
|---|---|---|
| servicio-cliente | `bun install` | `bun run index.ts` |
| servicio-producto | Crear y activar `venv`; `pip install -r requirements.txt` | `uvicorn main:app --host 0.0.0.0 --port 3002 --reload` |
| servicio-factura | `npm ci` | `npm run start:dev` |
| api-gateway | - | `./mvnw spring-boot:run` |
| frontend | `npm ci` | `npm run dev` |

Así también se puede abrir Swagger UI en `/docs` de los puertos 3001, 3002 y 3003 (ver [Documentación de las APIs](#documentación-de-las-apis-práctica-4)). Esos tres puertos usan HTTP porque solo se abren en este equipo. El gateway (https://localhost:3000) y el frontend (https://localhost:8080) usan el certificado de `secrets`.

## Cuentas y roles

Las cuentas están en la base del servicio Cliente (PostgreSQL):

- La tabla `rol` tiene tres filas: 1 ADMINISTRADOR, 2 CLIENTE y 3 USUARIO.
- La tabla `cliente` guarda el rol de cada cuenta en `id_rol`, una llave foránea hacia `rol`. Si no se indica, la cuenta queda como CLIENTE.
- La contraseña se guarda en `contrasena_hash` como hash BCrypt. La API nunca devuelve ese campo.
- Al arrancar, el servicio crea las cuentas `admin@facturacion.local` y `usuario@facturacion.local` si todavía no existen. Su hash viene del `.env`.

Para iniciar sesión, el gateway envía el correo y la contraseña a la ruta interna `/interno/autenticar` del servicio Cliente. Si coinciden, el gateway firma el JWT con el rol y el código de la cuenta. Esa ruta no está publicada en el gateway, así que solo se llega a ella desde la red privada de Docker.

Si una base se creó antes de este cambio, el servicio agrega las columnas nuevas y deja sin acceso a los clientes que no tienen contraseña. El administrador les asigna una desde el formulario de Clientes.

## Permisos

| Operación | ADMINISTRADOR | USUARIO | CLIENTE |
|---|---|---|---|
| Ver el inventario de productos (sin iniciar sesión) | Sí | Sí | Sí |
| Consultar clientes | Sí | Sí | No |
| Consultar facturas | Todas | Todas | Solo las suyas |
| Registrar facturas | Sí | Sí | No |
| Comprar desde el carrito (la factura sale a su nombre) | No | No | Sí |
| Agregar y modificar detalles de una factura | Sí | Sí | No |
| Crear, modificar o eliminar clientes y productos (incluida su foto) | Sí | No | No |
| Modificar o eliminar facturas, o eliminar sus detalles | Sí | No | No |

## Fotos de los productos

El administrador sube la foto desde el formulario de Productos. La imagen se guarda en la columna `imagen` de la tabla `productos` como texto base64 (`data:image/webp;base64,...`) y llega en el mismo JSON del producto.

La foto se comprime dos veces:

1. En el navegador (`frontend/src/imagenes.js`): se reduce a 800 px por lado y se convierte a WebP antes de enviarla.
2. En el servicio Producto (`servicio-producto/utils/imagenes.py`): Pillow revisa que el archivo sea de verdad PNG, JPEG o WebP, rechaza los de más de 1 MB o de más de 25 millones de píxeles y la vuelve a guardar en WebP de 800 px. Al guardarla de nuevo se borran los metadatos de la foto (EXIF, ubicación GPS).

No se aceptan SVG porque pueden llevar JavaScript. El gateway corta con 413 cualquier envío a `/api/productos` de más de 2 MB. La política CSP del frontend permite imágenes `data:` (`img-src 'self' data:`), pero sigue bloqueando scripts de cualquier otro origen.

Para quitar la foto se envía `"imagen": null` en el PATCH. Si la base es anterior a este cambio, el servicio agrega la columna al arrancar y los productos se muestran con un ícono hasta que se les sube una foto.

## Carrito de compras

En la tienda cada producto tiene el botón **Agregar al carrito** y arriba está el botón del carrito con el número de unidades. El carrito se llena sin iniciar sesión, pero para comprar hace falta una cuenta CLIENTE: el botón pide iniciar sesión y, al entrar, el carrito se abre otra vez para confirmar la compra.

El carrito vive en `frontend/src/carrito.js` y se guarda en `sessionStorage`, como la sesión. Solo guarda el código y la cantidad de cada producto; el nombre, el precio y la foto se leen del catálogo cada vez. Al cerrar sesión con el botón, el carrito se vacía.

Al pulsar **Comprar**, el frontend envía `POST /api/facturas/compras` solo con códigos y cantidades:

```json
{ "productos": [{ "cod_producto": 1, "cantidad": 2 }] }
```

El servicio Factura hace la compra en dos pasos:

1. Pide al servicio Producto que descuente el stock de todo el carrito (`/interno/stock/descontar`). Cada descuento es un `UPDATE ... WHERE stock >= cantidad`, así dos compras al mismo tiempo no dejan el stock en negativo. Si un producto no alcanza, no se descuenta nada y se responde 409 con el nombre del producto y cuántos quedan.
2. Guarda la factura con los precios que devolvió Producto, el IVA del 15 % y un código como `WEB-20261204-3FA9C1`. Si la factura no se puede guardar, Factura llama a `/interno/stock/reponer` para devolver las unidades.

El cliente de la factura sale del token, así que nadie compra a nombre de otra persona, y la solicitud no acepta precios ni totales (responde 400). Las rutas `/interno/stock/...` no empiezan con `/api/productos`, por eso el gateway no las publica; además piden el token de la persona que compra. Las facturas que registra el administrador desde Facturación no cambian el stock, igual que antes.

## Medidas de seguridad

Se aplicaron las dos medidas obligatorias y cuatro adicionales del paso 19:

| N.º | Medida | Dónde | Prueba |
|---|---|---|---|
| 1 | Autenticación con JWT firmado con RS256. Dura 30 minutos | Gateway y tres servicios | `scripts/pruebas/jwt.sh` |
| 2 | Roles ADMINISTRADOR, CLIENTE y USUARIO guardados en la tabla `rol` (RBAC) | Gateway y tres servicios | `scripts/pruebas/rbac.sh` |
| 3 | Límite por IP: 100 solicitudes y 5 inicios de sesión por minuto | Gateway | `scripts/pruebas/limite.sh` |
| 4 | Contraseñas aleatorias en `.env`, claves en Docker Secrets y contraseñas de las cuentas con BCrypt en la tabla `cliente` | Compose, gateway, servicios y bases | `scripts/pruebas/secretos.sh` |
| 5 | HTTPS con TLS 1.2 y 1.3 y certificado de una CA local | Frontend y gateway | `scripts/pruebas/https.sh` |
| 6 | Registro de inicios de sesión, accesos denegados, bloqueos y cambios de datos | Gateway, volumen `auditoria_data` | `scripts/pruebas/auditoria.sh` |

Para ver el registro de auditoría:

```bash
docker compose exec api-gateway tail -n 20 /app/logs/auditoria.log
```

## Documentación de las APIs (práctica 4)

Cada componente genera su especificación OpenAPI y el gateway las junta en un solo Swagger UI:

| Componente | Cómo se genera | Swagger UI local | Especificación a través del gateway |
|---|---|---|---|
| Gateway | Springdoc 3.2.1 (`OpenApiConfig.java` y anotaciones en los controladores) | https://localhost:3000/swagger-ui.html | https://localhost:3000/v3/api-docs |
| Cliente | `@fastify/swagger` y `@fastify/swagger-ui` con los schemas de `src/config/swagger.ts` | http://localhost:3001/docs | https://localhost:3000/docs/cliente/json |
| Producto | FastAPI, con `summary`, `description` y `responses` en cada ruta y los modelos Pydantic | http://localhost:3002/docs | https://localhost:3000/docs/producto/openapi.json |
| Factura | `@nestjs/swagger` con `@ApiOperation`, `@ApiResponse` y `@ApiParam`, y los DTO | http://localhost:3003/docs | https://localhost:3000/docs/factura/openapi.json |

Con Docker solo se abre el gateway: en https://localhost:3000/swagger-ui.html el menú **Select a definition** cambia entre el gateway y los tres servicios. Los puertos 3001, 3002 y 3003 solo responden cuando los servicios se ejecutan sin Docker.

Para probar una ruta protegida desde Swagger UI: ejecuta `POST /api/auth/login` en la definición **Gateway**, copia el `token`, pulsa **Authorize** y pégalo. Las pruebas van al primer servidor de cada especificación, que es el gateway con HTTPS, así que pasan por el JWT, los roles y el límite de solicitudes igual que el frontend.

- La documentación es pública y solo acepta GET. Tiene su propia cadena de seguridad en el gateway porque Swagger UI necesita cargar scripts y estilos, y la CSP de la API (`default-src 'none'`) los bloquearía.
- Las rutas internas (`/interno/autenticar` y `/interno/stock/...`) no aparecen en la documentación.
- `bash scripts/pruebas/documentacion.sh` revisa las cuatro especificaciones y que el gateway envíe `/api/clientes`, `/api/productos` y `/api/facturas` a su servicio. La colección de Postman tiene la carpeta **10. Documentación OpenAPI (Swagger)**.

## Pruebas

```bash
cd servicio-cliente && bun test
```

```bash
cd servicio-factura && npm test
```

```bash
cd servicio-producto && pip install -r requirements-dev.txt && pytest
```

```bash
cd api-gateway && ./mvnw test
```

Con los contenedores encendidos, cada medida tiene su prueba (por ejemplo `bash scripts/pruebas/jwt.sh`). Las pruebas leen las contraseñas de `secrets/credenciales_demo.txt` y no las muestran. `limite.sh` y `auditoria.sh` bloquean el login un minuto, así que ejecútalas al final o espera entre ellas.

Para Postman, importa `docs/postman/microservicios.postman_collection.json` y agrega `secrets/tls_ca.pem` en Settings > Certificates > CA Certificates. Con Newman usa `--ssl-extra-ca-certs secrets/tls_ca.pem`. En las variables de la colección, escribe las contraseñas de las cuentas ADMINISTRADOR y USUARIO de `secrets/credenciales_demo.txt`. La colección crea su propio cliente de prueba para probar el rol CLIENTE. Ejecuta las carpetas en orden. La última prueba bloquea el login, así que espera un minuto antes de repetirla.

El diagrama editable está en `docs/arquitectura.drawio`. También se puede [ver en draw.io](https://viewer.diagrams.net/?lightbox=1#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).
