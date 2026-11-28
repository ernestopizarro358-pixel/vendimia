import type { Metadata } from "next";
import { PaginaLegal, Seccion } from "@/components/Legal";
import { APP_NAME, CONTACTO } from "@/lib/config";

export const metadata: Metadata = {
  title: "Política de privacidad",
  description: `Qué datos recoge ${APP_NAME}, para qué los usa y cómo pedir que se borren.`,
};

export default function Privacidad() {
  return (
    <PaginaLegal titulo="Política de privacidad" actualizado="28 de noviembre de 2026">
      <p className="text-lg">
        {APP_NAME} es una aplicación para registrar la cosecha de uva con la voz. Esta página explica, en
        castellano claro, qué datos guardamos, para qué sirven y cómo pedir que los borremos.
      </p>

      <Seccion titulo="Qué datos recogemos">
        <p>Solo lo necesario para que la app funcione:</p>
        <ul className="list-disc space-y-1 pl-5">
          <li>
            <b>Tu cuenta de Google</b>: nombre, dirección de correo y foto de perfil. Los recibimos cuando
            pulsas «Entrar con Google». Nunca vemos ni guardamos tu contraseña de Google.
          </li>
          <li>
            <b>Lo que grabas o escribes</b>: el mensaje de voz o el texto donde cuentas lo que pasó en la finca.
          </li>
          <li>
            <b>Los registros de la finca</b>: fechas, cantidades de uva, cajas, pérdidas, entregas y las notas
            que se generan a partir de tus mensajes.
          </li>
          <li>
            <b>Tu finca y tu rol</b>: a qué finca perteneces y si eres dueño o campesino.
          </li>
        </ul>
        <p>
          No recogemos tu ubicación, ni tus contactos, ni datos de pago. No usamos cookies de publicidad ni
          rastreadores de terceros.
        </p>
      </Seccion>

      <Seccion titulo="Qué hacemos con la voz">
        <p>
          Cuando grabas un mensaje, el audio se envía al servicio de inteligencia artificial Gemini, de Google,
          que lo convierte en texto y extrae los datos del registro (tipo, cantidad, fecha).
        </p>
        <p>
          <b>El audio no se guarda.</b> Se usa para esa conversión y se descarta. Lo único que queda almacenado
          es el registro de texto resultante, que tú puedes revisar, corregir o borrar desde la app.
        </p>
      </Seccion>

      <Seccion titulo="Dónde se guardan los datos">
        <p>
          Los registros se guardan en Supabase, nuestro proveedor de base de datos. La aplicación se publica en
          Vercel. Ambos son proveedores de infraestructura que tratan los datos por cuenta nuestra.
        </p>
        <p>
          Si grabas sin señal, el mensaje se queda guardado <b>solo en tu teléfono</b> hasta que vuelva internet
          y se pueda enviar.
        </p>
      </Seccion>

      <Seccion titulo="Quién puede ver tus registros">
        <p>
          Únicamente las personas de tu finca. El dueño de la finca ve los registros de todo su equipo; cada
          campesino ve los suyos. No compartimos, vendemos ni cedemos datos a nadie más, y no los usamos para
          publicidad.
        </p>
      </Seccion>

      <Seccion titulo="Cuánto tiempo los conservamos">
        <p>
          Mientras tu cuenta siga activa. Si pides que borremos tu cuenta, eliminamos tus datos personales y tus
          registros.
        </p>
      </Seccion>

      <Seccion titulo="Tus derechos">
        <p>
          Puedes pedirnos en cualquier momento que te enseñemos, corrijamos o borremos tus datos, y puedes
          retirar el permiso que diste a {APP_NAME} desde{" "}
          <a
            href="https://myaccount.google.com/permissions"
            target="_blank"
            rel="noreferrer"
            className="font-semibold underline"
          >
            la página de permisos de tu cuenta de Google
          </a>
          .
        </p>
      </Seccion>

      <Seccion titulo="Menores">
        <p>{APP_NAME} está pensada para personas que trabajan en la finca. No está dirigida a menores de 14 años.</p>
      </Seccion>

      <Seccion titulo="Cambios">
        <p>
          Si cambiamos algo importante de esta política, actualizaremos la fecha de arriba y lo avisaremos dentro
          de la aplicación.
        </p>
      </Seccion>

      <Seccion titulo="Contacto">
        <p>
          Para cualquier duda o para pedir que borremos tus datos, escribe a{" "}
          <a href={`mailto:${CONTACTO}`} className="font-semibold underline">
            {CONTACTO}
          </a>
          .
        </p>
      </Seccion>
    </PaginaLegal>
  );
}
