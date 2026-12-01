import { useState } from 'react';
import { api } from '../api.js';
import Confirmar from './Confirmar.jsx';
import Estado from './Estado.jsx';
import Formulario from './Formulario.jsx';
import Modal from './Modal.jsx';
import useLista from './useLista.js';

// Pantalla CRUD usada por Clientes y Productos
export default function Crud({ config, esAdmin, avisar }) {
  const { ruta, singular, titulo, columnas, campos, vacio, validar, preparar, nombre } = config;
  const lista = useLista(ruta);
  const [editando, setEditando] = useState(null); // {} = nuevo registro
  const [eliminando, setEliminando] = useState(null);

  const inicial = Object.fromEntries(campos.map((c) => [c.nombre, editando?.[c.nombre] ?? '']));

  const guardar = async (valores) => {
    const nuevo = !editando.codigo;
    await api(nuevo ? ruta : `${ruta}/${editando.codigo}`, {
      method: nuevo ? 'POST' : 'PATCH',
      body: preparar(valores),
    });
    setEditando(null);
    avisar(`${singular} ${nuevo ? 'registrado' : 'actualizado'} correctamente`);
    lista.recargar();
  };

  const eliminar = async () => {
    try {
      await api(`${ruta}/${eliminando.codigo}`, { method: 'DELETE' });
      avisar(`${singular} eliminado correctamente`);
      lista.recargar();
    } catch (error) {
      avisar(error.message, 'error');
    }
    setEliminando(null);
  };

  return (
    <section>
      <div className="titulo">
        <h1>{titulo}</h1>
        {esAdmin && <button onClick={() => setEditando({})}>Nuevo {singular.toLowerCase()}</button>}
      </div>

      <Estado lista={lista} vacio={vacio} />
      {lista.datos.length > 0 && (
        <div className="tabla">
          <table>
            <thead>
              <tr>
                <th>Código</th>
                {columnas.map((c) => <th key={c.titulo} className={c.numero ? 'numero' : undefined}>{c.titulo}</th>)}
                {esAdmin && <th><span className="oculto">Acciones</span></th>}
              </tr>
            </thead>
            <tbody>
              {lista.datos.map((fila) => (
                <tr key={fila.codigo}>
                  <td>{fila.codigo}</td>
                  {columnas.map((c) => (
                    <td key={c.titulo} className={c.numero ? 'numero' : undefined}>{c.valor(fila)}</td>
                  ))}
                  {esAdmin && (
                    <td className="opciones">
                      <button className="enlace" onClick={() => setEditando(fila)}>Editar</button>
                      <button className="enlace rojo" onClick={() => setEliminando(fila)}>Eliminar</button>
                    </td>
                  )}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {editando && (
        <Modal
          titulo={editando.codigo ? `Editar ${singular.toLowerCase()}` : `Nuevo ${singular.toLowerCase()}`}
          alCerrar={() => setEditando(null)}
        >
          <Formulario
            campos={campos}
            inicial={inicial}
            validar={validar}
            alGuardar={guardar}
            alCerrar={() => setEditando(null)}
          />
        </Modal>
      )}
      {eliminando && (
        <Confirmar
          titulo={`Eliminar ${singular.toLowerCase()}`}
          texto={`Se eliminará ${nombre(eliminando)}. Esta acción no se puede deshacer.`}
          alConfirmar={eliminar}
          alCerrar={() => setEliminando(null)}
        />
      )}
    </section>
  );
}
