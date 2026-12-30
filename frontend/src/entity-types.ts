import {format,type Language} from './i18n';
import type {Row} from './messages';

// Display names only. The capabilities response determines which types exist.
export const entityTypes:Record<string,Row>={
  light:['Lights','Éclairages','Lichter','Luces','Lampen'],
  switch:['Switches','Interrupteurs','Schalter','Interruptores','Schakelaars'],
  climate:['Climate','Climatisation et chauffage','Klima','Climatización','Klimaat'],
  cover:['Covers','Volets et stores','Rollläden und Markisen','Persianas y toldos','Zonwering'],
  input_boolean:['Toggles','Interrupteurs virtuels','Schalter-Helfer','Interruptores virtuales','Schakelhulpen'],
  automation:['Automations','Automatisations','Automatisierungen','Automatizaciones','Automatiseringen'],
  script:['Scripts','Scripts','Skripte','Scripts','Scripts'],
  remote:['Remotes','Télécommandes','Fernbedienungen','Mandos a distancia','Afstandsbedieningen'],
  humidifier:['Humidifiers','Humidificateurs','Luftbefeuchter','Humidificadores','Luchtbevochtigers'],
  fan:['Fans','Ventilateurs','Ventilatoren','Ventiladores','Ventilatoren'],
  siren:['Sirens','Sirènes','Sirenen','Sirenas','Sirenes'],
  valve:['Valves','Vannes','Ventile','Válvulas','Kleppen'],
  vacuum:['Vacuums','Aspirateurs','Staubsauger','Aspiradoras','Stofzuigers'],
  lawn_mower:['Lawn mowers','Tondeuses','Rasenmäher','Cortacéspedes','Grasmaaiers'],
  media_player:['Media players','Lecteurs multimédias','Medienspieler','Reproductores multimedia','Mediaspelers'],
  alarm_control_panel:['Alarm panels','Centrales d’alarme','Alarmanlagen','Paneles de alarma','Alarmpanelen'],
  number:['Numbers','Nombres','Zahlen','Números','Getallen'],
  input_number:['Number helpers','Entrées numériques','Zahlen-Helfer','Entradas numéricas','Numerieke invoer'],
  text:['Text','Texte','Text','Texto','Tekst'],
  input_text:['Text helpers','Entrées de texte','Text-Helfer','Entradas de texto','Tekstinvoer'],
  select:['Selects','Listes de choix','Auswahlfelder','Selectores','Keuzelijsten'],
  input_select:['Dropdown helpers','Listes déroulantes','Auswahl-Helfer','Listas desplegables','Keuzehulpen'],
  date:['Dates','Dates','Datumsangaben','Fechas','Datums'],
  time:['Times','Heures','Uhrzeiten','Horas','Tijden'],
  datetime:['Dates and times','Dates et heures','Datum und Uhrzeit','Fechas y horas','Datums en tijden'],
  input_datetime:['Date/time helpers','Entrées de date et heure','Datums- und Zeithelfer','Entradas de fecha y hora','Datum- en tijdinvoer'],
  lock:['Locks','Serrures','Schlösser','Cerraduras','Sloten'],
  water_heater:['Water heaters','Chauffe-eau','Warmwasserbereiter','Calentadores de agua','Boilers'],
  timer:['Timers','Minuteurs','Timer','Temporizadores','Timers'],
  group:['Groups','Groupes','Gruppen','Grupos','Groepen'],
};

export function typeName(domain:string,language:Language){
  return Object.hasOwn(entityTypes,domain)?format(entityTypes[domain],language):domain.replaceAll('_',' ');
}
