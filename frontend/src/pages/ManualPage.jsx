import React, { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  FaArrowLeft, FaSearch, FaFlag, FaUsers, FaShieldAlt, FaTrophy, FaCalendarAlt, FaChartBar, FaWallet,
  FaMapMarkerAlt, FaHistory, FaUserShield, FaQuestionCircle,
} from 'react-icons/fa';
import { DemoCobrar, DemoCargarCuota, DemoRegistrarJugador, DemoResultado, DemoGasto, DemoPlayoffs } from '../components/manual/demos';
import { MapaPanel, EstadosCuota, Roles, CicloTorneo } from '../components/manual/figuras';

// ─── Piezas de texto ─────────────────────────────────────────────────────────
// Botones y opciones tal como aparecen en pantalla
const B = ({ children }) => <strong className="font-semibold text-[#1b1b21]">{children}</strong>;

function Pasos({ children }) {
  return <ol className="manual-pasos my-4 space-y-2.5">{children}</ol>;
}

function Nota({ titulo = 'Importante', children }) {
  return (
    <aside className="my-5 border-l-4 border-[#b45309] bg-[#fff6e5] px-4 py-3 rounded-r-lg">
      <p className="font-title font-bold text-[#92400e] text-[15px]">{titulo}</p>
      <div className="text-[15px] text-[#4a3410] leading-relaxed">{children}</div>
    </aside>
  );
}

// ─── Contenido ───────────────────────────────────────────────────────────────
// Cada tarea tiene palabras extra para el buscador (sinónimos de cómo lo pide la gente).
const SECCIONES = [
  {
    id: 'empezar', titulo: 'Antes de empezar', icono: FaFlag,
    intro: 'Cómo entrar, qué hay en el panel y quién puede hacer cada cosa.',
    tareas: [
      {
        id: 'entrar', titulo: 'Entrar al panel', buscar: 'login iniciar sesión contraseña clave ingresar salir',
        cuerpo: (
          <>
            <Pasos>
              <li>Tocá <B>Iniciar sesión</B> arriba a la derecha de la página del club.</li>
              <li>Escribí tu email y tu contraseña.</li>
              <li>Entrás directo al panel de administración.</li>
            </Pasos>
            <p>Para salir, tocá <B>Salir</B> en la barra de arriba. Si usás una compu compartida, salí siempre.</p>
            <Nota>Después de 5 intentos fallidos el sistema bloquea el ingreso por 15 minutos. Si te olvidaste la contraseña, pedile al Superadmin que te la restablezca.</Nota>
          </>
        ),
      },
      {
        id: 'mapa', titulo: 'Qué hay en el panel', buscar: 'menú módulos inicio pantallas',
        cuerpo: (
          <>
            <p>Al entrar ves una tarjeta por cada área. Tocá una para abrirla. Una vez adentro, la barra de arriba te deja saltar a otra área sin volver al menú.</p>
            <MapaPanel />
          </>
        ),
      },
      {
        id: 'roles', titulo: 'Qué puede hacer cada uno', buscar: 'roles permisos usuarios tesorero delegado visor administrador',
        cuerpo: (
          <>
            <p>Cada usuario tiene un rol. Si un botón no te deja hacer algo, es porque tu rol no lo permite.</p>
            <Roles />
          </>
        ),
      },
      {
        id: 'nada-se-borra', titulo: 'Nada se borra del todo', buscar: 'borrar eliminar deshacer error equivocación anular',
        cuerpo: (
          <>
            <p>Cuando eliminás algo (un jugador, un partido, un equipo) deja de verse, pero queda guardado. Con la plata es más estricto: un cobro o un movimiento no se edita ni se borra, se <B>anula</B> con un motivo, y queda registrado quién lo anuló y cuándo.</p>
            <p>El domicilio y la obra social de los jugadores son datos privados: solo los ven el Superadmin y los Administradores.</p>
          </>
        ),
      },
    ],
  },
  {
    id: 'jugadores', titulo: 'Padrón de jugadores', icono: FaUsers,
    intro: 'El padrón tiene a cada jugador del club una sola vez, identificado por su DNI. Desde ahí se lo suma a uno o varios equipos.',
    tareas: [
      {
        id: 'registrar-jugador', titulo: 'Registrar un jugador nuevo', buscar: 'alta agregar nuevo socio inscribir cargar jugador',
        cuerpo: (
          <>
            <DemoRegistrarJugador />
            <Pasos>
              <li>En <B>Padrón de jugadores</B>, tocá <B>Registrar jugador en padrón</B>.</li>
              <li>Completá nombre, apellido y DNI. El resto (fecha de nacimiento, teléfono, email) es opcional.</li>
              <li>Si ya sabés en qué equipo juega, elegilo en <B>Equipo del club</B>.</li>
              <li>Tocá <B>Incorporar al padrón</B>.</li>
            </Pasos>
            <Nota>Si el DNI ya existe, el sistema no deja cargarlo de nuevo. Buscalo en el padrón: probablemente ya está.</Nota>
          </>
        ),
      },
      {
        id: 'buscar-jugador', titulo: 'Buscar y filtrar jugadores', buscar: 'encontrar buscar dni filtro lista',
        cuerpo: (
          <p>Escribí nombre, apellido o DNI en el buscador. Con el desplegable de planteles ves solo un equipo, y con el <B>filtro rápido</B> ves solo los que deben, los que están al día, los que no tienen cuotas cargadas o las bajas.</p>
        ),
      },
      {
        id: 'estados-cuota', titulo: 'Qué significa cada estado de cuota', buscar: 'al día debe pendiente sin cuotas inactivo estado deuda vencida',
        cuerpo: (
          <>
            <p>Al lado de cada jugador aparece en qué situación está con el club. Lo calcula el sistema a partir de las deudas cargadas en Finanzas:</p>
            <EstadosCuota />
          </>
        ),
      },
      {
        id: 'editar-jugador', titulo: 'Corregir los datos de un jugador', buscar: 'editar modificar cambiar ficha teléfono domicilio obra social',
        cuerpo: (
          <Pasos>
            <li>Buscá al jugador y tocá el lápiz (<B>Editar ficha</B>).</li>
            <li>Cambiá lo que haga falta. Domicilio y obra social aparecen solo si sos Superadmin o Administrador.</li>
            <li>Tocá <B>Guardar cambios</B>.</li>
          </Pasos>
        ),
      },
      {
        id: 'baja-jugador', titulo: 'Dar de baja a un jugador', buscar: 'baja inactivo dejar de jugar se fue reactivar',
        cuerpo: (
          <>
            <Pasos>
              <li>Abrí su ficha con el lápiz.</li>
              <li>Tildá <B>Marcar socio como inactivo / baja</B> y revisá la fecha de baja.</li>
              <li>Tocá <B>Guardar cambios</B>.</li>
            </Pasos>
            <p>Desde la fecha de baja no se le cargan más cuotas mensuales. Lo que debía de antes sigue figurando. Si vuelve, destildá la casilla y queda activo otra vez.</p>
            <Nota titulo="Baja no es eliminar">El tacho elimina al jugador del padrón. Usalo solo si se cargó por error: para alguien que dejó el club, dalo de baja.</Nota>
          </>
        ),
      },
    ],
  },
  {
    id: 'equipos', titulo: 'Equipos y planteles', icono: FaShieldAlt,
    intro: 'Cada torneo tiene sus equipos: los del club, con plantel y cuerpo técnico, y los rivales, que solo existen para el fixture y la tabla.',
    tareas: [
      {
        id: 'crear-equipo', titulo: 'Agregar un equipo a un torneo', buscar: 'nuevo equipo rival crear zona',
        cuerpo: (
          <>
            <Pasos>
              <li>En <B>Equipos y planteles</B>, elegí el torneo arriba.</li>
              <li>Tocá <B>Nuevo equipo</B> y escribí el nombre y la sigla.</li>
              <li>Si el torneo tiene zonas, escribí la zona (por ejemplo, A o B). Si no, dejala vacía.</li>
              <li>Si es un equipo del club, tildá <B>Es equipo oficial de Argentinos del Norte</B>. Los rivales van sin tildar.</li>
              <li>Guardá.</li>
            </Pasos>
            <p>De los rivales solo se cargan resultados: no llevan plantel, goleadores ni tarjetas.</p>
          </>
        ),
      },
      {
        id: 'armar-plantel', titulo: 'Armar el plantel de un equipo', buscar: 'plantel convocar agregar jugador a equipo lista de buena fe',
        cuerpo: (
          <>
            <Pasos>
              <li>En el equipo del club, tocá <B>Gestionar plantel</B>.</li>
              <li>Tocá <B>Asignar jugador existente</B> y buscalo por nombre o DNI.</li>
              <li>Elegilo y confirmá. Repetí con cada jugador.</li>
            </Pasos>
            <p>El jugador tiene que estar antes en el padrón. Un mismo jugador puede estar en varios equipos del club a la vez (por ejemplo, Primera y Tercera).</p>
          </>
        ),
      },
      {
        id: 'mover-jugador', titulo: 'Pasar un jugador a otro equipo', buscar: 'mover transferir pase cambiar de equipo habilitar',
        cuerpo: (
          <>
            <p>En el plantel, usá <B>Mover / asignar jugador</B> en el jugador, elegí el equipo de destino y la modalidad:</p>
            <ul className="list-disc pl-6 my-3 space-y-1.5">
              <li><B>Mover de equipo</B>: sale del equipo actual y queda solo en el nuevo.</li>
              <li><B>Habilitar en ambos</B>: queda en los dos equipos.</li>
            </ul>
          </>
        ),
      },
      {
        id: 'cuerpo-tecnico', titulo: 'Cargar el cuerpo técnico', buscar: 'dt técnico ayudante preparador físico staff delegado utilero',
        cuerpo: (
          <Pasos>
            <li>En el plantel del equipo, tocá <B>Asignar cuerpo técnico</B>.</li>
            <li>Elegí a alguien que ya esté cargado o escribí nombre, apellido y teléfono si es nuevo.</li>
            <li>Elegí su rol (director técnico, ayudante de campo, preparador físico, etc.) y guardá.</li>
          </Pasos>
        ),
      },
    ],
  },
  {
    id: 'torneos', titulo: 'Torneos, zonas y playoffs', icono: FaTrophy,
    intro: 'Un torneo es una categoría de una temporada, por ejemplo Primera Masculino 2026. Así es su recorrido completo:',
    figura: <CicloTorneo />,
    tareas: [
      {
        id: 'crear-torneo', titulo: 'Crear un torneo', buscar: 'nuevo torneo categoría temporada división',
        cuerpo: (
          <Pasos>
            <li>En <B>Torneos y ediciones</B>, tocá <B>Nuevo torneo</B>.</li>
            <li>Elegí la categoría y el género, y poné la temporada (el año).</li>
            <li>Guardá. Después cargá los equipos desde <B>Equipos y planteles</B>.</li>
          </Pasos>
        ),
      },
      {
        id: 'zonas', titulo: 'Torneos con zonas', buscar: 'zona grupo interzonal tabla por zona',
        cuerpo: (
          <>
            <p>Las zonas no se crean aparte: alcanza con escribir la zona de cada equipo al cargarlo o editarlo. La tabla se muestra separada por zona y marca al líder de cada una.</p>
            <p>Un partido entre equipos de zonas distintas es <B>interzonal</B>: los puntos suman a cada equipo en su propia zona. Si ningún equipo tiene zona, hay una sola tabla.</p>
          </>
        ),
      },
      {
        id: 'playoffs', titulo: 'Armar los playoffs', buscar: 'playoff cuadro llaves cruces eliminatoria copa oro plata cuartos semifinal final ida vuelta',
        cuerpo: (
          <>
            <DemoPlayoffs />
            <Pasos>
              <li>En <B>Torneos y ediciones</B>, tocá <B>Playoffs</B> en el torneo.</li>
              <li>Elegí <B>Una copa</B> o <B>Copa Oro y Plata</B>, y cuántos equipos entran.</li>
              <li>Para cada ronda elegí <B>Partido único</B> o <B>Ida y vuelta</B>.</li>
              <li>Tocá <B>Generar cuadro de playoff</B>.</li>
              <li>En cada cruce elegí los dos equipos y programá el partido. El resultado se carga en <B>Partidos y resultados</B>, como cualquier partido.</li>
            </Pasos>
            <p>El ganador de cada cruce lo calcula el sistema y pasa solo a la ronda siguiente. El campeón del torneo es el ganador de la final (de la Copa Oro, si hay dos copas).</p>
            <Nota>Si te equivocaste al generar el cuadro, <B>Reiniciar</B> lo borra para armarlo de nuevo. Hacelo antes de jugar los cruces.</Nota>
          </>
        ),
      },
      {
        id: 'finalizar-torneo', titulo: 'Finalizar un torneo', buscar: 'terminar cerrar archivar campeón fin de temporada',
        cuerpo: (
          <>
            <Pasos>
              <li>En <B>Torneos y ediciones</B>, tocá <B>Finalizar</B> en el torneo.</li>
              <li>Elegí el campeón. Con <B>Autodetectar</B> el sistema toma al ganador de la final o, si no hubo playoffs, al primero de la tabla.</li>
              <li>Tocá <B>Finalizar torneo</B>.</li>
            </Pasos>
            <p>Se guarda una foto completa en el Historial: tabla final, partidos, playoffs, goleadores y tarjetas del club.</p>
          </>
        ),
      },
      {
        id: 'nueva-edicion', titulo: 'Empezar la edición siguiente', buscar: 'nueva edición apertura clausura próximo torneo siguiente temporada reiniciar',
        cuerpo: (
          <>
            <Pasos>
              <li>En un torneo finalizado, tocá <B>Nueva edición</B>.</li>
              <li>Escribí el nombre de la edición nueva (por ejemplo, Clausura 2027).</li>
              <li>Tocá <B>Comenzar nueva edición</B>.</li>
            </Pasos>
            <p>Los equipos y los planteles quedan como estaban. Los partidos y la tabla arrancan de cero: lo anterior queda en el Historial.</p>
          </>
        ),
      },
    ],
  },
  {
    id: 'partidos', titulo: 'Partidos y resultados', icono: FaCalendarAlt,
    intro: 'El fixture de cada torneo y sus resultados. Cada resultado actualiza la tabla y los goleadores sin que tengas que hacer nada más.',
    tareas: [
      {
        id: 'programar-partido', titulo: 'Programar un partido', buscar: 'fixture programar nuevo partido fecha jornada cancha horario',
        cuerpo: (
          <>
            <Pasos>
              <li>En <B>Partidos y resultados</B>, elegí el torneo y tocá <B>Programar</B>.</li>
              <li>Elegí local, visitante y sede, y poné la fecha, la hora y el número de jornada.</li>
              <li>Dejá tildado <B>Afecta la tabla de posiciones</B>, salvo que sea un amistoso.</li>
              <li>Tocá <B>Guardar partido</B>.</li>
            </Pasos>
            <p>Si la sede no aparece, cargala primero en <B>Sedes y canchas</B>.</p>
          </>
        ),
      },
      {
        id: 'cargar-resultado', titulo: 'Cargar un resultado', buscar: 'resultado goles goleadores tarjetas amarilla roja marcador',
        cuerpo: (
          <>
            <DemoResultado />
            <Pasos>
              <li>Tocá <B>Cargar resultado</B> en el partido.</li>
              <li>Anotá los goles de cada equipo y dejá el estado en <B>Finalizado</B>.</li>
              <li>Si juega el club, anotá goles, amarillas y roja de cada jugador.</li>
              <li>Tocá <B>Confirmar y guardar</B>.</li>
            </Pasos>
            <p>Para corregir un resultado, volvé a tocar <B>Cargar resultado</B>, cambialo y guardá. La tabla se vuelve a calcular.</p>
          </>
        ),
      },
      {
        id: 'desempate', titulo: 'Cruce de playoff empatado', buscar: 'empate penales quién pasa desempate ida vuelta global',
        cuerpo: (
          <>
            <p>Si un cruce termina empatado (en ida y vuelta, cuenta el global de los dos partidos), al cargar el partido que lo define el sistema te pide elegir <B>quién pasa</B>. Los penales son opcionales y solo se muestran. No existe el gol de visitante.</p>
            <Nota>Si corregís un resultado que cambia quién pasó y la ronda siguiente ya se jugó, el sistema no te deja. Primero corregí o eliminá los partidos de la ronda siguiente.</Nota>
          </>
        ),
      },
      {
        id: 'suspender-partido', titulo: 'Suspender, cancelar o cambiar un partido', buscar: 'suspender postergar cancelar cambiar fecha editar partido lluvia',
        cuerpo: (
          <p>Tocá el lápiz (<B>Editar programación</B>) en el partido. Ahí cambiás fecha, hora, sede o equipos, y el estado: <B>Suspendido</B> o <B>Cancelado</B>. Con el tacho se elimina el partido y la tabla y los goles se recalculan.</p>
        ),
      },
    ],
  },
  {
    id: 'posiciones', titulo: 'Posiciones y tabla', icono: FaChartBar,
    intro: 'La tabla se calcula sola con los partidos finalizados que afectan la tabla.',
    tareas: [
      {
        id: 'corregir-tabla', titulo: 'Corregir la tabla a mano', buscar: 'tabla posiciones puntos descuento sanción corregir ajuste',
        cuerpo: (
          <>
            <p>Sirve para casos que no salen de los partidos, como una quita de puntos por sanción. Solo pueden hacerlo el Superadmin y los Administradores.</p>
            <Pasos>
              <li>En <B>Posiciones y tabla</B>, elegí el torneo y tocá <B>Editar</B> en el equipo.</li>
              <li>Cambiá los valores y escribí el motivo.</li>
              <li>Tocá <B>Guardar</B>.</li>
            </Pasos>
            <p>La diferencia queda guardada como un ajuste, con el motivo, quién lo hizo y cuándo, y se mantiene aunque la tabla se vuelva a calcular.</p>
          </>
        ),
      },
    ],
  },
  {
    id: 'finanzas', titulo: 'Finanzas', icono: FaWallet,
    intro: 'Finanzas tiene tres pestañas. Cuotas y deudas: lo que cada jugador le debe al club y sus pagos. Entradas y salidas: toda la plata que entra y sale. Balance: el resumen del año por motivo y por mes.',
    tareas: [
      {
        id: 'como-funcionan-deudas', titulo: 'Cómo funcionan las deudas', buscar: 'deuda concepto cuota cómo funciona cobro cargo',
        cuerpo: (
          <>
            <p>Primero se carga lo que el jugador tiene que pagar (una <B>deuda</B>: la cuota de diciembre, el seguro, la inscripción). Después, cuando paga, se <B>cobra</B> esa deuda. Así el sistema sabe en todo momento quién debe, cuánto y desde cuándo.</p>
            <p>Cada cobro entra solo a Entradas y salidas: no hay que anotarlo dos veces.</p>
          </>
        ),
      },
      {
        id: 'cargar-cuota', titulo: 'Cargar la cuota del mes', buscar: 'cuota mensual cargar mes generar cuotas plantel equipo deuda nueva',
        cuerpo: (
          <>
            <DemoCargarCuota />
            <Pasos>
              <li>En <B>Cuotas y deudas</B>, tocá <B>Cargar cuota o deuda</B>.</li>
              <li>En <B>Qué se cobra</B> elegí <B>Cuota mensual</B>, el mes y el año.</li>
              <li>Revisá el monto y la fecha de vencimiento.</li>
              <li>Elegí <B>A un equipo</B> y el plantel, o <B>A un jugador</B> si es para uno solo.</li>
              <li>Tocá <B>Cargar deuda</B>.</li>
            </Pasos>
            <p>Si un jugador ya tenía la cuota de ese mes (por ejemplo, porque juega en dos equipos), no se le carga dos veces.</p>
          </>
        ),
      },
      {
        id: 'otra-deuda', titulo: 'Cargar otra deuda (seguro, inscripción, etc.)', buscar: 'seguro inscripción indumentaria viaje otra deuda concepto nuevo',
        cuerpo: (
          <p>Es igual que la cuota: en <B>Qué se cobra</B> elegí el concepto o escribí uno nuevo, y se crea solo. Si tildás <B>Usar este monto la próxima vez</B>, la próxima vez ese concepto viene con el monto ya puesto.</p>
        ),
      },
      {
        id: 'cobrar', titulo: 'Cobrarle a un jugador', buscar: 'cobrar pago pagó registrar pago transferencia efectivo recibo',
        cuerpo: (
          <>
            <DemoCobrar />
            <Pasos>
              <li>En <B>Cuotas y deudas</B>, buscá al jugador y tocá <B>Ver y cobrar</B>.</li>
              <li>Tocá <B>Cobrar</B> en la deuda que paga.</li>
              <li>Revisá el monto, elegí el método y, si es transferencia, anotá el número de operación y quién la recibió.</li>
              <li>Tocá <B>Confirmar</B>.</li>
            </Pasos>
            <p>Si paga una parte, poné solo lo que paga: la deuda queda <B>Parcial</B> con el saldo que falta. Con la vista <B>Planilla por equipo</B> ves de un vistazo quién pagó cada mes en un plantel.</p>
          </>
        ),
      },
      {
        id: 'canje', titulo: 'Canje o deuda que no corresponde', buscar: 'canje no corresponde perdonar becado exento anular deuda',
        cuerpo: (
          <ul className="list-disc pl-6 my-3 space-y-2">
            <li><B>Canje</B>: cuando el jugador paga con otra cosa (por ejemplo, un trabajo para el club). Cobrá la deuda eligiendo el método <B>Canje</B> y escribí qué se recibió a cambio. La deuda queda saldada, pero no entra plata a la caja.</li>
            <li><B>No corresponde</B>: cuando la deuda se cargó y no tenía que estar. Tocá <B>Más</B> y después <B>No corresponde</B>, y escribí el motivo.</li>
          </ul>
        ),
      },
      {
        id: 'anular-cobro', titulo: 'Me equivoqué en un cobro', buscar: 'error equivoqué anular cobro pago mal cargado devolver',
        cuerpo: (
          <>
            <p>Abrí el estado de cuenta del jugador, tocá <B>Más</B> en la deuda y después <B>Anular</B> en el pago equivocado. Escribí el motivo y confirmá. La deuda vuelve a quedar pendiente y la entrada de caja se anula junto con el pago. Después cobrá bien.</p>
            <Nota>Solo el Superadmin y los Administradores pueden anular. Si sos Tesorero, pedíselo a uno de ellos.</Nota>
          </>
        ),
      },
      {
        id: 'gasto', titulo: 'Anotar una entrada o una salida de plata', buscar: 'gasto egreso ingreso caja pagar árbitro alquiler compra rifa sponsor entrada salida',
        cuerpo: (
          <>
            <DemoGasto />
            <Pasos>
              <li>En <B>Entradas y salidas</B>, tocá <B>Entra plata</B> o <B>Sale plata</B>.</li>
              <li>Escribí el motivo. Usá los que te sugiere el sistema, así el balance los agrupa bien.</li>
              <li>Poné el monto, la fecha y el método. Si tiene que ver con un jugador, elegilo.</li>
              <li>Tocá <B>Guardar</B>.</li>
            </Pasos>
            <Nota>Si anotás una entrada de un jugador por algo que ya tiene cargado como deuda, el sistema te avisa: eso se cobra desde Cuotas y deudas, así la deuda queda saldada.</Nota>
            <p>Para corregir un movimiento usá el lápiz. Los que vienen de un cobro no se editan ahí: se corrigen anulando el cobro.</p>
          </>
        ),
      },
      {
        id: 'balance', titulo: 'Ver el balance y descargarlo', buscar: 'balance resumen excel descargar reporte mes año total',
        cuerpo: (
          <p>En <B>Balance</B> elegí el año: ves cuánto entró y salió cada mes, separado por motivo, el balance neto y cuánto deben hoy los jugadores. Con <B>Descargar Excel</B> te llevás la planilla para compartirla.</p>
        ),
      },
    ],
  },
  {
    id: 'sedes', titulo: 'Sedes y canchas', icono: FaMapMarkerAlt,
    intro: 'Las canchas donde se juegan los partidos. Hay que cargarlas antes de programar.',
    tareas: [
      {
        id: 'nueva-sede', titulo: 'Agregar una cancha', buscar: 'sede cancha estadio predio dirección',
        cuerpo: (
          <p>En <B>Sedes y canchas</B>, tocá <B>Nueva sede</B>, escribí el nombre y la dirección, tildá si es una sede propia del club y guardá.</p>
        ),
      },
    ],
  },
  {
    id: 'historial', titulo: 'Historial de torneos', icono: FaHistory,
    intro: 'Cada torneo finalizado queda guardado con su tabla, su campeón y las estadísticas del club. También se ve en la página pública del club.',
    tareas: [
      {
        id: 'ver-historial', titulo: 'Consultar un torneo terminado', buscar: 'historial campeón torneos anteriores archivo viejo',
        cuerpo: (
          <>
            <p>Filtrá por temporada o categoría y tocá <B>Ver tabla y estadísticas</B>. Ves el podio, la tabla final, los partidos, los goleadores y las tarjetas del club.</p>
            <p><B>Reabrir torneo</B> lo vuelve a poner en curso. <B>Eliminar del archivo</B> lo saca del historial: usalo solo para un torneo archivado por error.</p>
          </>
        ),
      },
    ],
  },
  {
    id: 'usuarios', titulo: 'Usuarios y accesos', icono: FaUserShield,
    intro: 'Solo el Superadmin ve esta sección.',
    tareas: [
      {
        id: 'nuevo-usuario', titulo: 'Dar acceso a alguien', buscar: 'usuario nuevo acceso cuenta crear permiso',
        cuerpo: (
          <>
            <Pasos>
              <li>En <B>Usuarios y accesos</B>, tocá <B>Nuevo administrador</B>.</li>
              <li>Escribí nombre completo, email y una contraseña provisoria.</li>
              <li>Elegí el rol (ver <a href="#roles" className="text-[#151f89] underline underline-offset-2">qué puede hacer cada uno</a>) y guardá.</li>
              <li>Pasale el email y la contraseña provisoria por un canal privado.</li>
            </Pasos>
            <p>Dale a cada persona el rol más chico que le alcance para su tarea.</p>
          </>
        ),
      },
      {
        id: 'restablecer', titulo: 'Restablecer una contraseña o quitar el acceso', buscar: 'contraseña olvidé clave restablecer resetear baja usuario quitar acceso',
        cuerpo: (
          <p>En el usuario, usá <B>Restablecer contraseña</B> para ponerle una nueva. Para que deje de entrar, usá <B>Desactivar cuenta</B>: no se borra, así queda el registro de lo que hizo, y si vuelve se puede reactivar.</p>
        ),
      },
    ],
  },
];

const FRECUENTES = ['cobrar', 'cargar-cuota', 'registrar-jugador', 'cargar-resultado', 'gasto', 'estados-cuota'];

const normalizar = (s) => s.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();

const TODAS = SECCIONES.flatMap((s) => s.tareas.map((t) => ({ ...t, seccion: s.titulo, indice: normalizar(`${t.titulo} ${t.buscar} ${s.titulo}`) })));

// ─── Página ──────────────────────────────────────────────────────────────────
export default function ManualPage() {
  const [consulta, setConsulta] = useState('');
  const [seccionActiva, setSeccionActiva] = useState(SECCIONES[0].id);

  const resultados = useMemo(() => {
    const palabras = normalizar(consulta).split(/\s+/).filter((p) => p.length > 1);
    if (!palabras.length) return null;
    return TODAS.filter((t) => palabras.every((p) => t.indice.includes(p))).slice(0, 8);
  }, [consulta]);

  // Marcar en el índice la sección que se está leyendo
  useEffect(() => {
    const io = new IntersectionObserver((entradas) => {
      const visible = entradas.filter((e) => e.isIntersecting).sort((a, b) => a.boundingClientRect.top - b.boundingClientRect.top)[0];
      if (visible) setSeccionActiva(visible.target.id);
    }, { rootMargin: '-15% 0px -70% 0px' });
    SECCIONES.forEach((s) => { const el = document.getElementById(s.id); if (el) io.observe(el); });
    return () => io.disconnect();
  }, []);

  useEffect(() => {
    document.title = 'Manual de uso — Argentinos del Norte';
    return () => { document.title = 'Club Argentinos del Norte — Futsal AFA'; };
  }, []);

  const ir = (id) => {
    const el = document.getElementById(id);
    if (!el) return;
    const sinMovimiento = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    el.scrollIntoView({ behavior: sinMovimiento ? 'auto' : 'smooth', block: 'start' });
    window.history.replaceState(null, '', `#${id}`);
  };

  const enlaceTarea = (t) => (
    <button type="button" onClick={() => ir(t.id)} className="text-left w-full group">
      <span className="block font-title font-bold text-[17px] text-[#151f89] group-hover:underline underline-offset-2">{t.titulo}</span>
      <span className="block text-sm text-[#454652]">{t.seccion}</span>
    </button>
  );

  return (
    <div className="bg-[#fbf8ff] text-[#1b1b21] pb-24">
      {/* Encabezado */}
      <header className="bg-[#151f89] text-white">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 pt-6 pb-10">
          <Link to="/admin" className="inline-flex items-center gap-2 text-sm font-title font-bold text-indigo-100 hover:text-white focus-visible:outline-2 focus-visible:outline-white rounded">
            <FaArrowLeft className="text-xs" /> Volver al panel
          </Link>
          <h1 className="font-headline text-4xl sm:text-6xl mt-6 leading-[1.05] max-w-3xl">Cómo usar el sistema del club</h1>
          <p className="mt-4 text-lg text-indigo-100 max-w-2xl leading-relaxed">
            Cada tarea, paso por paso. Las más usadas tienen una animación que muestra dónde tocar.
          </p>

          {/* Buscador de tareas */}
          <div className="mt-8 max-w-2xl">
            <label htmlFor="buscar-manual" className="block font-title font-bold text-lg mb-2">¿Qué querés hacer?</label>
            <div className="relative">
              <FaSearch className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400" aria-hidden="true" />
              <input
                id="buscar-manual"
                type="search"
                value={consulta}
                onChange={(e) => setConsulta(e.target.value)}
                placeholder="Ej.: cobrar, dar de baja"
                autoComplete="off"
                className="w-full rounded-xl bg-white text-[#1b1b21] pl-11 pr-4 py-3.5 text-base placeholder:text-slate-400 focus:outline-none focus-visible:ring-4 focus-visible:ring-[#a7aeff]"
              />
            </div>
          </div>
        </div>
      </header>

      {/* Resultados o tareas frecuentes */}
      <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8">
        <section aria-live="polite" className="-mt-4 bg-white rounded-2xl shadow-[0_8px_30px_rgba(21,31,137,.10)] p-5 sm:p-7">
          {resultados ? (
            resultados.length ? (
              <>
                <h2 className="font-title font-bold text-[#454652] mb-3">{resultados.length === 1 ? '1 tarea encontrada' : `${resultados.length} tareas encontradas`}</h2>
                <ul className="grid sm:grid-cols-2 gap-x-8 gap-y-4">{resultados.map((t) => <li key={t.id}>{enlaceTarea(t)}</li>)}</ul>
              </>
            ) : (
              <p className="text-[#454652]">No encontramos nada con «{consulta}». Probá con otra palabra, como <button type="button" className="text-[#151f89] underline" onClick={() => setConsulta('cobrar')}>cobrar</button> o <button type="button" className="text-[#151f89] underline" onClick={() => setConsulta('jugador')}>jugador</button>, o recorré el índice.</p>
            )
          ) : (
            <>
              <h2 className="font-title font-bold text-[#454652] mb-3">Lo que más se usa</h2>
              <ul className="grid sm:grid-cols-2 lg:grid-cols-3 gap-x-8 gap-y-4">
                {FRECUENTES.map((id) => TODAS.find((t) => t.id === id)).map((t) => <li key={t.id}>{enlaceTarea(t)}</li>)}
              </ul>
            </>
          )}
        </section>

        {/* Índice en celular */}
        <div className="lg:hidden sticky top-[80px] z-30 -mx-4 sm:-mx-6 px-4 sm:px-6 py-3 mt-6 bg-[#fbf8ff]/95 backdrop-blur border-b border-[#c6c5d4]">
          <label htmlFor="indice-movil" className="sr-only">Ir a una sección</label>
          <select
            id="indice-movil"
            value={seccionActiva}
            onChange={(e) => ir(e.target.value)}
            className="w-full rounded-lg border border-[#c6c5d4] bg-white px-3 py-2.5 font-title font-bold text-base"
          >
            {SECCIONES.map((s) => <option key={s.id} value={s.id}>{s.titulo}</option>)}
          </select>
        </div>

        <div className="lg:grid lg:grid-cols-[230px_1fr] lg:gap-14 mt-6 lg:mt-12">
          {/* Índice en compu */}
          <nav aria-label="Índice del manual" className="hidden lg:block">
            <ul className="sticky top-28 space-y-0.5 border-l-2 border-[#c6c5d4]">
              {SECCIONES.map(({ id, titulo, icono: Icono }) => (
                <li key={id}>
                  <a
                    href={`#${id}`}
                    onClick={(e) => { e.preventDefault(); ir(id); }}
                    aria-current={seccionActiva === id ? 'location' : undefined}
                    className={`-ml-0.5 flex items-center gap-2.5 border-l-2 pl-4 py-1.5 font-title text-[16px] transition-colors focus-visible:outline-2 focus-visible:outline-[#151f89] ${
                      seccionActiva === id ? 'border-[#151f89] text-[#151f89] font-bold' : 'border-transparent text-[#454652] hover:text-[#1b1b21]'
                    }`}
                  >
                    <Icono className="text-xs shrink-0" aria-hidden="true" /> {titulo}
                  </a>
                </li>
              ))}
            </ul>
          </nav>

          {/* Contenido */}
          <main className="min-w-0 max-w-[68ch] text-[16px] leading-[1.7] text-[#2c2c35] [&_p]:my-3">
            {SECCIONES.map(({ id, titulo, icono: Icono, intro, figura, tareas }) => (
              <section key={id} id={id} className="scroll-mt-36 lg:scroll-mt-28 pt-10 first:pt-0 mb-6 border-t-4 border-[#151f89] first:border-t-0">
                <div className="flex items-center gap-3 mt-6 first:mt-0">
                  <Icono className="text-xl text-[#991b1b]" aria-hidden="true" />
                  <h2 className="font-headline text-3xl sm:text-4xl text-[#1b1b21]">{titulo}</h2>
                </div>
                <p className="text-lg text-[#454652]">{intro}</p>
                {figura}
                {tareas.map((t) => (
                  <article key={t.id} id={t.id} className="scroll-mt-36 lg:scroll-mt-28 mt-10">
                    <h3 className="font-title font-bold text-2xl text-[#1b1b21] leading-tight">
                      <a href={`#${t.id}`} onClick={(e) => { e.preventDefault(); ir(t.id); }} className="hover:text-[#151f89] focus-visible:outline-2 focus-visible:outline-[#151f89] rounded">{t.titulo}</a>
                    </h3>
                    {t.cuerpo}
                  </article>
                ))}
              </section>
            ))}

            <section className="mt-16 pt-8 border-t border-[#c6c5d4] flex gap-3">
              <FaQuestionCircle className="text-xl text-[#151f89] shrink-0 mt-1" aria-hidden="true" />
              <div>
                <h2 className="font-title font-bold text-xl">¿No encontraste lo que buscabas?</h2>
                <p>Probá otra palabra en el buscador de arriba. Si sigue sin aparecer, consultale al Superadmin del sistema.</p>
                <button type="button" onClick={() => { window.scrollTo({ top: 0 }); document.getElementById('buscar-manual')?.focus(); }} className="mt-1 font-title font-bold text-[#151f89] underline underline-offset-2">
                  Volver al buscador
                </button>
              </div>
            </section>
          </main>
        </div>
      </div>
    </div>
  );
}
