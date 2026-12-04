import { useState } from 'react';
import { api } from '../api.js';
import Confirmar from './Confirmar.jsx';
import Encabezado, { contar } from './Encabezado.jsx';
import Estado from './Estado.jsx';
import Formulario from './Formulario.jsx';
import Icon from './Icon.jsx';
import useLista from './useLista.js';

// Pantalla CRUD usada por Clientes y Productos: formulario a la izquierda y lista (tabla o tarjetas) a la derecha
export default function Crud({ config, esAdmin, avisar }) {
  const { ruta, singular, plural, encabezado, panel, lista: textos, campos, validar, preparar, nombre, columnas } = config;
  const lista = useLista(ruta);
  const [editando, setEditando] = useState(null); // null = registro nuevo
  const [version, setVersion] = useState(0); // cambia para limpiar el formulario
  const [eliminando, setEliminando] = useState(null);

  // La contraseña nunca llega desde la API, así que al editar empieza vacía
  const inicial = Object.fromEntries(campos.map((c) => [c.nombre, String(editando?.[c.nombre] ?? c.inicial ?? '')]));
  const limpiar = () => { setEditando(null); setVersion((v) => v + 1); };

  const guardar = async (valores) => {
    const nuevo = !editando;
    await api(nuevo ? ruta : `${ruta}/${editando.codigo}`, {
      method: nuevo ? 'POST' : 'PATCH',
      // Se pasa el registro original para enviar solo lo que cambió (por ejemplo, la imagen)
      body: preparar(valores, editando),
    });
    limpiar();
    avisar(`${singular} ${nuevo ? 'registrado' : 'actualizado'} correctamente`);
    lista.recargar();
  };

  const eliminar = async () => {
    try {
      await api(`${ruta}/${eliminando.codigo}`, { method: 'DELETE' });
      avisar(`${singular} eliminado correctamente`);
      if (editando?.codigo === eliminando.codigo) limpiar();
      lista.recargar();
    } catch (error) {
      avisar(error.message, 'error');
    }
    setEliminando(null);
  };

  const n = lista.datos.length;

  const acciones = (fila) => (
    <div className="row-actions">
      <button className="icon-button edit-action" title="Editar" aria-label={`Editar ${nombre(fila)}`}
        onClick={() => setEditando(fila)}>
        <Icon name="edit" size={16} />
      </button>
      <button className="icon-button delete-action" title="Eliminar" aria-label={`Eliminar ${nombre(fila)}`}
        onClick={() => setEliminando(fila)}>
        <Icon name="trash" size={16} />
      </button>
    </div>
  );

  return (
    <section className="section-view">
      <Encabezado {...encabezado} metrica={contar(n, singular.toLowerCase(), plural)} />
      <div className={`workspace-grid ${esAdmin ? '' : 'solo'}`}>
        {esAdmin && (
          <section className="surface form-panel">
            <div className="panel-heading">
              <div>
                <span className="panel-kicker">{editando ? 'ACTUALIZACIÓN' : 'NUEVO REGISTRO'}</span>
                <h2>{editando ? `Editar ${singular.toLowerCase()}` : `Agregar ${singular.toLowerCase()}`}</h2>
              </div>
              <span className="panel-icon"><Icon name={editando ? 'edit' : 'plus'} size={19} /></span>
            </div>
            <p className="panel-description">{panel}</p>
            <Formulario
              key={`${editando?.codigo ?? 'nuevo'}-${version}`}
              campos={campos}
              inicial={inicial}
              validar={validar}
              alGuardar={guardar}
              alCancelar={limpiar}
              editando={Boolean(editando)}
            />
          </section>
        )}

        <section className="surface list-panel">
          <div className="panel-heading list-heading">
            <div><span className="panel-kicker">{textos.kicker}</span><h2>{textos.titulo}</h2></div>
            <span className="count-pill">{contar(n, 'registro', 'registros')}</span>
          </div>
          <Estado lista={lista} vacio={textos.vacio} detalle={esAdmin ? textos.detalle : undefined} />
          {/* Con "tarjeta" en la configuración la lista se muestra en tarjetas; si no, en tabla */}
          {n > 0 && config.tarjeta && (
            <ul className="tienda-grid crud-grid">
              {lista.datos.map((fila) => config.tarjeta(fila, esAdmin ? acciones(fila) : null, editando?.codigo === fila.codigo))}
            </ul>
          )}
          {n > 0 && !config.tarjeta && (
            <div className="table-wrap">
              <table>
                <thead>
                  <tr>
                    {columnas.map((c) => <th key={c.titulo} className={c.numero ? 'numero' : undefined}>{c.titulo}</th>)}
                    {esAdmin && <th className="actions-heading">ACCIONES</th>}
                  </tr>
                </thead>
                <tbody>
                  {lista.datos.map((fila) => (
                    <tr key={fila.codigo}>
                      {columnas.map((c) => (
                        <td key={c.titulo} className={c.clase}>{c.valor(fila)}</td>
                      ))}
                      {esAdmin && <td>{acciones(fila)}</td>}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>
      </div>

      {eliminando && (
        <Confirmar
          titulo={`Eliminar ${singular.toLowerCase()}`}
          texto={`Se eliminará ${singular === 'Cliente' ? 'a' : 'el producto'} ${nombre(eliminando)}. Esta acción no se puede deshacer.`}
          alConfirmar={eliminar}
          alCerrar={() => setEliminando(null)}
        />
      )}
    </section>
  );
}
