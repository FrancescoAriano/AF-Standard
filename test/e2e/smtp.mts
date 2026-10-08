// Il server SMTP finto del test nel browser, avviato da playwright.config.ts: accetta ogni email e la butta, tranne
// quelle per un indirizzo di `rifiuta.example`, così un modulo prova anche le email che non partono (D8)

import { SMTPServer } from "smtp-server";

new SMTPServer({
  authOptional: true,
  disabledCommands: ["STARTTLS"],
  onRcptTo({ address }, _session, callback) {
    callback(address.endsWith("@rifiuta.example") ? new Error("Indirizzo rifiutato") : null);
  },
  onData(stream, _session, callback) {
    stream.resume();
    stream.on("end", () => callback());
  },
}).listen(Number(process.argv[2]));
