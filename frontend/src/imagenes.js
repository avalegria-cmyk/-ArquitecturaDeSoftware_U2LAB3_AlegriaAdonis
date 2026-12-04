// Primera compresión: se hace en el navegador para que la foto viaje liviana.
// El servicio Producto la vuelve a revisar y comprimir antes de guardarla
const TIPOS = ['image/png', 'image/jpeg', 'image/webp'];
const MAX_ARCHIVO = 10 * 1024 * 1024; // 10 MB del archivo original
const LADO_MAXIMO = 800; // px del lado más largo

export async function comprimirImagen(archivo) {
  if (!TIPOS.includes(archivo.type)) throw new Error('Elige una imagen PNG, JPG o WebP');
  if (archivo.size > MAX_ARCHIVO) throw new Error('La imagen pesa más de 10 MB');

  let foto;
  try {
    foto = await createImageBitmap(archivo);
  } catch {
    throw new Error('No se pudo leer la imagen');
  }

  // Se reduce manteniendo la proporción (nunca se agranda)
  const escala = Math.min(1, LADO_MAXIMO / Math.max(foto.width, foto.height));
  const lienzo = document.createElement('canvas');
  lienzo.width = Math.round(foto.width * escala);
  lienzo.height = Math.round(foto.height * escala);
  lienzo.getContext('2d').drawImage(foto, 0, 0, lienzo.width, lienzo.height);
  foto.close();

  // Si el navegador no sabe generar WebP, se usa JPEG
  const webp = lienzo.toDataURL('image/webp', 0.8);
  return webp.startsWith('data:image/webp') ? webp : lienzo.toDataURL('image/jpeg', 0.85);
}

// Tamaño aproximado en KB del contenido base64 (cada 4 caracteres son 3 bytes)
export const pesoKb = (dataUrl) => Math.round(((dataUrl.length - dataUrl.indexOf(',') - 1) * 3) / 4 / 1024);
