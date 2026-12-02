import { useState } from 'react';
import { api } from '../api.js';
import Confirmar from './Confirmar.jsx';
import Encabezado, { contar } from './Encabezado.jsx';
import Estado from './Estado.jsx';
import Formulario from './Formulario.jsx';
import Icon from './Icon.jsx';
import useLista from './useLista.js';

// Pantalla CRUD usada por Clientes y Productos: formulario a la izquierda y tabla a la derecha
export default function Crud({ config, esAdmin, avisar }) {
  const { ruta, singular, plural, encabezado, panel, lista: textos, campos, validar, preparar, nombre, columnas } = config;
  const lista = useLista(ruta);
  const [editando, setEditando] = useState(null); // null = registro nuevo
  const [version, setVersion] = useState(0); // cambia para limpiar el formulario
  const [eliminando, setEliminando] = useState(null);

  const inicial = Object.fromEntries(campos.map((c) => [c.nombre, String(editando?.[c.nombre] ?? '')]));
  const limpiar = () => { setEditando(null); setVersion((v) => v + 1); };

  const guardar = async (valores) => {
    const nuevo = !editando;
    await api(nuevo ? ruta : `${ruta}/${editando.codigo}`, {
      method: nuevo ? 'POST' : 'PATCH',
      body: preparar(valores),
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
          {n > 0 && (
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
                      {esAdmin && (
                        <td>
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
                        </td>
                      )}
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
