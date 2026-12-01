// Error con código HTTP para que las rutas respondan siempre igual
export class ErrorHttp extends Error {
  constructor(public readonly statusCode: number, mensaje: string) {
    super(mensaje);
  }
}
