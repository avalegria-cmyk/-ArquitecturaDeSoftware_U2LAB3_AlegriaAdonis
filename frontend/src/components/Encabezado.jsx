import Icon from './Icon.jsx';

// Título de cada sección con su ícono y el número de registros
export default function Encabezado({ icono, kicker, titulo, descripcion, metrica }) {
  return (
    <div className="page-heading">
      <div className="heading-icon"><Icon name={icono} size={23} /></div>
      <div className="heading-copy">
        <p className="eyebrow">{kicker}</p>
        <h1>{titulo}</h1>
        <p className="heading-description">{descripcion}</p>
      </div>
      {metrica && <div className="heading-metric"><span className="metric-dot" />{metrica}</div>}
    </div>
  );
}

// Cuenta registros con la palabra en singular o plural
export const contar = (n, singular, plural) => `${n} ${n === 1 ? singular : plural}`;
