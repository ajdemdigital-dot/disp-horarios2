
/**
 * Utilidad para exportar arrays de objetos a formato CSV
 * Compatible con Excel y Google Sheets
 */

export const exportToCSV = (data: any[], filename: string) => {
  if (!data || !data.length) {
    alert("No hay datos para exportar.");
    return;
  }

  // Obtener cabeceras del primer objeto
  const headers = Object.keys(data[0]);
  
  // Construir el contenido CSV
  const csvRows = [
    headers.join(','), // Header row
    ...data.map(row => {
      return headers.map(fieldName => {
        // Escapar comillas y envolver en comillas para manejar comas dentro del texto
        const escaped = ('' + (row[fieldName] || '')).replace(/"/g, '""');
        return `"${escaped}"`;
      }).join(',');
    })
  ];

  const csvString = csvRows.join('\r\n');
  
  // Crear Blob y descargar
  const blob = new Blob([csvString], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  
  const link = document.createElement('a');
  link.setAttribute('href', url);
  link.setAttribute('download', filename.endsWith('.csv') ? filename : `${filename}.csv`);
  link.style.visibility = 'hidden';
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
};

/**
 * Genera y descarga un archivo .ics (iCal) compatible con Google Calendar y Outlook
 * @param events Array de eventos con { title, start (Date/ISO), end (Date/ISO), description }
 * @param filename Nombre del archivo sin extensión
 */
export const generateICal = (events: any[], filename: string) => {
  if (!events || events.length === 0) {
      alert("No hay eventos para exportar al calendario.");
      return;
  }

  // Helper para formatear fecha a YYYYMMDDTHHmmSSZ (UTC)
  const formatDate = (dateInput: string | Date) => {
      const date = new Date(dateInput);
      // Formato básico iCal UTC: 20230101T120000Z
      return date.toISOString().replace(/-|:|\.\d\d\d/g, "");
  };

  let calendarContent = [
      'BEGIN:VCALENDAR',
      'VERSION:2.0',
      'PRODID:-//IOE-Colab//Portal Docente//ES',
      'CALSCALE:GREGORIAN',
      'METHOD:PUBLISH'
  ].join('\r\n');

  events.forEach(ev => {
      const eventBlock = [
          'BEGIN:VEVENT',
          `UID:${Math.random().toString(36).substr(2)}@ioecolab.com`,
          `DTSTAMP:${formatDate(new Date())}`,
          `DTSTART:${formatDate(ev.start)}`,
          `DTEND:${formatDate(ev.end)}`,
          `SUMMARY:${ev.title}`,
          `DESCRIPTION:${ev.description || ''}`,
          'END:VEVENT'
      ].join('\r\n');

      calendarContent += '\r\n' + eventBlock;
  });

  calendarContent += '\r\nEND:VCALENDAR';

  const blob = new Blob([calendarContent], { type: 'text/calendar;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  
  const link = document.createElement('a');
  link.setAttribute('href', url);
  link.setAttribute('download', filename.endsWith('.ics') ? filename : `${filename}.ics`);
  link.style.visibility = 'hidden';
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
};
