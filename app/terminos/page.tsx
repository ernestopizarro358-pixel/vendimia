import type { Metadata } from "next";
import { PaginaLegal, Seccion } from "@/components/Legal";
import { APP_NAME, CONTACTO } from "@/lib/config";

export const metadata: Metadata = {
  title: "Términos de servicio",
  description: `Condiciones de uso de ${APP_NAME}.`,
};

export default function Terminos() {
  return (
    <PaginaLegal titulo="Términos de servicio" actualizado="28 de noviembre de 2026">
      <p className="text-lg">
        Al usar {APP_NAME} aceptas estas condiciones. Están escritas en castellano claro y son cortas a
        propósito.
      </p>

      <Seccion titulo="Qué es esta aplicación">
        <p>
          {APP_NAME} sirve para registrar con la voz la cosecha, las pérdidas y las entregas de uva, y para
          generar informes para la bodega. Es un proyecto en desarrollo y su uso es gratuito.
        </p>
      </Seccion>

      <Seccion titulo="Tu cuenta">
        <p>
          Entras con tu cuenta de Google. Eres responsable de lo que se haga desde ella, así que no la prestes.
          Si eres dueño de una finca, también eres responsable del código de invitación que repartes a tu
          equipo.
        </p>
      </Seccion>

      <Seccion titulo="Uso correcto">
        <p>Al usar {APP_NAME} te comprometes a:</p>
        <ul className="list-disc space-y-1 pl-5">
          <li>Registrar información veraz sobre el trabajo de la finca.</li>
          <li>No entrar en fincas a las que no perteneces ni usar códigos que no te dieron.</li>
          <li>No intentar romper, sobrecargar ni acceder sin permiso a la aplicación.</li>
          <li>No subir contenido ilegal ni datos de otras personas sin su consentimiento.</li>
        </ul>
      </Seccion>

      <Seccion titulo="De quién son los datos">
        <p>
          Los registros de tu finca son tuyos y de tu equipo. Nosotros solo los guardamos para que la aplicación
          funcione. Puedes pedir una copia o su borrado cuando quieras.
        </p>
      </Seccion>

      <Seccion titulo="La transcripción no es perfecta">
        <p>
          Los registros se generan automáticamente a partir de tu voz mediante inteligencia artificial, y
          puede equivocarse: confundir cantidades, fechas o palabras.
        </p>
        <p>
          <b>Revisa siempre los registros antes de usarlos para cobrar, pagar o entregar a la bodega.</b> No nos
          hacemos responsables de decisiones tomadas sobre datos que no se revisaron.
        </p>
      </Seccion>

      <Seccion titulo="Disponibilidad y garantías">
        <p>
          La aplicación se ofrece «tal cual». No garantizamos que esté siempre disponible ni libre de errores, y
          podemos cambiarla o interrumpirla. Dentro de lo que permite la ley, no respondemos por pérdidas
          derivadas de su uso.
        </p>
        <p>Guarda por tu cuenta cualquier dato que sea crítico para tu negocio.</p>
      </Seccion>

      <Seccion titulo="Cierre de cuenta">
        <p>
          Puedes dejar de usar {APP_NAME} cuando quieras y pedirnos que borremos tu cuenta. Nosotros podemos
          cerrar cuentas que incumplan estos términos.
        </p>
      </Seccion>

      <Seccion titulo="Cambios">
        <p>
          Si cambiamos estas condiciones, actualizaremos la fecha de arriba. Seguir usando la aplicación después
          de un cambio significa que lo aceptas.
        </p>
      </Seccion>

      <Seccion titulo="Contacto">
        <p>
          Para cualquier duda escribe a{" "}
          <a href={`mailto:${CONTACTO}`} className="font-semibold underline">
            {CONTACTO}
          </a>
          .
        </p>
      </Seccion>
    </PaginaLegal>
  );
}
