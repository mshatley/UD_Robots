// src/constants/dbSchemas.js
export const DB_SCHEMAS = {
  aair_macr: {
    label: "AAIR MACR",
    fields: ["result", "id", "macr", "number", "date", "type", "serial", "aair_group", "squadron", "pilot"],
  },
  abmc: {
    label: "ABMC",
    fields: ["result", "id", "last_name", "first_name", "middle_name", "suffix", "rank", "service_number", "unit", "entry_state", "death_date", "plot", "row", "grave", "court", "wall", "crypt", "memorialized_location", "cemetery", "awards", "services", "war", "notes"],
  },
  accidentreport: {
    label: "Accident Report.com",
    fields: ["result", "id", "macr", "date", "pilot", "type", "serial", "location", "unit"],
  },
  dpaa: {
    label: "DPAA Missing",
    fields: ["result", "id", "name", "rank", "serial", "loss_date", "unit", "home_state", "loss_location", "service"],
  },
  usaaf_aircraft: {
    label: "USAAF Aircraft",
    fields: ["result", "id", "year", "serial", "macr", "notes", "type"],
  },
  usaaf_personnel: {
    label: "USAAF Personnel",
    fields: ["result", "id", "asn", "firstname", "lastname", "rank", "state", "date", "details"],
  },
  usn_aircraft_overseas_lost: {
    label: "USN/USCG/USMC",
    fields: ["result", "id", "date", "type", "buno", "squadron", "from", "down", "area", "pilot", "fate"],
  },
};
