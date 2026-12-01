# Práctica 3: microservicios con contenedores

Sistema para gestionar clientes, productos y facturas.

| Componente | Tecnología | Base de datos | Puerto | Acceso |
|---|---|---|---|---|
| frontend | React, Vite y Nginx | - | 8080 | Público |
| api-gateway | Spring Boot y Spring Cloud Gateway | - | 3000 | Público |
| servicio-cliente | Bun, Fastify y Sequelize | PostgreSQL | 3001 | Red privada |
| servicio-producto | Python, FastAPI y SQLAlchemy | SQLite | 3002 | Red privada |
| servicio-factura | NestJS y Prisma 8 | MongoDB | 3003 | Red privada |

## Ejecutar con Docker

Necesitas Docker Desktop, Bun y Java 17 o superior.

1. Crea las claves y los archivos `.env` (solo la primera vez):

   ```bash
   bun scripts/generar-secretos.ts
   ```

2. Genera el JAR del gateway. En Windows usa `.\mvnw.cmd clean package -DskipTests`.

   ```bash
   cd api-gateway && ./mvnw clean package -DskipTests && cd ..
   ```

3. Levanta todo:

   ```bash
   docker compose up -d --build
   ```

4. Abre http://localhost:8080. Las cuentas de prueba están en `secrets/credenciales_demo.txt`.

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

Así también se puede abrir Swagger en `/docs` de los puertos 3001, 3002 y 3003.

## Permisos

| Operación | ADMINISTRADOR | USUARIO |
|---|---|---|
| Consultar clientes, productos y facturas | Sí | Sí |
| Registrar facturas | Sí | Sí |
| Agregar y modificar detalles de una factura | Sí | Sí |
| Crear, modificar o eliminar clientes y productos | Sí | No |
| Modificar o eliminar facturas, o eliminar sus detalles | Sí | No |

## Medidas de seguridad

1. Autenticación con JWT firmado con RS256. Dura 30 minutos.
2. Roles ADMINISTRADOR y USUARIO, validados en el gateway y en cada servicio.
3. Límite por IP: 100 solicitudes y 5 inicios de sesión por minuto.
4. Validación y sanitización en los tres servicios.
5. Contraseñas en `.env`, claves RSA en Docker Secrets y contraseñas de las cuentas con BCrypt.
6. Red privada, puertos internos cerrados y aplicaciones sin root, sin permisos extra y de solo lectura.
7. CORS solo para el frontend y encabezados HTTP de seguridad.

## Pruebas

```bash
cd servicio-cliente && bun test
```

```bash
cd servicio-factura && npm test
```

Para Postman, importa `docs/postman/microservicios.postman_collection.json`. En las variables de la colección, escribe las contraseñas de `secrets/credenciales_demo.txt`. Ejecuta las carpetas en orden. La última prueba bloquea el login, así que espera un minuto antes de repetirla.

El diagrama editable está en `docs/arquitectura.drawio`. También se puede [ver en draw.io](https://viewer.diagrams.net/?lightbox=1#R5ZoHW%2BM8Ese/yjy5thVcUsmb93mSANt3OcL1KuzB0a1sGUlOCJ/%2BZNmJHWxYU7Y3GEkj2frpr1FJfgkvzihDmHOpRi0Sxzs%2BJYEgodyJULV%2B/SVPAvV1sThvQURCHLXG4jyhCj2VCKK9wosXgsTzd9xHBv7FqGW7ltUCfzVq9bvaCERaXxsxCVCXZsZfqK/mqW87L3mJNJirvE5I0kJtyDnx%2BVKb%2BkGCc5U%2BboqMQdbmbimdNy0wUtUi1YIFYcmVtwcfIaSe4BLFgnqUyz3wGNUtoHwGseB%2B4ikuYQVnxFSQLZBqxVA3iBdqOFchG9nDMx6pGb3EkWNltnGxh4TRIBoxPFPDBQpFPcLGJiukvs9w2II0Gy%2B23tzOkCIPUYkV6MKUkIZpd1uwzKk5ad48J%2BZqm8hRK8jrpF3fzfq%2BxeASLwoMf%2BcRAZ2BQv9%2BFJEFBpq0eLzpoOBJ5KM/sobLueY1i4mHo6Ug8brX211SPC73V2p3GgWjfgHHbm/B8bRNaIRipKFRxqaccTH6zaH5M5RK8I%2BY5016vYF9OPSJnKM/sm/JrWttuDlOCVuv25Sbz70Nt33ufUQBUx7GXOJXpzVO/27T6pg/TSE5gwol27LvhClOTjeYtM2o9zxCteTi4zcgqsnBpE5UTTG5dj4JrZKaemVMVmNMgm4wlYIPyjUteCTQB%2B22ID55BjQyk5TtgRIJfv0Jah/2DjvbLO1eu%2B82ZtmtYdm9E8tEo9uw/D1Tw9PfB2r4fh3M0pxdk2XKRGqN99%2B9ev9qdnI83v9wXGRz%2BNPsT%2BPjVx8qeO0hEZ7h070OdEHQzblkq5u907miQmc6vY8K%2Bzm4fgHOLq8Eg4bczgSPVBWcycbIr%2BN2jMRT8BTeBzS6KLKPEhSKQzbdNXPoW33rm2botqsQHfsOEINllSCJ6fOAKFySVR3EWSxoFMCU8cSHF4XfNSxdy7KK4kcej9BTaQEBRiT4XIJAH%2BXjbxp4x8qAt62Sagcl4LbdkLjHaBX5euv2PN%2B41XGfJJGW7iGRip6ttDXD8wSZ7nwFfhZsDXr7M1I9cA8ODsb3CaJ9N5dxryRj6y6xgHg3QM33vXVQ36NUr2ea5pGgMiTQvwmm%2B13AbNv3hBkLfgPM9YGijmYqzvHRq1Scf3w7Zt4cw9VNQJ3vAmi3c1%2BgQZXnEZcqEKg51YHstF2nSMWZr/yPTxTZIJNzEuPIWzGqyQn3OlynGdm3p2lCGm5OU4b744P%2B4ZW42ba6/cGkKUPbttcHv04RODvlwGk1pBjWUHzHo4DvT%2BoQ6o2t3SuSYerpn37PCNvWfRHK8ypCrUBav%2BAQ4c3pggPjHmFF9joAfM8ou%2B17o7SrKN/iCiOf1LEsrHFIBGWM7wHxPJT0lCH4KH2EswQFKRz/jMLHPZCccSidpUotXSZsD06JTBsAnyguweMRLDhLQoxK217%2BP/24EH3qE5n6SgwSoRN%2B4fP2d1P3d%2BP9CEnahqJRQsyzqUdVUu8XJ5FC4ms/xkioDdDYBUK%2BVORvgwxCKkMOr/9y8vDh/sYrl4H5c/0NluJx7RHSabwr7Bg1dbrXbAqddlM1OVU1Hd5wkOntwHR2BCtN3COneEl8LovS7k52wgFJIxCcq2eZilh%2B3dn48F1G0oxicb9VHpvJwfTqUjzuu44zbgradTLSzqBEunuHpVi6VdB6x1KcY6qsbc1aIIFVWpH6JBUyPDqeOZ3u48LL2YFxzDQVDZyh1A6T8bRU7u5APnVCjXoPbMsqphdK3XoHaKSTPJ%2BhkqbuEzeCmAsIaZQoXtog6JdiZIHrqAAYQX6rN0NPoIKVmceCSDTt2ETCZCpWsdrSyaxWIdtC%2B3A821YavDw5OfqOVVSer1uX0I7TaSijdk3012DcIvhdI6U/Gw2ZsKh1ZCIkI%2BBlY2lGamxOzmVllSsJzoArQWCBl4VPu/BZAaNhTLXFuMxWhbJszIhLIxFdjObpNCQBRg10oRuPExRmoUEhUi18hzLoVmVgtqd3kEGnKoMJkSjzBblWBWbuXp2aGMEORgt4VJwLNOx8e/u4MjT5KBTXLN/jONhWfhXo9Eu7MW3ffjeGdrEdS4MT7G1d4aEf4MyYXKg5D3hE2ME6b1gQqxKqbDkYOUU2Id7HwFT79Ac%2BeEHVX0e2%2Bf23kaWb0DjE6q8jKzOyvBak73gFGEieCA/XV8SKiABVfvG5TVMgI4ouTAPbwDSvwu86eMXuI10Ljw9mJ/A0DU%2BF7jKormV9S1A1uByrfW%2BowfJBiRbbjF0S093157G7T558XX7mBqTgN1gDtO4AMFgW%2BDxGH5Rfe5tffoP3DfG7/6Qu49P9e1B8nW186yP7N8uvf1%2BAseDNAY6FICuTGXMaKWlqHqVm9vlUP7tuGbit3dqS7qBjFiLTTqPx6G7GIz9DIIM8Jnzp8SgW85sCQzUu6Kx8ZOybx8WI%2BbMFht6GpMcjmTBFIBboUS6/bZB2DUirOUij8AcF2d%2BA/OLg6m7wmkVUYx6hoCEqFJ8CaMRXAAwelN/gx%2BZXFWD4oPwc6yfgFwte8JPn9%2BW3KzhXJl18WVEn8284moIzyvDX/wM%3D).
