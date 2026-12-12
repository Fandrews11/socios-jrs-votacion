# Encuesta de casacas · Socios Jrs

Usa el mismo proyecto de Supabase y el mismo repositorio de GitHub que la votación.
No toca nada de la votación: todo lo nuevo en la base empieza con `enc_`.

## Links (una vez subido)
- Comparseros: https://fandrews11.github.io/socios-jrs-votacion/encuesta/
- Panel: https://fandrews11.github.io/socios-jrs-votacion/encuesta/panel.html

## Cómo se carga (una sola vez)
1. Supabase > proyecto socios-jrs-votacion > SQL Editor: correr `supabase-encuesta.sql`.
2. Después correr `pin-inicial.sql` (trae el PIN del panel).
3. Subir a GitHub la carpeta `encuesta/` y `supabase-encuesta.sql`. **`pin-inicial.sql` no se sube.**

## Qué hace
- Cada uno elige su nombre y entra con una clave de 6 caracteres que genera el sistema. Sin correo.
- 6 intentos fallidos con un nombre lo bloquean 15 minutos (el panel lo puede desbloquear).
- Pide por casaca: de hombre para él (cantidad y talla) y de mujer para regalar (nombre de quien la recibe y talla). Tallas S a XXXL.
- Puede modificar su pedido hasta el cierre. Después queda solo para ver.
- Todo se valida en la base: aunque alguien toque el código de la página, no puede pasarse de los límites, pedir con otra clave ni enviar fuera de hora.

## Panel
- **Resumen:** quiénes llenaron, abrir o cerrar, hora de cierre, mensaje, abrir lote nuevo, tabla por talla y botón de Excel.
- **Quién llenó:** filtro por llenaron/faltan y por comparsero/invitado; ver o borrar el pedido de cada uno.
- **Usuarios:** agregar comparsero o invitado, copiar el mensaje con link y clave para WhatsApp, cambiar tipo, nueva clave, desactivar, borrar, límites propios.
- **Casacas y límites:** nombre, foto, máximo de hombre y de mujer por persona (vacío = sin límite), si se pide de mujer, si aparece; topes combinados para todos.
- **Ajustes:** link para compartir y cambio de PIN.

## Límites
- Por casaca (para todos): en Casacas y límites. Por defecto hombre 1, mujer sin límite.
- Por persona: Usuarios > Límites. Lo que pongas ahí reemplaza el general para esa persona (0 = no puede pedir esa).
- Topes combinados: "entre Titular y Alterna, máximo 5 de mujer". Pueden ser para todos o para una persona.

## Lotes
"Abrir lote 2" deja que todos llenen de nuevo desde cero. Lo del lote 1 queda guardado y se puede ver y bajar en Excel eligiendo el lote arriba.

## Antes de mandarlo al grupo
- Las fotos ya están: Titular = opción B (la ganadora), Alterna y Nº 3.
- Poner la hora de cierre y tocar "Abrir encuesta".
