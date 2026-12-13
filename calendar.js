export function calendarFile(event,title,description){
 const escape=s=>s.replace(/\\/g,'\\\\').replace(/\n/g,'\\n').replace(/,/g,'\\,').replace(/;/g,'\\;');
 const end=new Date(`${event.date}T00:00:00Z`);end.setUTCDate(end.getUTCDate()+1);
 const lines=['BEGIN:VCALENDAR','VERSION:2.0','PRODID:-//Vajrakula//Mandala Calendar//EN','CALSCALE:GREGORIAN','BEGIN:VEVENT',`UID:${event.id}-2026@vajrakula-calendar`,`DTSTAMP:${new Date().toISOString().replace(/[-:]/g,'').replace(/\.\d{3}/,'')}`,`DTSTART;VALUE=DATE:${event.date.replaceAll('-','')}`,`DTEND;VALUE=DATE:${end.toISOString().slice(0,10).replaceAll('-','')}`,`SUMMARY:${escape(title)}`,`DESCRIPTION:${escape(description)}`,'END:VEVENT','END:VCALENDAR'];
 // Fold by UTF-8 octets without splitting multibyte characters (RFC 5545).
 return lines.map(line=>{let out='',part='',bytes=0;for(const char of line){const size=new TextEncoder().encode(char).length;if(bytes+size>75){out+=part+'\r\n';part=' ';bytes=1;}part+=char;bytes+=size;}return out+part;}).join('\r\n')+'\r\n';
}
