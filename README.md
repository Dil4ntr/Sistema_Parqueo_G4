Sistema de Parqueo
Aplicación web para administrar un parqueo: registro de vehículos y espacios, entradas y salidas con cobro por hora, pagos, tarifas, usuarios con roles y reportes con gráficos.
Proyecto final del curso DSC101, grupo G4.
Tecnologías
Capa	Tecnología
Back-end	Node.js, Express 5, Mongoose 9
Base de datos	MongoDB (local)
Middleware	`cors`, `body-parser`, autenticación por token, manejo central de errores
Front-end	HTML, JavaScript (módulos ES), Bootstrap 5, Bootstrap Icons, Chart.js
Pruebas del API Postman durante el desarrollo para comprobar que funcionara todo antes de realizar el frontend
Requisitos
Node.js 18 o superior
MongoDB en ejecución en `localhost:27017`
(Opcional) MongoDB Compass y Postman
Instalación y ejecución
Clone el repositorio e ingrese a la carpeta:
```bash
   git clone <URL-DEL-REPOSITORIO>
   cd sistema-parqueo
   ```
Instale las dependencias:
```bash
   npm install
   ```
Cree el archivo `.env` copiando `.env.example`:
```
   PORT=3000
   MONGO_URI=mongodb://localhost:27017/SistemaParqueos
   ```
Cargue los datos de ejemplo en MongoDB (base `SistemaParqueos`, colecciones `Vehiculos`, `Espacios`, `EntradasSalidas`, `Pagos`, `Usuarios` y `Tarifas`; los JSON de ejemplo se importan desde Compass).
Prepare la base (crea las tarifas, las credenciales de los usuarios y los índices; se puede ejecutar varias veces):
```bash
   npm run preparar
   ```
Inicie el servidor:
```bash
   npm run dev      # con reinicio automático (nodemon)
   npm start        # sin reinicio automático
   ```
Abra `http://localhost:3000`.
Usuarios de ejemplo
El usuario es el primer nombre en minúscula y la clave es ese nombre seguido de `123`.
Usuario	Clave	Rol
`juan`	`juan123`	Administrador
`sofia`	`sofia123`	Supervisor
`ana`	`ana123`	Cajero
Estas credenciales son solo para demostración. Cada usuario puede cambiar su clave desde el menú superior.
Roles y permisos
Sección	Administrador	Supervisor	Encargado	Cajero
Tablero y Entrada y salida	Sí	Sí	Sí	Sí
Vehículos (crear y editar)	Sí	Sí	Sí	Sí
Vehículos (eliminar)	Sí	Sí	No	No
Espacios y Pagos (crear, editar, eliminar)	Sí	Sí	Solo consulta	Solo consulta
Tarifas (modificar)	Sí	Solo consulta	Solo consulta	Solo consulta
Reportes	Sí	Sí	No	No
Usuarios	Sí	No	No	No
Anular tickets	Sí	No	No	No
Funcionalidades
Tablero: ocupación, ingresos del día y del mes, y un mapa de bahías que se actualiza cada 30 segundos.
Entrada y salida: al registrar la salida se calcula el cobro (horas redondeadas hacia arriba, mínimo una hora, por la tarifa del tipo de vehículo) y se imprime el comprobante.
Corrección de salida: el Administrador y el Supervisor pueden indicar la fecha de salida manualmente para tickets que no se cerraron a tiempo.
CRUD completo: vehículos, espacios, tarifas, usuarios y pagos, con búsqueda y filtros.
Reportes: ingresos por día o mes, ingresos por método de pago, rendimiento por tipo de vehículo, vehículos más frecuentes y ocupación actual. Usan el framework de agregación de MongoDB.
Estructura del proyecto
```
sistema-parqueo/
├── public/                 Front-end
│   ├── index.html          Página principal (Bootstrap)
│   ├── app.js              Lógica: fetch() al API, sesión y enrutador
│   ├── ui.js               Funciones compartidas (formato, mensajes, ventanas)
│   ├── estilos.css
│   └── vistas/             Una vista por pantalla (tablero, operación, CRUD, reportes)
├── src/                    Back-end
│   ├── app.js              Servidor Express y middleware
│   ├── config/             Conexión a MongoDB
│   ├── models/             Modelos de Mongoose
│   ├── routes/             Rutas separadas por entidad
│   ├── controllers/        Reciben la petición y responden
│   ├── services/           Lógica de negocio
│   ├── middleware/         Autenticación, validación de id, errores
│   └── utils/              Utilidades (cobro, fechas, claves, ids)
├── scripts/prepararBD.js   Tarifas, credenciales e índices
├── postman/                Colección de pruebas del API
├── .env.example
└── package.json
```
El flujo del back-end es: ruta → controlador → servicio → modelo.
API
Todas las rutas empiezan con `/api` y, salvo `/api/salud` y `/api/auth/login`, requieren el encabezado `Authorization: Bearer <token>`.
Recurso	Métodos
`/api/auth`	`POST /login`, `POST /logout`, `GET /yo`, `PUT /clave`
`/api/vehiculos`	`GET`, `GET /:id`, `POST`, `PUT /:id`, `DELETE /:id`
`/api/espacios`	`GET`, `GET /:id`, `POST`, `PUT /:id`, `DELETE /:id`
`/api/tarifas`	`GET`, `GET /:id`, `POST`, `PUT /:id`, `DELETE /:id`
`/api/usuarios`	`GET`, `GET /:id`, `POST`, `PUT /:id`, `DELETE /:id`
`/api/pagos`	`GET`, `GET /:id`, `PUT /:id` (método de pago)
`/api/entradas-salidas`	`GET`, `GET /:id`, `GET /cobro/:placa`, `POST /entrada`, `POST /salida`, `DELETE /:id` (anular)
`/api/reportes`	`GET /resumen`, `/ocupacion`, `/ingresos`, `/ingresos/metodo-pago`, `/por-tipo`, `/vehiculos-frecuentes`
Los errores devuelven JSON con el formato `{ "error": "mensaje", "detalles": [...] }` y el código HTTP correspondiente (400 datos inválidos, 401 sin sesión, 403 sin permiso, 404 no encontrado, 409 conflicto).
Pruebas con Postman
Importe `postman/SistemaParqueo.postman_collection.json`. La colección incluye 74 peticiones con pruebas automáticas, guarda el token al iniciar sesión y se puede ejecutar repetidamente. El front-end no usa Postman: consume el API directamente con `fetch()`.
Notas
La sesión se guarda en memoria del servidor (dura 8 horas); si se reinicia el servidor, hay que iniciar sesión de nuevo.
Las claves se guardan con hash (scrypt), nunca en texto plano.
Los archivos `.env` y `node_modules/` no se suben al repositorio.
