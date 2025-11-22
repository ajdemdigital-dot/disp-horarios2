
# Historias de Usuario Detalladas

*Ver archivo principal `PRODUCT_BACKLOG.md` para estado actual.*

## HU-04: Publicación de noticias
**Como** un docente, **quiero** publicar una noticia con un título y contenido, **para que** pueda compartir información relevante.
**Criterios:**
- Botón visible en dashboard.
- Validación de campos vacíos.
- Feedback visual al publicar.

## HU-45: Encuestas y Sondeos
**Como** un docente, **quiero** crear una encuesta con opciones predefinidas y que otros usuarios puedan votar, **para que** podamos tomar decisiones rápidas o medir opiniones.
**Criterios:**
- El tipo de post "Encuesta" permite añadir entre 2 y 5 opciones.
- Un usuario solo puede votar por una opción.
- Al votar, se muestran los porcentajes de resultados.
- Los resultados se actualizan si otros votan.

## HU-019: Historial de Versiones y Edición
**Como** un docente autor de una propuesta o idea, **quiero** editar mi publicación y que el sistema guarde la versión anterior, **para que** pueda corregir errores o actualizar información sin perder la trazabilidad de la discusión.
**Criterios:**
- Solo el autor del post puede ver el botón de "Editar".
- Al guardar la edición, el contenido se actualiza en el feed.
- Automáticamente se genera una entrada en el historial.
- Existe un botón "Ver Historial" visible para todos en posts de tipo "Propuesta" o "Idea".
- El modal de historial muestra fecha y contenido anterior.
